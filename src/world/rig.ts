import * as THREE from 'three';
import { bakeFlat, bakeGroup } from '../meshBake';
import { type PlatformBox, viewer, type WorldBuilder } from './builder';
import { carveBox } from './carPool';
import type { TrafficCar } from './strip';
import { buildBoxTruck, buildSemi, type SemiOpts } from './trucks';
import { buildGolfCart, buildShuttle, type GolfCartOpts } from './trucks2';

/*
 * A semi that Lou can drive: the tractor is an ordinary car-system vehicle (a TrafficCar with the 'semi' drive spec), and the
 * trailer hangs on it at the fifth wheel. The trailer is kinematic: it turns about the fifth wheel the way a real one does
 * (its axles can only roll along its own length), so it cuts corners, swings wide on a reverse and jackknifes when the
 * tractor turns too hard; the jackknife limit stops that short of the cab. driving.ts keeps the collisions and the steering
 * limit, this file keeps the geometry. The same hitch carries anything with a tractor and a trailer: the airport's baggage
 * train is one (spawnHitched).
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
  /** It is gone for good (one that stood in a streamed district): its trailer goes with it. */
  left?: () => void;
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
 * A vehicle that a script runs until Lou takes it (the airport crew's rounds, gateTurnover.ts): the script calls `place` every
 * frame, which stands the model and the car-system entry where the script has them and hides both when the vehicle is out of
 * sight (nothing can take or hit it then). When Lou takes it the script lets go for good; once he has left it far away it
 * goes back to the script.
 */
export interface Scripted {
  /** The model the script moves; it is hidden while Lou has the vehicle. */
  still: THREE.Group;
  /** Lou has it: the script keeps its hands off. */
  taken: boolean;
  /** Stand it with its origin (for a rig, the hitch) at (x, z), nose toward `yaw`; `away` = out of sight. */
  place: (x: number, z: number, yaw: number, away: boolean) => void;
}
export const scripts = new WeakMap<TrafficCar, Scripted>();

/**
 * A scripted vehicle casts its shadow only when the camera is near it (45 m): across the apron nobody can see that shadow,
 * and each shadowing mesh is another draw call in the shadow pass. Call it with the vehicle's spot every frame.
 */
function shadowWhenNear(still: THREE.Object3D): (x: number, z: number) => void {
  const casters: THREE.Mesh[] = [];
  still.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.castShadow) casters.push(m);
  });
  let on = true;
  return (x, z) => {
    const near = (viewer.cam.x - x) ** 2 + (viewer.cam.z - z) ** 2 < 45 * 45;
    if (near === on) return;
    on = near;
    for (const m of casters) m.castShadow = near;
  };
}

export interface ScriptOpts {
  /** Where the vehicle belongs, and how far Lou has to be from it before a ditched vehicle goes back on its rounds. */
  home: THREE.Vector3;
  far: number;
}

/** A tractor and a trailer on a hitch: what each is, how big and where they join (the origin of all three models is the hitch). */
export interface HitchedSpec {
  /** The whole rig, as one static model (origin at the hitch), and its two parts for when Lou takes it. */
  whole: () => THREE.Group;
  tractor: () => THREE.Group;
  trailer: () => THREE.Group;
  /** The tractor's body: its middle ahead of the hitch, half length, half width and height, m. */
  kp: number;
  hl: number;
  hw: number;
  height: number;
  /** The trailer's body: its middle behind the hitch (negative), half length, half width and height, m. */
  mid: number;
  tl: number;
  thw: number;
  theight: number;
  /** Hitch to the middle of the trailer's axles, m, and the most the trailer can fold. */
  L: number;
  max: number;
  /** The drive spec, the name in the steal prompt and where Lou sits (relative to the hitch). */
  spec: string;
  label: string;
  seat: THREE.Vector3;
}

