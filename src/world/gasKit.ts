// A gas station into the parts of a block of buildings (buildingGen.ts addBuilding): the canopy with its band and its lit ceiling, the islands with their pumps, and the
// board with the prices by the street. Two materials: the shared picture ('gas', lit at night) and plain paint.
import signs from '../../data/street/gas-signs.json' with { type: 'json' };
import type { Parts, Part } from './buildingGen.ts';
import { BAND_M, PUMP } from './gasPlan.ts';
import type { Station } from './gasPlan.ts';
import { SHEET, TILES } from './gasPaint.ts';
import type { Tile } from './gasPaint.ts';
import { hash32 } from './hash.ts';

type Rgb = readonly [number, number, number];
type P = readonly [number, number, number];
const [WHITE, CONCRETE, GREY, DARK, YELLOW, BLUE, DECK]: Rgb[] = [[0.8, 0.8, 0.78], [0.42, 0.4, 0.37], [0.5, 0.51, 0.52], [0.03, 0.03, 0.035], [0.8, 0.5, 0.03], [0.04, 0.12, 0.3], [0.5, 0.49, 0.46]];
const NONE: Rgb = [1, 1, 1];
/** The slab lies over the car park's paint. */
const PAD_Y = 0.03;

/** Where the price board of an outline of the map stands (world metres) and the way its faces look. */
const BOARDS: ReadonlyMap<string, readonly [x: number, z: number, yaw: number]> = new Map((signs.signs as [string, number, number, number][]).map(([id, x, z, yaw]) => [id, [x, z, yaw]]));
export const boardOf = (id: string): readonly [x: number, z: number, yaw: number] | undefined => BOARDS.get(id);
/** The board: how wide, where it begins and how it divides into the name and the prices. */
export const BOARD = { wide: 2.4, from: 2.1, prices: 3.44, name: 0.6, thick: 0.34 } as const;

const partOf = (parts: Parts, key: string): Part => {
  let p = parts.get(key);
  if (!p) parts.set(key, (p = { pos: [], nrm: [], uv: [], col: [], idx: [] }));
  return p;
};
/** A flat face from its lower left corner as one looks at it. */
function face(p: Part, a: P, along: P, up: P, tile: Tile | null, col: Rgb): void {
  const n = [along[1] * up[2] - along[2] * up[1], along[2] * up[0] - along[0] * up[2], along[0] * up[1] - along[1] * up[0]];
  const l = Math.hypot(...n) || 1;
  const base = p.pos.length / 3;
  const [u0, u1, v0, v1] = tile ? [tile[0] / SHEET.w, (tile[0] + tile[2]) / SHEET.w, 1 - (tile[1] + tile[3]) / SHEET.h, 1 - tile[1] / SHEET.h] : [0, 0, 0, 0];
  for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    p.pos.push(a[0] + along[0] * s + up[0] * t, a[1] + along[1] * s + up[1] * t, a[2] + along[2] * s + up[2] * t);
    p.nrm.push(n[0] / l, n[1] / l, n[2] / l);
    p.uv.push(s ? u1 : u0, t ? v1 : v0);
    p.col.push(...col);
  }
  p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
/** A box that stands at (x, z), `l` metres along (dx, dz) and `w` across; what each pair of its sides shows. */
function box(gas: Part, paint: Part, at: { x: number; z: number; dx: number; dz: number }, l: number, w: number, y0: number, y1: number, col: Rgb, front: Tile | null = null, end: Tile | null = null): void {
  const { x, z, dx, dz } = at;
  const c = (u: number, v: number): P => [x + dx * u - dz * v, y0, z + dz * u + dx * v];
  const up: P = [0, y1 - y0, 0];
  const go = (a: P, b: P, t: Tile | null): void => face(t ? gas : paint, a, [b[0] - a[0], 0, b[2] - a[2]], up, t, t ? NONE : col);
  const [h, k] = [l / 2, w / 2];
  go(c(-h, k), c(h, k), front);
  go(c(h, -k), c(-h, -k), front);
  go(c(h, k), c(h, -k), end);
  go(c(-h, -k), c(-h, k), end);
  const [a, b, e] = [c(-h, k), c(h, k), c(-h, -k)];
  face(paint, [a[0], y1, a[2]], [b[0] - a[0], 0, b[2] - a[2]], [e[0] - a[0], 0, e[2] - a[2]], null, col);
}

