import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import { repairCar } from '../carDamage';
import type { PlatformBox, WorldBuilder } from './builder';
import { car as buildCar, type CarKind } from './props';
import { buildCar as buildVehicle, canOpenCar, driverSeat, hasTurningWheels, wearLou } from './vehicles';
import { overPools } from './drawOrder.ts';
import type { TrafficCar } from './strip';
import { carveGeometry, gridSteps, wantsGrid } from './carveGrid';

/**
 * Far cars: every car that is drawn as an instance (the freeway, Dean Martin Dr, Harmon Ave, the cross roads,
 * Sands Ave) or sits in a lot is a record here. The district that owns it keeps moving it and writes where it is;
 * nothing is built for it. When Lou grabs one, `promoteFarCar` builds a full car (the same model the Strip's
 * traffic uses) at exactly that spot and the district hides its instance for as long as the full car lives. So
 * every car he can see is a car he can steal, and nothing but the one in his hands costs more than an instance.
 */
export interface FarSource {
  /** The district is in range and moving its cars (its instances are drawn). */
  live: boolean;
}

export interface FarCar {
  kind: CarKind;
  color: number;
  /** Half the full car's length + 0.3 (what `TrafficCar.halfLen` will be), so reach and the prompt match. */
  halfLen: number;
  x: number;
  y: number;
  z: number;
  /** Heading as `rotation.y` (0 = south / +z). */
  yaw: number;
  speed: number;
  /** Shoved off its lane by a crash: metres along (latAx, latAz), the lane's sideways direction. Its district writes the offset into the pose and eases it back to 0. */
  lat: number;
  latAx: number;
  latAz: number;
  /** Speed scale after being hit (0 = stopped, below 0 = shoved back, above 1 = shoved along); its district eases it back to 1. */
  slow: number;
  /** Its lane speed (m/s) at slow = 1. */
  base: number;
  /** Seconds left that it keeps the speed it was shoved to (it doesn't try to get back to its lane speed while being pushed). */
  hold: number;
  src: FarSource;
  /** Not drawn at the moment (waiting at the start of its lane, or fading in at the end of one): not there to steal. */
  hidden: boolean;
  /** A full car stands in for it: the district hides the instance and stops moving it. */
  taken: boolean;
  /** The full car is gone: the district brings the instance back at the start of its lane once nobody is looking. */
  freed: boolean;
  /** Not driving (a lot): never matters to the lane logic, but the car stays where it stood when freed. */
  parked: boolean;
  /** Which plain model is drawn (nearCarDetail.ts SPECS), so it gets its close-up detail; none for cars that have their own. */
  look?: number;
  /** What it is called in the steal prompt, for one that is none of the plain kinds (a Metro cruiser). */
  label?: string;
  /** Such a car's own body, and what the traffic has to know about it. */
  special?: () => { group: THREE.Group; car: Partial<TrafficCar>; made?: (tc: TrafficCar) => void };
  /** Parked cars: take the car out of the world (zero its instance, or cut it out of the baked street) when it is promoted. */
  hide?: () => void;
}

/** A full car's length (props.car) by kind; the far models are close enough that reach and the prompt use these. */
const LENGTH: Record<CarKind, number> = { sedan: 4.58, suv: 4.78, taxi: 4.68, limo: 7.6, sport: 4.52, van: 5.4, bus: 12.2, pickup: 5.58, truck: 6.9, moto: 2.35, cobra: 3.9, gt40: 4.18, gt500: 4.72, roadster: 4.25 };

export const farCars: FarCar[] = [];

let scene: THREE.Scene | null = null;
let traffic: TrafficCar[] | null = null;

/** The world's traffic list, which promoted cars join (so queues, bumps and collisions treat them like any car). */
export function bindTraffic(list: TrafficCar[]): void {
  traffic = list;
}

export function makeFarCar(kind: CarKind, color: number, src: FarSource, parked = false): FarCar {
  return { kind, color, halfLen: LENGTH[kind] / 2 + 0.3, x: 0, y: 0, z: 0, yaw: 0, speed: 0, lat: 0, latAx: 1, latAz: 0, slow: 1, base: 10, hold: 0, src, hidden: false, taken: false, freed: false, parked };
}

