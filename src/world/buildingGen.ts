// The building and ground generator of the real-scale rebuild (S1 and on): OpenStreetMap areas (data/osm/areas, scripts/osm-areas.mjs) to plain vertex
// arrays, one Part per material. No DOM, no clock, no Math.random: a district is a pure function of its areas, so the same input gives the same bytes
// (the sampled-tile purity check and checks/unit/frontage.test.mjs rely on it). three.js is only used for its earcut (ShapeUtils).
//
// What the map gives us: footprints (always), the odd height, floors and roof tag, and what the place is. What it does not give us is how the building
// looks. That comes from the look standard (catsmoke-notes/mandalay-12-08/look/archetypes: ARCHETYPES.md, RANK-C-ARCHETYPES.md): an archetype per
// building from its tags and size, the Las Vegas palette (sand, tan and cream stucco, flat parapet roofs, no grey shingles), heights from the tag when
// there is one and from the archetype when there is not (every estimate says so in `heightFrom`). Named rank A and B places get their own builders
// later; this is the rank C floor under all of them.
import { ShapeUtils, Vector2 } from 'three';
import { hallmarkOf } from './namedPlaces.ts';
import type { HallmarkId } from './namedPlaces.ts';
import { hash32 } from './hash.ts';
import { addHouse, addTrim, hipRoof, inset } from './buildingTrim.ts';
import { addPlant } from './roofPlant.ts';
import { isCanopy, stationOf } from './gasPlan.ts';
import { addGas, boardOf } from './gasKit.ts';
import { nearestBoulevard } from './boulevardLine.ts';

export type Ring = [number, number][];
export interface AreaPoly {
  o: Ring;
  h: Ring[];
}
export interface Area {
  id: string;
  k: string;
  cls: string;
  tags: Record<string, string>;
  polys: AreaPoly[];
}

/** One material's worth of geometry. Local metres; `col` is linear RGB per vertex. */
export interface Part {
  pos: number[];
  nrm: number[];
  uv: number[];
  col: number[];
  idx: number[];
}
export type Parts = Map<string, Part>;

export const part = (parts: Parts, key: string): Part => {
  let p = parts.get(key);
  if (!p) parts.set(key, (p = { pos: [], nrm: [], uv: [], col: [], idx: [] }));
  return p;
};

export { hash32 };

/** mulberry32: the one random stream a building may use, seeded from its OSM id. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lin1 = (c: number): number => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
/** sRGB hex to the linear triple three.js wants in a vertex colour. */
export const lin = (hex: number): [number, number, number] => [lin1(((hex >> 16) & 255) / 255), lin1(((hex >> 8) & 255) / 255), lin1((hex & 255) / 255)];

// ---------------------------------------------------------------- the look standard

export type FacadeKind = 'shop' | 'glass' | 'stucco' | 'med' | 'panel' | 'garage' | 'board';
/** The facade pictures repeat every [width, height] metres (u = metres along the wall, v = metres up; never world position). */
export const FACADE_TILE: Record<FacadeKind, [number, number]> = { shop: [48, 8], glass: [24, 6.8], stucco: [24, 6.8], med: [12, 6.8], panel: [24, 8], garage: [24, 6.8], board: [2.4, 3.4] };
/** Kinds whose picture is made of bays this wide (wallPictures.ts): a wall gets whole ones. `plain`: a stretch of the picture without a window, for a wall too short for one. */
interface Bays {
  bay: number;
  plain: [number, number];
}
const FACADE_BAYS: Partial<Record<FacadeKind, Bays>> = { shop: { bay: 4, plain: [0.02, 0.34] }, glass: { bay: 1.5, plain: [0.1, 0.9] }, stucco: { bay: 4, plain: [0.06, 0.4] }, panel: { bay: 6, plain: [0.1, 0.85] }, garage: { bay: 6, plain: [0.02, 0.2] } };
/** Storeys in a picture that shows more than one: the wall's height is cut into whole ones. */
const STOREY_M = 3.4;

export interface Look {
  name: string;
  facade: FacadeKind;
  height: number;
  /** Where its floor hangs above the street (a bridge between two garages, a storey on columns): the walls start there and people go under. */
  base?: number;
  heightFrom: 'height' | 'levels' | 'estimate';
  wall: number;
  roof: number;
  /** Share of windows lit at night (the look standard's estimates; storefront glass is always on for the shops). */
  lit: number;
  /** Rooftop units per 1,000 square metres of roof. */
  gear: number;
  canopy: boolean;
  /** Plywood over the windows (a closed place). */
  boarded: boolean;
  /** Walls are plain painted colour, no window picture (a board-and-batten chapel). */
  plain: boolean;
  /** No flat roof: the place's hallmark builds a gable (namedGeometry.ts). */
  gable: boolean;
  /** The named place this is ('' for a generic building): which hallmark geometry `frontageOf` adds. */
  hallmark: HallmarkId | '';
}

