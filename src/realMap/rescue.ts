// Who comes when it goes wrong on `?map=real`: a fire engine from the nearest real station, an ambulance and a Metro car. They drive in the traffic like the cars for hire
// (world/trafficCalls.ts, three slots of their own), pull up at the curb, get out and do their work: two on the hose until the fire is out, a medic, an officer who waves the cars by.
// Then they get in and drive off. Any of the three can be stolen meanwhile.
import * as THREE from 'three';
import { buildHuman, idleRig, poseRig } from '../npcs';
import type { Blaze, Fire } from '../world/blaze';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { buildAmbulance, buildEngine, type RescueBody } from '../world/rescueTrucks';
import type { TrafficCar } from '../world/strip';
import { RESCUE, trafficCalls, type HireDesk } from '../world/trafficCalls';
import { buildChaseVehicle, chaseSeat } from '../world/vehicles';
import { DOWN_S, type Hitting, lying, upon } from './tumble.ts';
import { type Job, LEAVES_IN, nearestStation, SAME_M, takeCall, type Unit, UNITS, type What } from './stations.ts';

export interface RescueGame {
  scene: THREE.Scene;
  cars: TrafficCar[];
  blaze: Blaze;
  lou: THREE.Vector3;
  toast: (msg: string, ms?: number) => void;
  /** The medic is done with Lou: what he says. */
  treated: () => string;
  ready: (o: THREE.Object3D) => Promise<unknown>;
  /** What he drives, and what comes of it when he drives into one of them. */
  driven: () => Hitting | null;
  ran: () => void;
}
type Person = ReturnType<typeof buildHuman>;
interface Hand {
  rig: Person;
  phase: number;
  seed: number;
  /** Seconds left on the ground (tumble.ts), and how high the ground is there. */
  down: number;
  floor: number;
}
interface Crew {
  unit: Unit;
  bodies: Partial<Record<'county' | 'city' | 'only', RescueBody>>;
  body: RescueBody | null;
  tc: TrafficCar | null;
  hands: Hand[];
  phase: 'off' | 'coming' | 'work' | 'packing' | 'gone' | 'taken';
  slot: number;
  desk: HireDesk | null;
  job: Job | null;
  t: number;
  tries: number;
  retry: number;
  flash: THREE.Mesh | null;
}
/** How near the fire they stand with the hose, metres. */
const REACH = 7;
const LABEL: Record<Unit, string> = { engine: 'fire engine', ambulance: 'ambulance', metro: 'Metro cruiser' };
const CRY: Record<Unit, string> = { engine: 'A firefighter: “Hey! We are working here!”', ambulance: 'The medic: “I am the one who helps YOU, cat!”', metro: 'The officer: “That was a badge you just hit!”' };
const SPEC: Record<Unit, string> = { engine: 'engine', ambulance: 'ambulance', metro: 'cruiser' };

let glow: THREE.CanvasTexture | null = null;
export function glowPicture(): THREE.CanvasTexture {
  if (glow) return glow;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.7)');
  r.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return (glow = new THREE.CanvasTexture(c));
}

export class Rescue {
  readonly jobs: Job[] = [];
  readonly crews: Crew[] = UNITS.map((unit) => ({ unit, bodies: {}, body: null, tc: null, hands: [], phase: 'off', slot: -1, desk: null, job: null, t: 0, tries: 0, retry: 0, flash: null }));
  /** How loud the nearest siren is, 0 to 1. */
  loud = 0;
  private clock = 0;
  /** How light it is outside: the flashing lights hardly colour a road in the sun. */
  private tone = 0;
  private readonly hose: THREE.Mesh;
  private readonly nozzle: THREE.Mesh;
  private hoseAt = 0;
  private buildAt = 0;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();

