// S1 trees, the choosing half (pure: no three.js, so the unit tests and the lab read it). The planting is s1Trees.ts.
//
// The trees are the `natural=tree` nodes OpenStreetMap has for the Boulevard (committed with the area chunks, scripts/osm-areas.mjs), each standing where the mapper put it:
// a palm when the node says so (species, genus or leaf type), else a broadleaf desert tree (the mapper did not say which). Nothing is invented: no tree is placed where OSM
// has none. A tree is left out where something else stands (a building, water, a resort the Strip re-lay builds, the Welcome sign park) and on a carriageway or in the planted median
// (the road data plants its own palms there, so a mapped tree in it would be a second palm).
import { hash32, inRing } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';
import { S1_EXCLUDE } from './s1Frontage.ts';
import type { AreaChunk } from './s1Frontage.ts';
import type { Rect } from './s1Median.ts';
export interface Tree {
  /** District-local metres. */
  x: number;
  z: number;
  palm: boolean;
  h: number;
  seed: number;
}

/** Mapped trees closer than this are one tree drawn twice (two mappers, or a node on each side of a way). */
export const DUPLICATE_M = 1;

/**
 * The trees of the tile `tile` (world metres, half-open like a building's centroid), as district-local trees around `origin`. Pure and deterministic: sorted by z then x,
 * the height and the seed from the position when the mapper wrote no height.
 */
export function treesIn(
  tile: { x0: number; x1: number; z0: number; z1: number },
  origin: { x: number; z: number },
  chunks: readonly AreaChunk[],
  keepOut: readonly Rect[] = [],
  /** True where a tree must not stand (district-local): the road surfaces and the planted median, which the road data plants itself. */
  skip: (x: number, z: number) => boolean = () => false,
): Tree[] {
  const blocking: Area[] = [];
  for (const c of chunks) for (const a of c.areas) if (a.k === 'building' || a.k === 'part' || a.k === 'water') blocking.push(a);
  const nowhere = { id: 'tree', k: 'building', cls: 'yes', tags: {}, polys: [] } as unknown as Area;
  const rows: [number, number, number, number][] = [];
  for (const c of chunks) for (const t of c.trees ?? []) if (t[0] >= tile.x0 && t[0] < tile.x1 && t[1] >= tile.z0 && t[1] < tile.z1) rows.push(t);
  rows.sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
  const out: Tree[] = [];
  for (const [wx, wz, kind, height] of rows) {
    if (S1_EXCLUDE.some((e) => e.test(nowhere, wx, wz))) continue;
    if (blocking.some((a) => a.polys.some((p) => wx >= minOf(p.o, 0) && wx <= maxOf(p.o, 0) && wz >= minOf(p.o, 1) && wz <= maxOf(p.o, 1) && inRing([wx, wz], p.o) && !p.h.some((h) => inRing([wx, wz], h))))) continue;
    const x = wx - origin.x;
    const z = wz - origin.z;
    if (keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) continue;
    if (skip(x, z)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < DUPLICATE_M)) continue;
    const seed = hash32(`tree@${wx},${wz}`);
    const u = ((seed >>> 8) % 1000) / 1000;
    const palm = kind === 1;
    out.push({ x, z, palm, h: height > 0 ? height : palm ? 7.5 + u * 5 : 4.5 + u * 3, seed: seed % 1000 });
  }
  return out;
}

const minOf = (r: readonly (readonly number[])[], k: number): number => r.reduce((m, p) => Math.min(m, p[k]), Infinity);
const maxOf = (r: readonly (readonly number[])[], k: number): number => r.reduce((m, p) => Math.max(m, p[k]), -Infinity);