// Wall colours measured on the Henderson and Las Vegas photos (RANK-C-ARCHETYPES.md): sand, tan, cream and brown stucco.
// Then the painted ones that stand between them on every side street: peach, terracotta, brown, sage, grey, off-white, mustard, dusty rose.
const STUCCO = [0xdcc9ac, 0xcfb89d, 0xd4c8b4, 0xc5bcac, 0xe6dcc8, 0xd2a27c, 0xb98a68, 0x9c8066, 0xa9a88f, 0xb4b2ab, 0xece6da, 0xd6ba82, 0xc79a88];
const ROOFS = [0xc9c3b6, 0xbdb7aa, 0xd2cdc2]; // flat membrane, white-tan to weathered grey-tan
/** Clay and concrete roof tile, on the houses. */
const TILES = [0x8e5238, 0x744a35, 0x7e6450, 0x96694c, 0x64554a, 0x978370];
const HOME = new Set(['yes', 'house', 'detached', 'residential', 'semidetached_house', 'bungalow']);
const PUBLIC_TAGS = ['name', 'shop', 'amenity', 'tourism', 'office', 'leisure', 'man_made', 'building:part'];
/** The map says 'yes' of most houses: a small plain outline with nothing else known of it, away from the Boulevard, is a home. */
export function isHome(a: Area, area: number, elong: number): boolean {
  return HOME.has(a.cls) && area >= 70 && area < 420 && elong < 3.4 && !PUBLIC_TAGS.some((k) => a.tags[k] !== undefined) && nearestBoulevard(...centroid(a.polys[0].o)).d > 170;
}
const PANEL = [0xd6cdb9, 0xcdbfa4, 0xd9d6cf, 0xb7b9b8, 0xc4a98a, 0xe4e1d8];

export const num = (s: string | undefined): number | null => {
  if (s === undefined) return null;
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*(m|ft|')?/.exec(s);
  if (!m) return null;
  const v = Number(m[1]);
  return m[2] === 'ft' || m[2] === "'" ? v * 0.3048 : v;
};

export function ringArea(r: Ring): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i];
    const q = r[(i + 1) % r.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export const polyArea = (p: AreaPoly): number => Math.abs(ringArea(p.o)) - p.h.reduce((s, h) => s + Math.abs(ringArea(h)), 0);

export function centroid(r: Ring): [number, number] {
  let x = 0;
  let z = 0;
  for (const p of r) {
    x += p[0];
    z += p[1];
  }
  return [x / r.length, z / r.length];
}

export function inRing(pt: [number, number], ring: Ring): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a[1] > pt[1] !== b[1] > pt[1] && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

/**
 * `rings.some((r) => inRing([x, z], r))` for a long list of outlines (the Strip has thousands, and a tile asks thousands of times): each is
 * filed under the squares its bounding box covers, so a question looks only at the few that could hold the spot.
 */
export function ringsAt(rings: readonly Ring[], cellM = 64): (x: number, z: number) => boolean {
  const cells = new Map<number, Ring[]>();
  const wide: Ring[] = []; // an outline over very many squares is simply always looked at
  const cell = (v: number): number => Math.floor(v / cellM);
  const key = (i: number, j: number): number => (i + 32768) * 65536 + (j + 32768);
  for (const r of rings) {
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of r) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
    if (x1 < x0) continue;
    if ((cell(x1) - cell(x0) + 1) * (cell(z1) - cell(z0) + 1) > 64) {
      wide.push(r);
      continue;
    }
    for (let i = cell(x0); i <= cell(x1); i++) {
      for (let j = cell(z0); j <= cell(z1); j++) {
        const list = cells.get(key(i, j));
        if (list) list.push(r);
        else cells.set(key(i, j), [r]);
      }
    }
  }
  return (x, z) => (cells.get(key(cell(x), cell(z)))?.some((r) => inRing([x, z], r)) ?? false) || wide.some((r) => inRing([x, z], r));
}

/** Longest side over shortest side of the footprint's oriented box (a strip mall is long, a pad is squat). */
export function elongation(r: Ring): number {
  let best = 0;
  let ang = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i];
    const q = r[(i + 1) % r.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > best) {
      best = l;
      ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    }
  }
  const c = Math.cos(-ang);
  const s = Math.sin(-ang);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const p of r) {
    const u = p[0] * c - p[1] * s;
    const v = p[0] * s + p[1] * c;
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  return Math.max(maxU - minU, 1) / Math.max(maxV - minV, 1);
}

/** The canopy of a gas station: a truck goes under it. */
const GAS_M = 5.5;
const FOOD = new Set(['fast_food', 'restaurant', 'cafe', 'bar', 'pub', 'food_court', 'ice_cream', 'nightclub']);

/** The look of one building: archetype from tags and size (names only where the tags say nothing), height from the tag or the archetype's estimate. */
export function lookOf(a: Area, area: number, elong: number, rnd: () => number): Look {
  const base = archetypeOf(a, area, elong, rnd);
  const hm = hallmarkOf(a);
  return hm ? { ...base, ...hm.look, hallmark: hm.id } : base;
}

