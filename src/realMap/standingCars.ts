// A car that stands still is something Lou walks round, on the true-size map: the ones waiting beside the starts, the ones he leaves behind, a police car
// that has stopped, and the traffic that waits at a light. (The cars in the lots bring solids of their own.) The boxes are for his feet only: a car he drives still shoves a standing one along
// (driving.ts), so they are never put in the world's list.
// No browser and no three.js: checks/unit/standing-cars.test.mjs walks him into them.

import type { PlatformBox } from '../world/builder';

/** The part of a TrafficCar this reads. */
export interface StandingCar {
  readonly mesh: { readonly position: { x: number; y: number; z: number }; readonly rotation: { y: number } };
  readonly speed: number;
  readonly halfLen: number;
  readonly halfWidth?: number;
  readonly height?: number;
  readonly hijacked?: boolean;
  /** A trailer rig, and a vehicle that is still part of the baked street, have solids of their own. */
  readonly rig?: unknown;
  readonly baked?: boolean;
}

const HALF_WIDTH = 0.96; // world/carBody.ts CAR_HALF_WIDTH
const HEIGHT = 1.5;
/** `halfLen` is the drivers' own distance: 0.3 m longer than the body. */
const NOSE = 0.3;
/** Slower than this it stands (m/s). */
const STILL = 0.5;
/** Lou's half width (catPhysics.ts CAT_RADIUS) less 5 cm: somebody who only touches a side is not in the car. */
const LOU = 0.23;
/** How near a car matters to him in one frame. */
const NEAR = 14;

/** The part of a FarCar (world/carPool.ts) this reads: a car of the traffic, of which only a picture is drawn. */
export interface StreamCar {
  readonly kind: string;
  readonly halfLen: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly speed: number;
  readonly hidden: boolean;
  readonly taken: boolean;
  readonly parked: boolean;
  readonly src: { readonly live: boolean };
}
/** Half the width and the height of what is not the size of a car. */
const SIZE: Readonly<Record<string, readonly [number, number]>> = { bus: [1.28, 3.9], truck: [1.2, 3], van: [1.02, 2.2], limo: [0.98, 1.5], moto: [0.36, 1.1] };
/** The traffic that stands near `p`, in the shape standingCarBoxes reads. */
export function standingTraffic(stream: readonly StreamCar[], p: { x: number; z: number }): StandingCar[] {
  const out: StandingCar[] = [];
  for (const c of stream) {
    if (c.x - p.x > NEAR || p.x - c.x > NEAR || c.z - p.z > NEAR || p.z - c.z > NEAR) continue;
    if (c.parked || c.hidden || c.taken || !c.src.live || Math.abs(c.speed) > STILL) continue;
    const [halfWidth, height] = SIZE[c.kind] ?? [HALF_WIDTH, HEIGHT];
    out.push({ mesh: { position: c, rotation: { y: c.yaw } }, speed: c.speed, halfLen: c.halfLen, halfWidth, height });
  }
  return out;
}

/**
 * The boxes of the cars that stand near `p`. A car along a street is one box; a car at an angle is a row of small ones, because a solid here has no angle.
 * One he is already in (he got out of it, or it stopped on him) lets him out first.
 */
export function standingCarBoxes(cars: readonly StandingCar[], p: { x: number; y: number; z: number }): PlatformBox[] {
  const out: PlatformBox[] = [];
  for (const c of cars) {
    const { x, y, z } = c.mesh.position;
    if (c.hijacked || c.rig || c.baked || Math.abs(c.speed) > STILL || Math.abs(x - p.x) > NEAR || Math.abs(z - p.z) > NEAR) continue;
    const hl = c.halfLen - NOSE;
    const hw = c.halfWidth ?? HALF_WIDTH;
    const sin = Math.sin(c.mesh.rotation.y);
    const cos = Math.cos(c.mesh.rotation.y);
    const n = Math.min(Math.abs(sin), Math.abs(cos)) < 0.05 ? 1 : Math.ceil((2 * hl) / 0.5);
    const half = hl / n;
    const ex = Math.abs(sin) * half + Math.abs(cos) * hw;
    const ez = Math.abs(cos) * half + Math.abs(sin) * hw;
    const boxes: PlatformBox[] = [];
    for (let i = 0; i < n; i++) {
      const at = (2 * i + 1) * half - hl;
      const [cx, cz] = [x + sin * at, z + cos * at];
      boxes.push({ minX: cx - ex, maxX: cx + ex, minZ: cz - ez, maxZ: cz + ez, minY: y, topY: y + (c.height ?? HEIGHT), isWall: true });
    }
    const inside = boxes.some((b) => p.x + LOU > b.minX && p.x - LOU < b.maxX && p.z + LOU > b.minZ && p.z - LOU < b.maxZ && p.y < b.topY - 0.05);
    if (!inside) out.push(...boxes);
  }
  return out;
}
