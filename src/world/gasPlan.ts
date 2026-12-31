// The gas stations, on the roofs the map has for them (239 in the valley, most with their brand): where the islands, the pumps and the columns stand under each.
// gasKit.ts draws them, gasPaint.ts paints the picture they share. Where the price sign stands by the street is found by scripts/gas-signs.mjs and kept in
// data/street/gas-signs.json. No three.js, no DOM.
import type { Area, Ring } from './buildingGen.ts';

/** The brands with a row of their own in the picture; whoever else is on the map gets the last one, with no name on it. */
export const BRANDS = ['Chevron', 'Sinclair', '7-Eleven', 'Arco', 'Shell', '76', 'Circle K', 'Rebel', 'Smith’s', 'Maverik', 'Texaco', 'Gas'] as const;
export type Brand = (typeof BRANDS)[number];
export function brandOf(tags: Record<string, string | undefined>): Brand {
  const name = (tags.brand ?? tags.name ?? '').replace("'", '’').toLowerCase();
  return BRANDS.find((q) => name.startsWith(q.toLowerCase())) ?? 'Gas';
}

/** Under this the canopy's roof is held up; it is closed from here to its height. */
export const BAND_M = 1.05;
/** A pump: along its island, across it, up. */
export const PUMP = { long: 0.95, thick: 0.6, high: 2.15 } as const;
/** Cars pass between two islands: no less than this from the middle of one to the middle of the next. */
const PITCH = 7.4;
/** A canopy narrower than this has one row of pumps, along it. */
const ONE_ROW = 8;

export interface Island {
  /** Its middle and half its length; it runs across the canopy (or along a narrow one). District-local metres. */
  x: number;
  z: number;
  half: number;
  /** The way it runs, a unit vector. */
  dx: number;
  dz: number;
  pumps: [number, number][];
  columns: [number, number][];
}
export interface Station {
  brand: Brand;
  /** The canopy: its middle, its long way (a unit vector), its length and width. */
  x: number;
  z: number;
  dx: number;
  dz: number;
  long: number;
  wide: number;
  islands: Island[];
}

/** The smallest rectangle round an outline. */
function around(o: Ring): { x: number; z: number; dx: number; dz: number; long: number; wide: number } | null {
  let best: { x: number; z: number; dx: number; dz: number; long: number; wide: number } | null = null;
  for (let i = 0; i < o.length; i++) {
    const [p, q] = [o[i], o[(i + 1) % o.length]];
    const n = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (n < 1) continue;
    const [c, s] = [(q[0] - p[0]) / n, (q[1] - p[1]) / n];
    const us = o.map(([x, z]) => x * c + z * s);
    const vs = o.map(([x, z]) => z * c - x * s);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const [l, w] = [u1 - u0, v1 - v0];
    if (best && best.long * best.wide <= l * w + 1e-6) continue;
    const [um, vm] = [(u0 + u1) / 2, (v0 + v1) / 2];
    const mid = { x: um * c - vm * s, z: um * s + vm * c };
    best = l >= w ? { ...mid, dx: c, dz: s, long: l, wide: w } : { ...mid, dx: -s, dz: c, long: w, wide: l };
  }
  return best;
}
const areaOf = (o: Ring): number => Math.abs(o.reduce((s, [x, z], i) => s + x * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * z, 0)) / 2;

/** Roofs the map draws a second time over a canopy, or so near that they would stand in it. */
export const DOUBLED: ReadonlySet<string> = new Set(['way/1117020421', 'way/1417441558', 'way/279260862', 'way/279260863']);

/** Whether a point is under one of the canopies or right before it: nobody parks there. */
export const atPumps = (list: readonly Station[], room = 3) => (x: number, z: number): boolean => list.some((s) => Math.abs((x - s.x) * s.dx + (z - s.z) * s.dz) < s.long / 2 + room && Math.abs((z - s.z) * s.dx - (x - s.x) * s.dz) < s.wide / 2 + room);

/** The asphalt round a station, where the map says nothing: a car's length and a half on every side, under whatever else lies there. */
const YARD_M = 11;
export const stationYards = (list: readonly Area[]): Area[] => stationsAmong(list, [0, 0]).map((s) => {
  const [h, k] = [s.long / 2 + YARD_M, s.wide / 2 + YARD_M];
  const o = [[-h, -k], [h, -k], [h, k], [-h, k]].map(([u, v]): [number, number] => [s.x + s.dx * u - s.dz * v, s.z + s.dz * u + s.dx * v]);
  return { id: `pumps/${Math.round(s.x)},${Math.round(s.z)}`, k: 'yard', cls: 'fuel', tags: {}, polys: [{ o, h: [] }] };
});

/** The stations among these outlines, in the metres of a block whose middle is `origin`. */
export const stationsAmong = (list: readonly Area[], [ox, oz]: readonly [number, number]): Station[] => list.filter(isCanopy).flatMap((a) => stationOf(a.polys[0].o.map(([x, z]): [number, number] => [x - ox, z - oz]), a.tags, () => false) ?? []);

/** Whether an outline of the map is the roof over the pumps: one rectangle, no bigger than those are (the rest are shops that sell gas, or a shape of their own). */
export function isCanopy(a: Area): boolean {
  if (a.tags.amenity !== 'fuel' || a.k !== 'building' || a.polys.length !== 1) return false;
  const o = a.polys[0].o;
  const [r, m2] = [around(o), areaOf(o)];
  return !!r && r.wide > 4.5 && m2 > 45 && m2 < 1000 && m2 / (r.long * r.wide) > 0.93 && (a.cls === 'roof' || m2 < 620);
}

/** What stands under a canopy with this outline. `inWay` (x, z): a lane runs there. */
export function stationOf(o: Ring, tags: Record<string, string | undefined>, inWay: (x: number, z: number) => boolean): Station | null {
  const r = around(o);
  if (!r) return null;
  const at = (u: number, v: number): [number, number] => [r.x + u * r.dx - v * r.dz, r.z + u * r.dz + v * r.dx];
  const islands: Island[] = [];
  const add = (u: number, along: boolean, half: number, pumps: number[], columns: number[]): void => {
    const [x, z] = at(u, 0);
    const [dx, dz] = along ? [r.dx, r.dz] : [-r.dz, r.dx];
    const on = (t: number): [number, number] => [x + dx * t, z + dz * t];
    // the island is there as a whole or not at all: no pump without its curb, no curb in a lane
    for (let t = -half; t <= half + 0.01; t += half / 3) if (inWay(...on(t))) return;
    islands.push({ x, z, half, dx, dz, pumps: pumps.map(on), columns: columns.map(on) });
  };
  if (r.wide < ONE_ROW) {
    const n = Math.max(1, Math.round((r.long - 1) / 7));
    for (let i = 0; i < n; i++) add(((i + 0.5) / n - 0.5) * r.long, true, 1.7, [-0.55], [1.15]);
  } else {
    const n = Math.max(1, Math.floor((r.long - 1.5) / PITCH));
    const half = Math.min(4.4, r.wide / 2 - 2.1);
    for (let i = 0; i < n; i++) add(((i + 0.5) / n - 0.5) * r.long, false, half, half > 2.7 ? [-half + 1, half - 1] : [-half + 1], half > 2.7 ? [0] : [half - 0.45]);
  }
  // (a roof with no island under it still has something to stand on: its four corners)
  return { brand: brandOf(tags), ...r, islands };
}
