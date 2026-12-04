import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import type { PlatformBox, WorldBuilder } from './builder';
import { carveBox } from './carPool';
import type { TrafficCar } from './strip';
import { buildBoxTruck, buildSemi, type SemiOpts } from './trucks';
import { buildGolfCart, buildShuttle, type GolfCartOpts } from './trucks2';

/*
 * A semi that Lou can drive: the tractor is an ordinary car-system vehicle (a TrafficCar with the 'semi' drive spec), and the
 * trailer hangs on it at the fifth wheel. The trailer is kinematic: it turns about the fifth wheel the way a real one does
 * (its axles can only roll along its own length), so it cuts corners, swings wide on a reverse and jackknifes when the
 * tractor turns too hard; the jackknife limit stops that short of the cab. driving.ts keeps the collisions and the steering
 * limit, this file keeps the geometry.
 */

export interface TrailerRig {
  trailer: THREE.Group;
  /** The trailer's heading (same convention as the tractor's: 0 = +z, growing toward +x = turning left). */
  psi: number;
  /** Metres from the tractor mesh's centre back to the fifth wheel. */
  kp: number;
  /** Fifth wheel to the middle of the trailer's axles, m. */
  L: number;
  /** The trailer body's centre behind the fifth wheel (negative = behind), half length and half width, m. */
  mid: number;
  hl: number;
  hw: number;
  /** The most the trailer can fold against the tractor, radians. */
  max: number;
  /** Where the fifth wheel was last step (to turn the trailer by how far it moved). */
  kx: number;
  kz: number;
  ready: boolean;
  /** The moving meshes exist (they are built when Lou takes the rig; until then it is part of the baked street). */
  live: boolean;
  /** Build the moving tractor and trailer where the static ones stand and cut the static ones out of the baked street. */
  activate: () => void;
  /** The standing colliders it has while it sits where it was built (they go when Lou takes it). */
  colliders: PlatformBox[];
}

const queue: TrafficCar[] = [];
/** Every rig in the world, to keep the trailers following. */
export const rigs: TrafficCar[] = [];