function archetypeOf(a: Area, area: number, elong: number, rnd: () => number): Look {
  const t = a.tags;
  const name = (t.name ?? '').toLowerCase();
  const pick = <T>(xs: T[]): T => xs[Math.floor(rnd() * xs.length) % xs.length];
  const tagH = num(t.height);
  const lv = num(t['building:levels']);
  const mk = (n: string, facade: FacadeKind, est: number, o: Partial<Look> = {}): Look => ({
    name: n,
    facade,
    height: tagH ?? (lv !== null ? lv * 3.4 + 0.6 : est),
    heightFrom: tagH !== null ? 'height' : lv !== null ? 'levels' : 'estimate',
    wall: facade === 'panel' ? pick(PANEL) : facade === 'garage' ? 0xbdb9b0 : pick(STUCCO),
    roof: pick(ROOFS),
    lit: 0.2,
    gear: 2,
    canopy: false,
    boarded: false,
    plain: false,
    gable: false,
    hallmark: '',
    ...o,
  });
  const b = a.cls;
  if (isCanopy(a)) return mk('fuel-canopy', 'panel', GAS_M, { canopy: true, lit: 1, gear: 0, wall: 0xcfcfcf, roof: 0xe8e8e8, height: Math.max(GAS_M, tagH ?? 0) });
  if (isHome(a, area, elong))
    return mk('house', 'stucco', 3.05, { lit: 0.3, gear: 0, gable: true, roof: pick(TILES), ...(lv !== null && lv > 1 ? {} : { height: tagH ?? 3.05 }) });
  if (b === 'roof' || b === 'carport' || b === 'canopy') {
    const fuel = /chevron|shell|arco|fuel|gas|76|valero/.test(name) || t.amenity === 'fuel';
    return mk(fuel ? 'fuel-canopy' : 'canopy', 'panel', fuel ? 5.2 : 3.2, { canopy: true, lit: 1, gear: 0, wall: 0xcfcfcf, roof: fuel ? 0xe8e8e8 : 0xbdb7aa });
  }
  if (b === 'industrial' || b === 'warehouse' || b === 'hangar' || b === 'service' || b === 'storage_tank') return mk(b === 'hangar' ? 'hangar' : 'warehouse-flex', 'panel', b === 'storage_tank' ? 6 : 9, { lit: 0.04, gear: 3 });
  if (b === 'garage' || b === 'garages' || b === 'parking' || /garage|parking/.test(name)) {
    if (area > 1200 || /garage|parking/.test(name)) return mk('parking-garage', 'garage', 12.5, { lit: 0.6, gear: 0, roof: 0xb4b0a6 });
    return mk('carport-shed', 'panel', 3.2, { lit: 0, gear: 0 });
  }
  if (b === 'flats') return mk('flats', 'stucco', 6.6, { lit: 0.3, gear: 0, gable: true, roof: pick(TILES) });
  if (b === 'casino') return mk('casino', 'stucco', 11, { lit: 0.25, gear: 3 });
  if (b === 'hotel' || b === 'motel' || b === 'dormitory' || b === 'apartments' || b === 'residential' || t.tourism === 'hotel' || t.tourism === 'motel' || /motel|\binn\b|hotel|suites/.test(name)) {
    const motel = /motel|\binn\b/.test(name) || area < 700;
    return mk(motel ? 'motel' : 'hotel-midrise', 'stucco', motel ? 6.8 : 3 * 3.4 + 0.6, { lit: 0.25, gear: 2 });
  }
  if (t.amenity === 'fuel' || /chevron|shell|arco/.test(name)) return mk('gas-station', 'shop', 4.6, { lit: 0.9 });
  if (FOOD.has(t.amenity ?? '') || /bar|grill|cafe|café|brio|bahama|yolk|jack in the box|restaurant/.test(name)) return mk('pad-restaurant-bar', 'shop', 5.6, { lit: 0.7, gear: 4 });
  if (b === 'retail' || b === 'commercial' || b === 'supermarket' || b === 'kiosk' || t.shop !== undefined) {
    if (area > 5000) return mk('big-box', 'panel', 10, { lit: 0.12, gear: 4 });
    if (area > 700 || elong > 3.2) return mk('strip-mall', 'shop', 6, { lit: 0.6, gear: 4 });
    return mk('retail-pad', 'shop', 5.2, { lit: 0.6, gear: 3 });
  }
  if (b === 'church' || b === 'chapel' || b === 'cathedral' || t.amenity === 'place_of_worship') return mk('church', 'stucco', 8, { lit: 0.1 });
  if (b === 'school' || b === 'university' || b === 'college') return mk('school', 'stucco', 5.5, { lit: 0.2 });
  if (b === 'offices') return mk('office-park', 'stucco', 7.4, { lit: 0.25, gear: 3 });
  if (b === 'office' || b === 'civic' || b === 'public' || b === 'government' || b === 'fire_station' || b === 'theatre' || b === 'hospital') return mk('civic-office-lowrise', 'glass', 7.5, { lit: 0.3 });
  if (area < 40) return mk('shed', 'panel', 3, { lit: 0, gear: 0 });
  if (area < 400) return mk('retail-pad', 'shop', 5.2, { lit: 0.5, gear: 3 });
  if (area < 5000) return mk('commercial-lowrise', 'glass', 7, { lit: 0.3 });
  return mk('big-box', 'panel', 10, { lit: 0.12, gear: 4 });
}