/**
 * A parked rig that is a real vehicle: Lou can take it, drive it, back it up and ditch it. (kx, kz) is where the hitch stands
 * and `yaw` where the cab points (0 = +z, PI / 2 = +x). With `script` it is a mover instead: the script stands it somewhere new
 * every frame (see `scripts`) and it only becomes a car-system vehicle when Lou takes it.
 */
export function spawnHitched(b: WorldBuilder, h: HitchedSpec, kx: number, kz: number, yaw: number, script?: ScriptOpts): TrafficCar {
  const kp = h.kp;
  // until Lou takes it the rig is just part of the baked street (no extra draw calls): the same whole-rig model as ever
  const still = h.whole();
  still.position.set(kx, 0, kz);
  still.rotation.y = yaw;
  if (script) {
    bakeFlat(still); // the tractor and the carts are groups of their own: all merged into one set (a whole train is three meshes, not eighteen)
    b.scene.add(still);
  } else b.add(still);
  const shadow = shadowWhenNear(still);
  const mesh = new THREE.Group();
  const trailer = new THREE.Group();
  b.scene.add(mesh);
  b.scene.add(trailer);

  const sn = Math.sin(yaw);
  const cs = Math.cos(yaw);
  mesh.position.set(kx + sn * kp, 0, kz + cs * kp);
  mesh.rotation.y = yaw;
  const rig: TrailerRig = {
    trailer,
    psi: yaw,
    kp,
    L: h.L,
    mid: h.mid,
    hl: h.tl - 0.2,
    hw: h.thw,
    max: h.max,
    kx,
    kz,
    ready: true,
    live: false,
    activate: () => {},
    colliders: [],
  };
  trailer.position.set(kx, 0, kz);
  trailer.rotation.y = yaw;

  const sc: Scripted | null = script
    ? {
        still,
        taken: false,
        place: (x, z, ya, away) => {
          if (sc!.taken) return;
          const s = Math.sin(ya);
          const c = Math.cos(ya);
          still.position.set(x, 0, z);
          still.rotation.y = ya;
          still.visible = !away;
          shadow(x, z);
          car.away = away;
          mesh.position.set(x + s * kp, 0, z + c * kp);
          mesh.rotation.y = ya;
          rig.kx = x;
          rig.kz = z;
          rig.psi = ya;
          trailer.position.set(x, 0, z);
          trailer.rotation.y = ya;
        },
      }
    : null;

  rig.activate = () => {
    if (rig.live) return;
    rig.live = true;
    if (sc) {
      sc.taken = true;
      still.visible = false;
    } else {
      // the baked copies go first (the cut skips nothing it finds in the scene, so the moving ones are added after): they stand exactly where those were
      carveBox(b.scene, mesh.position.x, 0, mesh.position.z, yaw, h.hl + 0.2, h.hw + 0.2, h.height + 0.4);
      carveBox(b.scene, kx + sn * h.mid, 0, kz + cs * h.mid, yaw, h.tl + 0.2, h.thw + 0.2, h.theight + 0.3);
    }
    const tractor = h.tractor();
    bakeGroup(tractor);
    tractor.position.z = -kp;
    mesh.add(tractor);
    const body = h.trailer();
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
    halfLen: h.hl,
    axis: 'z',
    parked: true,
    spec: h.spec,
    halfWidth: h.hw,
    label: h.label,
    empty: true,
    homeLane: NaN, // it stays where it is left; no respawn into a lane
    seatAt: new THREE.Vector3(h.seat.x, h.seat.y, h.seat.z - kp),
    rig,
  };

  if (sc) {
    scripts.set(car, sc);
    car.restoreWhen = (cat) => cat.distanceTo(script!.home) > script!.far;
    car.restore = () => {
      // back to its rounds: the moving meshes go and the script's model comes back
      rig.live = false;
      rig.ready = true;
      for (const g of [mesh, trailer]) while (g.children.length) g.remove(g.children[0]);
      sc.taken = false;
      still.visible = true;
      car.hijacked = false;
      car.parked = true;
      car.empty = true;
      car.speed = 0;
      mesh.rotation.set(0, mesh.rotation.y, 0);
      mesh.position.y = 0;
    };
  } else {
    // standing colliders (cat on foot): the two bodies, axis-aligned boxes round them
    const box = (cx: number, cz: number, bl: number, bw: number, ht: number): PlatformBox => {
      const ex = Math.abs(sn) * bl + Math.abs(cs) * bw;
      const ez = Math.abs(cs) * bl + Math.abs(sn) * bw;
      return b.collider(cx - ex, cx + ex, cz - ez, cz + ez, 0, ht, true);
    };
    rig.colliders.push(box(mesh.position.x, mesh.position.z, h.hl, h.hw, h.height));
    rig.colliders.push(box(kx + sn * h.mid, kz + cs * h.mid, h.tl, h.thw, h.theight));
  }

  queue.push(car);
  rigs.push(car);
  return car;
}

