/**
 * The covered footbridge from the Venetian's convention halls over Koval Lane to the Sphere's atrium: where its floor, walls and stairs are. World metres
 * (offsets from the dome's axis), heights over the plaza. Pure numbers: the drawing (heroSphereBridge.ts), the ground under Lou and the walk proof all read
 * this. The line follows the map (OpenStreetMap way/1197488766); the two outside stairs are ours, so that it leads from street to street.
 */
import { BRIDGE, WALL_OUT, Y, toXZ } from './inside/plan.ts';
import type { Span } from './inside/plan.ts';

const CX = 955.7;
const CZ = -704;
/** The dome's axis: what PATH is measured from. */
export const AXIS = [CX, CZ] as const;
const at = (r: number): [number, number] => toXZ(Math.sin(BRIDGE.phi) * r, Math.cos(BRIDGE.phi) * r);
/** Its middle line. The first point is just off the halls' east wall. */
export const PATH: ReadonlyArray<readonly [number, number]> = [
  ...([[755, -806], [773, -805], [795, -808], [811, -812], [835, -808], [845, -800], [862, -777]] as const).map(([x, z]) => [x - CX, z - CZ] as const),
  at(80), at(WALL_OUT - 0.1),
];
/** The floor over the lane (the underside clears it by 26 ft), half the way between the walls, the wall's thickness, the height of the way. */
export const DECK = 8.85;
export const HALF = 3.1;
export const WALL = 0.3;
export const HIGH = 3.2;
export const THICK = 0.9;

export const LENGTHS: readonly number[] = PATH.reduce<number[]>((a, p, i) => (i ? [...a, a[i - 1] + Math.hypot(p[0] - PATH[i - 1][0], p[1] - PATH[i - 1][1])] : [0]), []);
/** It comes down to the atrium's floor along the last long stretch. */
const DOWN = [LENGTHS[6] - 6, LENGTHS[7]] as const;
export function deckY(u: number): number {
  const k = Math.min(1, Math.max(0, (u - DOWN[0]) / (DOWN[1] - DOWN[0])));
  return DECK + (Y.l2 - DECK) * k;
}

/** An outside stair: it leaves the bridge at `u` through a gap in the wall on `side` and goes down along it (`dir`: with the line or against). */
export interface Stair {
  u: number;
  side: 1 | -1;
  dir: 1 | -1;
}
export const STAIRS: readonly Stair[] = [
  { u: 16.6, side: 1, dir: -1 },
  { u: LENGTHS[5] + 4, side: -1, dir: 1 },
];
export const GATE = 1.2;
/** From the bridge's middle: the landing's far edge, the stair's near and far edge. */
export const STEP_IN = HALF + WALL + 0.25;
export const STEP_OUT = STEP_IN + 2.4;
export const STEPS = 45;
export const TREAD = 0.3;
export const RISE = DECK / STEPS;
export const RAIL = 1.05;

/** Where a point is along the line: [metres along, metres to its right (south going east)], nearest stretch first. */
export function along(x: number, z: number): [number, number] {
  let best: [number, number] = [0, Infinity];
  let bestD = Infinity;
  for (let i = 1; i < PATH.length; i++) {
    const [ax, az] = PATH[i - 1];
    const len = LENGTHS[i] - LENGTHS[i - 1];
    const dx = (PATH[i][0] - ax) / len;
    const dz = (PATH[i][1] - az) / len;
    const raw = (x - ax) * dx + (z - az) * dz;
    // (the two ends are cut square)
    if ((i === 1 && raw < 0) || (i === PATH.length - 1 && raw > len)) continue;
    const q = Math.min(len, Math.max(0, raw));
    const ox = x - ax - dx * q;
    const oz = z - az - dz * q;
    const d = Math.hypot(ox, oz);
    if (d < bestD) {
      bestD = d;
      best = [LENGTHS[i - 1] + q, (dx * oz - dz * ox >= 0 ? 1 : -1) * d];
    }
  }
  return best;
}
/** The point `u` along and `v` to the right of the line. */
export function point(u: number, v: number): [number, number] {
  let i = 1;
  while (i < PATH.length - 1 && u > LENGTHS[i]) i++;
  const len = LENGTHS[i] - LENGTHS[i - 1];
  const dx = (PATH[i][0] - PATH[i - 1][0]) / len;
  const dz = (PATH[i][1] - PATH[i - 1][1]) / len;
  const q = u - LENGTHS[i - 1];
  return [PATH[i - 1][0] + dx * q - dz * v, PATH[i - 1][1] + dz * q + dx * v];
}

/** What is solid over a point (offsets from the dome's axis). */
export function bridgeSpans(x: number, z: number, out: Span[] = []): Span[] {
  out.length = 0;
  const [u, v] = along(x, z);
  const d = Math.abs(v);
  if (d > STEP_OUT + 0.3) return out;
  const y = deckY(u);
  for (const s of STAIRS) {
    if (v * s.side < HALF) continue;
    const w = (u - s.u) * s.dir; // along the stair, down it
    if (d <= HALF + WALL || d < STEP_IN) {
      if (Math.abs(w) < GATE) out.push([y - THICK, y, false], [y + 2.7, y + HIGH + 0.6, true]); // the way out through the wall
      else if (d >= HALF + WALL && w >= GATE && w < GATE + STEPS * TREAD) out.push([-1, Math.max(0.2, DECK - Math.floor((w - GATE) / TREAD) * RISE) + RAIL, true]);
      if (out.length) return out;
      continue;
    }
    if (d > STEP_OUT + 0.2 || w < -GATE - 0.2 || w > GATE + STEPS * TREAD) continue;
    const edge = d > STEP_OUT || w < -GATE;
    if (w < GATE) out.push([y - 0.5, edge ? y + RAIL : y, edge]);
    else {
      const top = DECK - (Math.floor((w - GATE) / TREAD) + 1) * RISE;
      if (top > 0.02) out.push([Math.max(-1, top - 1), edge ? top + RAIL : top, edge]);
    }
    return out;
  }
  if (d > HALF + WALL) return out;
  if (d > HALF || u < 0.35) out.push([y - THICK, y + HIGH + 0.6, true]);
  else out.push([y - THICK, y, false], [y + HIGH, y + HIGH + 0.6, true]);
  return out;
}

/** From a stair's foot up, through the gate and along the bridge to the Sphere: the way on the ground plan, and its height along it. */
export function bridgeWalk(i: number): { points: number[]; height: (s: number) => number; length: number } {
  const st = STAIRS[i];
  const v = (st.side * (STEP_IN + STEP_OUT)) / 2;
  const top = st.u + st.dir * GATE;
  const run = STEPS * TREAD;
  const end = LENGTHS[LENGTHS.length - 1] - 0.4;
  const way = [point(top + st.dir * (run + 1.4), v), point(top, v), point(st.u, v), point(st.u, 0)];
  const flat = 1.4 + run;
  const before = flat + GATE + Math.abs(v);
  LENGTHS.forEach((l, k) => l > st.u + 0.5 && l < end - 0.5 && way.push([PATH[k][0], PATH[k][1]]));
  way.push(point(end, 0));
  return {
    points: way.flat(),
    length: before + end - st.u,
    height: (s) => (s < 1.4 ? 0 : s < flat ? (DECK * (s - 1.4)) / run : s < before ? DECK : deckY(st.u + s - before)),
  };
}