/** Everything of a station; its canopy's top is at `high`. `inWay`: a lane runs there. `board` in the block's own metres. Returns what stands in the way: points, half a metre apart at most. */
export function addGas(parts: Parts, s: Station, high: number, id: string, inWay: (x: number, z: number) => boolean, board?: readonly [x: number, z: number, yaw: number]): [number, number][] {
  const [gas, paint] = [partOf(parts, 'gas'), partOf(parts, 'paint')];
  const solid: [number, number][] = [];
  const under = high - BAND_M;
  const c = (u: number, v: number, y: number): P => [s.x + s.dx * u - s.dz * v, y, s.z + s.dz * u + s.dx * v];
  const [h, k] = [s.long / 2, s.wide / 2];

  // the band: the name in the middle of each side, the plain band to the corners
  const named = BAND_M * (TILES.name(s.brand)[2] / TILES.name(s.brand)[3]);
  for (const [a, b] of [[c(-h, k, under), c(h, k, under)], [c(h, -k, under), c(-h, -k, under)], [c(h, k, under), c(h, -k, under)], [c(-h, -k, under), c(-h, k, under)]] as const) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const on = (d: number): P => [a[0] + ((b[0] - a[0]) * d) / len, under, a[2] + ((b[2] - a[2]) * d) / len];
    const piece = (d0: number, d1: number, tile: Tile): void => {
      const [p, q] = [on(d0), on(d1)];
      face(gas, p, [q[0] - p[0], 0, q[2] - p[2]], [0, BAND_M, 0], tile, NONE);
    };
    const gap = (len - named) / 2;
    if (gap < 0.3) piece(0, len, TILES.band(s.brand));
    else {
      piece(0, gap, TILES.band(s.brand));
      piece(gap, len - gap, TILES.name(s.brand));
      piece(len - gap, len, TILES.band(s.brand));
    }
  }
  const lid = (u0: number, u1: number, v0: number, v1: number, y: number, down: boolean, p: Part, tile: Tile | null, col: Rgb): void => {
    const [a, b, e] = down ? [c(u0, v0, y), c(u1, v0, y), c(u0, v1, y)] : [c(u0, v1, y), c(u1, v1, y), c(u0, v0, y)];
    face(p, a, [b[0] - a[0], 0, b[2] - a[2]], [e[0] - a[0], 0, e[2] - a[2]], tile, col);
  };
  lid(-h, h, -k, k, high - 0.12, false, paint, null, DECK);
  const [nu, nv] = [Math.max(1, Math.round(s.long / 4.6)), Math.max(1, Math.round(s.wide / 4.6))];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) lid(-h + (i * s.long) / nu, -h + ((i + 1) * s.long) / nu, -k + (j * s.wide) / nv, -k + ((j + 1) * s.wide) / nv, under + 0.1, true, gas, TILES.ceiling, NONE);

  // concrete under it all, a little further than the canopy; where a lane runs through, the lane
  const [pu, pv] = [s.long + 3, s.wide + 3];
  const [mu, mv] = [Math.max(1, Math.round(pu / 4.4)), Math.max(1, Math.round(pv / 4.4))];
  for (let i = 0; i < mu; i++) for (let j = 0; j < mv; j++) {
    const [u0, u1, v0, v1] = [-pu / 2 + (i * pu) / mu, -pu / 2 + ((i + 1) * pu) / mu, -pv / 2 + (j * pv) / mv, -pv / 2 + ((j + 1) * pv) / mv];
    if ([[u0, v0], [u1, v0], [u0, v1], [u1, v1], [(u0 + u1) / 2, (v0 + v1) / 2]].some(([u, v]) => { const [x, , z] = c(u, v, 0); return inWay(x, z); })) continue;
    lid(u0, u1, v0, v1, PAD_Y, false, gas, TILES.slab, NONE);
  }

  for (const q of s.islands) {
    box(gas, paint, q, q.half * 2 + 0.9, 1.15, 0, 0.1, CONCRETE);
    for (const e of [-1, 1]) {
      const at = { x: q.x + q.dx * (q.half + 0.2) * e, z: q.z + q.dz * (q.half + 0.2) * e, dx: q.dx, dz: q.dz };
      box(gas, paint, at, 0.16, 0.16, 0.1, 1, YELLOW);
      solid.push([at.x, at.z]);
    }
    for (const [x, z] of q.pumps) {
      const at = { x, z, dx: q.dx, dz: q.dz };
      box(gas, paint, at, PUMP.long, PUMP.thick, 0.1, PUMP.high - 0.36, GREY, TILES.pump, TILES.side);
      box(gas, paint, at, PUMP.long + 0.12, PUMP.thick + 0.1, PUMP.high - 0.36, PUMP.high, WHITE, TILES.cap(s.brand), TILES.cap(s.brand));
      // the hoses hang in front of either face
      for (const v of [-1, 1]) for (const u of [-0.36, 0.36]) box(gas, paint, { x: x + q.dx * u - q.dz * v * (PUMP.thick / 2 + 0.05), z: z + q.dz * u + q.dx * v * (PUMP.thick / 2 + 0.05), dx: q.dx, dz: q.dz }, 0.045, 0.045, 0.42, 1.75, DARK);
      solid.push([x - q.dx * 0.25, z - q.dz * 0.25], [x + q.dx * 0.25, z + q.dz * 0.25]);
    }
    for (const [x, z] of q.columns) {
      box(gas, paint, { x, z, dx: q.dx, dz: q.dz }, 0.42, 0.42, 0.1, under + 0.1, WHITE);
      // a bin and a bucket for the windows beside it
      box(gas, paint, { x: x + q.dx * 0.55, z: z + q.dz * 0.55, dx: q.dx, dz: q.dz }, 0.4, 0.42, 0.1, 0.95, BLUE);
      solid.push([x, z]);
    }
  }
  if (!s.islands.length) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [x, , z] = c(u * (h - 0.4), v * (k - 0.4), 0);
    box(gas, paint, { x, z, dx: s.dx, dz: s.dz }, 0.42, 0.42, 0, under + 0.1, WHITE);
    solid.push([x, z]);
  }

  if (board) {
    const [x, z, yaw] = board;
    const at = { x, z, dx: Math.cos(yaw), dz: -Math.sin(yaw) };
    const mid = BOARD.from + BOARD.prices;
    box(gas, paint, at, BOARD.wide, BOARD.thick, BOARD.from, mid, DARK, TILES.price(hash32(id) % 3));
    box(gas, paint, at, BOARD.wide, BOARD.thick, mid, mid + BOARD.name, DARK, TILES.name(s.brand), TILES.band(s.brand));
    for (const u of [-0.85, 0.85]) {
      const foot = { ...at, x: x + at.dx * u, z: z + at.dz * u };
      box(gas, paint, foot, 0.22, 0.22, 0, BOARD.from, GREY);
      solid.push([foot.x, foot.z]);
    }
    // its underside
    const [p, q] = [{ x: x - (at.dx * BOARD.wide) / 2, z: z - (at.dz * BOARD.wide) / 2 }, BOARD.thick / 2];
    face(paint, [p.x + at.dz * q, BOARD.from, p.z - at.dx * q], [at.dx * BOARD.wide, 0, at.dz * BOARD.wide], [-at.dz * BOARD.thick, 0, at.dx * BOARD.thick], null, DARK);
  }
  return solid;
}
