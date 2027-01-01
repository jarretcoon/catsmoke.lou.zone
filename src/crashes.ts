import * as THREE from 'three';
import { hitFromImpulse } from './carDent';
import { charCar, charred, dentCar } from './carDamage';
import type { Knock, PlayerDriving } from './driving';
import { Gushers } from './gushers';
import { isRealMap } from './realMap/places';
import { Blaze, type Fire } from './world/blaze';
import { promoteFarCar } from './world/carPool';
import { Litter } from './world/litter';
import type { TrafficCar } from './world/strip';
import { trouble, type Wreck } from './world/trouble';
import type { Rescue } from './realMap/rescue';

/**
 * What a crash leaves behind. The car Lou runs into is crushed where he hit it, slides away and stands there; one that has had enough smokes, burns and then blows up, and
 * takes the cars and people next to it along. A plane that comes down does the same, bigger. Somebody calls it in, and the engine, the ambulance and a Metro car
 * come (src/realMap/rescue.ts, fetched the first time).
 */
export interface CrashGame {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  cars: TrafficCar[];
  driving: PlayerDriving;
  lou: THREE.Vector3;
  toast: (msg: string, ms?: number) => void;
  /** A medic has seen to Lou: what he says. */
  treated: () => string;
  /** He drove into one of the crew. */
  ran: () => void;
  /** The sound of it, `near` 0 to 1. */
  boom: (near: number) => void;
  shake: (n: number) => void;
  /** Shaders built ahead, so the first fire does not stop the picture. */
  ready: (o: THREE.Object3D) => Promise<unknown>;
  /** Bits of glass and paint thrown from (x, y, z). */
  burst: (x: number, y: number, z: number, vx: number, vz: number, paint: number) => void;
  /** The car he sits in is gone from under him. */
  thrown: (car: TrafficCar) => void;
  /** The blast reaches him on his feet: this way, this hard. */
  blown: (dx: number, dz: number, hard: number) => void;
  /** Everybody within `r` metres goes down; how many that were. */
  bowl: (x: number, z: number, r: number) => number;
  /** Lou has put a fire out. */
  hero: () => void;
  /** His car took a fire hydrant with it. */
  broke: () => void;
  /** The water of a broken main throws him up at `vy` metres a second; false when he is not on his feet. */
  lift: (vy: number) => boolean;
}

/** A car this wrecked burns; it blows up this many seconds later, unless somebody puts it out. */
export const BURNS_AT = 0.8;
export const FUSE_S = 11;
/** The closing speed (m/s) from which the other car stays where it was hit. */
export const STOPS_AT = 6;
/** No more wrecks than this on the road at a time: past it the cars drive on dented. */
const MOST = 9;

interface Burn {
  car: TrafficCar;
  fire: Fire;
  t: number;
}

export class Crashes {
  readonly blaze: Blaze;
  readonly litter: Litter;
  readonly gushers: Gushers;
  readonly wrecks: TrafficCar[] = [];
  private readonly burns: Burn[] = [];
  private rescue: Rescue | null = null;
  private asked = false;
  private waiting: Array<Parameters<Rescue['call']>> = [];
  /** How loud the nearest siren is, 0 to 1. */
  get loud(): number {
    return this.rescue?.loud ?? 0;
  }
  private clock = 0;
  private wisp = 0;
  private hush = 0;
  private held: [string, number | undefined] | null = null;
  private readonly muzzle = new THREE.Vector3();
  private readonly aim = new THREE.Vector3();

  constructor(private readonly g: CrashGame) {
    this.blaze = new Blaze(g.scene);
    this.litter = new Litter(g.scene);
    this.gushers = new Gushers({ scene: g.scene, lou: g.lou, blaze: this.blaze, shake: g.shake, broke: g.broke, lift: g.lift });
    for (const o of this.gushers.things) void g.ready(o);
    void g.ready(this.blaze.mesh);
    void g.ready(this.litter.mesh);
    void g.ready(new THREE.Mesh(new THREE.BoxGeometry(), charred()));
    trouble.down = (...a) => this.down(...a);
  }

  /** His car, before it moves this frame: the hydrants in its way go with it. */
  plough(dt: number): void {
    const { car, speed, d, craft } = this.g.driving;
    if (!car || craft) return;
    const p = car.mesh.position;
    this.gushers.plough(p.x, p.y, p.z, d.heading, speed, car.halfLen - 0.3, car.halfWidth ?? 0.95, dt);
  }

