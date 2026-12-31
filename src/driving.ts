import * as THREE from 'three';
import type { PlatformBox } from './world/builder';
import { repairCar } from './carDamage';
import { openSpot } from './catPhysics';
import { CAR_HALF_WIDTH, type Hit, type Obb, obbHit } from './world/carBody';
import { type FarCar, farCars, nearestFarCar, openSeat, releaseFarCar, stealReach } from './world/carPool';
import { wadeCar } from './world/garageFlood';
import { rigs, type TrailerRig } from './world/rig';
import { type DeuceState, STRIP, TrafficCar } from './world/strip';
import { raisedRoads } from './world/raisedRoads';
import { playerGround } from './world/standOn';
import { dragged, DriveGovernor, lookAhead, type RoadAheadSource } from './driveGovernor';
import { Drivetrain, massOf, specOf, type VehicleSpec } from './driveModel';
import { isRealMap } from './realMap/places.ts';
import type { WaterGuard } from './realMap/water.ts';
import { type Craft, CAR_FLY, clearOf, newCraft, stepCraft } from './realMap/flyModel.ts';
import { sky } from './realMap/airSpace.ts';

export interface DriveInput {
  throttle: number; // -1..1
  steer: number; // -1..1 (positive = left)
  handbrake: boolean;
  /** -1..1: up and down, for the one car that flies (`spec.hover`). */
  lift?: number;
}
export interface Drove {
  crashed: boolean;
  impact: number;
  nearMiss: number;
  /** It came down on its wheels this step, that hard (m/s). */
  landed?: number;
  /** It flew into something so hard that nothing is left of it. */
  wrecked?: boolean;
}

/** Another car he ran into in this step: one of the full cars or an instanced one, the way from it to his (nx, nz), the closing speed (m/s), and the push it got: `j` times `w`. */
export interface Knock {
  car?: TrafficCar;
  far?: FarCar;
  nx: number;
  nz: number;
  rel: number;
  j: number;
  w: number;
}
/** From this closing speed on it counts, m/s. */
const KNOCK = 4.5;

/** Back in service: in the shop first. */
function asNew(c: TrafficCar): void {
  if (!c.dmg && !c.burnt) return;
  repairCar(c.mesh);
  c.dmg = 0;
  c.burnt = false;
}

const HANDS_OFF = { ahead: 0, turn: 0, lift: 0 };
/** How high over a lake a flying car stays, m: it cannot land there. */
const OVER_WATER = 0.7;

/** How far up a car climbs in one step (ramps are sampled per metre; kerbs and planters stay walls). */
const STEP_UP = 0.85;
/** What the walls of a raised road answer into. */
const shove = { x: 0, z: 0 };
/** Ramp slabs: the nose meets the next step before the wheels do, so a ramp only blocks when it's clearly a wall. */
const RAMP_UP = 1.75;
/** `?map=real` (src/realMap/): none of the old map's edges apply, and a car stays where it is left. */
const REAL = typeof location !== 'undefined' && isRealMap(location.search);
/** The drivable world: the Strip's ground plus the west bay out to Valley View (Dean Martin Dr, I-15, the bridges). */
const DRIVE_WEST = -307;
/** ...and east through the Sphere district's bay (Sands Ave, Manhattan St); walls close the rest of the edge. */
const DRIVE_EAST = 341;

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Arcade GTA-style driving for a hijacked traffic car (the physics is in driveModel.ts; the crashes are here). */
export class PlayerDriving {
  car: TrafficCar | null = null;
  /** The drivetrain: velocity, slip, springs, engine. */
  readonly d = new Drivetrain();
  spec: VehicleSpec = specOf({ halfLen: 2.5 });
  /** Ditched cars: how long ago, and the speed they are still rolling at (they brake to a stop where they are). */
  private readonly abandoned: Array<{ car: TrafficCar; t: number; roll: number; dx?: number; dz?: number; spin?: number; craft?: Craft }> = [];
  /** Who he hit in this step (src/crashes.ts deals with them). */
  readonly knocks: Knock[] = [];
  /** The Roadster off the ground: how it flies (realMap/flyModel.ts). null on its wheels. */
  craft: Craft | null = null;
  private readonly fwd = new THREE.Vector3();
  private readonly hit: Hit = { nx: 0, nz: 0, depth: 0 };
  private readonly boxA: Obb = { x: 0, z: 0, yaw: 0, hl: 2, hw: CAR_HALF_WIDTH };
  private readonly boxB: Obb = { x: 0, z: 0, yaw: 0, hl: 2, hw: CAR_HALF_WIDTH };
  /** The trailer of the rig Lou is driving. */
  private readonly boxT: Obb = { x: 0, z: 0, yaw: 0, hl: 7, hw: 1.3 };
  private readonly steerIn: DriveInput = { throttle: 0, steer: 0, handbrake: false };
  /** The loader's answer to "how much road is built ahead". null (the compressed map, and the real one until streaming lands) leaves the governor off. */
  roadSource: RoadAheadSource | null = null;
  /** `?map=real`: the water, which stops a car the way a wall does (src/realMap/water.ts). */
  water: Pick<WaterGuard, 'push'> | null = null;
  /** "The road ahead is the limit" (driveGovernor.ts): what the status line and the toast read. */
  readonly governor = new DriveGovernor();
  private readonly govIn: DriveInput = { throttle: 0, steer: 0, handbrake: false };
  /** Closing speed of the hardest hit this step (m/s), for the crash sound and the camera shake. */
  impact = 0;
  readonly velocity = new THREE.Vector3();
  /** Vertical speed (falling off a ledge); the car otherwise rides the ground, ramps and bridge decks. */
  private vy = 0;
  /** The tilt of the ground under the car (the springs' pitch and roll ride on top of it). */
  private slopePitch = 0;
  private clock = 0;
  /** When each car last made Lou's heart skip, so a pass counts once. */
  private readonly nearAt = new WeakMap<object, number>();

