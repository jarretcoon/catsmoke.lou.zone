// Metro comes after Lou by car, anywhere there are roads (`?map=real`): cruisers that take the traffic's lanes to him with the siren on, weave through it, and close in round what
// he drives. Boxed in and standing for a few seconds he is caught; out of sight for long enough he has shaken them (chaos.ts keeps the stars). Up to him on foot, the officer
// gets out and runs, and the cruiser stands there to be taken. How one drives is pursuitDrive.ts.
import * as THREE from 'three';
import type { Squad } from '../chaos';
import type { ChaseSource } from '../sound/cues';
import { farCars, type FarCar } from '../world/carPool';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { laneNet } from '../world/realTraffic';
import { playerGround } from '../world/standOn';
import type { TrafficCar } from '../world/strip';
import { trafficCalls } from '../world/trafficCalls';
import { buildChaseVehicle, chaseSeat } from '../world/vehicles';
import type { Goal } from '../streaming/laneRoute.ts';
import { blockAhead, comeFrom, Cruiser, hunt, type Other, type Quarry, type Streets } from './pursuitDrive.ts';
import { glowPicture } from './rescue';
import { limitOf, MPH, tooFast } from './speeding.ts';

export interface PursuitGame {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** The world's own list: a cruiser is a car like any other in it. */
  cars: TrafficCar[];
  /** Where he is and what he does; `up`: metres over the ground, `indoors`: nobody drives in after him. */
  lou: () => Quarry & { up: number; indoors: boolean };
  solid: (x: number, y: number, z: number) => boolean;
  /** An officer steps out there and goes after him. */
  officer: (x: number, z: number) => void;
  toast: (msg: string, ms?: number) => void;
  /** He is boxed in: that was it. */
  caught: () => void;
  /** Caught by the radar gun: he pulled over, or he did not. */
  ticket: (mph: number, limit: number) => void;
  flee: (mph: number, limit: number) => void;
  night: () => number;
  ready: (o: THREE.Object3D) => Promise<unknown>;
}
interface Unit extends ChaseSource {
  kind: 'cop';
  state: 'drive' | 'parked' | 'leave' | 'taken';
  /** It stands across the road in front of him, its officer beside it. */
  block: boolean;
  group: THREE.Group;
  lights: THREE.MeshBasicMaterial[];
  flash: THREE.Mesh;
  car: TrafficCar;
  drive: Cruiser;
  /** The cars near it, looked for a few times a second. */
  far: FarCar[];
  full: TrafficCar[];
  lookIn: number;
  t: number;
  /** Where in its flashing it is. */
  beat: number;
  /** Left standing, it is gone when he is this far off (m). */
  keep: number;
}

/** How many come, by the stars he has: after a car, and after somebody on foot (Animal Control does most of that). */
const BY_CAR = [0, 0, 1, 2, 3, 4];
const ON_FOOT = [0, 0, 0, 0, 1, 2];
const MOST = 4;
/** From this many stars they shut the road ahead of him as well, so often (s). */
const BLOCK_STARS = 4;
const BLOCK_S = 38;
/** He stands, and one of them stands this near: seconds until he is caught. */
const BOX_M = 8.6;
const BOX_S = 3.4;
/** A cruiser nobody has any more goes when he is this far off. */
const FAR_M = 170;