/**
 * A parked tractor-trailer that is a real vehicle: Lou can take it, drive it, back it up and ditch it. (kx, kz) is where
 * the fifth wheel stands and `yaw` where the cab points (0 = +z, PI / 2 = +x).
 */
export function spawnSemi(b: WorldBuilder, o: SemiOpts, kx: number, kz: number, yaw: number): TrafficCar {
  return spawnHitched(b, semiSpec(o), kx, kz, yaw);
}

export function semiSpec(o: SemiOpts): HitchedSpec {
  const sleeper = o.sleeper ?? true;
  const TL = o.trailerLength ?? 16.15;
  const frontZ = sleeper ? 7.15 : 6.55; // the bumper, from the fifth wheel
  const rearZ = -2.4;
  const tail = 0.9 - TL;
  return {
      whole: () => buildSemi(o),
      tractor: () => buildSemi({ ...o, part: 'tractor', open: true }),
      trailer: () => buildSemi({ ...o, part: 'trailer' }),
      kp: (frontZ + rearZ) / 2,
      hl: (frontZ - rearZ) / 2,
      hw: 1.3,
      height: 4.2,
      mid: (0.9 + tail) / 2,
      tl: TL / 2,
      thw: 1.3,
      theight: 4.1,
      L: -(tail + 2.85),
      max: 1.2,
      spec: 'semi',
      label: 'semi truck',
      seat: new THREE.Vector3(0.5, 1.56, sleeper ? 3.3 : 2.8),
  };
}

/** The same rig as Lou takes it from a streamed district (parkedRigs.ts), where `at` has the middle of the tractor: the moving tractor, and its trailer behind it in `scene`. */
export function hitchedCar(scene: THREE.Object3D, h: HitchedSpec, at: { x: number; y: number; z: number; yaw: number }): { group: THREE.Group; car: Partial<TrafficCar>; made: (tc: TrafficCar) => void } {
  const [kx, kz] = [at.x - Math.sin(at.yaw) * h.kp, at.z - Math.cos(at.yaw) * h.kp];
  const group = new THREE.Group();
  const tractor = h.tractor();
  bakeGroup(tractor);
  tractor.position.z = -h.kp;
  group.add(tractor);
  const trailer = new THREE.Group();
  const body = h.trailer();
  bakeGroup(body);
  trailer.add(body);
  trailer.position.set(kx, at.y, kz);
  trailer.rotation.y = at.yaw;
  scene.add(trailer);
  const rig: TrailerRig = { trailer, psi: at.yaw, kp: h.kp, L: h.L, mid: h.mid, hl: h.tl - 0.2, hw: h.thw, max: h.max, kx, kz, ready: false, live: true, activate: () => {}, colliders: [] };
  return {
    group,
    car: { kind: undefined, color: undefined, spec: h.spec, halfWidth: h.hw, label: h.label, seatAt: new THREE.Vector3(h.seat.x, h.seat.y, h.seat.z - h.kp), empty: true, parked: true, rig },
    made: (tc) => {
      rigs.push(tc);
      rig.left = () => {
        rigs.splice(rigs.indexOf(tc), 1);
        trailer.removeFromParent();
        trailer.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      };
    },
  };
}