  /** What his car has just hit (driving.ts `knocks`), and how hard. */
  struck(knocks: readonly Knock[]): void {
    for (const k of knocks) {
      const moving = k.far ? !k.far.parked : !k.car!.parked;
      let car = k.car;
      if (k.far) {
        // one of the instanced cars: it becomes a real one, which can be bent
        if (k.rel < STOPS_AT || k.far.taken || this.wrecks.length >= MOST) continue;
        car = promoteFarCar(k.far);
      }
      if (!car || car.burnt) continue;
      const m = car.mesh, yaw = m.rotation.y;
      // it is pushed the way of the hit: that says where on its body the dent is
      dentCar(m, hitFromImpulse(-k.nx * k.rel, -k.nz * k.rel, yaw, car.halfLen - 0.3, car.halfWidth ?? 0.95, k.rel));
      if (k.far || (moving && car.far)) this.g.driving.strand(car, -k.nx, -k.nz, Math.min(17, k.j * Math.max(k.w, 0.4)));
      this.keep(car);
      const paint = car.color ?? 0x8a8f96;
      this.g.burst(m.position.x + k.nx * 1.2, m.position.y, m.position.z + k.nz * 1.2, -k.nx * k.rel * 0.5, -k.nz * k.rel * 0.5, paint);
      if (k.rel > 8) this.litter.drop(m.position.x + k.nx, m.position.y, m.position.z + k.nz, -k.nx * k.rel * 0.4, -k.nz * k.rel * 0.4, paint, k.rel > 13 ? 6 : 3);
      this.hurt(car, THREE.MathUtils.clamp((k.rel - 5) * 0.018, 0, 0.42));
      if (k.rel > 13) this.call(m.position, 'crash');
    }
  }

  /** A car takes this much more damage (1 is a wreck). */
  hurt(car: TrafficCar, by: number): void {
    if (car.burnt) return;
    car.dmg = Math.min(1, (car.dmg ?? 0) + by);
    this.check(car);
  }
  /** One that is wrecked enough catches fire. */
  check(car: TrafficCar): void {
    if ((car.dmg ?? 0) < BURNS_AT || car.burnt || this.burns.some((b) => b.car === car)) return;
    const p = car.mesh.position;
    const fire = this.blaze.light(p.x, p.y, p.z, 1.25, 70, car.mesh, new THREE.Vector3(0, 0.95, (car.halfLen - 0.3) * 0.55));
    this.burns.push({ car, fire, t: FUSE_S });
    this.keep(car);
    this.call(p, 'fire');
    if (this.g.driving.car === car) {
      this.g.toast('The engine is on fire! [G] gets him out. Quickly.', 5200);
      this.hush = 4.2;
    }
  }

  private keep(car: TrafficCar): void {
    if (!this.wrecks.includes(car)) this.wrecks.push(car);
  }

  private blow(car: TrafficCar): void {
    const p = car.mesh.position, g = this.g, his = g.driving.car === car;
    const [x, y, z] = [p.x, p.y, p.z], paint = car.color ?? 0x55585e;
    this.blaze.boom(x, y + 0.4, z, 6.5);
    const lou = Math.hypot(g.lou.x - x, g.lou.z - z), near = Math.max(0, 1 - lou / 320);
    g.boom(near);
    if (lou < 60) g.shake(0.5 * (1 - lou / 60));
    g.burst(x, y + 0.5, z, 0, 0, paint);
    this.litter.drop(x, y + 0.6, z, 0, 0, paint, 9);
    // the shell that is left: black, sunk on its rims, crushed from above
    const hl = car.halfLen - 0.3;
    for (const [hx, hz, s] of [[0.5, hl * 0.6, 0.9], [-0.5, -hl * 0.5, 0.8], [0.9, 0, 0.6]]) dentCar(car.mesh, { x: hx, y: 1, z: hz, dx: -Math.sign(hx) * 0.6, dz: -Math.sign(hz || 1) * 0.8, s });
    car.burnt = true;
    car.dmg = 1;
    charCar(car.mesh);
    if (his) g.thrown(car);
    else g.driving.strand(car, 1, 0, 0);
    const burning = this.burns.find((b) => b.car === car);
    if (burning) Object.assign(burning.fire, { r: 2.3, fuel: 80, wet: 0, to: 1, level: 1 }), burning.fire.at?.set(0, 0.75, 0);
    else this.blaze.light(x, y, z, 2.3, 80, car.mesh, new THREE.Vector3(0, 0.75, 0)).level = 1;
    if (!his && lou < 8 && Math.abs(g.lou.y - y) < 4) g.blown((g.lou.x - x) / (lou || 1), (g.lou.z - z) / (lou || 1), 1 - lou / 11);
    const down = g.bowl(x, z, 8);
    for (const o of [...g.cars]) {
      const q = o.mesh.position, d = Math.hypot(q.x - x, q.z - z);
      if (o === car || o.away || o.burnt || d > 6.5 || Math.abs(q.y - y) > 3) continue;
      dentCar(o.mesh, hitFromImpulse((q.x - x) / d, (q.z - z) / d, o.mesh.rotation.y, o.halfLen - 0.3, 0.95, 16));
      this.hurt(o, 0.5);
    }
    this.call(p, down || his ? 'hurt' : 'fire');
  }

