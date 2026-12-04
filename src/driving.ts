import * as THREE from 'three';
import type { PlatformBox } from './world/builder';
import { CAR_HALF_WIDTH, type Hit, type Obb, obbHit } from './world/carBody';
import { type FarCar, farCars, nearestFarCar, openSeat, releaseFarCar, stealReach } from './world/carPool';
import { wadeCar } from './world/garageFlood';
import { type DeuceState, STRIP, TrafficCar } from './world/strip';

export interface DriveInput {
  throttle: number; // -1..1
  steer: number; // -1..1 (positive = left)
  handbrake: boolean;
}

/** How far up a car climbs in one step (ramps are sampled per metre; kerbs and planters stay walls). */
const STEP_UP = 0.85;
/** Ramp slabs: the nose meets the next step before the wheels do, so a ramp only blocks when it's clearly a wall. */
const RAMP_UP = 1.75;
/** The drivable world: the Strip's ground plus the west bay out to Valley View (Dean Martin Dr, I-15, the bridges). */
const DRIVE_WEST = -307;
/** ...and east through the Sphere district's bay (Sands Ave, Manhattan St); walls close the rest of the edge. */
const DRIVE_EAST = 341;

/** Arcade GTA-style driving for a hijacked traffic car. */
export class PlayerDriving {
  car: TrafficCar | null = null;
  speed = 0;
  heading = 0;
  /** Ditched cars: how long ago, and the speed they are still rolling at (they brake to a stop where they are). */
  private readonly abandoned: Array<{ car: TrafficCar; t: number; roll: number }> = [];
  private readonly fwd = new THREE.Vector3();
  private readonly hit: Hit = { nx: 0, nz: 0, depth: 0 };
  private readonly boxA: Obb = { x: 0, z: 0, yaw: 0, hl: 2, hw: CAR_HALF_WIDTH };
  private readonly boxB: Obb = { x: 0, z: 0, yaw: 0, hl: 2, hw: CAR_HALF_WIDTH };
  /** Closing speed of the hardest hit this step (m/s), for the crash sound and the camera shake. */
  impact = 0;
  readonly velocity = new THREE.Vector3();
  /** Vertical speed (falling off a ledge); the car otherwise rides the ground, ramps and bridge decks. */
  private vy = 0;

  /** Highest drivable surface under (x, z) that the car can climb onto from height y. */
  private groundAt(x: number, z: number, y: number, colliders: PlatformBox[]): number {
    let g = 0;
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
      if (c.hijacked) continue;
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
    this.heading = car.mesh.rotation.y;
    this.speed = car.speed * 0.5;
    const i = this.abandoned.findIndex((a) => a.car === car);
    if (i >= 0) this.abandoned.splice(i, 1);
  }