// ---------------------------------------------------------------- geometry

const PARAPET_M = 0.8;
/** The top of the cornice over a row of shops, in their picture. */
const SHOP_TOP_M = 5.8;
const MIN_EDGE_M = 0.05;

/** The outline without its doubled corners, as the walls are built from it. */
export function cleanRing(r: Ring): Ring {
  const out: Ring = [];
  for (const p of r) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > MIN_EDGE_M) out.push(p);
  }
  while (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= MIN_EDGE_M) out.pop();
  return out;
}

/** Triangles (indices into the concatenated rings) of a polygon with holes, wound so every normal points up. */
export function triangulate(o: Ring, holes: Ring[]): number[] {
  const all: Ring = [...o];
  for (const h of holes) all.push(...h);
  const contour = o.map((p) => new Vector2(p[0], p[1]));
  const hs = holes.map((h) => h.map((p) => new Vector2(p[0], p[1])));
  const tri = ShapeUtils.triangulateShape(contour, hs);
  const out: number[] = [];
  for (const t of tri) {
    const [a, b, c] = t;
    const pa = all[a];
    const pb = all[b];
    const pc = all[c];
    const ny = (pb[1] - pa[1]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[1] - pa[1]);
    if (ny === 0) continue;
    if (ny > 0) out.push(a, b, c);
    else out.push(a, c, b);
  }
  return out;
}

/** Flat polygon at height y, normal +y: vertex colour `col`, UV from `uvOf`. */
export function addFlat(p: Part, o: Ring, holes: Ring[], y: number, col: [number, number, number], uvOf: (x: number, z: number) => [number, number]): void {
  const all: Ring = [...o];
  for (const h of holes) all.push(...h);
  const base = p.pos.length / 3;
  for (const q of all) {
    p.pos.push(q[0], y, q[1]);
    p.nrm.push(0, 1, 0);
    const [u, v] = uvOf(q[0], q[1]);
    p.uv.push(u, v);
    p.col.push(col[0], col[1], col[2]);
  }
  for (const i of triangulate(o, holes)) p.idx.push(base + i);
}

/** Walls round one ring from y0 to y1, facing out of the solid (outer rings run positive, holes negative: the same normal formula holds). */
export function addWalls(p: Part, ring: Ring, y0: number, y1: number, col: [number, number, number], tile: [number, number], uOff: number, bays?: Bays, foot = 0, only?: (mx: number, mz: number) => boolean): void {
  let run = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < MIN_EDGE_M) continue;
    if (only && !only((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) {
      run += len;
      continue;
    }
    const nx = dz / len;
    const nz = -dx / len;
    let u0 = (uOff + run) / tile[0];
    let u1 = (uOff + run + len) / tile[0];
    if (bays) {
      const n = Math.round(len / bays.bay);
      const from = Math.round((uOff + run) / bays.bay) * bays.bay;
      [u0, u1] = n && len > bays.bay * 0.7 ? [from / tile[0], (from + n * bays.bay) / tile[0]] : [bays.plain[0] / tile[0], bays.plain[1] / tile[0]];
    }
    const v0 = (y0 - foot) / tile[1];
    const v1 = (y1 - foot) / tile[1];
    const base = p.pos.length / 3;
    p.pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
    for (let k = 0; k < 4; k++) {
      p.nrm.push(nx, 0, nz);
      p.col.push(col[0], col[1], col[2]);
    }
    p.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    run += len;
  }
}

/** An axis-aligned box turned by `yaw`: the rooftop units and the canopy posts. */
export function addBox(p: Part, cx: number, y0: number, cz: number, w: number, h: number, d: number, yaw: number, col: [number, number, number]): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const hw = w / 2;
  const hd = d / 2;
  const corner = (lx: number, lz: number): [number, number] => [cx + lx * c - lz * s, cz + lx * s + lz * c];
  const ring: Ring = [corner(-hw, -hd), corner(hw, -hd), corner(hw, hd), corner(-hw, hd)];
  if (ringArea(ring) < 0) ring.reverse();
  addWalls(p, ring, y0, y0 + h, col, [1, 1], 0);
  addFlat(p, ring, [], y0 + h, col, () => [0, 0]);
}

function inPoly(pt: [number, number], poly: AreaPoly): boolean {
  if (!inRing(pt, poly.o)) return false;
  for (const h of poly.h) if (inRing(pt, h)) return false;
  return true;
}

export interface BuildingStats {
  buildings: number;
  parts: number;
  skippedParts: number;
}

