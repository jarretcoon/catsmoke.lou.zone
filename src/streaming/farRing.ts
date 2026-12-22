// The far ring (streaming PR 10; plan section 0.1 row 5, section 4 "Seeing the real skyline"): the part of the world beyond the street and the
// mid band, drawn as a few merged meshes in a pass of its own. This file is the pure half: which cells of the ring a player at (x, z) needs, and
// the buildings of one cell. src/farRing.ts is the three.js half (the far camera, the pass, the material, the meshes); farRingFlag.ts reads `?farring=`.
//
// The ring is a quadtree of square cells aligned to the world's origin: 2 mile cells where the ring starts (1.5 mi out), 4 mile cells from 4 mi,
// 8 mile cells from 10 mi, out to 25 mi. A cell is subdivided while its nearest edge is closer than its own size, so a cell's size grows with its
// distance and the number of cells a player sees stays near 60 wherever they stand (`FAR_MAX_CELLS` is the test's ceiling): one draw call a cell,
// and three.js leaves out the ones behind the camera. A cell whose farthest corner is inside the inner radius is not needed (the street and mid
// bands are drawn there) and a cell whose nearest edge is past the outer radius is not needed either.
//
// What a cell holds is a list of buildings (x, z, w, d, height, tint: the same record a generated tile holds, pack.ts, metres from the cell's
// middle), merged into one mesh by tileMesh.ts. The real pack does not carry far cells yet (only synth-1 is in the bucket): `ghostBuildings` is
// the stand-in, a seeded skyline for `?farring=ghost` that stresses the pass, the depth and the cost at real distances before the data is baked
// (the plan's PR 9 does the same for the loader with a ghost map). It is a function of the cell's id alone, so it is the same on every machine.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import { BUILDING_STRIDE } from './pack.ts';
import { hashString, makeRng } from './rng.ts';

export const MILE_M = 1609.344;
/** The ring starts here: nearer than this the street and mid bands (districts) draw the world. */
export const FAR_INNER_M = 1.5 * MILE_M;
/** The ring ends here (the valley skyline: Summerlin, Henderson, the Spring Mountains' foot). */
export const FAR_OUTER_M = 25 * MILE_M;
/** Cell size by level, level 0 the finest: 2, 4 and 8 miles. */
export const FAR_CELL_M = [2 * MILE_M, 4 * MILE_M, 8 * MILE_M] as const;
/** The far camera's planes: near 300 m (1,000 ft: the street pass draws everything nearer), far past the ring's edge. The ratio is 150:1, which a 24-bit buffer holds. */
export const FAR_NEAR_PLANE_M = 300;
export const FAR_FAR_PLANE_M = 45000;
/** Fog density of the ring (exp2). Today's near fog is 0.0018, which is opaque by 1.5 km; this one leaves a 3 mile tower 70% visible and a 15 mile one as a haze. A first guess to be tuned on photographs. */
export const FAR_FOG_DENSITY = 0.00006;
/**
 * Where the street's fog meets the ring. The street pass's fog (0.0018) is opaque by 1.5 km, so the ground at the ring's inner edge is the fog colour; without this, a
 * tower just past the edge is 98% clear against a fully hazed street (a second fog band, seen in the seam check from the air). The ring is hazed to the fog colour at
 * FAR_INNER_M and clears over this many metres (the haze is gone at about 3 mi), so the haze is continuous across the edge and only then follows FAR_FOG_DENSITY.
 */
export const FAR_HAZE_M = 2400;
/** A cell is subdivided while its nearest edge is closer than this many of its own sizes. */
export const FAR_SPLIT = 1;
/** The most cells a player can ever need (the plan's "about 100 draw calls for the whole ring" is the ceiling; a camera sees about half of them). */
export const FAR_MAX_CELLS = 100;
/** The ghost skyline's cap on buildings in one cell: 100 buildings are 2,000 vertices a cell. */
export const GHOST_MAX_BUILDINGS = 100;

export interface FarCell {
  /** `level/ix/iz`, the cell's name (the same shape as a tile id, tiles.ts). */
  readonly id: string;
  readonly level: 0 | 1 | 2;
  readonly ix: number;
  readonly iz: number;
  readonly size: number;
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
  /** The cell's middle: the origin its buildings are measured from. */
  readonly cx: number;
  readonly cz: number;
}

export function farCell(level: 0 | 1 | 2, ix: number, iz: number): FarCell {
  const size = FAR_CELL_M[level];
  return {
    id: `${level}/${ix}/${iz}`,
    level,
    ix,
    iz,
    size,
    minX: ix * size,
    minZ: iz * size,
    maxX: (ix + 1) * size,
    maxZ: (iz + 1) * size,
    cx: (ix + 0.5) * size,
    cz: (iz + 0.5) * size,
  };
}

