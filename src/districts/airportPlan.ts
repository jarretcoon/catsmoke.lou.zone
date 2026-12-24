// Harry Reid International Airport on the true-size map, as plain numbers (no three.js: checks/unit/airport.test.mjs reads it in Node). The
// positions are OpenStreetMap's (data/osm/airport.json from scripts/airport-bake.mjs, and the area and road chunks); world metres, x east, z south.
import type { Chunk } from '../world/roadGen.ts';

export type Pt = [number, number];

export interface AirportData {
  boundary: Pt[];
  runways: { ends: string[]; a: Pt; b: Pt; width: number }[];
  taxiways: { w: number; lane: number; pts: Pt[] }[];
  aprons: Pt[][];
  stopways: { w: number; pts: Pt[] }[];
  helipads: Pt[];
  portals: { at: Pt; out: Pt; lanes: number }[];
}

export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Tile extends Box {
  id: string;
}

const grid = (name: string, xs: readonly number[], zs: readonly number[], skip: (b: Box) => boolean = () => false): Tile[] =>
  zs.slice(1).flatMap((z1, j) => xs.slice(1).map((x1, i) => ({ id: `${name}-${i + 1}-${j + 1}`, x0: xs[i], x1, z0: zs[j], z1 }))).filter((t) => !skip(t));

/** The airfield and the ground round it, from the fence on the Boulevard to the cargo ramp, Tropicana Avenue to past Sunset Road. */
export const GROUND_TILES: readonly Tile[] = grid('airport-ground', [0, 1300, 2600, 3800, 4900], [1450, 2900, 4300, 5750]);

/** The roads between the Strip's own road tiles (stripTiles.ts, S1) and the terminals. West of x 1,300 and north of S1's edge (z 2,300) is stripRoads'. */
export const ROAD_TILES: readonly Tile[] = [
  ...grid('airport-roads-n', [1300, 2200, 3150, 4100], [1450, 2300]),
  ...grid('airport-roads', [440, 1300, 2200, 3150, 4100], [2300, 3165, 4030, 4900]),
  ...grid('airport-roads-s', [1300, 2200, 3150], [4900, 5700]),
];

/** S1 (x -460 to 440 south of z 2,300) and the strip's blocks (west of x 1,300, north of z 3,150) lay their own ground cover. */
export const ownedByOthers = (x: number, z: number): boolean => (z >= 2300 && x >= -460 && x < 440) || (x < 1300 && z < 3150);

export const inBox = (b: Box, x: number, z: number): boolean => x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1;