/** How high a building's floor hangs, 0 for one that stands on the ground. Less than Lou can walk under is a plinth, not a gap. */
export const hangs = (look: Look): number => (!look.canopy && !look.gable && !look.hallmark && look.base && look.base >= 2.2 && look.base < look.height - 1 ? look.base : 0);

/** The underside of a building that hangs, and columns under one that is more than a bridge. */
function hang(parts: Parts, o: Ring, holes: Ring[], y: number, area: number, noPost: (x: number, z: number) => boolean): [number, number][] {
  const soffit = part(parts, 'roof');
  const first = soffit.pos.length / 3;
  const start = soffit.idx.length;
  addFlat(soffit, o, holes, y, lin(0x8f8c86), () => [0, 0]);
  for (let i = first * 3; i < soffit.nrm.length; i++) soffit.nrm[i] = -soffit.nrm[i];
  for (let i = start; i < soffit.idx.length; i += 3) [soffit.idx[i + 1], soffit.idx[i + 2]] = [soffit.idx[i + 2], soffit.idx[i + 1]];
  if (area < 260 || y > 4.5) return []; // a bridge: what it joins carries it
  const at: [number, number][] = [];
  const steel = part(parts, 'steel');
  const line = inset(o, 0.6);
  for (const [i, p] of line.entries()) {
    const q = line[(i + 1) % line.length];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8));
    for (let k = 0; k < n; k++) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      if (noPost(x, z) || at.some((c) => Math.hypot(c[0] - x, c[1] - z) < 3)) continue;
      addBox(steel, x, 0, z, 0.5, y, 0.5, 0, lin(0xa7a39b));
      at.push([x, z]);
    }
  }
  return at;
}

/**
 * One building (an OSM way or multipolygon) into `parts`. `origin` is subtracted from every coordinate so the district keeps small float32 numbers.
 * Keys: wall/<facade>, roof, tiles (the houses' roofs), gas and paint (the gas stations), gear, steel (canopy posts), underside (the lit ceiling of a canopy).
 */