export function registerFarCars(b: WorldBuilder, cars: FarCar[]): void {
  scene = b.scene;
  for (const c of cars) farCars.push(c);
}

/**
 * The far cars of a streamed district (a parked car of a car park): their numbers are WORLD metres (the district's local ones plus its frame), a promoted car is added to the real scene
 * (a district's own scene is a child of its mount, in local metres), and the cars leave the list again when the district unloads.
 */
export function registerDistrictFarCars(b: { hostScene: THREE.Scene; res: { onDispose(fn: () => void): void } }, cars: FarCar[]): void {
  scene = b.hostScene;
  for (const c of cars) farCars.push(c);
  b.res.onDispose(() => {
    const gone = new Set(cars);
    for (let i = farCars.length - 1; i >= 0; i--) if (gone.has(farCars[i])) farCars.splice(i, 1);
  });
}

/** Full cars that stand in a lane or are being driven by the cat: the cars the far traffic has to get round. */
const blockers: TrafficCar[] = [];

/** The full cars that stand in a lane or are being driven, as of this frame. */
export const roadBlockers = (): readonly TrafficCar[] => blockers;

/** Once a frame: which full cars are obstacles (abandoned, or the one Lou is in). */
export function refreshBlockers(): void {
  blockers.length = 0;
  if (!traffic) return;
  for (const t of traffic) if (t.parked || t.hijacked) blockers.push(t);
}

/**
 * Once a step, for every moving far car: it slows for a car stopped ahead of it in its lane and pulls out round it,
 * and otherwise its speed and lane offset ease back to normal (unless it is still being pushed).
 */
export function easeFarCar(f: FarCar, dt: number): void {
  if (f.hold > 0) f.hold -= dt;
  else f.slow += (1 - f.slow) * Math.min(1, dt * 0.7);
  let latGoal = 0;
  if (blockers.length) {
    const sn = Math.sin(f.yaw);
    const cs = Math.cos(f.yaw);
    // where its lane is (the pose without the dodge), so the dodge doesn't undo itself once it has pulled out
    const lx = f.x - f.latAx * f.lat;
    const lz = f.z - f.latAz * f.lat;
    const sideSign = cs * f.latAx - sn * f.latAz >= 0 ? 1 : -1; // does the lane's sideways direction point to this car's right?
    for (const t of blockers) {
      const dx = t.mesh.position.x - lx;
      const dz = t.mesh.position.z - lz;
      const along = dx * sn + dz * cs;
      if (along < -2 || along > 26 || Math.abs(t.mesh.position.y - f.y) > 2) continue;
      const across = dx * cs - dz * sn; // + = to its right
      if (Math.abs(across) > 2.3) continue;
      latGoal = (across >= 0 ? -3.4 : 3.4) * sideSign;
      const gap = along - t.halfLen - f.halfLen;
      // slow to a crawl as it comes up to it, but only until it is alongside; then it is free to go
      if (gap > -1 && gap < 14) f.slow = Math.min(f.slow, Math.max(0.2, (gap - 2) * 0.1));
      break;
    }
  }
  f.lat += (latGoal - f.lat) * Math.min(1, dt * (latGoal ? 1.6 : 1.2));
}

/** The instanced box models: 0 sedan, 1 SUV, anything bigger a van (built as an SUV); taxi yellow stays a taxi. For a district with models of its own (the Sphere's). */
export function farKind(model: number, color: number): CarKind {
  if (color === 0xf2c230 || color === 0xf4c430) return 'taxi';
  return model === 0 ? 'sedan' : 'suv';
}

/** The shared far models (westKit.getCarGeos, farCars.ts): 0 sedan, 1 SUV, 2 cargo van, which is a full van when Lou takes it, 3 pickup; taxi yellow stays a taxi. */
export function farKindShared(model: number, color: number): CarKind {
  if (model === 3) return 'pickup'; // a yellow pickup is no taxi
  if (color === 0xf2c230 || color === 0xf4c430) return 'taxi';
  return model === 0 ? 'sedan' : model === 1 ? 'suv' : 'van';
}