export interface VehicleSpawn {
  /** A fresh model of the vehicle: faces +z, wheels on y = 0, origin wherever the model has it. */
  build: () => THREE.Group;
  /** The model that stands in its place once Lou has taken it, when that is not the one that stood there (a catering truck lowers its box). */
  live?: () => THREE.Group;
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
  /** A script runs it until Lou takes it (see `scripts`); it then has no standing collider and is not part of the baked street. */
  script?: ScriptOpts;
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
  if (o.script) {
    bakeFlat(still);
    b.scene.add(still);
  } else b.add(still);
  const shadow = shadowWhenNear(still);
  const mesh = new THREE.Group();
  mesh.position.set(o.x + sn * o.cz, 0, o.z + cs * o.cz);
  mesh.rotation.y = o.yaw;
  b.scene.add(mesh);
  const colliders: PlatformBox[] = [];
  const hl = o.halfLen - 0.3;
  if (!o.script) {
    const ex = Math.abs(sn) * hl + Math.abs(cs) * o.halfWidth;
    const ez = Math.abs(cs) * hl + Math.abs(sn) * o.halfWidth;
    colliders.push(b.collider(mesh.position.x - ex, mesh.position.x + ex, mesh.position.z - ez, mesh.position.z + ez, 0, o.height, o.wall ?? true));
  }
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
  const activate = (): void => {
    if (sc) {
      sc.taken = true;
      still.visible = false;
    } else {
      // the baked copy goes first (the cut also takes the triangles of anything already in the scene), then the moving one stands in its place
      carveBox(b.scene, mesh.position.x, 0, mesh.position.z, o.yaw, hl + 0.35, o.halfWidth + 0.45, o.height + 0.3);
    }
    const model = (o.live ?? o.build)();
    bakeGroup(model);
    model.position.z = -o.cz;
    mesh.add(model);
    car.baked = false;
  };
  const sc: Scripted | null = o.script
    ? {
        still,
        taken: false,
        place: (x, z, ya, away) => {
          if (sc!.taken) return;
          const s = Math.sin(ya);
          const c = Math.cos(ya);
          still.position.set(x, 0, z);
          still.rotation.y = ya;
          still.visible = !away;
          shadow(x, z);
          car.away = away;
          mesh.position.set(x + s * o.cz, 0, z + c * o.cz);
          mesh.rotation.y = ya;
        },
      }
    : null;
  sleeping.set(car, { colliders, activate });
  if (sc && o.script) {
    const home = o.script.home;
    const far = o.script.far;
    scripts.set(car, sc);
    car.restoreWhen = (cat) => cat.distanceTo(home) > far;
    car.restore = () => {
      while (mesh.children.length) mesh.remove(mesh.children[0]);
      sc.taken = false;
      still.visible = true;
      car.baked = true;
      car.hijacked = false;
      car.parked = true;
      car.empty = true;
      car.speed = 0;
      mesh.rotation.set(0, mesh.rotation.y, 0);
      mesh.position.y = 0;
      sleeping.set(car, { colliders: [], activate });
    };
  }
  queue.push(car);
  return car;
}

/** A delivery box truck that Lou can take (livery 0..5 = the company name on its sides); (x, z) is the model's origin, the cab toward `yaw`. */
export function spawnBoxTruck(b: WorldBuilder, livery: number, x: number, z: number, yaw: number, wall = true): TrafficCar {
  return spawnVehicle(b, {
    build: () => buildBoxTruck({ livery }),
    live: () => buildBoxTruck({ livery, open: true }),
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
    live: () => buildShuttle({ open: true }),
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