export class Pursuit implements Squad {
  readonly units: Unit[] = [];
  sees = false;
  /** How far they are with boxing him in, 0 to 1. */
  cornered = 0;
  private goal: Goal | null = null;
  private planIn = 0;
  private sendIn = 2.5;
  private blockIn = 14;
  /** The one with the radar gun: it waits for somebody who is too fast, and then it is right behind him. */
  private trap: { u: Unit; road: number; t: number; pull: boolean; still: number; mph: number } | null = null;
  private trapIn = 80 + Math.random() * 80;
  private clock = 0;
  private told = false;
  private readonly spare: { group: THREE.Group; lights: THREE.MeshBasicMaterial[]; flash: THREE.Mesh }[] = [];
  private building = 0;
  private readonly last: Quarry & { up: number; indoors: boolean } = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, hl: 2.4, car: false, up: 0, indoors: false };
  private readonly frustum = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly p = new THREE.Vector3();
  private readonly pool: Other[] = Array.from({ length: 40 }, () => ({ x: 0, y: 0, z: 0, yaw: 0, v: 0, hl: 2.4, hw: 0.95 }));
  private readonly list: Other[] = [];
  private readonly after: Cruiser[] = [];
  private mover: Unit | null = null;
  private readonly streets: Streets;

  constructor(private readonly g: PursuitGame) {
    this.streets = {
      net: null as unknown as Streets['net'],
      others: (x, z, r) => this.others(x, z, r),
      wall: (x, y, z) => g.solid(x, y, z),
      ground: (x, z, y) => playerGround(x, z, y + 0.7)?.(x, z) ?? 0,
    };
    this.build();
  }

  /** One more body, its shaders made before anybody sees it. */
  private build(most = MOST + 1): void {
    if (this.building || this.spare.length + this.units.filter((u) => u.state !== 'taken').length >= most) return;
    this.building++;
    const { group, lights } = buildChaseVehicle('cop');
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(22, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowPicture(), color: 0xff2020, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    flash.position.y = 0.07;
    group.add(flash);
    group.rotation.order = 'YXZ';
    group.traverse((o) => {
      o.renderOrder = ABOVE_POOLS;
      o.userData.dynamic = true;
    });
    flash.renderOrder = ABOVE_POOLS - 0.5;
    void this.g.ready(group).finally(() => {
      this.building--;
      this.spare.push({ group, lights, flash });
    });
  }

  private others(x: number, z: number, r: number): readonly Other[] {
    const me = this.mover!;
    const list = this.list;
    list.length = 0;
    const add = (ox: number, oy: number, oz: number, yaw: number, v: number, hl: number, hw: number): void => {
      if (list.length >= this.pool.length || (ox - x) ** 2 + (oz - z) ** 2 > r * r) return;
      const o = this.pool[list.length];
      [o.x, o.y, o.z, o.yaw, o.v, o.hl, o.hw] = [ox, oy, oz, yaw, v, hl, hw];
      list.push(o);
    };
    for (const u of this.units) if (u !== me && u.state !== 'taken') add(u.group.position.x, u.group.position.y, u.group.position.z, u.group.rotation.y, u.car.speed, 2.45, 0.95);
    for (const c of me.full) if (!c.away && !c.hijacked) add(c.mesh.position.x, c.mesh.position.y, c.mesh.position.z, c.mesh.rotation.y, c.parked ? 0 : c.speed, c.halfLen - 0.3, c.halfWidth ?? 0.95);
    for (const f of me.far) if (!f.taken && !f.hidden) add(f.x, f.y, f.z, f.yaw, f.parked ? 0 : f.speed, f.halfLen - 0.3, 0.95);
    for (const b of trafficCalls.buses) add(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, b.mesh.rotation.y, b.speed ?? 0, b.halfLen, 1.3);
    return list;
  }
  private look(u: Unit): void {
    const { x, z } = u.group.position;
    const r = 30 + Math.abs(u.drive.v) * 2.2;
    u.far.length = u.full.length = 0;
    for (const f of farCars) if (f.src.live && (f.x - x) ** 2 + (f.z - z) ** 2 < r * r) u.far.push(f);
    const mine = new Set(this.units.map((o) => o.car));
    for (const c of this.g.cars) if (!mine.has(c) && (c.mesh.position.x - x) ** 2 + (c.mesh.position.z - z) ** 2 < r * r) u.full.push(c);
  }

  private send(q: Quarry): void {
    const body = this.spare[0];
    if (!body || !this.goal) return;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(this.g.camera.projectionMatrix, this.g.camera.matrixWorldInverse));
    const cam = this.g.camera.position;
    const from = comeFrom(this.goal, q, (x, z) => (x - cam.x) ** 2 + (z - cam.z) ** 2 > 290 * 290 || !this.frustum.intersectsSphere(new THREE.Sphere(this.p.set(x, q.y + 1, z), 4)));
    if (!from) return;
    const slot = [0, 1, 2, 3].find((s) => !this.units.some((u) => u.state === 'drive' && u.drive.slot === s)) ?? 0;
    this.put(this.into(new Cruiser(from, slot)));
  }
  /** A body from the yard, and it is a car of the world. */
  private into(drive: Cruiser): Unit {
    const body = this.spare.shift()!;
    const { group } = body;
    const u = { ...body, kind: 'cop', state: 'drive', block: false, drive, far: [], full: [], lookIn: 0, t: 0, beat: Math.random() * 0.44, keep: FAR_M } as unknown as Unit;
    u.car = {
      mesh: group, laneX: 0, dir: 1, speed: drive.v, cruise: 19, halfLen: 2.75, halfWidth: 0.95, axis: 'z', scripted: true, spec: 'cruiser', label: 'Metro cruiser', seatAt: chaseSeat('cop'), homeLane: NaN,
      openUp: () => {
        // Lou takes it: the see-through cabin goes in, so he shows at the wheel
        const o = buildChaseVehicle('cop', true);
        for (const c of [...group.children]) if (c !== u.flash) group.remove(c);
        while (o.group.children.length) group.add(o.group.children[0]);
        u.lights = o.lights;
      },
      restoreWhen: (p) => p.distanceTo(group.position) > u.keep,
      restore: () => this.drop(u),
    };
    this.g.scene.add(group);
    this.g.cars.push(u.car);
    this.units.push(u);
    return u;
  }

  /** Two of them across the road, a good way in front of him: room to squeeze by at the edges, or he goes through. */
  private shut(q: Quarry): boolean {
    const net = laneNet();
    if (!net || this.spare.length < 2) return false;
    const b = blockAhead(net, q);
    if (!b) return false;
    const off = b.lanes < 3 ? 0 : Math.min(b.wide / 2 - 2.6, 3.1);
    for (const k of [-1, 1]) {
      const d = new Cruiser(b, 0, 0);
      const back = off ? 0 : k * 3.2;
      d.x = b.x - b.dz * off * k + b.dx * back;
      d.z = b.z + b.dx * off * k + b.dz * back;
      d.y = b.y;
      d.yaw = Math.atan2(-b.dz, b.dx) + (k > 0 ? 0.22 : Math.PI - 0.22);
      const u = this.into(d);
      this.put(u);
      u.block = true;
      u.keep = 480;
      u.state = 'parked';
      Object.assign(u.car, { scripted: false, parked: true, empty: true, speed: 0 });
    }
    this.g.toast('The scanner: “Shut the road ahead of the cat.”', 3200);
    return true;
  }

  private put(u: Unit): void {
    const { drive: d, group: m, car: c } = u;
    m.position.set(d.x, d.y, d.z);
    m.rotation.set(0, d.yaw, 0);
    c.speed = d.v;
    c.axis = Math.abs(Math.cos(d.yaw)) > 0.7 ? 'z' : 'x';
    c.dir = (c.axis === 'z' ? Math.cos(d.yaw) : Math.sin(d.yaw)) > 0 ? 1 : -1;
    c.laneX = c.axis === 'z' ? d.x : d.z;
  }
  /** Out of the world. */
  private drop(u: Unit): void {
    this.g.scene.remove(u.group);
    for (const [list, one] of [[this.g.cars, u.car], [this.units, u]] as const) {
      const i = (list as unknown[]).indexOf(one);
      if (i >= 0) list.splice(i, 1);
    }
    // (one that Lou opened up or wrecked is not used again)
    if (!u.car.opened && !u.car.dmg && !u.car.burnt) this.spare.push({ group: u.group, lights: u.lights, flash: u.flash });
    else u.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }

  /** Once a frame while nobody is after him: a car with a radar gun somewhere ahead, and what comes of it. */
  private radar(dt: number, q: Quarry & { up: number }): void {
    const v = Math.hypot(q.vx, q.vz);
    if (!this.trap) {
      if (!q.car || q.up > 2 || v < 8 || (this.trapIn -= dt) > 0) return;
      this.build(1);
      this.trapIn = 3;
      const b = this.spare.length ? blockAhead(this.streets.net, q, 190, 340) : null;
      if (!b || b.speed < 11) return;
      const d = new Cruiser(b, 0, 0);
      const side = b.wide / 2 + 0.7;
      [d.x, d.y, d.z, d.yaw] = [b.x - b.dz * side, b.y, b.z + b.dx * side, Math.atan2(b.dx, b.dz) + 0.2];
      const [sn, cs] = [Math.sin(d.yaw), Math.cos(d.yaw)];
      for (const a of [-2.4, 0, 2.4]) for (const c of [-0.8, 0.8]) if (this.g.solid(d.x + sn * a - cs * c, d.y + 0.5, d.z + cs * a + sn * c)) return;
      const u = this.into(d);
      this.put(u);
      u.state = 'parked';
      u.keep = 420;
      Object.assign(u.car, { scripted: false, parked: true, speed: 0 });
      this.trap = { u, road: b.speed, t: 0, pull: false, still: 0, mph: 0 };
      return;
    }
    const t = this.trap;
    const { u } = t;
    const d = Math.hypot(u.group.position.x - q.x, u.group.position.z - q.z);
    if (!this.units.includes(u) || u.state === 'taken' || (!t.pull && u.car.dmg)) {
      this.trap = null; // (he passed it by, he has it, or he ran into it)
      this.trapIn = 120 + Math.random() * 120;
      return;
    }
    if (!t.pull) {
      if (!q.car || q.up > 2 || d > 42 || !tooFast(v, t.road)) return;
      t.pull = true;
      t.mph = Math.round(v * MPH);
      u.state = 'drive';
      u.keep = FAR_M;
      Object.assign(u.car, { scripted: true, parked: false });
      u.drive.mode = 'free';
      this.planIn = 0;
      this.g.toast(`Metro, on the loudspeaker: “${t.mph} in a ${limitOf(t.road)}. Pull over.” Stop, or run for it.`, 5200);
      return;
    }
    t.t += dt;
    t.still = Math.max(0, t.still + (v < 2.5 ? dt : -dt));
    const over = (fled: boolean): void => {
      this.trap = null;
      this.trapIn = 240 + Math.random() * 180;
      if (!fled) u.state = 'leave';
      u.t = 0;
      this.g[fled ? 'flee' : 'ticket'](t.mph, limitOf(t.road));
    };
    // (stopping takes a while, and somebody rolling to a place to stop is not running)
    if (t.still > 0.9 && d < 20) over(false);
    else if (!q.car || d > 170 || (t.t > 11 && v > 14) || t.t > 45) over(true);
  }

  /** They let go of him: at once (he is on his way to a cell), or they drive on. */
  clear(now: boolean): void {
    this.sees = false;
    this.cornered = 0;
    this.told = false;
    this.goal = null;
    this.sendIn = 2.5;
    this.blockIn = 14;
    this.trap = null;
    for (const u of [...this.units]) {
      if (u.state === 'taken') continue;
      if (now && u.state !== 'parked') this.drop(u);
      else if (u.state === 'drive') u.state = 'leave';
    }
  }

  update(dt: number, stars: number): void {
    this.clock += dt;
    const net = laneNet();
    const lou = this.g.lou();
    const q = this.last;
    if (lou.indoors) {
      // (they wait where he went in)
      q.car = false;
      q.vx = q.vz = 0;
      q.indoors = true;
    } else Object.assign(q, lou);
    const tone = 1 - this.g.night();
    if (net) this.streets.net = net;
    if (net && !stars) this.radar(dt, q);
    if (net && (stars > 0 || this.trap?.pull)) {
      if ((this.planIn -= dt) <= 0) {
        this.planIn = 0.9;
        this.goal = hunt(net, q);
      }
      const want = stars ? (q.car ? BY_CAR : ON_FOOT)[Math.min(5, stars)] : 0;
      if (want) this.build(stars >= BLOCK_STARS ? MOST + 3 : MOST + 1);
      if (stars >= BLOCK_STARS && q.car && q.up < 2 && (this.blockIn -= dt) <= 0) this.blockIn = this.shut(q) ? BLOCK_S : 2;
      this.sendIn -= dt;
      if (this.sendIn <= 0 && this.units.filter((u) => u.state === 'drive').length < want) {
        this.sendIn = 3.2;
        this.send(q);
      }
    }
    this.sees = false;
    this.after.length = 0;
    for (const u of this.units) if (u.state === 'drive') this.after.push(u.drive);
    trafficCalls.sirens = this.after;
    let boxed = false;
    for (const u of [...this.units]) {
      u.t += dt;
      const { car: c, drive: d, group: m } = u;
      const own = u.state === 'drive' || u.state === 'leave';
      if ((c.hijacked || c.burnt) && u.state !== 'taken') {
        u.state = 'taken';
        c.scripted = false;
      } else if (own && c.parked) this.stop(u, true); // something ran into it so hard that it stays where it is
      const on = u.state === 'drive' || u.block || (u.state === 'taken' && !!c.hijacked && !c.burnt);
      const first = (this.clock + u.beat) % 0.44 < 0.22; // (no two of them flash together)
      u.lights[0].color.setHex(on ? (first ? 0xff3428 : 0x4a0a0a) : 0x330505);
      u.lights[1].color.setHex(on ? (first ? 0x0a1448 : 0x4a7cff) : 0x0a1233);
      u.flash.visible = on;
      if (on) {
        const pool = u.flash.material as THREE.MeshBasicMaterial;
        pool.color.setHex(first ? 0xff2a1e : 0x2a56ff);
        pool.opacity = 0.04 + 0.13 * (1 - tone);
      }
      if (u.block && Math.hypot(m.position.x - q.x, m.position.z - q.z) < 60) {
        // he is there: the officer comes out from behind it
        u.block = false;
        u.keep = FAR_M;
        this.g.officer(m.position.x + Math.cos(m.rotation.y) * 1.7, m.position.z - Math.sin(m.rotation.y) * 1.7);
      }
      if (u.state === 'parked' && Math.hypot(m.position.x - q.x, m.position.z - q.z) > u.keep) this.drop(u);
      if (u.state === 'taken' || u.state === 'parked') continue;
      // what a crash did to it since
      const [px, pz] = [m.position.x - d.x, m.position.z - d.z];
      if (Math.abs(px) + Math.abs(pz) > 0.002) d.shoved(px, pz);
      if (c.speed !== d.v) d.v = c.speed;
      if (c.latV) {
        d.shoved(c.axis === 'z' ? c.latV * dt : 0, c.axis === 'z' ? 0 : c.latV * dt);
        c.latV = Math.abs(c.latV) < 0.2 ? 0 : c.latV * Math.max(0, 1 - dt * 3);
      }
      if ((u.lookIn -= dt) <= 0) {
        u.lookIn = 0.2;
        this.look(u);
      }
      this.mover = u;
      d.calm = u.state === 'leave';
      if (net) d.step(dt, q, d.calm ? null : this.goal, this.streets);
      this.put(u);
      const far = Math.hypot(d.x - q.x, d.z - q.z);
      if (u.state === 'leave' ? far > FAR_M || (u.t > 6 && d.lost > 2) : far > 620 || d.lost > 7 || (d.held > 5 && far > 90)) {
        // (away in plain sight only when it is a long way off)
        if (far > 130 || !this.visible(d.x, d.y, d.z)) this.drop(u);
        continue;
      }
      if (u.state === 'leave') continue;
      if (d.sees && !q.indoors) this.sees = true;
      if (!stars) continue; // (a man with a radar gun, and that is all)
      if (!q.car && far < 11 && Math.abs(d.v) < 1.6) {
        this.stop(u, false);
        continue;
      }
      if (q.car && q.up < 2 && d.sees && far < BOX_M && Math.abs(d.v) < 5) boxed = true;
    }
    const still = q.car && Math.hypot(q.vx, q.vz) < 2;
    this.cornered = Math.max(0, boxed && still ? this.cornered + dt / BOX_S : this.cornered - dt / 1.6);
    if (this.cornered > 0.2 && !this.told) {
      this.told = true;
      this.g.toast('Metro has Lou boxed in. Drive!', 2200);
    } else if (!this.cornered) this.told = false;
    if (this.cornered >= 1) {
      this.cornered = 0;
      this.g.caught();
    }
  }

  private visible(x: number, y: number, z: number): boolean {
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(this.g.camera.projectionMatrix, this.g.camera.matrixWorldInverse));
    return this.frustum.containsPoint(this.p.set(x, y + 1, z));
  }

  /** It stands, the officer is out, and it is anybody's. */
  private stop(u: Unit, wrecked: boolean): void {
    const { car: c, group: m } = u;
    u.state = 'parked';
    c.scripted = false;
    c.parked = true;
    c.empty = true;
    c.speed = 0;
    // out of the driver's door
    const yaw = m.rotation.y;
    if (!wrecked || !(c.dmg && c.dmg > 0.9)) this.g.officer(m.position.x + Math.cos(yaw) * 1.7, m.position.z - Math.sin(yaw) * 1.7);
  }
}