/** The rigs placed while the world was being built; the world adds them to its traffic list. */
export function takeQueuedRigs(): TrafficCar[] {
  return queue.splice(0, queue.length);
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * A parked tractor-trailer that is a real vehicle: Lou can take it, drive it, back it up and ditch it. (kx, kz) is where
 * the fifth wheel stands and `yaw` where the cab points (0 = +z, PI / 2 = +x).
 */
export function spawnSemi(b: WorldBuilder, o: SemiOpts, kx: number, kz: number, yaw: number): TrafficCar {
  const sleeper = o.sleeper ?? true;
  const TL = o.trailerLength ?? 16.15;
  const frontZ = sleeper ? 7.15 : 6.55; // the bumper, from the fifth wheel
  const rearZ = -2.4;
  const kp = (frontZ + rearZ) / 2;
  // until Lou takes it the rig is just part of the baked street (no extra draw calls): the same whole-rig model as ever
  const still = buildSemi(o);
  still.position.set(kx, 0, kz);
  still.rotation.y = yaw;
  b.add(still);
  const mesh = new THREE.Group();
  const trailer = new THREE.Group();
  b.scene.add(mesh);
  b.scene.add(trailer);

  const sn = Math.sin(yaw);
  const cs = Math.cos(yaw);
  mesh.position.set(kx + sn * kp, 0, kz + cs * kp);
  mesh.rotation.y = yaw;
  const tail = 0.9 - TL;
  const rig: TrailerRig = {
    trailer,
    psi: yaw,
    kp,
    L: -(tail + 2.85),
    mid: (0.9 + tail) / 2,
    hl: TL / 2 - 0.2,
    hw: 1.3,
    max: 1.2,
    kx,
    kz,
    ready: true,
    live: false,
    activate: () => {},
    colliders: [],
  };
  trailer.position.set(kx, 0, kz);
  trailer.rotation.y = yaw;

  const hl = (frontZ - rearZ) / 2;
  rig.activate = () => {
    if (rig.live) return;
    rig.live = true;
    // the baked copies go first (the cut skips nothing it finds in the scene, so the moving ones are added after): they stand exactly where those were
    carveBox(b.scene, mesh.position.x, 0, mesh.position.z, yaw, hl + 0.2, 1.5, 4.6);
    carveBox(b.scene, kx + sn * rig.mid, 0, kz + cs * rig.mid, yaw, TL / 2 + 0.2, 1.5, 4.4);
    const tractor = buildSemi({ ...o, part: 'tractor' });
    bakeGroup(tractor);
    tractor.position.z = -kp;
    mesh.add(tractor);
    const body = buildSemi({ ...o, part: 'trailer' });
    bakeGroup(body);
    trailer.add(body);
    rig.ready = false;
  };
  const car: TrafficCar = {
    mesh,
    laneX: kx,
    dir: 1,
    speed: 0,
    cruise: 0,
    halfLen: hl,
    axis: 'z',
    parked: true,
    spec: 'semi',
    halfWidth: 1.3,
    label: 'semi truck',
    empty: true,
    homeLane: NaN, // it stays where it is left; no respawn into a lane
    seatAt: new THREE.Vector3(0.5, 1.56, (sleeper ? 3.3 : 2.8) - kp),
    rig,
  };

  // standing colliders (cat on foot): the two bodies, axis-aligned boxes round them
  const box = (cx: number, cz: number, bl: number, bw: number, h: number): PlatformBox => {
    const ex = Math.abs(sn) * bl + Math.abs(cs) * bw;
    const ez = Math.abs(cs) * bl + Math.abs(sn) * bw;
    return b.collider(cx - ex, cx + ex, cz - ez, cz + ez, 0, h, true);
  };
  rig.colliders.push(box(mesh.position.x, mesh.position.z, hl, 1.3, 4.2));
  rig.colliders.push(box(kx + sn * rig.mid, kz + cs * rig.mid, TL / 2, 1.3, 4.1));

  queue.push(car);
  rigs.push(car);
  return car;
}

export interface VehicleSpawn {
  /** A fresh model of the vehicle: faces +z, wheels on y = 0, origin wherever the model has it. */
  build: () => THREE.Group;
  /** Where the model's origin stands and where it points (0 = +z, PI / 2 = +x). */
  x: number;
  z: number;
  yaw: number;
  /** The body's middle ahead of the model's origin (along its +z), half length (bumper to bumper, plus 0.3 like the cars), half width and height, m. */
  cz: number;
  halfLen: number;
  halfWidth: number;
  height: number;
  /** The drive-model spec ('truck', 'bus', ...), the name in the steal prompt and where Lou sits (in the model's own frame). */
  spec: string;
  label: string;
  seat: THREE.Vector3;
  /** A solid wall for the cat on foot (default) or a platform he can jump onto. */
  wall?: boolean;
}

/** What is still to do for a vehicle that is part of the baked street until Lou takes it. */
const sleeping = new WeakMap<TrafficCar, { activate: () => void; colliders: PlatformBox[] }>();

/**
 * A parked vehicle that is a real one: Lou can take it with G and drive it like any car. Until then it is part of the baked
 * street (no extra draw calls and no extra meshes); the moment he takes it the baked copy is cut out and the moving one
 * stands exactly where it was. The spawn registers an empty car-system entry, so the world's traffic list owns it.
 */
export function spawnVehicle(b: WorldBuilder, o: VehicleSpawn): TrafficCar {
  const sn = Math.sin(o.yaw);
  const cs = Math.cos(o.yaw);
  const still = o.build();
  still.position.set(o.x, 0, o.z);
  still.rotation.y = o.yaw;
  b.add(still);
  const mesh = new THREE.Group();
  mesh.position.set(o.x + sn * o.cz, 0, o.z + cs * o.cz);
  mesh.rotation.y = o.yaw;
  b.scene.add(mesh);
  const colliders: PlatformBox[] = [];
  const hl = o.halfLen - 0.3;
  const ex = Math.abs(sn) * hl + Math.abs(cs) * o.halfWidth;
  const ez = Math.abs(cs) * hl + Math.abs(sn) * o.halfWidth;
  colliders.push(b.collider(mesh.position.x - ex, mesh.position.x + ex, mesh.position.z - ez, mesh.position.z + ez, 0, o.height, o.wall ?? true));
  const car: TrafficCar = {
    mesh,
    laneX: mesh.position.x,
    dir: 1,
    speed: 0,
    cruise: 0,
    halfLen: o.halfLen,
    axis: Math.abs(sn) > 0.7 ? 'x' : 'z',
    parked: true,
    baked: true,
    spec: o.spec,
    halfWidth: o.halfWidth,
    label: o.label,
    empty: true,
    homeLane: NaN, // it stays where it is left; no respawn into a lane
    seatAt: new THREE.Vector3(o.seat.x, o.seat.y, o.seat.z - o.cz),
  };
  sleeping.set(car, {
    colliders,
    activate: () => {
      // the baked copy goes first (the cut also takes the triangles of anything already in the scene), then the moving one stands in its place
      carveBox(b.scene, mesh.position.x, 0, mesh.position.z, o.yaw, hl + 0.35, o.halfWidth + 0.45, o.height + 0.3);
      const model = o.build();
      bakeGroup(model);
      model.position.z = -o.cz;
      mesh.add(model);
      car.baked = false;
    },
  });
  queue.push(car);
  return car;
}

/** A delivery box truck that Lou can take (livery 0..5 = the company name on its sides); (x, z) is the model's origin, the cab toward `yaw`. */
export function spawnBoxTruck(b: WorldBuilder, livery: number, x: number, z: number, yaw: number, wall = true): TrafficCar {
  return spawnVehicle(b, {
    build: () => buildBoxTruck({ livery }),
    x,
    z,
    yaw,
    cz: 0.4,
    halfLen: 4.9,
    halfWidth: 1.3,
    height: 3.95,
    spec: 'truck',
    label: 'box truck',
    seat: new THREE.Vector3(0.5, 1.3, 3.5),
    wall,
  });
}

/** The airport rental shuttle (a cutaway-van bus) that Lou can take; (x, z) is the model's origin, the nose toward `yaw`. */
export function spawnShuttle(b: WorldBuilder, x: number, z: number, yaw: number): TrafficCar {
  return spawnVehicle(b, {
    build: () => buildShuttle(),
    x,
    z,
    yaw,
    cz: 0.2,
    halfLen: 5.0,
    halfWidth: 1.3,
    height: 3.5,
    spec: 'truck',
    label: 'shuttle bus',
    seat: new THREE.Vector3(0.45, 1.09, 2.8),
  });
}

/** A golf cart that Lou can take (top 15 mph); (x, z) is where it stands, nose toward `yaw`. */
export function spawnGolfCart(b: WorldBuilder, x: number, z: number, yaw: number, o: GolfCartOpts = {}): TrafficCar {
  return spawnVehicle(b, {
    build: () => buildGolfCart(o),
    x,
    z,
    yaw,
    cz: 0,
    halfLen: 1.6,
    halfWidth: 0.7,
    height: 1.95,
    spec: 'cart',
    label: 'golf cart',
    seat: new THREE.Vector3(0.28, 0.77, -0.3),
    wall: false,
  });
}

/** The middle of the trailer body for the rig's current pose. */
export function trailerCenter(rig: TrailerRig, out: { x: number; z: number }): { x: number; z: number } {
  out.x = rig.kx + Math.sin(rig.psi) * rig.mid;
  out.z = rig.kz + Math.cos(rig.psi) * rig.mid;
  return out;
}

/** The fifth wheel under a tractor at its current pose. */
export function fifthWheel(car: TrafficCar, out: { x: number; z: number }): { x: number; z: number } {
  const h = car.mesh.rotation.y;
  out.x = car.mesh.position.x - Math.sin(h) * car.rig!.kp;
  out.z = car.mesh.position.z - Math.cos(h) * car.rig!.kp;
  return out;
}

/** Lou takes the rig: its standing colliders go (the way a stolen parked car's do). */
export function freeRig(car: TrafficCar, colliders: PlatformBox[]): void {
  const r = car.rig;
  const s = r ? null : sleeping.get(car);
  if (!r && !s) return;
  if (r) r.activate();
  else s!.activate();
  const list = r ? r.colliders : s!.colliders;
  for (const c of list) {
    const i = colliders.indexOf(c);
    if (i >= 0) colliders.splice(i, 1);
  }
  list.length = 0;
  sleeping.delete(car);
}

const tmp = { x: 0, z: 0 };

/**
 * Swing the trailer by how the tractor moved: the fifth wheel's velocity across the trailer, over the distance to the
 * trailer's axles, is how fast the trailer turns. `v` is the tractor's own motion when Lou is driving it (forward and
 * sideways speed of the fifth wheel in the tractor's frame); without it the trailer follows the fifth wheel's path.
 */
export function stepRig(car: TrafficCar, dt: number, v?: { fwd: number; lat: number }): void {
  const r = car.rig!;
  if (!r.live) return;
  const h = car.mesh.rotation.y;
  const k = fifthWheel(car, tmp);
  if (!r.ready || Math.hypot(k.x - r.kx, k.z - r.kz) > 4 || dt <= 0) {
    r.psi = h;
    r.ready = true;
  } else {
    let vx: number;
    let vz: number;
    if (v) {
      const sn = Math.sin(h);
      const cs = Math.cos(h);
      vx = sn * v.fwd + cs * v.lat;
      vz = cs * v.fwd - sn * v.lat;
    } else {
      vx = (k.x - r.kx) / dt;
      vz = (k.z - r.kz) / dt;
    }
    // along the trailer and to its left
    const fx = Math.sin(r.psi);
    const fz = Math.cos(r.psi);
    const across = vx * fz - vz * fx;
    const along = vx * fx + vz * fz;
    r.psi += (across / r.L) * dt;
    // backing up: the trailer is forgiving (it eases toward the tractor, so a reverse doesn't fold at the slightest wobble)
    if (along < -0.3) r.psi += wrap(h - r.psi) * Math.min(1, dt * 0.5 * Math.min(1, -along / 3));
  }
  r.kx = k.x;
  r.kz = k.z;
  let th = wrap(r.psi - h);
  if (Math.abs(th) > r.max) {
    th = Math.sign(th) * r.max;
    r.psi = h + th;
  }
  r.psi = wrap(r.psi);
  const t = r.trailer;
  t.position.set(k.x, car.mesh.position.y, k.z);
  t.rotation.y = r.psi;
  t.visible = car.mesh.visible;
}

/** Keep every rig's trailer following its tractor. `driving` is the rig Lou is in (so the trailer can use the tractor's real motion). */
export function stepRigs(dt: number, driven?: { car: TrafficCar; fwd: number; lat: number } | null): void {
  for (const c of rigs) {
    if (driven && driven.car === c) stepRig(c, dt, { fwd: driven.fwd, lat: driven.lat });
    else stepRig(c, dt);
  }
}
