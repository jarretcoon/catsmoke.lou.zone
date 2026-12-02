import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import type { WorldBuilder } from './builder';
import { car as buildCar, type CarKind } from './props';
import type { TrafficCar } from './strip';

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
  src: FarSource;
  /** Not drawn at the moment (waiting at the start of its lane, or fading in at the end of one): not there to steal. */
  hidden: boolean;
  /** A full car stands in for it: the district hides the instance and stops moving it. */
  taken: boolean;
  /** The full car is gone: the district brings the instance back at the start of its lane once nobody is looking. */
  freed: boolean;
  /** Not driving (a lot): never matters to the lane logic, but the car stays where it stood when freed. */
  parked: boolean;
}

/** A full car's length (props.car) by kind; the far models are close enough that reach and the prompt use these. */
const LENGTH: Record<CarKind, number> = { sedan: 4.7, suv: 5.0, taxi: 4.75, limo: 7.6, sport: 4.45 };

export const farCars: FarCar[] = [];

let scene: THREE.Scene | null = null;
let traffic: TrafficCar[] | null = null;

/** The world's traffic list, which promoted cars join (so queues, bumps and collisions treat them like any car). */
export function bindTraffic(list: TrafficCar[]): void {
  traffic = list;
}

export function makeFarCar(kind: CarKind, color: number, src: FarSource, parked = false): FarCar {
  return { kind, color, halfLen: LENGTH[kind] / 2 + 0.3, x: 0, y: 0, z: 0, yaw: 0, speed: 0, src, hidden: false, taken: false, freed: false, parked };
}

export function registerFarCars(b: WorldBuilder, cars: FarCar[]): void {
  scene = b.scene;
  for (const c of cars) farCars.push(c);
}

/** The instanced box models: 0 sedan, 1 SUV, anything bigger a van (built as an SUV); taxi yellow stays a taxi. */
export function farKind(model: number, color: number): CarKind {
  if (color === 0xf2c230 || color === 0xf4c430) return 'taxi';
  return model === 0 ? 'sedan' : 'suv';
}

/** Steal reach: the same rule for every car, full or far. */
export function stealReach(halfLen: number): number {
  return 5.4 + halfLen * 0.4;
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
  const built = buildCar(far.kind, far.color);
  bakeGroup(built.group);
  built.group.position.set(far.x, far.y, far.z);
  built.group.rotation.y = far.yaw;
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
    far,
  };
  far.taken = true;
  far.freed = false;
  traffic?.push(tc);
  return tc;
}

/** A promoted car is gone for good (ditched and far away): remove it and let its district take the instance back. */
export function releaseFarCar(tc: TrafficCar): void {
  const far = tc.far;
  if (!far) return;
  tc.mesh.parent?.remove(tc.mesh);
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