/** Steal reach: the same rule for every car, full or far. */
export function stealReach(halfLen: number): number {
  return 5.4 + halfLen * 0.4;
}

const STATIC_SRC: FarSource = { live: true };

/**
 * A parked car that is part of the baked street (a lot, a drive-thru, a taxi line, a garage deck): note where it
 * stands (call after it is placed). When Lou steals it the car's triangles are cut out of the baked meshes
 * and its collider moves out of the way, so the full car that takes its place is the only one left.
 */
export function noteParkedCar(b: WorldBuilder, g: THREE.Object3D, kind: CarKind, color: number, length: number, collider?: PlatformBox, look?: number): void {
  g.updateWorldMatrix(true, false);
  const pos = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld);
  const yaw = new THREE.Euler().setFromRotationMatrix(g.matrixWorld, 'YXZ').y;
  const far = makeFarCar(kind, color, STATIC_SRC, true);
  far.look = look;
  far.x = pos.x;
  far.y = pos.y;
  far.z = pos.z;
  far.yaw = yaw;
  far.hide = () => {
    g.visible = false;
    carve(b.scene, far, length / 2 + 0.1);
    if (collider) {
      collider.minX = collider.maxX = collider.minZ = collider.maxZ = 1e6;
      collider.minY = -2000;
      collider.topY = -1000;
    }
  };
  registerFarCars(b, [far]);
}

/** A parked car built by backOfHouse.parkedCar, which says what it is in `userData.park`. */
export function noteParkedGroup(b: WorldBuilder, g: THREE.Object3D, collider?: PlatformBox): void {
  const p = g.userData.park as { kind: CarKind; color: number; length: number; look: number } | undefined;
  if (p) noteParkedCar(b, g, p.kind, p.color, p.length, collider, p.look);
}

/** Cut a car's box out of every baked static mesh by collapsing the triangles whose centre is inside it. */
function carve(root: THREE.Object3D, far: FarCar, halfL: number, halfW = 1.08): void {
  carveBox(root, far.x, far.y, far.z, far.yaw, halfL, halfW, 2.3);
}

/** The same for any oriented box standing on y: centre (cx, cz), nose at `yaw`, `h` high (a truck is taller than a car). */
export function carveBox(root: THREE.Object3D, cx: number, y: number, cz: number, yaw: number, halfL: number, halfW: number, h: number): void {
  const box = { x: cx, y, z: cz, yaw, halfL, halfW, h };
  root.updateWorldMatrix(false, true);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || !m.geometry) return;
    carveGeometry(m.geometry, m.matrixWorld, box);
  });
}

/**
 * For the warm-up (src/carEnterWarm.ts): the grids of the big baked meshes under the given spots (a parked car's footprint), a slice at a
 * time, so that the carve of a steal there reads a few cells instead of every triangle (carveGrid.ts). Meshes the spots do not touch get none.
 */
export function* carveWarmSteps(spots: Array<{ x: number; z: number; reach: number }>): Generator<void> {
  if (!scene || !spots.length) return;
  scene.updateWorldMatrix(false, true);
  const todo: THREE.BufferGeometry[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !wantsGrid(m)) return;
    const e = m.matrixWorld.elements;
    if (!(e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0)) return;
    const geo = m.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    if (spots.some((s) => s.x + s.reach >= bb.min.x && s.x - s.reach <= bb.max.x && s.z + s.reach >= bb.min.z && s.z - s.reach <= bb.max.z) && !todo.includes(geo)) todo.push(geo);
  });
  for (const geo of todo) yield* gridSteps(geo);
}

