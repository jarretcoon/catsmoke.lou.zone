// What a tile is built from at each density (streaming PR 5a-2; plan section 8, budget.ts).
//
// A tile's blob always holds the whole tile (pack.ts); how much of it is built depends on how far the player is (budget.ts `densityAt`): a DENSE
// tile builds every building and road, a LIGHT tile (farther out, where nobody sees a window) only the buildings that matter from a distance,
// at most `LIGHT_BUILDINGS`, and the widest roads, at most `LIGHT_ROADS`: the probe's light tile (60 and 40). "Matter" is the bulk a far eye sees:
// footprint times height for a building, width times length for a road; ties go to the earlier shape, so the same blob always thins the same way.
// What is kept stays in its original order.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import { BUILDING_STRIDE, ROAD_STRIDE } from './pack.ts';

/** The most a light tile builds: the oldest phone's probe tile (50 KB of GPU memory against 315 KB for a dense one). */
export const LIGHT_BUILDINGS = 60;
export const LIGHT_ROADS = 40;

/** A tile as it is built: dense or light (budget.ts also has 'none': nothing is built and nothing is asked for). */
export type BuiltDensity = 'dense' | 'light';

/** How many buildings and roads a tile with these counts builds at this density. */
export function builtCounts(buildings: number, roads: number, density: BuiltDensity): { buildings: number; roads: number } {
  if (!(buildings >= 0) || !(roads >= 0)) throw new Error(`tileShape: ${buildings} buildings and ${roads} roads`);
  return density === 'dense' ? { buildings, roads } : { buildings: Math.min(buildings, LIGHT_BUILDINGS), roads: Math.min(roads, LIGHT_ROADS) };
}

/** The `keep` shapes with the highest score, in their original order (flat array, `stride` numbers a shape). A tie keeps the earlier shape. */
function keepBest(flat: Float32Array, stride: number, keep: number, score: (a: Float32Array, at: number) => number): Float32Array {
  const n = flat.length / stride;
  if (keep >= n) return flat;
  const order: number[] = [];
  for (let i = 0; i < n; i++) order.push(i);
  const s = order.map((i) => score(flat, i * stride));
  order.sort((a, b) => s[b] - s[a] || a - b);
  const chosen = order.slice(0, keep).sort((a, b) => a - b);
  const out = new Float32Array(chosen.length * stride);
  chosen.forEach((from, to) => out.set(flat.subarray(from * stride, from * stride + stride), to * stride));
  return out;
}

/** Thins decoded tile geometry (pack.ts `decodeTile`) to what a density builds. A dense tile comes back as it is (the same arrays). */
export function thinTile(t: { buildings: Float32Array; roads: Float32Array }, density: BuiltDensity): { buildings: Float32Array; roads: Float32Array } {
  if (density === 'dense') return { buildings: t.buildings, roads: t.roads };
  return {
    // x, z, w, d, height, tint: footprint times height
    buildings: keepBest(t.buildings, BUILDING_STRIDE, LIGHT_BUILDINGS, (a, i) => a[i + 2] * a[i + 3] * a[i + 4]),
    // x1, z1, x2, z2, width: width times length
    roads: keepBest(t.roads, ROAD_STRIDE, LIGHT_ROADS, (a, i) => a[i + 4] * Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1])),
  };
}