  /** Speed along the nose (negative in reverse). */
  get speed(): number {
    return this.d.forward;
  }
  set speed(v: number) {
    this.d.vx = Math.sin(this.d.heading) * v;
    this.d.vz = Math.cos(this.d.heading) * v;
    this.d.forward = v;
    this.d.lateral = 0;
  }
  get heading(): number {
    return this.d.heading;
  }
  set heading(v: number) {
    this.d.heading = v;
  }

  /** Highest drivable surface under (x, z) that the car can climb onto from height y. */
  private groundAt(x: number, z: number, y: number, colliders: readonly PlatformBox[]): number {
    const bare = playerGround(x, z, y + STEP_UP); // the real ground under `?terrain=`, the airport tunnel's floor, a bridge, flat 0 otherwise
    let g = bare ? bare(x, z) : 0;
    for (const b of colliders) {
      if (b.isWall || b.topY > y + (b.ramp ? RAMP_UP : STEP_UP) || b.topY <= g) continue;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      g = b.topY;
    }
    return g;
  }

  get active(): boolean {
    return !!this.car;
  }

  /**
   * Nearest car the cat can jack, the one rule for every car in the world: any car within reach, moving or
   * not, full model or far instance (a moving driver brakes as Lou jumps in). The reach is long enough to grab
   * one from the kerb, not only from the road. A far car comes back as is; `promoteFarCar` makes it a full one.
   */
  nearestCar(cars: TrafficCar[], pos: THREE.Vector3): TrafficCar | FarCar | null {
    let best: TrafficCar | null = null;
    let bestD = Infinity;
    for (const c of cars) {
      if (c.hijacked || c.away || c.burnt) continue;
      const d = c.mesh.position.distanceTo(pos);
      if (d < stealReach(c.halfLen) && d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return nearestFarCar(pos, bestD) ?? best;
  }

  enter(car: TrafficCar): void {
    this.car = car;
    car.hijacked = true;
    car.parked = false;
    car.homeLane ??= car.laneX; // traffic judges a hijacked or ditched car by where it is, so it queues behind it
    this.spec = specOf(car);
    if (this.spec.hover) sky.want = true;
    this.d.reset(car.mesh.rotation.y, car.speed * 0.5);
    this.governor.reset();
    this.slopePitch = 0;
    const i = this.abandoned.findIndex((a) => a.car === car);
    this.craft = (i >= 0 && this.abandoned[i].craft) || null; // (it was still on its way down)
    if (i >= 0) this.abandoned.splice(i, 1);
  }

  /** Leave the car where it is; returns where the cat hops out: the driver's side, or with a wall there the other side, behind it or before it. */
  exit(out: THREE.Vector3, colliders: readonly PlatformBox[] = []): THREE.Vector3 {
    const car = this.car!;
    car.hijacked = false;
    car.parked = true;
    car.speed = 0;
    const up = this.craft ?? undefined;
    this.abandoned.push({ car, t: 0, roll: up ? 0 : THREE.MathUtils.clamp(this.speed, 0, 16), craft: up });
    this.craft = null;
    if (up || (this.spec.hover && car.mesh.position.y > 3)) sky.space?.aloft();
    const side = new THREE.Vector3(Math.cos(this.d.heading), 0, -Math.sin(this.d.heading));
    const ahead = new THREE.Vector3(Math.sin(this.d.heading), 0, Math.cos(this.d.heading));
    const wide = Math.max(1.8, (car.halfWidth ?? 0.95) + 0.95);
    const at = car.mesh.position;
    const spot = (way: THREE.Vector3, m: number): THREE.Vector3 => at.clone().addScaledVector(way, m);
    out.copy(openSpot(at, [spot(side, wide), spot(side, -wide), spot(ahead, -car.halfLen - 0.9), spot(ahead, car.halfLen + 0.9)], colliders, raisedRoads));
    out.y = car.mesh.position.y + 0.3;
    if (!up) car.mesh.rotation.x = car.mesh.rotation.z = 0;
    this.vy = 0;
    this.car = null;
    this.speed = 0;
    return out;
  }

  /** Somebody else has the car he just left: it is not for this class to put back in the street. */
  forget(car: TrafficCar): void {
    const i = this.abandoned.findIndex((a) => a.car === car);
    if (i >= 0) this.abandoned.splice(i, 1);
  }

  /** Seat position + yaw for the cat while driving. */
  seat(out: THREE.Vector3): THREE.Vector3 {
    const car = this.car!;
    const local = (openSeat(car) ?? car.seatAt ?? new THREE.Vector3(0.42, 0.62, 0.25)).clone();
    if (this.craft) return out.copy(car.mesh.position).add(local.applyQuaternion(car.mesh.quaternion)); // (it tips as it flies, and he sits in it)
    if (this.spec.rollMax) local.applyAxisAngle(Z_AXIS, this.d.roll); // a bike leans into the turn and takes its rider with it
    local.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.d.heading);
    return out.copy(car.mesh.position).add(local);
  }

  /**
   * Drive one step. Returns impacts so the game can score them / raise the wanted level, and the closing speed of
   * a car that just went by with a hand's width to spare (0 when nothing did).
   */
  private tank: { car: TrafficCar; left: number; spec: VehicleSpec; quick: VehicleSpec } | null = null;
  /** Seconds the tank of premium in this car still lasts. */
  get premium(): number {
    return this.tank && this.tank.car === this.car ? this.tank.left : 0;
  }
  /** A tank of premium: the car he drives pulls harder and tops out higher for so long. */
  fill(seconds: number): void {
    const [car, spec] = [this.car, this.spec];
    if (car) this.tank = { car, left: seconds, spec, quick: { ...spec, vmax: spec.vmax * 1.08, acc: spec.acc * 1.18 } };
  }
  private onPremium(dt: number): VehicleSpec {
    const t = this.tank;
    if (!t || t.car !== this.car || t.spec !== this.spec) return this.spec;
    if ((t.left -= dt) > 0) return t.quick;
    this.tank = null;
    return this.spec;
  }

  update(dt: number, input: DriveInput, colliders: readonly PlatformBox[], others: TrafficCar[], buses: DeuceState[] = []): Drove {
    this.knocks.length = 0;
    if (this.spec.hover && sky.space && (this.craft || (input.lift ?? 0) > 0)) return this.fly(dt, input, others, buses);
    const car = this.car!;
    const d = this.d;
    const spec = this.onPremium(dt);
    this.clock += dt;
    const rig = car.rig?.ready ? car.rig : undefined; // a trailer that has just been put somewhere (ready = false) catches up first
    const hwCar = car.halfWidth ?? CAR_HALF_WIDTH;
    if (rig) {
      // the trailer won't fold past its limit: the wheel loses its bite as the angle grows, when turning would fold it further
      const th = wrapAngle(rig.psi - d.heading);
      const folds = input.steer * th < 0;
      const f = folds ? THREE.MathUtils.clamp(1 - (Math.abs(th) - rig.max * 0.5) / (rig.max * 0.5), 0.1, 1) : 1;
      this.steerIn.throttle = input.throttle;
      this.steerIn.steer = input.steer * f;
      this.steerIn.handbrake = input.handbrake;
      input = this.steerIn;
    }
    // The road ahead is the limit: with a loader attached, throttle fades out at the speed that still lets the road be built (and the car stopped) in time.
    const src = this.roadSource;
    const build = src ? src.buildSeconds() : 0;
    const gov = src ? this.governor.update(dt, { throttle: input.throttle, speed: d.forward, vmax: spec.vmax, roadAhead: src.residentAhead(car.mesh.position.x, car.mesh.position.z, d.heading, lookAhead(spec.vmax, build)), buildSeconds: build }) : null;
    if (gov) {
      this.govIn.throttle = gov.throttle;
      this.govIn.steer = input.steer;
      this.govIn.handbrake = input.handbrake;
      input = this.govIn;
    }
    d.step(spec, input, dt);
    if (gov && gov.drag > 0) {
      const nf = dragged(d.forward, gov.cap, gov.drag, dt);
      if (nf !== d.forward) {
        const k = nf / d.forward;
        d.vx *= k;
        d.vz *= k;
        d.forward = nf;
      }
    }
    const wade =wadeCar(car.mesh.position, 1, dt); // a flooded garage drags on the car (1 on dry ground)
    if (wade < 1) {
      d.vx *= wade;
      d.vz *= wade;
    }
    if (rig) {
      // pinned against the trailer: the cab can't turn any further and plows, scrubbing speed
      const th = wrapAngle(rig.psi - d.heading);
      if (Math.abs(th) > rig.max) {
        d.heading = rig.psi - Math.sign(th) * rig.max;
        d.yawRate *= 0.5;
        d.spin *= 0.5;
        const k = 1 - Math.min(0.5, 1.5 * dt);
        d.vx *= k;
        d.vz *= k;
      }
    }
    this.fwd.set(Math.sin(d.heading), 0, Math.cos(d.heading));
    this.velocity.set(d.vx, 0, d.vz);
    const p = car.mesh.position;
    p.addScaledVector(this.velocity, dt);
    car.speed = Math.abs(d.forward);
    this.impact = 0;

    // Buildings, walls, poles: circle vs box push-out. Anything the car can climb (a ramp step, a low
    // deck edge) or that's overhead (a bridge deck it passes under) doesn't block it. A wall takes the speed
    // that went into it and bounces a little of it back; a hit at one end of the car turns the car.
    let crashed = false;
    const r = Math.max(1.15, hwCar - 0.05);
    const inertia = (car.halfLen * car.halfLen + hwCar * hwCar) / 3;
    const probes = car.halfLen > 4 ? [car.halfLen * 0.72, 0, -car.halfLen * 0.72] : [car.halfLen * 0.55, -car.halfLen * 0.55];
    for (const centerOff of probes) {
      const cx = p.x + this.fwd.x * centerOff;
      const cz = p.z + this.fwd.z * centerOff;
      for (const b of colliders) {
        if (b.minY > p.y + 1.4) continue;
        if (b.isWall ? b.topY < p.y + 0.6 : b.topY <= p.y + (b.ramp ? RAMP_UP : STEP_UP)) continue;
        const nx = THREE.MathUtils.clamp(cx, b.minX, b.maxX);
        const nz = THREE.MathUtils.clamp(cz, b.minZ, b.maxZ);
        const dx = cx - nx;
        const dz = cz - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          const dd = Math.sqrt(d2) || 0.001;
          const push = r - dd;
          const wx = dx / dd;
          const wz = dz / dd;
          p.x += wx * push;
          p.z += wz * push;
          if (this.hitWall(wx, wz, centerOff, inertia)) crashed = true;
        }
      }
      // so do the guard walls, sides and piers of the roads that leave the ground
      const at = p.y + 0.6;
      if (raisedRoads.push(p.x + this.fwd.x * centerOff, p.z + this.fwd.z * centerOff, at, p.y + 1.4, r, shove)) {
        const len = Math.hypot(shove.x, shove.z);
        p.x += shove.x;
        p.z += shove.z;
        if (len > 1e-6 && this.hitWall(shove.x / len, shove.z / len, centerOff, inertia)) crashed = true;
      }
      // the water's edge stops a car like a wall (`?map=real`)
      const out = this.water?.push(p.x + this.fwd.x * centerOff, p.y, p.z + this.fwd.z * centerOff, hwCar);
      if (out) {
        const len = Math.hypot(out[0], out[1]);
        p.x += out[0];
        p.z += out[1];
        if (len > 1e-6 && this.hitWall(out[0] / len, out[1] / len, centerOff, inertia)) crashed = true;
      }
    }
    // Other cars are solid: oriented boxes, with the push shared by weight and the speed traded in the hit. A rig has two
    // bodies: the tractor (this box) and its trailer, each of which can be hit and each of which hits.
    const boxA = this.boxA;
    boxA.x = p.x;
    boxA.z = p.z;
    boxA.yaw = d.heading;
    boxA.hl = car.halfLen - 0.3;
    boxA.hw = hwCar;
    let nearMiss = this.collideBodies(car, p, boxA, car.halfLen, inertia, others, buses);
    if (rig) {
      this.trailerWalls(p, rig, colliders);
      const tb = this.boxT;
      const tcx = p.x - Math.sin(d.heading) * rig.kp + Math.sin(rig.psi) * rig.mid;
      const tcz = p.z - Math.cos(d.heading) * rig.kp + Math.cos(rig.psi) * rig.mid;
      tb.x = tcx;
      tb.z = tcz;
      tb.yaw = rig.psi;
      tb.hl = rig.hl;
      tb.hw = rig.hw;
      nearMiss = Math.max(nearMiss, this.collideBodies(car, p, tb, rig.hl, 1e6, others, buses));
    }
    if (this.impact > 5) crashed = true;
    // Keep inside the map
    if (!REAL) {
      p.x = THREE.MathUtils.clamp(p.x, DRIVE_WEST, DRIVE_EAST);
      p.z = THREE.MathUtils.clamp(p.z, STRIP.north + 4, STRIP.south - 4);
    }
    this.velocity.set(d.vx, 0, d.vz);

    // Ride the ground: climb ramps and decks, fall off edges, and pitch the body to the slope.
    const g = this.groundAt(p.x, p.z, p.y, colliders);
    if (g >= p.y - 0.05) {
      p.y = g;
      this.vy = 0;
    } else {
      this.vy -= 18 * dt;
      p.y = Math.max(g, p.y + this.vy * dt);
      if (p.y === g) {
        if (this.vy < -4) d.jolt(0, 0, 0, -this.vy * 0.12); // landing: the springs bounce
        this.vy = 0;
      }
    }
    this.fwd.set(Math.sin(d.heading), 0, Math.cos(d.heading));
    const reach = car.halfLen * 0.7;
    const gF = this.groundAt(p.x + this.fwd.x * reach, p.z + this.fwd.z * reach, p.y, colliders);
    const gB = this.groundAt(p.x - this.fwd.x * reach, p.z - this.fwd.z * reach, p.y, colliders);
    const slope = p.y - g > 0.3 ? this.slopePitch : -Math.atan2(gF - gB, reach * 2);
    this.slopePitch = THREE.MathUtils.lerp(this.slopePitch, slope, Math.min(1, dt * 10));
    car.mesh.rotation.order = 'YXZ';
    car.mesh.rotation.set(this.slopePitch + d.pitch, d.heading, d.roll);
    return { crashed, impact: this.impact, nearMiss };
  }

