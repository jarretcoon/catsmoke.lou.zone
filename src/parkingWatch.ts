// The street's side of parking tickets (the rules are parking.ts): is his car by a hydrant or in a lane, the orange envelope under the wiper, and the yellow boot on the wheel.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { OwnedCar } from './garage.ts';
import type { OwnCars } from './ownCars';
import { booted, HYDRANT_M, LANE_M, type Parked, type Ticket, type Wrong } from './parking.ts';
import { overPools } from './world/drawOrder.ts';
import { hydrants } from './world/hydrants.ts';
import type { TrafficCar } from './world/strip';
import { trafficCalls } from './world/trafficCalls';

const HALF_W = 0.95;
/** How far a hydrant is from the side of the car (its middle line, and half its width off). */
function toHydrant(x: number, y: number, z: number, yaw: number, half: number): number {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  let best = Infinity;
  for (const list of hydrants) for (const h of list) {
    if (h.off || Math.abs(h.y - y) > 3) continue;
    const dx = h.x - x, dz = h.z - z, t = Math.max(-half, Math.min(half, dx * s + dz * c));
    best = Math.min(best, Math.hypot(dx - s * t, dz - c * t) - HALF_W);
  }
  return best;
}
function wrongAt(at: readonly number[], half: number): Wrong | null {
  const [x, y, z, yaw] = at;
  if (toHydrant(x, y, z, yaw, half) < HYDRANT_M) return 'hydrant';
  return y < 1 && (trafficCalls.hire?.laneOff(x, z) ?? Infinity) < LANE_M ? 'lane' : null;
}
/** His cars as the rules want to see them. */
export function parkedCars(cars: readonly OwnedCar[], own: OwnCars, lou: THREE.Vector3, driven: TrafficCar | null): Parked[] {
  return cars.filter((c) => c.at).map((c) => {
    const [x, , z] = c.at!, body = own.body(c.id);
    return { id: c.id, x, z, off: body ? Math.hypot(lou.x - x, lou.z - z) : Infinity, driven: !!driven && body === driven, minded: own.minded(c.id), wrong: () => wrongAt(c.at!, body?.halfLen ?? 2.3) };
  });
}

let mat: THREE.MeshStandardMaterial | null = null;
let boot: THREE.BufferGeometry | null = null;
let slip: THREE.BufferGeometry | null = null;
const YELLOW = 0xf2c018, STEEL = 0x55585c, ORANGE = 0xf0761e, PAPER = 0xf6f2e6;
function shapes(): void {
  if (mat) return;
  mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
  const tint = (g: THREE.BufferGeometry, color: number): THREE.BufferGeometry => {
    const c = new THREE.Color(color), n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
    return g.deleteAttribute('uv');
  };
  // the boot, its middle on the hub and its face out (+x): a dish over the hub, an arm down round the tyre, a jaw before it and one behind, and the lock
  const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), c);
  boot = mergeGeometries([
    tint(new THREE.CylinderGeometry(0.21, 0.25, 0.07, 20).rotateZ(-Math.PI / 2).translate(0.07, 0, 0), YELLOW),
    tint(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10).rotateZ(-Math.PI / 2).translate(0.13, 0, 0), STEEL),
    box(YELLOW, 0.08, -0.13, 0.21, 0.07, 0.11, 0.42, 0.55),
    box(YELLOW, -0.06, -0.24, 0.41, 0.34, 0.16, 0.06, 0.35),
    box(YELLOW, 0.08, -0.13, -0.21, 0.07, 0.11, 0.42, -0.55),
    box(YELLOW, -0.06, -0.24, -0.41, 0.34, 0.16, 0.06, -0.35),
    box(STEEL, 0.15, -0.1, 0.13, 0.05, 0.08, 0.1, 0.55),
  ])!;
  slip = mergeGeometries([box(ORANGE, 0, 0, 0, 0.26, 0.012, 0.15), box(PAPER, 0, 0.008, 0.01, 0.17, 0.006, 0.07)])!;
}
const UP = new THREE.Vector3(0, 1, 0);
const ray = new THREE.Raycaster();
/** Where the envelope lies: low on the windshield before the driver, found from above, and which way the glass faces there (both as the car has them). */
function glassAt(car: TrafficCar, x: number, half: number): { p: THREE.Vector3; n: THREE.Vector3 } {
  car.mesh.updateWorldMatrix(true, true);
  const inv = car.mesh.matrixWorld.clone().invert(), down = new THREE.Vector3(0, -1, 0);
  let best = { p: new THREE.Vector3(x, 1.05, half * 0.35), n: UP.clone() };
  // from the hood back: the first place that leans like glass
  for (let z = half * 0.75; z > -half * 0.1; z -= 0.08) {
    ray.set(new THREE.Vector3(x, 4, z).applyMatrix4(car.mesh.matrixWorld), down);
    const hit = ray.intersectObject(car.mesh, true).find((h) => h.face);
    if (!hit) continue;
    const n = hit.face!.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(inv), p = hit.point.clone().applyMatrix4(inv);
    if (n.y > 0.3 && n.y < 0.93 && n.z > 0.25 && p.y > 0.8) return { p: p.addScaledVector(n, 0.02), n };
    if (z > half * 0.3) best = { p: p.addScaledVector(n, 0.02), n: n.y > 0.5 ? n : UP.clone() };
  }
  return best;
}

/** The boot and the envelope, on the cars that have them and off those that do not. */
const worn = new WeakMap<TrafficCar, { boot?: THREE.Mesh; slip?: THREE.Mesh }>();
export function dress(cars: readonly OwnedCar[], own: OwnCars, all: readonly Ticket[], driven: TrafficCar | null): void {
  for (const c of cars) {
    const body = own.body(c.id);
    if (!body) continue;
    const has = worn.get(body) ?? {}, wantBoot = booted(all, c.id), wantSlip = body !== driven && all.some((t) => t.car === c.id);
    if (!has.boot === !wantBoot && !has.slip === !wantSlip) continue;
    shapes();
    const moto = body.kind === 'moto', half = body.halfLen - 0.3;
    const put = (geo: THREE.BufferGeometry, x: number, y: number, z: number, tilt = 0): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat!);
      m.position.set(x, y, z);
      m.rotation.x = tilt;
      m.castShadow = true;
      body.mesh.add(m);
      overPools(m);
      return m;
    };
    if (wantBoot && !has.boot) has.boot = put(boot!, moto ? 0.1 : 0.86, 0.34, half * (moto ? 0.68 : 0.62));
    if (!wantBoot && has.boot) has.boot.removeFromParent(), (has.boot = undefined);
    if (wantSlip && !has.slip) {
      const on = glassAt(body, moto ? 0 : 0.38, half);
      has.slip = put(slip!, on.p.x, on.p.y, on.p.z);
      has.slip.quaternion.setFromUnitVectors(UP, on.n);
    }
    if (!wantSlip && has.slip) has.slip.removeFromParent(), (has.slip = undefined);
    worn.set(body, has);
  }
}