export function inRing(x: number, z: number, r: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[i];
    const [bx, bz] = r[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

/** The part of a ring inside a box (Sutherland and Hodgman; a concave ring may keep edges along the box's side, which draw nothing). */
export function clipRing(ring: readonly Pt[], b: Box): Pt[] {
  let out = ring.slice() as Pt[];
  const edges: [0 | 1, number, number][] = [[0, b.x0, 1], [0, b.x1, -1], [1, b.z0, 1], [1, b.z1, -1]];
  for (const [axis, at, sign] of edges) {
    const from = out;
    out = [];
    for (let i = 0; i < from.length; i++) {
      const p = from[i];
      const q = from[(i + 1) % from.length];
      const pin = (p[axis] - at) * sign >= 0;
      const qin = (q[axis] - at) * sign >= 0;
      if (pin) out.push(p);
      if (pin !== qin) {
        const t = (at - p[axis]) / (q[axis] - p[axis]);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    if (out.length < 3) return [];
  }
  return out;
}

export interface Seg {
  a: Pt;
  b: Pt;
}

/** A polyline as pieces no longer than `step`, so each belongs to one tile by its middle. */
export function pieces(pts: readonly Pt[], step: number): Seg[] {
  const out: Seg[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) out.push({ a: [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n], b: [ax + ((bx - ax) * (k + 1)) / n, az + ((bz - az) * (k + 1)) / n] });
  }
  return out;
}

export const midOf = (s: Seg): Pt => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];

// ---------------------------------------------------------------- roads

type Way = Chunk['ways'][number];

/** The Airport Connector's long tunnel under the runways: not built (both mouths are shut, `portals`). */
export const isConnectorTunnel = (w: Way): boolean => w.tags.tunnel === 'yes' && w.cls === 'motorway' && w.tags.name === 'Airport Connector';

/** A service road on the airfield's side of the fence: nobody drives there, the ground tiles draw it. */
export const isAirside = (w: Way, boundary: readonly Pt[]): boolean => w.cls === 'service' && inRing(...(w.pts[w.pts.length >> 1] as Pt), boundary);

/**
 * The road chunks as the airport's road tiles read them. The map carries no drivable decks or cuttings yet (a deck is drawn but not solid, and
 * ground lies over a cutting), so every bridge and short underpass is laid flat at grade, where a car can use it.
 */
export function flatRoads(sets: readonly Chunk[], boundary: readonly Pt[]): Chunk[] {
  return sets.map((c) => ({
    ...c,
    ways: c.ways
      .filter((w) => !isConnectorTunnel(w) && !(w.k === 'road' && isAirside(w, boundary)))
      .map((w) => {
        if (!('tunnel' in w.tags) && !('cutting' in w.tags) && !('bridge' in w.tags) && !('layer' in w.tags)) return w;
        const { tunnel: _t, cutting: _c, bridge: _b, layer: _l, ...tags } = w.tags;
        return { ...w, tags };
      }),
  }));
}

const HALF: Record<string, number> = { motorway: 7, motorway_link: 4, trunk: 8, primary: 9, primary_link: 4, secondary: 7, secondary_link: 4, tertiary: 6, tertiary_link: 4, residential: 5, unclassified: 5 };
/** Half the paved width of a public road, metres (near enough to open the fence where one passes); null for a service road, whose gate stays shut. */
export function halfRoad(w: Way): number | null {
  const half = HALF[w.cls];
  if (half === undefined || w.k !== 'road') return null;
  const lanes = Number(w.tags.lanes);
  return lanes ? Math.max(half, lanes * 1.9) : half;
}

function nearSeg(x: number, z: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

/**
 * The fence along the field's edge, in runs of at most 4 m. It opens where a public road passes through and stops at a building that stands on
 * the line (the building is the wall there).
 */
export function fenceRuns(boundary: readonly Pt[], ways: readonly Way[], walls: readonly (readonly Pt[])[]): Seg[] {
  const roads: { a: Pt; b: Pt; half: number }[] = [];
  for (const w of ways) {
    const half = halfRoad(w);
    if (half === null) continue;
    for (let i = 1; i < w.pts.length; i++) roads.push({ a: w.pts[i - 1] as Pt, b: w.pts[i] as Pt, half });
  }
  // (only the road pieces that come anywhere near the line: thousands against thousands otherwise)
  const line = [...boundary, boundary[0]];
  const by = line.slice(1).map((c, i) => [Math.min(line[i][0], c[0]) - 20, Math.max(line[i][0], c[0]) + 20, Math.min(line[i][1], c[1]) - 20, Math.max(line[i][1], c[1]) + 20]);
  const close = roads.filter((r) => by.some(([x0, x1, z0, z1]) => Math.max(r.a[0], r.b[0]) >= x0 && Math.min(r.a[0], r.b[0]) <= x1 && Math.max(r.a[1], r.b[1]) >= z0 && Math.min(r.a[1], r.b[1]) <= z1));
  const edges = walls.flatMap((r) => r.map((p, i) => ({ a: p, b: r[(i + 1) % r.length] })));
  return pieces([...boundary, boundary[0]], 4).filter((s) => {
    const [x, z] = midOf(s);
    const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (close.some((r) => nearSeg(x, z, r.a, r.b) < r.half + len / 2 + 0.5)) return false;
    return !edges.some((e) => nearSeg(x, z, e.a, e.b) < 1.2) && !walls.some((r) => inRing(x, z, r));
  });
}

// ---------------------------------------------------------------- runway paint

export interface Stripe {
  /** Middle, unit direction along it, length and width. */
  x: number;
  z: number;
  dx: number;
  dz: number;
  len: number;
  w: number;
}

export interface Numeral {
  text: string;
  /** Middle of the number; (dx, dz) is the way a pilot landing on it looks. */
  x: number;
  z: number;
  dx: number;
  dz: number;
}

/** A runway's white paint: side stripes, a dashed centre line, at each end the threshold bars, the number, the aiming point and touchdown bars. */
export function runwayPaint(r: AirportData['runways'][number]): { stripes: Stripe[]; numbers: Numeral[] } {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
  const dx = (r.b[0] - r.a[0]) / len;
  const dz = (r.b[1] - r.a[1]) / len;
  const stripes: Stripe[] = [];
  const numbers: Numeral[] = [];
  const put = (along: number, off: number, l: number, w: number, from: Pt = r.a, ux = dx, uz = dz): void => {
    const s = along + l / 2;
    stripes.push({ x: from[0] + ux * s - uz * off, z: from[1] + uz * s + ux * off, dx: ux, dz: uz, len: l, w });
  };
  for (const side of [-1, 1]) for (let s = 0; s < len - 1; s += 60) put(s, side * (r.width / 2 - 1.2), Math.min(60, len - s), 0.9);
  for (let s = 130; s + 30 < len - 130; s += 50) put(s, 0, 30, 0.9);
  r.ends.slice(0, 2).forEach((text, end) => {
    const from = end === 0 ? r.a : r.b;
    const ux = end === 0 ? dx : -dx;
    const uz = end === 0 ? dz : -dz;
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) put(6, side * (3 + i * 3), 45, 1.7, from, ux, uz);
    numbers.push({ text, x: from[0] + ux * 80, z: from[1] + uz * 80, dx: ux, dz: uz });
    for (const side of [-1, 1]) {
      put(300, side * (r.width * 0.24), 45, 8, from, ux, uz);
      for (const s of [150, 450, 600]) for (let i = 0; i < (s < 500 ? 2 : 1); i++) put(s, side * (r.width * 0.2 + i * 3.4), 22, 1.8, from, ux, uz);
    }
  });
  return { stripes, numbers };
}

/** A number from 0 to 1 that depends only on where. */
export function chance(x: number, z: number, salt = 0): number {
  let h = Math.imul(Math.round(x * 10) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(z * 10) + salt * 7919, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- the west side: Signature, the hangars, Maverick

export const SIGNATURE_ID = 'way/276437574';
export const SIGNATURE_CANOPY_ID = 'way/276437575';
export const MAVERICK_ID = 'way/276437576';
/** The hangars on the west fence, with their outlines' heights when the map gives none. */
export const HANGAR_IDS = ['way/172577644', 'way/172577645', 'way/172577647', 'way/172577648', 'way/457939133'] as const;
/** The Signature ramp: the part of the west apron the business jets park on. */
export const RAMP_BOX: Box = { x0: 70, x1: 430, z0: 3400, z1: 3840 };

export interface Parked {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  /** Which stripe colour. */
  paint: number;
}

/** Business jets in rows on the ramp: on the apron, clear of every building by a wing's length, and not every spot taken. */
export function rampJets(apron: readonly (readonly Pt[])[], buildings: readonly (readonly Pt[])[]): Parked[] {
  const out: Parked[] = [];
  const clear = (x: number, z: number, r: number): boolean => {
    if (!apron.some((a) => inRing(x, z, a))) return false;
    for (let k = 0; k < 8; k++) if (!apron.some((a) => inRing(x + Math.cos((k / 8) * 6.2832) * r, z + Math.sin((k / 8) * 6.2832) * r, a))) return false;
    return !buildings.some((ring) => inRing(x, z, ring) || ring.some((p, i) => nearSeg(x, z, p, ring[(i + 1) % ring.length]) < r + 4));
  };
  for (let row = 0, z = RAMP_BOX.z0 + 20; z < RAMP_BOX.z1; z += 46, row++) {
    for (let x = RAMP_BOX.x0 + 18; x < RAMP_BOX.x1; x += 34) {
      const u = chance(x, z);
      const scale = 0.85 + chance(x, z, 1) * 0.35;
      const px = x + (chance(x, z, 2) - 0.5) * 5;
      const pz = z + (chance(x, z, 3) - 0.5) * 4;
      if (u < 0.28 || !clear(px, pz, 14 * scale)) continue;
      out.push({ x: px, z: pz, yaw: (row % 2 ? Math.PI : 0) + (chance(x, z, 4) - 0.5) * 0.3, scale, paint: Math.floor(chance(x, z, 5) * 4) });
    }
  }
  return out;
}