/** The nearest far car in reach of `pos` (null when none), skipping any closer than `bestD` already. */
export function nearestFarCar(pos: THREE.Vector3, bestD = Infinity): FarCar | null {
  let best: FarCar | null = null;
  for (const c of farCars) {
    if (c.taken || c.hidden || !c.src.live) continue;
    const dx = c.x - pos.x;
    const dz = c.z - pos.z;
    if (dx * dx + dz * dz > 81) continue;
    const d = Math.hypot(dx, c.y - pos.y, dz);
    if (d < stealReach(c.halfLen) && d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

/** Build the full car for a far car, standing exactly where the instance was, and add it to the traffic. */
export function promoteFarCar(far: FarCar): TrafficCar {
  far.hide?.();
  const own = far.special?.();
  const built = own ? { group: own.group, length: far.halfLen * 2 - 0.6 } : buildCar(far.kind, far.color);
  if (!own) bakeGroup(built.group);
  built.group.position.set(far.x, far.y, far.z);
  built.group.rotation.y = far.yaw;
  overPools(built.group);
  scene!.add(built.group);
  const axis = Math.abs(Math.sin(far.yaw)) > 0.7 ? 'x' : 'z';
  const tc: TrafficCar = {
    mesh: built.group,
    laneX: NaN,
    dir: (axis === 'z' ? Math.cos(far.yaw) >= 0 : Math.sin(far.yaw) > 0) ? 1 : -1,
    speed: far.speed,
    cruise: far.speed,
    halfLen: built.length / 2 + 0.3,
    axis,
    kind: far.kind,
    color: far.color,
    far,
    ...own?.car,
  };
  own?.made?.(tc);
  far.taken = true;
  far.freed = false;
  traffic?.push(tc);
  return tc;
}

/** Lou's car: swap the closed body for one with a see-through cabin (seats, dash, wheel) so he shows at the wheel. */
export function openUpCar(tc: TrafficCar): void {
  if (tc.openUp && !tc.opened) {
    tc.openUp();
    overPools(tc.mesh);
    tc.openUp = undefined;
    tc.opened = true;
    return;
  }
  if (tc.color === undefined || !tc.kind || tc.mesh.userData.wheelRig) return;
  // the cabin: sedans, taxis and SUVs open up so he shows at the wheel; every kind of the shared body also gets wheels that steer and turn
  const open = !tc.opened && canOpenCar(tc.kind);
  const apart = hasTurningWheels(tc.kind);
  if (!open && !apart) return;
  const built = buildVehicle(tc.kind, tc.color, open || tc.opened === true, apart);
  bakeGroup(built.group);
  for (const ch of [...tc.mesh.children]) tc.mesh.remove(ch);
  for (const ch of [...built.group.children]) tc.mesh.add(ch);
  tc.mesh.userData.wheelRig = built.group.userData.wheelRig;
  tc.mesh.userData.wing = built.group.userData.wing;
  if (tc.owned) wearLou(tc.mesh);
  overPools(tc.mesh);
  if (open) tc.opened = true;
}

/** Out of the shop: no dents and no soot, and with `color` in that paint (the cabin stays as open as it was). */
export function renewCar(tc: TrafficCar, color?: number): void {
  repairCar(tc.mesh);
  tc.dmg = 0;
  if (color === undefined || tc.color === undefined || !tc.kind) return;
  tc.color = color;
  const built = buildVehicle(tc.kind, color, tc.opened === true, hasTurningWheels(tc.kind));
  bakeGroup(built.group);
  for (const ch of [...tc.mesh.children]) {
    tc.mesh.remove(ch);
    ch.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
  for (const ch of [...built.group.children]) tc.mesh.add(ch);
  tc.mesh.userData.wheelRig = built.group.userData.wheelRig;
  tc.mesh.userData.wing = built.group.userData.wing;
}

/** Where Lou stands in a car with an open cabin, or null when its body is closed. */
export function openSeat(tc: TrafficCar): THREE.Vector3 | null {
  return tc.opened && tc.kind ? driverSeat(tc.kind) : null;
}

/** A promoted car is gone for good (ditched and far away): remove it and let its district take the instance back. */
export function releaseFarCar(tc: TrafficCar): void {
  const far = tc.far;
  if (!far) return;
  tc.mesh.parent?.remove(tc.mesh);
  tc.rig?.left?.();
  repairCar(tc.mesh); // a dented car hands back its own geometry first, so it is disposed with the rest
  tc.mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.geometry.dispose();
  });
  if (traffic) {
    const i = traffic.indexOf(tc);
    if (i >= 0) traffic.splice(i, 1);
  }
  far.freed = true;
}