/** Distance from a point to the nearest point of a cell (0 inside). */
export function nearestEdge(c: FarCell, x: number, z: number): number {
  const dx = Math.max(c.minX - x, 0, x - c.maxX);
  const dz = Math.max(c.minZ - z, 0, z - c.maxZ);
  return Math.hypot(dx, dz);
}

/** Distance from a point to the farthest corner of a cell. */
export function farthestCorner(c: FarCell, x: number, z: number): number {
  const dx = Math.max(Math.abs(c.minX - x), Math.abs(c.maxX - x));
  const dz = Math.max(Math.abs(c.minZ - z), Math.abs(c.maxZ - z));
  return Math.hypot(dx, dz);
}

export interface SelectOptions {
  inner?: number;
  outer?: number;
  split?: number;
}

/**
 * The cells a player at (x, z) needs, nearest first (ties by id). A pure function of the position: the same place always asks for the same cells,
 * and a step of a few metres changes nothing (a cell changes only when the player crosses a threshold of its own size).
 */
export function selectFarCells(x: number, z: number, opts: SelectOptions = {}): FarCell[] {
  const inner = opts.inner ?? FAR_INNER_M;
  const outer = opts.outer ?? FAR_OUTER_M;
  const split = opts.split ?? FAR_SPLIT;
  const out: FarCell[] = [];
  const visit = (c: FarCell): void => {
    if (nearestEdge(c, x, z) > outer || farthestCorner(c, x, z) < inner) return;
    if (c.level > 0 && nearestEdge(c, x, z) < c.size * split) {
      const l = (c.level - 1) as 0 | 1;
      for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) visit(farCell(l, c.ix * 2 + dx, c.iz * 2 + dz));
      return;
    }
    out.push(c);
  };
  const root = FAR_CELL_M[2];
  for (let iz = Math.floor((z - outer) / root); iz <= Math.floor((z + outer) / root); iz++) {
    for (let ix = Math.floor((x - outer) / root); ix <= Math.floor((x + outer) / root); ix++) visit(farCell(2, ix, iz));
  }
  return out.map((c) => ({ c, d: nearestEdge(c, x, z) })).sort((a, b) => a.d - b.d || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0)).map((e) => e.c);
}

/** The ghost city's density at a distance from its middle (the world's origin: the Strip), 0 to 1: a dense core, a long thin edge. */
export function ghostDensity(r: number): number {
  return 0.06 + 0.7 * Math.exp(-((r / 14000) * (r / 14000)));
}

/**
 * The ghost skyline of one cell: a seeded block grid, 12 by 12 blocks a cell, at most one building a block, taller and denser near the city's middle;
 * a few towers. Flat records (x, z, w, d, height, tint), metres from the cell's middle, at most GHOST_MAX_BUILDINGS. The same cell is the same bytes.
 * Not a model of Las Vegas: a stand-in for the baked cells.
 */
export function ghostBuildings(c: FarCell): Float32Array {
  const rng = makeRng(hashString(`ghost|${c.id}`));
  const n = 12;
  const block = c.size / n;
  const buf: number[] = [];
  for (let j = 0; j < n && buf.length < GHOST_MAX_BUILDINGS * BUILDING_STRIDE; j++) {
    for (let i = 0; i < n && buf.length < GHOST_MAX_BUILDINGS * BUILDING_STRIDE; i++) {
      const x = c.minX + (i + 0.5) * block;
      const z = c.minZ + (j + 0.5) * block;
      const r = Math.hypot(x, z);
      const draw = rng(); // always drawn, so a change in density does not shift later blocks
      const pos = rng();
      const size = rng();
      const tall = rng();
      const tint = Math.floor(rng() * 256);
      if (draw > ghostDensity(r)) continue;
      // coarser cells merge more: footprints grow with the block, heights stay a city's
      const w = block * (0.35 + 0.35 * size);
      const d = block * (0.35 + 0.35 * (1 - size));
      const core = Math.exp(-((r / 6000) * (r / 6000)));
      const h = tall > 0.93 ? 90 + 260 * core * tall : 10 + 50 * tall * (0.4 + core);
      buf.push(x - c.cx + (pos - 0.5) * block * 0.25, z - c.cz + (size - 0.5) * block * 0.25, w, d, h, tint);
    }
  }
  return Float32Array.from(buf);
}