export function addBuilding(parts: Parts, a: Area, origin: [number, number], look: Look, rnd: () => number, noPost: (x: number, z: number) => boolean = () => false, busy: (x: number, z: number) => boolean = () => false): [number, number][] {
  const postPoints: [number, number][] = [];
  const trims = rng(hash32(`${a.id}/trim`)); // a stream of its own: the rest of the building stays as it was
  const col = lin(look.wall);
  const roofCol = lin(look.roof);
  const gearCol = lin(0xb0aea8);
  const steelCol = lin(0x4a4d52);
  const base = hangs(look);
  for (const [pi, poly] of a.polys.entries()) {
    // a gabled hallmark (the chapel) is its first ring only: the other rings of the same relation are the plain stucco buildings round it
    const gableHere = look.gable && (pi === 0 || look.name === 'house' || look.name === 'flats');
    const annex = look.gable && !gableHere;
    const full = cleanRing(poly.o.map((p): [number, number] => [p[0] - origin[0], p[1] - origin[1]]));
    if (full.length < 3) continue;
    // what hangs between two buildings shares their walls: a hand's breadth smaller, so that no two faces lie in one plane
    const o = base ? inset(full, 0.12) : full;
    const holes = poly.h.map((h) => cleanRing(h.map((p): [number, number] => [p[0] - origin[0], p[1] - origin[1]]))).filter((h) => h.length >= 3);
    const H = look.height;
    const bays = FACADE_BAYS[look.facade];
    const uOff = Math.floor(rnd() * 12) * (bays?.bay ?? 1.5); // a different window pattern per building
    if (look.canopy) {
      const station = isCanopy(a) ? stationOf(o, a.tags, noPost) : null;
      if (station) {
        const board = boardOf(a.id);
        postPoints.push(...addGas(parts, station, Math.max(H, GAS_M), a.id, noPost, board && [board[0] - origin[0], board[1] - origin[1], board[2]]));
        continue;
      }
      const slab = 0.7;
      const w = part(parts, 'roof');
      addWalls(w, o, H - slab, H, roofCol, [1, 1], 0);
      for (const h of holes) addWalls(w, h, H - slab, H, roofCol, [1, 1], 0);
      addFlat(w, o, holes, H, roofCol, () => [0, 0]);
      // the lit underside: reversed so it faces down
      const u = part(parts, 'underside');
      const base = u.pos.length / 3;
      for (const q of o) {
        u.pos.push(q[0], H - slab - 0.01, q[1]);
        u.nrm.push(0, -1, 0);
        u.uv.push(0, 0);
        u.col.push(1, 1, 1);
      }
      const tri = triangulate(o, []);
      for (let k = 0; k < tri.length; k += 3) u.idx.push(base + tri[k], base + tri[k + 2], base + tri[k + 1]);
      const steel = part(parts, 'steel');
      const step = 9;
      for (let i = 0; i < o.length; i++) {
        const p = o[i];
        const q = o[(i + 1) % o.length];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n = Math.max(1, Math.round(len / step));
        for (let k = 0; k < n; k++) {
          const f = k / n;
          const px = p[0] + (q[0] - p[0]) * f;
          const pz = p[1] + (q[1] - p[1]) * f;
          if (noPost(px, pz)) continue; // a column there would stand in a driveway
          addBox(steel, px, 0, pz, 0.45, H - slab, 0.45, 0, steelCol);
          postPoints.push([px, pz]);
        }
      }
      continue;
    }
    const w = part(parts, look.plain && !annex ? 'paint' : `wall/${look.boarded ? 'boarded' : look.facade}`);
    const top = gableHere ? H : H + PARAPET_M; // a gable has no parapet
    const wallCol = annex ? lin(0xd6c8ae) : col;
    const storeys = Math.max(1, Math.round((H - base) / STOREY_M));
    const fit = (kind: FacadeKind, tall: number): [number, number] => {
      const [tw, th] = FACADE_TILE[kind];
      return !FACADE_BAYS[kind] || kind === 'shop' || kind === 'panel' || H - base < 2.6 ? [tw, th] : [tw, (th * tall) / (Math.max(1, Math.round(tall / STOREY_M)) * STOREY_M)];
    };
    // shops are on the ground: over them a tall building has rooms, not the same shop windows again
    const over = look.facade === 'shop' && storeys >= 3 ? SHOP_TOP_M : 0;
    for (const r of [o, ...holes]) {
      // a motel's rooms have their doors on the walk outside, which it has on every side but the street's (buildingTrim.ts)
      const doors = look.name === 'motel' && !look.boarded && !base;
      addWalls(w, r, base, over || top, wallCol, fit(look.facade, H - base), uOff, bays, base, doors ? busy : undefined);
      if (doors) addWalls(part(parts, 'wall/motel'), r, base, top, wallCol, fit(look.facade, H - base), uOff, bays, base, (x, z) => !busy(x, z));
      if (over) addWalls(part(parts, 'wall/stucco'), r, over, top, wallCol, fit('stucco', H - over), uOff, FACADE_BAYS.stucco, over);
    }
    if (base) postPoints.push(...hang(parts, o, holes, base, polyArea({ o, h: holes }), noPost));
    if (!gableHere) addFlat(part(parts, 'roof'), o, holes, H, annex ? lin(0xc9c3b6) : roofCol, () => [0, 0]);
    if (look.name === 'house') addHouse(parts, o, H, look, trims);
    if (look.name === 'flats') hipRoof(parts, o, H, look.roof);
    if (!base && !look.hallmark && !look.plain && !look.gable && !look.boarded) addTrim(parts, o, H, top, look, trims, busy);
    const area = polyArea({ o, h: holes });
    const n = Math.min(24, Math.floor((area / 1000) * look.gear + rnd()));
    if (n > 0) {
      let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
      for (const q of o) {
        minX = Math.min(minX, q[0]);
        maxX = Math.max(maxX, q[0]);
        minZ = Math.min(minZ, q[1]);
        maxZ = Math.max(maxZ, q[1]);
      }
      let placed = 0;
      for (let tries = 0; tries < n * 12 && placed < n; tries++) {
        const x = minX + rnd() * (maxX - minX);
        const z = minZ + rnd() * (maxZ - minZ);
        const gw = 1.4 + rnd() * 2.2;
        const gd = 1.2 + rnd() * 1.6;
        const gh = 0.8 + rnd() * 1.2;
        // units sit square to the compass (a roof's own axis is not worth the maths); all four corners must be on the roof
        const corners: Ring = [[x - gw / 2, z - gd / 2], [x + gw / 2, z - gd / 2], [x + gw / 2, z + gd / 2], [x - gw / 2, z + gd / 2]];
        if (!corners.every((c) => inPoly(c, { o, h: holes }))) continue;
        addPlant(parts, { x, z, w: gw, h: gh, d: gd, color: 0, kind: 'unit' }, H, gearCol);
        placed++;
      }
    }
  }
  return postPoints;
}

/** A solid the game's AABB colliders can use: [minX, maxX, minZ, maxZ] in local metres. */
export type Box = [number, number, number, number];

/**
 * A footprint as axis-aligned boxes: the polygon is cut into strips of about `strip` metres along z, each strip's inside intervals (even-odd, so
 * courtyards stay open) become boxes, and neighbouring strips with the same x-extent (all of a box's strips within `tol` of each other, so a slanted wall's
 * box cannot grow away from it) are merged. A rectangle on the compass is one box; a turned one is a staircase of boxes that hugs the wall within half a strip.
 * At these steps nothing gets further into a slanted wall than half a metre; at 3 m, one stretch of wall in eight let Lou in until only his tail showed.
 */