  /** One step off the ground: the thrusters hold it, and it meets roofs, walls and whatever else drives about. It is a car again once its wheels are on something. */
  private fly(dt: number, input: DriveInput, others: TrafficCar[], buses: DeuceState[]): Drove {
    const [car, d, space] = [this.car!, this.d, sky.space!];
    const p = car.mesh.position;
    this.clock += dt;
    this.impact = 0;
    const c = (this.craft ??= this.liftOff(p));
    const r = stepCraft(c, { ahead: input.throttle, turn: input.steer, lift: input.lift ?? 0 }, dt, space.near(c, true), space.floor);
    if (c.y < OVER_WATER && this.water?.push(c.x, 0.1, c.z, 0.5)) {
      c.y = OVER_WATER;
      c.vy = Math.max(0, c.vy);
      c.ground = false;
      r.landed = 0;
    }
    p.set(c.x, c.y, c.z);
    d.heading = c.yaw;
    [d.vx, d.vz, d.forward, d.lateral, d.yawRate] = [c.vx, c.vz, c.speed, c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw), c.spin];
    [d.spin, d.slip, d.skid, d.pitch, d.roll, d.wheelAngle, d.brakeAmt, d.handOn] = [0, 0, 0, 0, 0, 0, input.throttle < 0 && c.speed > 1 ? 1 : 0, false];
    d.rpm = Math.min(1, Math.abs(c.speed) / CAR_FLY.top);
    d.load = Math.max(Math.abs(input.throttle), Math.abs(input.lift ?? 0));
    car.speed = Math.abs(c.speed);
    // the cars and buses it comes down among
    this.fwd.set(Math.sin(c.yaw), 0, Math.cos(c.yaw));
    Object.assign(this.boxA, { x: p.x, z: p.z, yaw: c.yaw, hl: car.halfLen - 0.3, hw: car.halfWidth ?? CAR_HALF_WIDTH });
    const nearMiss = this.collideBodies(car, p, this.boxA, car.halfLen, (car.halfLen * car.halfLen + 1) / 3, others, buses);
    [c.x, c.z, c.vx, c.vz] = [p.x, p.z, d.vx, d.vz];
    this.impact = Math.max(this.impact, r.impact);
    this.velocity.set(d.vx, 0, d.vz);
    car.mesh.rotation.order = 'YXZ';
    car.mesh.rotation.set(c.pitch, c.yaw, c.roll);
    if (c.ground && !r.crashed) {
      // down: on its wheels again, at the speed it had
      this.craft = null;
      this.vy = 0;
      this.slopePitch = 0;
      d.jolt(0, 0, 0, Math.min(0.4, r.landed * 0.08));
      if (p.y > 3) space.aloft();
    }
    return { crashed: this.impact > 5, impact: this.impact, nearMiss, landed: r.landed, wrecked: r.crashed };
  }

  private liftOff(p: THREE.Vector3): Craft {
    const c = newCraft('car', p.x, p.y, p.z, this.d.heading);
    [c.vx, c.vz, c.vy, c.speed, c.spin, c.pitch, c.roll] = [this.d.vx, this.d.vz, 2.5, this.d.forward, this.d.yawRate, this.slopePitch + this.d.pitch, this.d.roll];
    c.power = 1;
    c.ground = false;
    clearOf(c, sky.space!.near(c, true));
    return c;
  }

  /** Nothing is left of the car he was in: it is out of the world, and he is not in it. */
  scrap(): TrafficCar {
    const car = this.car!;
    car.hijacked = false;
    this.car = null;
    this.craft = null;
    this.vy = 0;
    this.speed = 0;
    if (car.far) releaseFarCar(car);
    return car;
  }

  /** He jumped out of it in the air: it comes down by itself, to the shore when it is over a lake, and stands there on its wheels. */
  private autopilot(a: { car: TrafficCar; craft?: Craft }, dt: number): void {
    const c = a.craft!;
    if (!sky.space) return void (a.craft = undefined);
    stepCraft(c, HANDS_OFF, dt, sky.space.near(c, false), sky.space.floor, false);
    const out = c.y < OVER_WATER ? this.water?.push(c.x, 0.1, c.z, 2) : null;
    if (out) {
      const [len, way] = [Math.hypot(out[0], out[1]) || 1, Math.min(6 * dt, Math.hypot(out[0], out[1]))];
      c.x += (out[0] / len) * way;
      c.z += (out[1] / len) * way;
      c.y = OVER_WATER;
      c.vy = 0;
      c.ground = false;
    }
    a.car.mesh.position.set(c.x, c.y, c.z);
    a.car.mesh.rotation.set(c.pitch, c.yaw, c.roll);
    if (!c.ground) return;
    a.car.mesh.rotation.set(0, c.yaw, 0);
    a.craft = undefined;
  }

  /** A wall (or the water's edge) facing (wx, wz) takes the speed that went into it; a hit at one end of the car turns it. True for a crash. */
  private hitWall(wx: number, wz: number, centerOff: number, inertia: number): boolean {
    const d = this.d;
    const vn = d.vx * wx + d.vz * wz;
    if (vn >= 0) return false;
    const j = -1.22 * vn;
    // the scrape along the wall costs a little more speed
    const tx = -wz;
    const tz = wx;
    const vt = d.vx * tx + d.vz * tz;
    const torque = (centerOff * this.fwd.z) * (wx * j) - (centerOff * this.fwd.x) * (wz * j);
    d.jolt(wx * j - tx * vt * 0.1, wz * j - tz * vt * 0.1, THREE.MathUtils.clamp((torque / inertia) * 0.5, -2.2, 2.2), Math.min(0.6, -vn * 0.03));
    this.impact = Math.max(this.impact, -vn);
    return -vn > 6;
  }

  /**
   * Other cars, buses and far cars against one body of Lou's vehicle: the car or tractor, or its trailer (`a` is that body's
   * box and `hl` its half length). They are solid; the push is shared by weight and the speed is traded in the hit.
   * Returns the closing speed of the fastest near miss (0 when none went by).
   */
  private collideBodies(car: TrafficCar, p: THREE.Vector3, a: Obb, hl: number, inertia: number, others: TrafficCar[], buses: DeuceState[]): number {
    const d = this.d;
    const spec = this.spec;
    let nearMiss = 0;
    for (const o of others) {
      if (o === car || o.away || Math.abs(o.mesh.position.y - p.y) > 2) continue;
      const op = o.mesh.position;
      if ((op.x - a.x) ** 2 + (op.z - a.z) ** 2 > (hl + o.halfLen + 6) ** 2) continue;
      const bb = this.boxB;
      bb.x = op.x;
      bb.z = op.z;
      bb.yaw = o.mesh.rotation.y;
      bb.hl = o.halfLen - 0.3;
      bb.hw = o.halfWidth ?? CAR_HALF_WIDTH;
      // a car on a rideshare job can't be shoved; a parked one barely moves, unless something hits it hard
      const hardHit = o.parked && Math.hypot(d.vx, d.vz) > 6;
      const kin = o.hijacked || o.baked ? 0 : o.parked ? (hardHit ? 1 : 0.25) : 1;
      const w = kin * THREE.MathUtils.clamp(spec.mass / massOf(o), 0.12, 6);
      const ovx = Math.sin(bb.yaw) * o.speed * (o.parked ? 0 : 1);
      const ovz = Math.cos(bb.yaw) * o.speed * (o.parked ? 0 : 1);
      const j = this.contact(p, a, bb, w, ovx, ovz, inertia);
      if (j === null) {
        // not touching: a car that went by close and fast is a near miss, once
        const rel = Math.hypot(d.vx - ovx, d.vz - ovz);
        if (rel > 13 && Math.hypot(d.vx, d.vz) > 12 && (this.nearAt.get(o) ?? -9) < this.clock - 2.5 && (ovx - d.vx) * (op.x - a.x) + (ovz - d.vz) * (op.z - a.z) < 0) {
          const hwA = a.hw;
          const hwB = bb.hw;
          a.hw = hwA + 0.8;
          bb.hw = hwB + 0.8;
          const near = obbHit(a, bb, this.hit);
          a.hw = hwA;
          bb.hw = hwB;
          if (near) {
            this.nearAt.set(o, this.clock);
            nearMiss = Math.max(nearMiss, rel);
          }
        }
        continue;
      }
      const hh = this.hit;
      this.note(j, w, o);
      const share = w / (1 + w);
      op.x -= hh.nx * (hh.depth + 0.01) * share;
      op.z -= hh.nz * (hh.depth + 0.01) * share;
      if (hardHit && w > 0 && j > 2) this.shove(o, -hh.nx, -hh.nz, Math.min(28, j * w));
      if (w > 0 && !o.parked) {
        o.bumped = true;
        // the speed it gains along its own heading; the sideways part carries it out of its lane for a moment
        const dvx = -hh.nx * j * w;
        const dvz = -hh.nz * j * w;
        o.speed = THREE.MathUtils.clamp(o.speed + dvx * Math.sin(bb.yaw) + dvz * Math.cos(bb.yaw), -30, 40);
        o.shoveT = 0.6; // it coasts for a moment instead of braking against the push
        o.latV = THREE.MathUtils.clamp((o.latV ?? 0) + (o.axis === 'z' ? dvx : dvz), -9, 9);
      }
    }
    // somebody else's trailer standing there is a wall that doesn't give
    for (const other of rigs) {
      if (other === car || other.away || !other.rig) continue;
      const r2 = other.rig;
      const bb = this.boxB;
      bb.x = r2.kx + Math.sin(r2.psi) * r2.mid;
      bb.z = r2.kz + Math.cos(r2.psi) * r2.mid;
      if ((bb.x - a.x) ** 2 + (bb.z - a.z) ** 2 > (hl + r2.hl + 2) ** 2) continue;
      bb.yaw = r2.psi;
      bb.hl = r2.hl;
      bb.hw = r2.hw;
      this.contact(p, a, bb, 0, 0, 0, inertia);
    }
    for (const bus of buses) {
      if (bus.driven) continue; // a Deuce Lou drives or left parked is a car-system entry (deuceDrive.ts) and was handled with the others
      const bp = bus.mesh.position;
      if (Math.abs(bp.y - p.y) > 2 || (bp.x - a.x) ** 2 + (bp.z - a.z) ** 2 > (hl + bus.halfLen) ** 2) continue;
      const bb = this.boxB;
      bb.x = bp.x;
      bb.z = bp.z;
      bb.yaw = bus.mesh.rotation.y;
      bb.hl = bus.halfLen;
      bb.hw = 1.3;
      this.contact(p, a, bb, 0, 0, 0, inertia); // a bus doesn't give
      bb.hw = CAR_HALF_WIDTH;
    }
    for (const f of farCars) {
      if (f.taken || f.hidden || !f.src.live || Math.abs(f.y - p.y) > 2) continue;
      if ((f.x - a.x) ** 2 + (f.z - a.z) ** 2 > (hl + f.halfLen) ** 2) continue;
      const bb = this.boxB;
      bb.x = f.x;
      bb.z = f.z;
      bb.yaw = f.yaw;
      bb.hl = f.halfLen - 0.3;
      bb.hw = CAR_HALF_WIDTH;
      // one that stands in a lot is a wall, unless it is hit hard: then it is shoved out of its place (src/crashes.ts takes it from here)
      const w = (f.parked ? (Math.hypot(d.vx, d.vz) > 7 ? 0.55 : 0) : 1) * THREE.MathUtils.clamp(spec.mass / massOf({ kind: f.kind, halfLen: f.halfLen }), 0.12, 6);
      const j = this.contact(p, a, bb, w, Math.sin(f.yaw) * f.speed, Math.cos(f.yaw) * f.speed, inertia);
      if (j === null) continue;
      const hh = this.hit;
      this.note(j, w, undefined, f);
      if (w > 0 && !f.parked) {
        // it slides sideways off its lane and takes its share of the speed (shoved along or slowed), then drifts back
        const share = w / (1 + w);
        f.lat -= (hh.nx * f.latAx + hh.nz * f.latAz) * (hh.depth + 0.01) * share * 1.6;
        if (j > 0) {
          const along = -hh.nx * j * w * Math.sin(f.yaw) - hh.nz * j * w * Math.cos(f.yaw);
          f.slow = THREE.MathUtils.clamp((f.speed + along) / f.base, -2.5, 3.5);
          f.hold = 0.5;
        }
      }
    }
    return nearMiss;
  }

  private note(j: number, w: number, car?: TrafficCar, far?: FarCar): void {
    const rel = (j * (1 + w)) / 1.3;
    if (rel > KNOCK) this.knocks.push({ car, far, nx: this.hit.nx, nz: this.hit.nz, rel, j, w });
  }

  /** The trailer against walls and poles: whatever it touches pushes the tractor (and so the whole rig) back and takes the speed. */
  private trailerWalls(p: THREE.Vector3, rig: TrailerRig, colliders: readonly PlatformBox[]): void {
    const d = this.d;
    const kx = p.x - Math.sin(d.heading) * rig.kp;
    const kz = p.z - Math.cos(d.heading) * rig.kp;
    const sn = Math.sin(rig.psi);
    const cs = Math.cos(rig.psi);
    const r = rig.hw - 0.05;
    for (const off of [rig.mid + rig.hl * 0.78, rig.mid, rig.mid - rig.hl * 0.78]) {
      const cx = kx + sn * off;
      const cz = kz + cs * off;
      for (const b of colliders) {
        if (b.minY > p.y + 1.4) continue;
        if (b.isWall ? b.topY < p.y + 0.6 : b.topY <= p.y + (b.ramp ? RAMP_UP : STEP_UP)) continue;
        const dx = cx - THREE.MathUtils.clamp(cx, b.minX, b.maxX);
        const dz = cz - THREE.MathUtils.clamp(cz, b.minZ, b.maxZ);
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        const dd = Math.sqrt(d2) || 0.001;
        const push = r - dd;
        const wx = dx / dd;
        const wz = dz / dd;
        p.x += wx * push;
        p.z += wz * push;
        const vn = d.vx * wx + d.vz * wz;
        if (vn < 0) {
          d.jolt(-wx * vn * 1.1, -wz * vn * 1.1, 0, Math.min(0.5, -vn * 0.03));
          this.impact = Math.max(this.impact, -vn);
        }
      }
      if (!raisedRoads.push(cx, cz, p.y + 0.6, p.y + 1.4, r, shove)) continue;
      p.x += shove.x;
      p.z += shove.z;
      const len = Math.hypot(shove.x, shove.z) || 1;
      const vn = (d.vx * shove.x + d.vz * shove.z) / len;
      if (vn >= 0) continue;
      d.jolt((-shove.x / len) * vn * 1.1, (-shove.z / len) * vn * 1.1, 0, Math.min(0.5, -vn * 0.03));
      this.impact = Math.max(this.impact, -vn);
    }
  }

  /** A car that was hit so hard that it does not drive on: it slides away the way it was hit, turning, and stands there. */
  strand(o: TrafficCar, dx: number, dz: number, speed: number): void {
    o.parked = true;
    o.hijacked = false;
    o.speed = 0;
    this.shove(o, dx, dz, speed);
    const yaw = o.mesh.rotation.y, side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    this.abandoned.find((a) => a.car === o)!.spin = THREE.MathUtils.clamp(side * speed * 0.16 * (Math.random() < 0.5 ? 1 : -1), -1.6, 1.6);
  }

  /** A parked car that was hit hard slides away the way it was hit (and slows at the same rate the ditched ones do). */
  private shove(o: TrafficCar, dx: number, dz: number, speed: number): void {
    let a = this.abandoned.find((x) => x.car === o);
    if (!a) {
      a = { car: o, t: 0, roll: 0 };
      this.abandoned.push(a);
    }
    const len = Math.hypot(dx, dz) || 1;
    a.dx = dx / len;
    a.dz = dz / len;
    a.roll = Math.max(a.roll, speed);
  }

  /**
   * One box-box contact between the player's car (`a`, at `p`) and another body `b` with inverse mass `w`
   * (0 = immovable, 1 = a car like this one, more = lighter than Lou's car) moving at (ovx, ovz). Moves the player
   * out by its share, trades velocity along the contact normal, turns the car when the hit is off its centre and
   * returns the impulse (null when the boxes don't touch); the caller moves and slows the other body. `this.hit`
   * is left holding the contact.
   */
  private contact(p: THREE.Vector3, a: Obb, b: Obb, w: number, ovx: number, ovz: number, inertia: number): number | null {
    const hh = this.hit;
    if (!obbHit(a, b, hh)) return null;
    const d = this.d;
    const mine = 1 / (1 + w);
    const mx = hh.nx * (hh.depth + 0.01) * mine;
    const mz = hh.nz * (hh.depth + 0.01) * mine;
    p.x += mx;
    p.z += mz;
    a.x += mx;
    a.z += mz;
    const rel = (d.vx - ovx) * hh.nx + (d.vz - ovz) * hh.nz;
    if (rel >= 0) return 0; // already parting
    const j = (-1.3 * rel) / (1 + w);
    // where on the car it hit: the point on the car's edge toward the other body's centre
    const cx = b.x - p.x;
    const cz = b.z - p.z;
    const sn = Math.sin(a.yaw);
    const cs = Math.cos(a.yaw);
    const al = cx * sn + cz * cs;
    const lat = cx * cs - cz * sn;
    const sc = 1 / Math.max(Math.abs(al) / a.hl, Math.abs(lat) / a.hw, 0.001);
    const rx = cx * sc;
    const rz = cz * sc;
    const torque = rz * (hh.nx * j) - rx * (hh.nz * j);
    d.jolt(hh.nx * j, hh.nz * j, THREE.MathUtils.clamp((torque / inertia) * 0.55, -2.4, 2.4), Math.min(0.9, -rel * 0.035));
    this.impact = Math.max(this.impact, -rel);
    return j;
  }

  /**
   * Ditched cars: they roll to a stop where Lou left them (stopping short of a wall or a car), stand in their lane
   * as an obstacle the traffic queues behind and swerves round, and after a while, once Lou is far away, go back
   * into traffic: a far-born car to its own district, a Strip car to the end of its lane, which is out of sight,
   * so nothing pops up in view.
   */
  tickAbandoned(dt: number, catPos: THREE.Vector3, colliders: readonly PlatformBox[] = [], others: TrafficCar[] = []): void {
    for (let i = this.abandoned.length - 1; i >= 0; i--) {
      const a = this.abandoned[i];
      const c = a.car;
      a.t += dt;
      if (a.craft) {
        this.autopilot(a, dt);
        continue;
      }
      if (a.roll > 0.1) this.rollAbandoned(a, dt, colliders, others);
      if (a.t < 40 || c.mesh.position.distanceTo(catPos) < (c.burnt ? 260 : c.far ? 130 : 80)) continue;
      if (c.far) {
        // a car that came out of a far road or lot: it goes back to its district instead of popping up in traffic
        releaseFarCar(c);
        this.abandoned.splice(i, 1);
        continue;
      }
      if (c.restore && c.restoreWhen) {
        // a vehicle with rounds of its own (the airport crew): it goes back once the cat is far from where it belongs
        if (c.restoreWhen(catPos)) {
          asNew(c);
          c.restore(others);
          this.abandoned.splice(i, 1);
        }
        continue;
      }
      if (REAL && c.restore) {
        // a Deuce he left somewhere on the true-size map: back on its route once he cannot see it any more
        if (c.mesh.position.distanceTo(catPos) < 340) continue;
        asNew(c);
        c.restore(others);
        this.abandoned.splice(i, 1);
        continue;
      }
      const lane = c.homeLane ?? c.laneX;
      if (REAL || !Number.isFinite(lane)) continue;
      // back at the start of its lane, which has to be beyond the draw distance
      const sx = c.axis === 'z' ? lane : c.dir === 1 ? STRIP.flamingoWest + 6 : STRIP.flamingoEast - 6;
      const sz = c.axis === 'z' ? (c.dir === 1 ? STRIP.north + 10 : STRIP.south - 10) : lane;
      if ((sx - catPos.x) ** 2 + (sz - catPos.z) ** 2 < 340 * 340) continue;
      asNew(c);
      if (c.restore) {
        c.restore(others);
        this.abandoned.splice(i, 1);
        continue;
      }
      c.parked = false;
      c.laneX = lane;
      c.bumped = false;
      c.latV = 0;
      c.shoveT = 0;
      c.blockedT = 0;
      c.mesh.position.set(sx, 0, sz);
      c.mesh.rotation.set(0, c.axis === 'z' ? (c.dir === 1 ? 0 : Math.PI) : c.dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0);
      c.speed = c.cruise;
      this.abandoned.splice(i, 1);
    }
  }

  /** A car Lou bailed out of at speed keeps going straight, braking, until it stops or something is in the way. */
  private rollAbandoned(a: { car: TrafficCar; roll: number; dx?: number; dz?: number; spin?: number }, dt: number, colliders: readonly PlatformBox[], others: TrafficCar[]): void {
    const c = a.car;
    const p = c.mesh.position;
    const sn = Math.sin(c.mesh.rotation.y);
    const cs = Math.cos(c.mesh.rotation.y);
    // it keeps going the way it was shoved; a car that was just ditched rolls the way it points
    const mx = a.dx ?? sn;
    const mz = a.dz ?? cs;
    const nx = p.x + mx * a.roll * dt;
    const nz = p.z + mz * a.roll * dt;
    a.roll = Math.max(0, a.roll - 12 * dt);
    for (const off of [c.halfLen * 0.55, -c.halfLen * 0.55]) {
      const cx = nx + sn * off;
      const cz = nz + cs * off;
      for (const b of colliders) {
        if (b.minY > p.y + 1.4) continue;
        if (b.isWall ? b.topY < p.y + 0.6 : b.topY <= p.y + (b.ramp ? RAMP_UP : STEP_UP)) continue;
        const dx = cx - THREE.MathUtils.clamp(cx, b.minX, b.maxX);
        const dz = cz - THREE.MathUtils.clamp(cz, b.minZ, b.maxZ);
        if (dx * dx + dz * dz < 1.15 * 1.15) {
          a.roll = 0;
          return;
        }
      }
    }
    for (const o of others) {
      if (o === c || Math.abs(o.mesh.position.y - p.y) > 2) continue;
      const ox = o.mesh.position.x - nx;
      const oz = o.mesh.position.z - nz;
      const lim = c.halfLen + o.halfLen - 0.4;
      if (ox * ox + oz * oz < lim * lim && ox * mx + oz * mz > 0) {
        a.roll = 0;
        return;
      }
    }
    p.x = nx;
    p.z = nz;
    if (a.spin) c.mesh.rotation.y += a.spin * dt * Math.min(1, a.roll / 6);
  }
}
