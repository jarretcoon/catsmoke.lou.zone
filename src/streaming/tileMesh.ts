// The vertex arrays of one generated tile (streaming PR 5a-3; plan section 8 "per generated tile", the device probe 2 format).
//
// A tile is ONE mesh: every building is a box without a floor (4 walls and a roof, 20 vertices, 30 indices) and every road a flat quad (4 vertices,
// 6 indices), all in one set of typed arrays, so a dense tile (400 buildings, 120 roads) is 8,480 vertices, 12,720 indices and about 315 KB of GPU
// memory, and one draw call. The same numbers the probe measured on Jarret's oldest phone (budget.ts); keep them in step.
//
//   position   float32 x3   metres from the middle of the tile (the district origin): the geometry is local, as districtBuilder.ts requires
//   normal     float32 x3   one per face
//   uv         float32 x2   walls repeat a shared window atlas: 1 unit across is 4 m, 1 unit up is 3.5 m; a roof and a road sample one corner of it
//   color      uint8 x3     normalised: the building's tint from a 256-entry palette (walls), the same 40 darker (roof), dark grey (roads)
//   index      uint16, or uint32 when the tile has more than 65,535 vertices
//
// Pure (rule 0.2): numbers in, typed arrays out, the same bytes for the same tile. No three.js here: tileBuild.ts wraps the arrays.

import { BUILDING_STRIDE, ROAD_STRIDE } from './pack.ts';

export const BUILDING_VERTICES = 20;
export const BUILDING_INDICES = 30;
export const ROAD_VERTICES = 4;
export const ROAD_INDICES = 6;
/** A wall's texture repeats every this many metres across and up. */
export const WALL_UV_M = { across: 4, up: 3.5 };
/** A road sits this far above the ground so it is not drawn into it. */
export const ROAD_LIFT_M = 0.05;
export const ROAD_COLOR = [60, 60, 64] as const;
const ROOF_DARKER = 40;

/** The colour of a tint index, 0 to 255 (the plan's 256-entry palette, the device probe's): warm stone and sand, 120 to 183 red, 110 to 173 green, 100 to 115 blue; every tint its own colour. */
export function tintColor(tint: number): [number, number, number] {
  const t = tint & 255;
  return [120 + (t & 63), 110 + ((t >> 2) & 63), 100 + ((t >> 4) & 63)];
}

export interface TileArrays {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  color: Uint8Array;
  index: Uint16Array | Uint32Array;
  vertices: number;
  indices: number;
}

/** The vertices and indices of a tile with this many buildings and roads. */
export function tileArrayCounts(buildings: number, roads: number): { vertices: number; indices: number } {
  if (!(Number.isInteger(buildings) && buildings >= 0 && Number.isInteger(roads) && roads >= 0)) throw new Error(`tileMesh: ${buildings} buildings and ${roads} roads`);
  return { vertices: buildings * BUILDING_VERTICES + roads * ROAD_VERTICES, indices: buildings * BUILDING_INDICES + roads * ROAD_INDICES };
}

/** What the arrays of a tile take in memory, bytes (what the GPU holds once it has them, give or take padding). */
export function tileArrayBytes(buildings: number, roads: number): number {
  const c = tileArrayCounts(buildings, roads);
  return c.vertices * (12 + 12 + 8 + 3) + c.indices * (c.vertices > 65535 ? 4 : 2);
}

/**
 * The arrays for decoded tile geometry: flat `buildings` (x, z, w, d, height, tint) and `roads` (x1, z1, x2, z2, width), metres from the middle of
 * the tile (pack.ts `decodeTile`, tileShape.ts `thinTile`). A building stands on y = 0, centred on (x, z).
 */
export function buildTileArrays(buildings: ArrayLike<number>, roads: ArrayLike<number>): TileArrays {
  const nb = buildings.length / BUILDING_STRIDE;
  const nr = roads.length / ROAD_STRIDE;
  const { vertices, indices } = tileArrayCounts(nb, nr);
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const color = new Uint8Array(vertices * 3);
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  let v = 0;
  let ii = 0;
  // no array is made per quad: a dense tile is about 2,500 of them and a phone's garbage collector notices
  let cr = 0;
  let cg = 0;
  let cb = 0;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const put = (px: number, py: number, pz: number, u: number, w: number): void => {
    const p3 = v * 3;
    position[p3] = px;
    position[p3 + 1] = py;
    position[p3 + 2] = pz;
    normal[p3] = nx;
    normal[p3 + 1] = ny;
    normal[p3 + 2] = nz;
    color[p3] = cr;
    color[p3 + 1] = cg;
    color[p3 + 2] = cb;
    uv[v * 2] = u;
    uv[v * 2 + 1] = w;
    v++;
  };
  const quad = (
    ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number,
    fx: number, fy: number, fz: number, u1: number, v1: number, r: number, g: number, b: number,
  ): void => {
    const base = v;
    nx = fx;
    ny = fy;
    nz = fz;
    cr = r;
    cg = g;
    cb = b;
    put(ax, ay, az, 0, 0);
    put(bx, by, bz, u1, 0);
    put(cx, cy, cz, u1, v1);
    put(dx, dy, dz, 0, v1);
    index[ii++] = base;
    index[ii++] = base + 1;
    index[ii++] = base + 2;
    index[ii++] = base;
    index[ii++] = base + 2;
    index[ii++] = base + 3;
  };
  for (let i = 0; i < nb; i++) {
    const o = i * BUILDING_STRIDE;
    const x = buildings[o];
    const z = buildings[o + 1];
    const w = buildings[o + 2];
    const d = buildings[o + 3];
    const h = buildings[o + 4];
    const [r, g, b] = tintColor(buildings[o + 5]);
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const uw = w / WALL_UV_M.across;
    const ud = d / WALL_UV_M.across;
    const uh = h / WALL_UV_M.up;
    quad(x0, 0, z1, x1, 0, z1, x1, h, z1, x0, h, z1, 0, 0, 1, uw, uh, r, g, b); // south
    quad(x1, 0, z0, x0, 0, z0, x0, h, z0, x1, h, z0, 0, 0, -1, uw, uh, r, g, b); // north
    quad(x1, 0, z1, x1, 0, z0, x1, h, z0, x1, h, z1, 1, 0, 0, ud, uh, r, g, b); // east
    quad(x0, 0, z0, x0, 0, z1, x0, h, z1, x0, h, z0, -1, 0, 0, ud, uh, r, g, b); // west
    quad(x0, h, z1, x1, h, z1, x1, h, z0, x0, h, z0, 0, 1, 0, 0.01, 0.01, r - ROOF_DARKER, g - ROOF_DARKER, b - ROOF_DARKER); // roof
  }
  for (let i = 0; i < nr; i++) {
    const o = i * ROAD_STRIDE;
    const ax = roads[o];
    const az = roads[o + 1];
    const bx = roads[o + 2];
    const bz = roads[o + 3];
    const half = roads[o + 4] / 2;
    let dx = bx - ax;
    let dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const px = -dz * half;
    const pz = dx * half;
    quad(ax + px, ROAD_LIFT_M, az + pz, bx + px, ROAD_LIFT_M, bz + pz, bx - px, ROAD_LIFT_M, bz - pz, ax - px, ROAD_LIFT_M, az - pz, 0, 1, 0, 0.01, 0.01, ROAD_COLOR[0], ROAD_COLOR[1], ROAD_COLOR[2]);
  }
  return { position, normal, uv, color, index, vertices, indices };
}