export function footprintBoxes(poly: AreaPoly, strip = 1, tol = 0.35): Box[] {
  const rings = [poly.o, ...poly.h];
  let zmin = Infinity;
  let zmax = -Infinity;
  for (const p of poly.o) {
    zmin = Math.min(zmin, p[1]);
    zmax = Math.max(zmax, p[1]);
  }
  const n = Math.max(1, Math.ceil((zmax - zmin) / strip));
  const sz = (zmax - zmin) / n;
  const out: Box[] = [];
  /** x0, x1: the box; a0, a1: its narrowest strip's. */
  let open: { x0: number; x1: number; a0: number; a1: number; z0: number; z1: number }[] = [];
  for (let i = 0; i < n; i++) {
    const zc = zmin + (i + 0.5) * sz;
    const xs: number[] = [];
    for (const r of rings) {
      for (let k = 0; k < r.length; k++) {
        const a = r[k];
        const b = r[(k + 1) % r.length];
        if (a[1] <= zc !== b[1] <= zc) xs.push(a[0] + ((zc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    const next: typeof open = [];
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = xs[k];
      const x1 = xs[k + 1];
      if (x1 - x0 < 0.05) continue;
      const hit = open.find((o) => Math.max(o.a0, x0) - Math.min(o.x0, x0) <= tol && Math.max(o.x1, x1) - Math.min(o.a1, x1) <= tol);
      if (hit) {
        hit.x0 = Math.min(hit.x0, x0);
        hit.x1 = Math.max(hit.x1, x1);
        hit.a0 = Math.max(hit.a0, x0);
        hit.a1 = Math.min(hit.a1, x1);
        hit.z1 = zmin + (i + 1) * sz;
        next.push(hit);
        open.splice(open.indexOf(hit), 1);
      } else next.push({ x0, x1, a0: x0, a1: x1, z0: zmin + i * sz, z1: zmin + (i + 1) * sz });
    }
    for (const o of open) out.push([o.x0, o.x1, o.z0, o.z1]);
    open = next;
  }
  for (const o of open) out.push([o.x0, o.x1, o.z0, o.z1]);
  return out;
}

// ---------------------------------------------------------------- ground

export type Layer = 1 | 2 | 3;
export interface GroundLook {
  layer: Layer;
  color: number;
  /** 'asphalt' paints the stalls (UV along the lot's long side, metres). */
  textured?: 'asphalt' | 'gravel' | 'grass' | 'pool' | 'lake';
}

/** What a ground area looks like; null = not drawn (`part` and `building` are the buildings'). */
export function groundLook(a: Area): GroundLook | null {
  const c = a.cls;
  switch (a.k) {
    case 'parking':
      return { layer: 2, color: 0xffffff, textured: 'asphalt' };
    case 'yard': // the asphalt round shops, works and schools (metro-map.mjs)
      return { layer: 1, color: 0x6a6864 };
    case 'golf':
      if (c === 'fairway') return { layer: 2, color: 0x78b648 };
      if (c === 'green') return { layer: 3, color: 0x8fd052 };
      if (c === 'tee') return { layer: 3, color: 0x7fc04a };
      if (c === 'bunker') return { layer: 3, color: 0xf2f0e8 };
      if (c === 'water_hazard' || c === 'lateral_water_hazard') return { layer: 3, color: 0x3f7488, textured: 'lake' };
      // the Las Vegas Golf Center is mapped as one 43-acre golf_course polygon; the real lot is tan dirt and sand with a small green par-3 patch (look check 12-09, aerial in referencesS1las-vegas-golf-center)
      if (c === 'golf_course') return /golf center/i.test(a.tags.name ?? '') ? { layer: 1, color: 0xb9a37b } : { layer: 1, color: 0x5f8f3e };
      return { layer: 2, color: 0x6fa844 };
    case 'grass':
      // (mapped as a recreation ground: 37 acres of worn asphalt that has never grown a blade; heroFestival.district.ts lays the wear and what stands on it)
      if (a.tags.amenity === 'festival_grounds') return { layer: 1, color: 0x4b4a48 };
      return { layer: 1, color: 0x7a9a55, textured: 'grass' };
    case 'sand':
      return { layer: 1, color: 0xd2bc92, textured: 'gravel' };
    case 'scrub':
      return { layer: 1, color: 0x968560, textured: 'gravel' };
    case 'dirt':
      return { layer: 1, color: 0xad916c, textured: 'gravel' };
    case 'pitch':
      // (a court's own paint goes on top: districts/courts.ts; what is left is sand, a riding ring, or a schoolyard's squares)
      if (['volleyball', 'boules', 'equestrian'].includes(a.tags.sport ?? '')) return { layer: 2, color: 0xcdb58a };
      if (['tennis', 'pickleball', 'basketball', 'four_square', 'chess'].includes(a.tags.sport ?? '')) return { layer: 2, color: 0x5f7a6a };
      return { layer: 2, color: 0x6fa24f, textured: 'grass' };
    case 'water':
      return c === 'swimming_pool' || c === 'hot_tub' ? { layer: 3, color: 0x4fc0dc, textured: 'pool' } : { layer: 3, color: 0x3f7488, textured: 'lake' };
    default:
      return null;
  }
}

/** Ground cover of one area into `parts` as `ground/<layer>[/asphalt]`, flat at y. The painter's order inside a material is the emit order (see the district). */
export function addGround(parts: Parts, a: Area, origin: [number, number], g: GroundLook, y: number): void {
  const key = g.textured ? `ground/${g.layer}/${g.textured}` : `ground/${g.layer}`;
  const col = lin(g.textured === 'grass' ? 0xffffff : g.color); // (the picture of grass is green itself)
  for (const poly of a.polys) {
    const o = cleanRing(poly.o.map((p): [number, number] => [p[0] - origin[0], p[1] - origin[1]]));
    if (o.length < 3) continue;
    const holes = poly.h.map((h) => cleanRing(h.map((p): [number, number] => [p[0] - origin[0], p[1] - origin[1]]))).filter((h) => h.length >= 3);
    let uvOf: (x: number, z: number) => [number, number] = () => [0, 0];
    if (g.textured === 'pool' || g.textured === 'lake') {
      const [ox, oz] = origin.map((v) => ((v % WATER_REPEAT_M) + WATER_REPEAT_M) % WATER_REPEAT_M);
      uvOf = (x, z) => [(x + ox) / WATER_REPEAT_M, (z + oz) / WATER_REPEAT_M];
    } else if (g.textured === 'gravel' || g.textured === 'grass') {
      // in step with the squares round it, and in small numbers wherever the district stands
      const [ox, oz] = origin.map((v) => ((v % GRAVEL_REPEAT_M) + GRAVEL_REPEAT_M) % GRAVEL_REPEAT_M);
      uvOf = (x, z) => [(x + ox) / GRAVEL_REPEAT_M, (z + oz) / GRAVEL_REPEAT_M];
    } else if (g.textured) {
      // along the lot's longest edge: stall rows follow the aisles a real lot has along its long side
      let best = 0;
      let ang = 0;
      for (let i = 0; i < o.length; i++) {
        const p = o[i];
        const q = o[(i + 1) % o.length];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l > best) {
          best = l;
          ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
        }
      }
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const [u0, v0] = rowStart(a, origin, c, s);
      uvOf = (x, z) => [(x * c + z * s - u0) / PARKING_TILE[0], (-x * s + z * c - v0) / PARKING_TILE[1]];
    }
    addFlat(part(parts, key), o, holes, y, col, uvOf);
  }
}

/**
 * Where a lot's rows are counted from, along them and across (district-local, for rows that run at the angle of cosine `c` and sine `s`). The map's own lots
 * take them as they fall; one drawn to fit has a corner to start from (`tags.row`, forecourts.ts), so that no row is cut along its length.
 */
export function rowStart(a: Area, origin: readonly [number, number], c: number, s: number): [number, number] {
  if (!a.tags?.row) return [0, 0];
  const [x, z] = a.tags.row.split(',').map(Number);
  return [(x - origin[0]) * c + (z - origin[1]) * s, -(x - origin[0]) * s + (z - origin[1]) * c];
}

/** One repeat of the pictures of stones on bare ground and of mown grass (stripGround.ts). */
export const GRAVEL_REPEAT_M = 8;
/** Metres one picture of water covers (poolWater.ts). */
export const WATER_REPEAT_M = 6;

/** One repeat of the asphalt picture: two stalls (2.7 m each) wide, one double row with its aisle (5.5 + 7 + 5.5 m) deep. */
export const PARKING_TILE: [number, number] = [5.4, 18];

/** A path of constant width laid flat at y (golf cart paths): quads along the polyline, painter's-order like any other ground cover. */
export function addRibbon(parts: Parts, key: string, pts: Ring, origin: [number, number], halfWidth: number, y: number, color: number): void {
  const p = part(parts, key);
  const col = lin(color);
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = pts[i][0] - origin[0];
    const az = pts[i][1] - origin[1];
    const bx = pts[i + 1][0] - origin[0];
    const bz = pts[i + 1][1] - origin[1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) continue;
    const nx = ((bz - az) / len) * halfWidth;
    const nz = (-(bx - ax) / len) * halfWidth;
    const base = p.pos.length / 3;
    // a little length past each end so the quads of a bend overlap instead of leaving a notch
    const ex = ((bx - ax) / len) * halfWidth * 0.5;
    const ez = ((bz - az) / len) * halfWidth * 0.5;
    p.pos.push(ax - ex + nx, y, az - ez + nz, bx + ex + nx, y, bz + ez + nz, bx + ex - nx, y, bz + ez - nz, ax - ex - nx, y, az - ez - nz);
    for (let k = 0; k < 4; k++) {
      p.nrm.push(0, 1, 0);
      p.col.push(col[0], col[1], col[2]);
      p.uv.push(0, 0);
    }
    // (a, b, c) with the offset (+n) on the side the winding test wants: up
    const up = (bz - az) * (bx + ex + nx - (ax - ex + nx)) - (bx - ax) * (bz + ez + nz - (az - ez + nz));
    if (up > 0) p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}