  constructor(private readonly g: RescueGame) {
    this.hose = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd8c48c, roughness: 0.9 }));
    this.nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 0.42, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb02018, roughness: 0.35, metalness: 0.5 }));
    for (const m of [this.hose, this.nozzle]) {
      m.visible = false;
      m.castShadow = true;
      m.frustumCulled = false;
      m.userData.dynamic = true;
      m.renderOrder = ABOVE_POOLS;
      g.scene.add(m);
      void g.ready(m);
    }
  }

  call(x: number, z: number, what: What): void {
    const job = takeCall(this.jobs, x, z, what);
    if (!job) return;
    const s = nearestStation(x, z);
    if (what === 'crash') this.g.toast('Somebody dials 911: Metro and an ambulance are on their way.', 3600);
    else if (what === 'hurt') this.g.toast('Somebody dials 911: an ambulance is on its way.', 3600);
    else this.g.toast(`Somebody dials 911: ${s.unit} is on its way from ${s.from}.`, 4200);
  }

  private bodyOf(c: Crew, job: Job): RescueBody {
    const k = c.unit !== 'engine' ? 'only' : nearestStation(job.x, job.z).county ? 'county' : 'city', had = c.bodies[k];
    if (had) return had;
    const cop = c.unit === 'metro' ? buildChaseVehicle('cop') : null;
    const body: RescueBody = cop ? { group: cop.group, half: 2.45, red: cop.lights[0], blue: cop.lights[1], wheels: [], seat: chaseSeat('cop'), pump: new THREE.Vector3(1, 1, 0) } : c.unit === 'engine' ? buildEngine(k === 'city') : buildAmbulance();
    const mesh = body.group;
    // the light it throws on the road round it
    const f = new THREE.Mesh(new THREE.PlaneGeometry(22, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowPicture(), color: 0xff2020, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.y = 0.07;
    mesh.userData.flash = f;
    mesh.rotation.order = 'YXZ';
    mesh.add(f);
    mesh.traverse((o) => {
      o.renderOrder = ABOVE_POOLS;
      o.userData.dynamic = true;
    });
    f.renderOrder = ABOVE_POOLS - 0.5;
    this.warm(mesh);
    return (c.bodies[k] = body);
  }
  /** Its shaders are built before anybody sees it. */
  private warm(o: THREE.Object3D): void {
    void this.g.ready(o).finally(() => (o.userData.warm = true));
  }
  /** While they are still on their way to the trucks: those that are needed, and who sits in them, one piece at a time. */
  private build(): void {
    if (this.clock < this.buildAt) return;
    for (const c of this.crews) {
      const job = this.jobs.find((j) => j.wants.includes(c.unit));
      if (!job || c.phase !== 'off') continue;
      const n = Object.keys(c.bodies).length;
      this.bodyOf(c, job);
      if (Object.keys(c.bodies).length === n && c.hands.length) continue;
      if (Object.keys(c.bodies).length === n) this.people(c);
      this.buildAt = this.clock + 0.3;
      return;
    }
  }

  private send(c: Crew, job: Job): void {
    const desk = trafficCalls.hire;
    if (!desk) return;
    const body = this.bodyOf(c, job), mesh = body.group, at = desk.send(job.x, job.z, mesh, RESCUE + UNITS.indexOf(c.unit));
    if (!at) {
      c.retry = 4;
      if (++c.tries > 7) this.drop(c, job); // no road leads there
      return;
    }
    if (!mesh.parent) this.g.scene.add(mesh);
    c.flash = mesh.userData.flash as THREE.Mesh;
    c.body = body;
    c.slot = at.slot;
    c.desk = desk;
    c.job = job;
    c.t = 0;
    c.tries = 0;
    c.phase = 'coming';
    job.wants.splice(job.wants.indexOf(c.unit), 1);
    job.on.push(c.unit);
    desk.rush(at.slot, 1.5);
    const tc: TrafficCar = (c.tc = {
      mesh, laneX: 0, dir: 1, speed: 0, cruise: 14, halfLen: body.half + 0.3, halfWidth: c.unit === 'engine' ? 1.28 : c.unit === 'ambulance' ? 1.18 : 0.95, axis: 'z', spec: SPEC[c.unit], label: LABEL[c.unit], empty: true, seatAt: body.seat.clone(),
      restoreWhen: (p) => p.distanceTo(mesh.position) > 340,
      restore: () => {
        tc.parked = tc.hijacked = false;
        this.offRoad(c);
      },
    });
    this.g.cars.push(tc);
  }

  private drop(c: Crew, job: Job): void {
    c.tries = 0;
    const i = job.wants.indexOf(c.unit);
    if (i >= 0) job.wants.splice(i, 1);
  }

  private offRoad(c: Crew): void {
    this.leaveJob(c);
    c.phase = 'off';
    c.slot = -1;
    if (c.body) c.body.group.visible = false;
    for (const h of c.hands) h.rig.group.visible = false;
    const i = c.tc ? this.g.cars.indexOf(c.tc) : -1;
    if (i >= 0) this.g.cars.splice(i, 1);
    c.tc = null;
  }
  private leaveJob(c: Crew): void {
    const j = c.job;
    if (!j) return;
    const i = j.on.indexOf(c.unit);
    if (i >= 0) j.on.splice(i, 1);
    c.job = null;
  }

  // ---- the people
  private people(c: Crew): void {
    if (!c.hands.length) {
      const wear = c.unit === 'engine' ? (['firefighter', 'firefighter'] as const) : c.unit === 'ambulance' ? (['medic'] as const) : (['officer'] as const);
      c.hands = wear.map((o, i) => {
        const rig = buildHuman(UNITS.indexOf(c.unit) * 7 + i + 4, o, 'none');
        rig.group.traverse((q) => (q.userData.dynamic = true));
        rig.group.visible = false;
        this.warm(rig.group);
        this.g.scene.add(rig.group);
        return { rig, phase: 0, seed: i * 3 + 1, down: 0, floor: 0 };
      });
    }
  }
  /** They get out. */
  private hands(c: Crew): void {
    this.people(c);
    const m = c.body!.group, p = this.side(c, this.a);
    c.hands.forEach((h, i) => {
      h.rig.group.visible = true;
      h.rig.group.position.set(p.x + Math.sin(m.rotation.y) * i * 0.9, m.position.y, p.z + Math.cos(m.rotation.y) * i * 0.9);
      h.rig.group.rotation.set(0, m.rotation.y, 0);
      h.down = 0;
    });
  }
  /** Beside its doors, on the side the job is. */
  private side(c: Crew, out: THREE.Vector3): THREE.Vector3 {
    const m = c.body!.group, yaw = m.rotation.y, [rx, rz] = [Math.cos(yaw), -Math.sin(yaw)], j = c.job;
    const s = j && (j.x - m.position.x) * rx + (j.z - m.position.z) * rz < 0 ? -1 : 1;
    const wide = (c.unit === 'engine' ? 1.28 : c.unit === 'ambulance' ? 1.16 : 0.95) + 0.55, along = c.unit === 'engine' ? 1.6 : 0.6;
    return out.set(m.position.x + rx * s * wide + Math.sin(yaw) * along, m.position.y, m.position.z + rz * s * wide + Math.cos(yaw) * along);
  }
  /** Lou drives into one of them: down, and up again. */
  private falls(c: Crew, dt: number): void {
    const car = this.g.driven();
    for (const h of c.hands) {
      const g = h.rig.group;
      if (!g.visible) continue;
      if (h.down <= 0) {
        if (!upon(car, g.position)) continue;
        h.down = DOWN_S;
        h.floor = g.position.y;
        this.g.toast(CRY[c.unit], 2800);
        this.g.ran();
      }
      h.down -= dt;
      const k = lying(h.down);
      g.rotation.x = (-Math.PI / 2) * k;
      g.position.y = h.floor + 0.14 * k;
    }
  }
  /** One step toward (x, z); true when there. */
  private walk(h: Hand, x: number, z: number, dt: number, pace: number, within = 0.25): boolean {
    if (h.down > 0) return false;
    const g = h.rig.group, dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz);
    if (d < within) return true;
    const step = Math.min(d, pace * dt);
    g.position.x += (dx / d) * step;
    g.position.z += (dz / d) * step;
    this.turn(h, dx, dz, dt);
    h.phase += dt * pace * 2.6;
    poseRig(h.rig, h.phase, Math.min(1.25, pace / 2.4));
    return false;
  }
  private turn(h: Hand, dx: number, dz: number, dt: number): void {
    const g = h.rig.group, want = Math.atan2(dx, dz);
    g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 7);
  }

  /** The hose from the pump to the one who holds it, and the nozzle in his hands. */
  private layHose(c: Crew, h: Hand): void {
    const m = c.body!.group, g = h.rig.group, yaw = m.rotation.y, side = this.side(c, this.b), s = Math.sign((side.x - m.position.x) * Math.cos(yaw) - (side.z - m.position.z) * Math.sin(yaw)) || 1;
    const pump = c.body!.pump.clone();
    pump.x *= s;
    pump.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(m.position);
    const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y), y = g.position.y, end = new THREE.Vector3(g.position.x + fx * 0.36 - fz * 0.12, y + 1.06, g.position.z + fz * 0.36 + fx * 0.12);
    const back = new THREE.Vector3(g.position.x - fx * 1.5, y + 0.05, g.position.z - fz * 1.5), d = Math.max(0.5, Math.hypot(back.x - pump.x, back.z - pump.z)), nx = -(back.z - pump.z) / d, nz = (back.x - pump.x) / d;
    const out = new THREE.Vector3(pump.x + Math.cos(yaw) * s * 0.6, m.position.y + 0.06, pump.z - Math.sin(yaw) * s * 0.6), pts = [pump, out];
    for (const [k, w] of [[0.33, 1], [0.66, -1]]) pts.push(new THREE.Vector3(out.x + (back.x - out.x) * k + nx * w * Math.min(1.4, d * 0.12), out.y + (back.y - out.y) * k, out.z + (back.z - out.z) * k + nz * w * Math.min(1.4, d * 0.12)));
    pts.push(back, new THREE.Vector3(g.position.x - fx * 0.35 - fz * 0.2, y + 0.75, g.position.z - fz * 0.35 + fx * 0.2), end);
    this.hose.geometry.dispose();
    this.hose.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35), 56, 0.036, 6);
    this.hose.visible = this.nozzle.visible = true;
    this.nozzle.position.copy(end);
    this.nozzle.rotation.set(-0.12, g.rotation.y, 0, 'YXZ');
  }

  private nearestFire(x: number, z: number): Fire | null {
    let best: Fire | null = null, d = SAME_M;
    for (const f of this.g.blaze.fires) {
      const q = Math.hypot(f.x - x, f.z - z);
      if (!f.out && f.wet < 1 && q < d) {
        d = q;
        best = f;
      }
    }
    return best;
  }

  /** The two on the hose; true when there is nothing left to put out. */
  private fight(c: Crew, dt: number): boolean {
    const [one, two] = c.hands, g = one.rig.group.position, f = this.nearestFire(g.x, g.z);
    if (!f) {
      for (const h of c.hands) idleRig(h.rig, this.clock, h.seed, dt);
      return c.t > 5;
    }
    c.t = Math.min(c.t, 1); // (there is a fire: they stay)
    if (one.down > 0) return false; // (nobody at the nozzle)
    const dx = g.x - f.x, dz = g.z - f.z, d = Math.hypot(dx, dz) || 1, off = REACH + f.r * 0.6;
    // up to the fire, or back from it
    const there = d > off - 1.6 && this.walk(one, f.x + (dx / d) * off, f.z + (dz / d) * off, dt, 3, d < off + 0.6 ? 9 : 0.3);
    if (!there && d < off - 1.6) this.walk(one, f.x + (dx / d) * off, f.z + (dz / d) * off, dt, 2.2);
    const yaw = one.rig.group.rotation.y;
    if (this.walk(two, g.x - Math.sin(yaw) * 1.25 + Math.cos(yaw) * 0.25, g.z - Math.cos(yaw) * 1.25 - Math.sin(yaw) * 0.25, dt, 3.2, 0.35)) this.turn(two, f.x - g.x, f.z - g.z, dt);
    if (this.clock > this.hoseAt) {
      this.hoseAt = this.clock + (there ? 0.5 : 0.12);
      this.layHose(c, one);
    }
    if (!there) return false;
    this.turn(one, f.x - g.x, f.z - g.z, dt);
    for (const h of c.hands) {
      if (h.down > 0) continue;
      poseRig(h.rig, 0, 0);
      h.rig.rightArm.rotation.set(-0.95, 0, 0.18);
      h.rig.leftArm.rotation.set(-1.2, 0, -0.3);
      h.rig.rightFore.rotation.x = h.rig.leftFore.rotation.x = -0.55;
      h.rig.leftLeg.rotation.x = -0.34;
      h.rig.rightLeg.rotation.x = 0.3;
      h.rig.spine.rotation.x = 0.12 + Math.sin(this.clock * 9 + h.seed) * 0.012;
    }
    this.a.set(0, 0, 0.24).applyEuler(this.nozzle.rotation).add(this.nozzle.position);
    this.g.blaze.spray(this.a, this.b.set(f.x + Math.sin(this.clock * 1.7) * f.r * 0.35, f.y + 0.1, f.z + Math.cos(this.clock * 1.3) * f.r * 0.35), dt);
    f.wet = Math.min(1, f.wet + dt / (3.5 + f.r * 2.1));
    return false;
  }

  /** The medic goes to whoever is down there: Lou, if he is still about. */
  private treat(c: Crew, dt: number): boolean {
    const h = c.hands[0], j = c.job!, lou = this.g.lou, his = j.what === 'hurt' && Math.hypot(lou.x - j.x, lou.z - j.z) < 45, x = his ? lou.x : j.x, z = his ? lou.z : j.z, p = h.rig.group.position;
    if (!this.walk(h, x, z, dt, 2.9, his ? 1.1 : 3.4)) {
      c.t = Math.min(c.t, 0.1);
      return false;
    }
    this.turn(h, x - p.x, z - p.z, dt);
    if (his) {
      // down on one knee
      h.rig.leftLeg.rotation.x = -1.35;
      h.rig.leftShin.rotation.x = 1.4;
      h.rig.rightLeg.rotation.x = 0.1;
      h.rig.rightShin.rotation.x = 1.5;
      h.rig.spine.rotation.x = 0.5;
      h.rig.leftArm.rotation.x = -0.9 + Math.sin(this.clock * 5) * 0.15;
      h.rig.hips.position.y += (0.55 - h.rig.hips.position.y) * Math.min(1, dt * 6);
    } else idleRig(h.rig, this.clock, h.seed, dt);
    if (c.t < 5) return false;
    if (his) this.g.toast(this.g.treated(), 4200);
    h.rig.hips.position.y = 0.95;
    return true;
  }

  /** The officer stands by the wreck and waves the cars on. */
  private direct(c: Crew, dt: number): boolean {
    const h = c.hands[0], j = c.job!, m = c.body!.group.position, d = Math.hypot(m.x - j.x, m.z - j.z) || 1;
    if (!this.walk(h, j.x + ((m.x - j.x) / d) * Math.min(d, 5), j.z + ((m.z - j.z) / d) * Math.min(d, 5), dt, 2.1, 0.4)) return false;
    this.turn(h, m.x - j.x, m.z - j.z, dt);
    idleRig(h.rig, this.clock, h.seed, dt);
    h.rig.rightArm.rotation.x = -1.5 + Math.sin(this.clock * 4) * 0.5;
    h.rig.leftArm.rotation.x = -1.35;
    return c.t > 14 && !j.on.includes('engine') && !j.wants.length;
  }

  update(dt: number, tone = 0): void {
    this.tone = tone;
    this.clock += dt;
    this.loud = 0;
    if (this.jobs.length) this.build();
    for (const c of this.crews) {
      this.step(c, dt);
      this.falls(c, dt);
    }
    for (let i = this.jobs.length - 1; i >= 0; i--) {
      const j = this.jobs[i];
      j.t += dt;
      if (!j.on.length && (!j.wants.length || j.t > 120)) this.jobs.splice(i, 1);
      else if (!this.g.blaze.fires.some((f) => Math.hypot(f.x - j.x, f.z - j.z) < SAME_M) && j.wants.includes('engine')) j.wants.splice(j.wants.indexOf('engine'), 1); // it burnt out before they left
    }
  }

  private step(c: Crew, dt: number): void {
    c.t += dt;
    if (c.phase === 'off') {
      if ((c.retry -= dt) > 0) return;
      const job = this.jobs.find((j) => j.wants.includes(c.unit) && j.t > LEAVES_IN[c.unit]);
      if (job && c.hands.length && this.bodyOf(c, job).group.userData.warm) this.send(c, job);
      return;
    }
    const tc = c.tc!, m = c.body!.group, desk = c.desk!;
    const busy = c.phase !== 'gone' && !tc.burnt, on = busy && this.clock % 0.44 < 0.22;
    c.body!.red.color.setHex(on ? 0xff3428 : 0x4a0a0a);
    c.body!.blue.color.setHex(busy && !on ? 0x4a7cff : 0x0a1448);
    c.flash!.visible = busy;
    const pool = c.flash!.material as THREE.MeshBasicMaterial;
    pool.color.setHex(on ? 0xff2a1e : 0x2a56ff);
    pool.opacity = 0.05 + 0.27 * (1 - this.tone);
    if (c.phase === 'taken') {
      if (c.t > 14) for (const h of c.hands) h.rig.group.visible = false;
      else for (const h of c.hands) if (h.rig.group.visible) idleRig(h.rig, this.clock, h.seed, dt);
      return;
    }
    if (tc.hijacked || tc.parked) {
      // Lou has it, or something ran into it so hard that it stays where it is
      desk.taken(c.slot);
      this.leaveJob(c);
      if (c.unit === 'engine') this.hose.visible = this.nozzle.visible = false;
      c.phase = 'taken';
      c.t = 0;
      return;
    }
    if (trafficCalls.hire !== desk || !desk.on(c.slot)) {
      const again = c.phase === 'coming' ? c.job : null; // the roads went and came back: it is sent once more
      this.offRoad(c);
      if (c.unit === 'engine') this.hose.visible = this.nozzle.visible = false;
      if (again) again.wants.push(c.unit);
      c.retry = 2;
      return;
    }
    tc.speed = desk.speed(c.slot);
    for (const w of c.body!.wheels) w.rotation.x += (tc.speed * dt) / 0.5;
    tc.axis = Math.abs(Math.cos(m.rotation.y)) > 0.7 ? 'z' : 'x';
    tc.dir = (tc.axis === 'z' ? Math.cos(m.rotation.y) : Math.sin(m.rotation.y)) > 0 ? 1 : -1;
    tc.laneX = tc.axis === 'z' ? m.position.x : m.position.z;
    if (c.phase === 'coming') {
      const far = m.position.distanceTo(this.g.lou);
      this.loud = Math.max(this.loud, Math.max(0, 1 - far / 330) ** 2);
      if (desk.there(c.slot)) {
        c.phase = 'work';
        c.t = 0;
        this.hands(c);
      } else if (c.t > 170) this.pack(c);
      return;
    }
    if (c.phase === 'work') {
      const done = c.unit === 'engine' ? this.fight(c, dt) : c.unit === 'ambulance' ? this.treat(c, dt) : this.direct(c, dt);
      if (done || c.t > 60) {
        c.phase = 'packing';
        c.t = 0;
        if (c.unit === 'engine') this.hose.visible = this.nozzle.visible = false;
      }
      return;
    }
    if (c.phase === 'packing') {
      const p = this.side(c, this.a);
      let left = 0;
      for (const h of c.hands) if (h.rig.group.visible && !(this.walk(h, p.x, p.z, dt, 2.6, 0.8) && ((h.rig.group.visible = false), true))) left++;
      if (!left || c.t > 14) this.pack(c);
    }
  }
  private pack(c: Crew): void {
    for (const h of c.hands) h.rig.group.visible = false;
    c.desk!.letGo(c.slot);
    c.desk!.rush(c.slot, 1);
    this.leaveJob(c);
    c.phase = 'gone';
  }
}