  /** Leave the car where it is; returns where the cat hops out (driver's side). */
  exit(out: THREE.Vector3): THREE.Vector3 {
    const car = this.car!;
    car.hijacked = false;
    car.parked = true;
    car.speed = 0;
    this.abandoned.push({ car, t: 0, roll: THREE.MathUtils.clamp(this.speed, 0, 16) });
    const side = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));
    out.copy(car.mesh.position).addScaledVector(side, 1.8);
    out.y = car.mesh.position.y + 0.3;
    car.mesh.rotation.x = 0;
    this.vy = 0;
    this.car = null;
    this.speed = 0;
    return out;
  }

  /** Seat position + yaw for the cat while driving. */
  seat(out: THREE.Vector3): THREE.Vector3 {
    const car = this.car!;
    const local = (openSeat(car) ?? new THREE.Vector3(0.42, 0.62, 0.25)).clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.heading);
    return out.copy(car.mesh.position).add(local);
  }

  /**
   * Drive one step. Returns impacts so the game can score them / raise the wanted level.
   */
  update(dt: number, input: DriveInput, colliders: PlatformBox[], others: TrafficCar[], buses: DeuceState[] = []): { crashed: boolean; impact: number } {
    const car = this.car!;
    const kind = car.halfLen > 3.6 ? 'limo' : car.halfLen < 2.5 ? 'sport' : 'car';
    const maxF = kind === 'sport' ? 40 : kind === 'limo' ? 25 : 31;
    const accel = kind === 'sport' ? 18 : 13;
    if (input.throttle > 0) {
      this.speed += (this.speed < 0 ? 28 : accel) * input.throttle * dt;
    } else if (input.throttle < 0) {
      this.speed += (this.speed > 0 ? -26 : -9) * -input.throttle * dt;
    } else {
      this.speed *= Math.max(0, 1 - dt * 0.7);
    }
    if (input.handbrake) this.speed *= Math.max(0, 1 - dt * 2.5);
    this.speed = wadeCar(car.mesh.position, THREE.MathUtils.clamp(this.speed, -9, maxF), dt); // a flooded garage drags on the car
    const grip = input.handbrake ? 2.6 : 1.7;
    const steerRate = input.steer * grip * THREE.MathUtils.clamp(this.speed / 6, -1, 1) * (1 - Math.min(0.55, Math.abs(this.speed) / 70));
    this.heading += steerRate * dt;

    this.fwd.set(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.velocity.copy(this.fwd).multiplyScalar(this.speed);
    const p = car.mesh.position;
    p.addScaledVector(this.velocity, dt);
    car.speed = Math.abs(this.speed);

    // Buildings, walls, poles: circle vs box push-out. Anything the car can climb (a ramp step, a low
    // deck edge) or that's overhead (a bridge deck it passes under) doesn't block it.
    let crashed = false;
    const r = 1.15;
    for (const centerOff of [car.halfLen * 0.55, -car.halfLen * 0.55]) {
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
          const d = Math.sqrt(d2) || 0.001;
          const push = r - d;
          p.x += (dx / d) * push;
          p.z += (dz / d) * push;
          if (Math.abs(this.speed) > 6) crashed = true;
          this.speed *= -0.25;
        }
      }
    }
    // Other cars are solid: oriented boxes, with the push shared by weight and the speed traded in the hit
    this.impact = 0;
    const boxA = this.boxA;
    boxA.x = p.x;
    boxA.z = p.z;
    boxA.yaw = this.heading;
    boxA.hl = car.halfLen - 0.3;
    for (const o of others) {
      if (o === car || Math.abs(o.mesh.position.y - p.y) > 2) continue;
      const op = o.mesh.position;
      if ((op.x - p.x) ** 2 + (op.z - p.z) ** 2 > (car.halfLen + o.halfLen) ** 2) continue;
      const bb = this.boxB;
      bb.x = op.x;
      bb.z = op.z;
      bb.yaw = o.mesh.rotation.y;
      bb.hl = o.halfLen - 0.3;
      // a car on a rideshare job can't be shoved; an abandoned one barely moves
      const w = o.hijacked ? 0 : o.parked ? 0.25 : 1;
      const j = this.contact(p, boxA, bb, w, Math.sin(bb.yaw) * o.speed * (o.parked ? 0 : 1), Math.cos(bb.yaw) * o.speed * (o.parked ? 0 : 1));
      if (j === null) continue;
      const hh = this.hit;
      const share = w / (1 + w);
      op.x -= hh.nx * (hh.depth + 0.01) * share;
      op.z -= hh.nz * (hh.depth + 0.01) * share;
      if (w > 0 && !o.parked) {
        o.bumped = true;
        // the speed it gains along its own heading; the sideways part carries it out of its lane for a moment
        const dvx = -hh.nx * j * w;
        const dvz = -hh.nz * j * w;
        o.speed = THREE.MathUtils.clamp(o.speed + dvx * Math.sin(bb.yaw) + dvz * Math.cos(bb.yaw), -30, 40);
        o.shoveT = 0.6; // it coasts for a moment instead of braking against the push
        o.latV = THREE.MathUtils.clamp((o.latV ?? 0) + (o.axis === 'z' ? dvx : dvz), -6, 6);
      }
    }
    for (const bus of buses) {
      const bp = bus.mesh.position;
      if (Math.abs(bp.y - p.y) > 2 || (bp.x - p.x) ** 2 + (bp.z - p.z) ** 2 > (car.halfLen + bus.halfLen) ** 2) continue;
      const bb = this.boxB;
      bb.x = bp.x;
      bb.z = bp.z;
      bb.yaw = bus.mesh.rotation.y;
      bb.hl = bus.halfLen;
      bb.hw = 1.3;
      this.contact(p, boxA, bb, 0, 0, 0); // a bus doesn't give
      bb.hw = CAR_HALF_WIDTH;
    }
    for (const f of farCars) {
      if (f.taken || f.hidden || !f.src.live || Math.abs(f.y - p.y) > 2) continue;
      if ((f.x - p.x) ** 2 + (f.z - p.z) ** 2 > (car.halfLen + f.halfLen) ** 2) continue;
      const bb = this.boxB;
      bb.x = f.x;
      bb.z = f.z;
      bb.yaw = f.yaw;
      bb.hl = f.halfLen - 0.3;
      const w = f.parked ? 0 : 1;
      const j = this.contact(p, boxA, bb, w, Math.sin(f.yaw) * f.speed, Math.cos(f.yaw) * f.speed);
      if (j === null) continue;
      const hh = this.hit;
      if (w > 0) {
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
    if (this.impact > 5) crashed = true;
    // Keep inside the map
    p.x = THREE.MathUtils.clamp(p.x, DRIVE_WEST, DRIVE_EAST);
    p.z = THREE.MathUtils.clamp(p.z, STRIP.north + 4, STRIP.south - 4);

    // Ride the ground: climb ramps and decks, fall off edges, and pitch the body to the slope.
    const g = this.groundAt(p.x, p.z, p.y, colliders);
    if (g >= p.y - 0.05) {
      p.y = g;
      this.vy = 0;
    } else {
      this.vy -= 18 * dt;
      p.y = Math.max(g, p.y + this.vy * dt);
      if (p.y === g) this.vy = 0;
    }
    const reach = car.halfLen * 0.7;
    const gF = this.groundAt(p.x + this.fwd.x * reach, p.z + this.fwd.z * reach, p.y, colliders);
    const gB = this.groundAt(p.x - this.fwd.x * reach, p.z - this.fwd.z * reach, p.y, colliders);
    const pitch = p.y - g > 0.3 ? car.mesh.rotation.x : -Math.atan2(gF - gB, reach * 2);
    car.mesh.rotation.order = 'YXZ';
    car.mesh.rotation.set(THREE.MathUtils.lerp(car.mesh.rotation.x, pitch, Math.min(1, dt * 10)), this.heading, -steerRate * 0.02 * Math.sign(this.speed));
    return { crashed, impact: this.impact };
  }

  /**
   * One box-box contact between the player's car (`a`, at `p`) and another body `b` with inverse mass `w`
   * (0 = immovable, 1 = a car like this one) moving at (ovx, ovz). Moves the player out by its share, trades
   * speed along the car's heading and returns the impulse (null when the boxes don't touch); the caller moves
   * and slows the other body. `this.hit` is left holding the contact.
   */
  private contact(p: THREE.Vector3, a: Obb, b: Obb, w: number, ovx: number, ovz: number): number | null {
    const hh = this.hit;
    if (!obbHit(a, b, hh)) return null;
    const mine = 1 / (1 + w);
    p.x += hh.nx * (hh.depth + 0.01) * mine;
    p.z += hh.nz * (hh.depth + 0.01) * mine;
    a.x = p.x;
    a.z = p.z;
    const rel = (this.fwd.x * this.speed - ovx) * hh.nx + (this.fwd.z * this.speed - ovz) * hh.nz;
    if (rel >= 0) return 0; // already parting
    const j = (-1.3 * rel) / (1 + w);
    this.speed += j * (hh.nx * this.fwd.x + hh.nz * this.fwd.z);
    this.impact = Math.max(this.impact, -rel);
    return j;
  }

  /**
   * Ditched cars: they roll to a stop where Lou left them (stopping short of a wall or a car), stand in their lane
   * as an obstacle the traffic queues behind and swerves round, and after a while, once Lou is far away, go back
   * into traffic: a far-born car to its own district, a Strip car to the end of its lane, which is out of sight,
   * so nothing pops up in view.
   */
  tickAbandoned(dt: number, catPos: THREE.Vector3, colliders: PlatformBox[] = [], others: TrafficCar[] = []): void {
    for (let i = this.abandoned.length - 1; i >= 0; i--) {
      const a = this.abandoned[i];
      const c = a.car;
      a.t += dt;
      if (a.roll > 0.1) this.rollAbandoned(a, dt, colliders, others);
      if (a.t < 40 || c.mesh.position.distanceTo(catPos) < (c.far ? 130 : 80)) continue;
      if (c.far) {
        // a car that came out of a far road or lot: it goes back to its district instead of popping up in traffic
        releaseFarCar(c);
        this.abandoned.splice(i, 1);
        continue;
      }
      const lane = c.homeLane ?? c.laneX;
      if (!Number.isFinite(lane)) continue;
      // back at the start of its lane, which has to be beyond the draw distance
      const sx = c.axis === 'z' ? lane : c.dir === 1 ? STRIP.flamingoWest + 6 : STRIP.flamingoEast - 6;
      const sz = c.axis === 'z' ? (c.dir === 1 ? STRIP.north + 10 : STRIP.south - 10) : lane;
      if ((sx - catPos.x) ** 2 + (sz - catPos.z) ** 2 < 340 * 340) continue;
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
  private rollAbandoned(a: { car: TrafficCar; roll: number }, dt: number, colliders: PlatformBox[], others: TrafficCar[]): void {
    const c = a.car;
    const p = c.mesh.position;
    const sn = Math.sin(c.mesh.rotation.y);
    const cs = Math.cos(c.mesh.rotation.y);
    const nx = p.x + sn * a.roll * dt;
    const nz = p.z + cs * a.roll * dt;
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
      if (ox * ox + oz * oz < lim * lim && ox * sn + oz * cs > 0) {
        a.roll = 0;
        return;
      }
    }
    p.x = nx;
    p.z = nz;
  }
}