  /** Something fell out of the sky. */
  private down(what: Wreck, x: number, y: number, z: number, vx: number, vz: number, paint: number): void {
    const big = what === 'liner' ? 24 : what === 'jet' ? 14 : what === 'heli' ? 9 : 6.5, g = this.g;
    this.blaze.boom(x, y, z, big, vx, vz);
    const lou = Math.hypot(g.lou.x - x, g.lou.z - z);
    g.boom(Math.max(0, 1 - lou / (300 + big * 40)));
    this.litter.drop(x, y, z, vx * 0.25, vz * 0.25, paint, Math.min(26, 8 + big));
    // what is left of it burns where it lies: on the ground, or on the roof it hit
    const n = what === 'liner' ? 4 : what === 'jet' ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const u = (i / n) * Math.PI * 2 + 0.6, r = n > 1 ? big * 0.32 : 0;
      this.blaze.light(x + Math.cos(u) * r, y + 0.1, z + Math.sin(u) * r, big * (n > 1 ? 0.26 : 0.3), 90).level = 0.9;
    }
    g.bowl(x, z, big);
    this.call({ x, z }, 'plane');
  }

  /** The water cannon on the roof of the engine Lou drives: at the fire ahead of him, or as far as it goes. */
  cannon(car: TrafficCar, dt: number): void {
    const p = car.mesh.position, yaw = car.mesh.rotation.y, [sn, cs] = [Math.sin(yaw), Math.cos(yaw)];
    this.muzzle.set(p.x + sn * 0.62, p.y + 3.64, p.z + cs * 0.62);
    let best: Fire | null = null, far = 34;
    for (const f of this.blaze.fires) {
      const dx = f.x - this.muzzle.x, dz = f.z - this.muzzle.z, d = Math.hypot(dx, dz);
      if (d > 3 && d < far && f.wet < 1 && (dx * sn + dz * cs) / d > 0.82) {
        far = d;
        best = f;
      }
    }
    const sway = Math.sin(this.clock * 1.9) * 0.5;
    if (best) this.aim.set(best.x + sway, best.y + 0.1, best.z);
    else this.aim.set(p.x + sn * 21 + cs * sway, p.y + 0.1, p.z + cs * 21 - sn * sway);
    for (let i = 0; i < 3; i++) this.blaze.spray(this.muzzle, this.aim, dt, 2);
    if (!best) return;
    best.wet = Math.min(1, best.wet + dt / (2.4 + best.r * 1.5));
    if (best.wet >= 1) this.g.hero();
  }

  /** What the crews say waits while the one line that matters is up: get out of the car. */
  private say(msg: string, ms?: number): void {
    if (this.hush > 0) this.held = [msg, ms];
    else this.g.toast(msg, ms);
  }

  /** Somebody dials 911. */
  call(at: { x: number; z: number }, what: 'crash' | 'fire' | 'hurt' | 'plane'): void {
    if (!isRealMap(location.search)) return;
    if (this.rescue) return this.rescue.call(at.x, at.z, what);
    this.waiting.push([at.x, at.z, what]);
    if (this.asked) return;
    this.asked = true;
    void import('./realMap/rescue')
      .then((m) => {
        this.rescue = new m.Rescue({ scene: this.g.scene, cars: this.g.cars, blaze: this.blaze, lou: this.g.lou, toast: (m, ms) => this.say(m, ms), treated: this.g.treated, ready: this.g.ready, driven: () => this.g.driving.car, ran: this.g.ran });
        for (const w of this.waiting) this.rescue.call(...w);
        this.waiting = [];
      })
      .catch(() => (this.asked = false));
  }

  update(dt: number, tone: number): void {
    this.clock += dt;
    if (this.hush > 0 && (this.hush -= dt) <= 0 && this.held) {
      this.g.toast(...this.held);
      this.held = null;
    }
    for (let i = this.burns.length - 1; i >= 0; i--) {
      const b = this.burns[i];
      if (b.fire.out) {
        this.burns.splice(i, 1);
        if (!b.car.burnt) b.car.dmg = 0.7; // it is out in time: a wreck, but a car
        continue;
      }
      if (b.car.burnt) continue;
      if (b.fire.wet < 0.3) b.t -= dt;
      if (b.t <= 0) this.blow(b.car);
    }
    // a wreck smokes where it stands
    this.wisp += dt;
    const puff = this.wisp > 0.16;
    if (puff) this.wisp = 0;
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const c = this.wrecks[i];
      if (!this.g.cars.includes(c)) {
        this.wrecks.splice(i, 1);
        continue;
      }
      if (!puff || c === this.g.driving.car || (c.dmg ?? 0) < 0.3 || (c.dmg ?? 0) >= BURNS_AT) continue;
      const p = c.mesh.position, n = (c.halfLen - 0.3) * 0.6, yaw = c.mesh.rotation.y;
      if (Math.hypot(p.x - this.g.camera.position.x, p.z - this.g.camera.position.z) < 160) this.blaze.wisp(p.x + Math.sin(yaw) * n, p.y + 0.95, p.z + Math.cos(yaw) * n, c.dmg!);
    }
    this.litter.update(dt);
    this.gushers.update(dt, tone);
    this.rescue?.update(dt, tone);
    this.blaze.update(dt, this.g.camera, tone);
  }
}
