// S2 (Town Square Las Vegas) as data: the districts, which OpenStreetMap areas they draw, the shopping streets, and the Mediterranean style the frontage takes.
// Pure (no DOM, no three.js beyond earcut), so checks/unit/s2.test.mjs and the lab read it too.
//
// S2 is the hole S1 leaves (s1Frontage.ts `isTownSquare`: strip-side areas with the centroid west of x 5 and between z 4880 and 5760). S2 draws exactly those areas, plus the roads, trees and ground
// cover west of S1's edge (x -460): S1 is the Boulevard's x -460 to 440, so a third of the Town Square site is out of its reach. Nothing here is drawn twice.
import { centroid, hash32, inRing, lin, part } from '../world/buildingGen.ts';
import type { Area, Look, Parts } from '../world/buildingGen.ts';
import { GARAGE_PREFIX, GARAGE_ROOF, GARAGE_WALL, addGarage, addHotelPortal, addStoneTower } from '../world/medBigBoxes.ts';
import { MED_PAVER, MED_PAVER_TINTS, MED_PLAZA, addMediterranean, addModernPanels, addPadCanopy, addPadFronts, addPanelHotel, addRoofUnits, addStoneBlock, mediterraneanLook } from '../world/mediterranean.ts';
import type { Stores, Street } from '../world/mediterranean.ts';
import { GROUND_Y, SOLID, isTownSquare } from './s1Frontage.ts';
import type { AreaChunk, FrontageStyle } from './s1Frontage.ts';
import { MODERN_BANDS, MODERN_PREFIX, TILE_ALL_ROUND, isHotelShop, placeLook } from './s2Places.ts';
import type { Tree } from './s1TreeSelect.ts';
import { mayReach } from './ringBox.ts';

/** Two districts across the site, one band of z: Sunset Road (z 4880) to the I-215 crossing's north side (z 5760). */
export const S2_X = [-690, -290, 100] as const;
export const S2_Z: [number, number] = [4860, 5760];
export const S2_IDS = ['s2-town-square-1', 's2-town-square-2'] as const;
/** S1 draws everything from here east (its S1_X[0], which the test holds this equal to): S2 draws the roads, trees and ground cover of the strip west of it. */
export const S2_WEST_EDGE = -460;

export interface S2Tile {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const tileOf = (index: number): S2Tile => ({ x0: S2_X[index], x1: S2_X[index + 1], z0: S2_Z[0], z1: S2_Z[1] });

/** The streets inside the site, by their OpenStreetMap names (the shopping streets get the brick pavement and the arcaded fronts; the ring road is a street a front may face too). */
export const SHOPPING_STREETS = new Set(['Market Place North', 'Market Place South', 'North Main Street', 'South Main Street', 'Town Square East', 'Town Square West', 'North Street', 'South Street', 'Windy Road']);
export const FRONT_STREETS = new Set([...SHOPPING_STREETS, 'Town Square Parkway', 'North Drive', 'South Drive']);

interface NamedWay {
  id: number;
  tags: Record<string, string>;
  pts: [number, number][];
}

/** The ways of the named streets, once each, in id order (world metres). */
export function streetWays(chunks: readonly { ways: readonly NamedWay[] }[], names: ReadonlySet<string>): NamedWay[] {
  const seen = new Map<number, NamedWay>();
  for (const c of chunks) for (const w of c.ways) if (names.has(w.tags.name ?? '') && !seen.has(w.id)) seen.set(w.id, w);
  return [...seen.values()].sort((a, b) => a.id - b.id);
}

/** The fronts' streets as the kit wants them: district-local polylines. */
export function frontStreets(chunks: readonly { ways: readonly NamedWay[] }[], origin: { x: number; z: number }): Street[] {
  return streetWays(chunks, FRONT_STREETS).map((w) => ({ pts: w.pts.map(([x, z]): [number, number] => [x - origin.x, z - origin.z]) }));
}

/** The map has the park's gazebo as a building: it is an open pavilion on columns, which the plaza module (s2PlazaBuild.ts) draws, not a walled block with windows. */
export const isGazebo = (a: Area): boolean => a.k === 'building' && a.cls === 'gazebo';

/** Which areas S2 draws: the solid ones S1 leaves out (but not the gazebo, which the plaza draws), and the ground cover west of S1's edge (S1 draws the rest). */
export const includeArea = (a: Area, cx: number, cz: number): boolean => (SOLID.has(a.k) ? isTownSquare(a, cx, cz) && !isGazebo(a) : cx < S2_WEST_EDGE);

/** The Mediterranean style: stucco, tile, arcades, balconies, towers on every building that is not a garage or a canopy (those keep the generic look until their own PR). */
export function townSquareStyle(streets: readonly Street[], stores?: Stores): FrontageStyle {
  return {
    include: includeArea,
    look(a: Area, base: Look, rnd: () => number, area: number): Look {
      if (base.canopy) return base;
      // the three garages: cream board bands, pale columns, open decks, an arched arcade and a tile cap (S2-Q, world/medBigBoxes.ts)
      if (base.facade === 'garage') return { ...base, name: `${GARAGE_PREFIX}-${a.id}`, facade: 'panel', plain: true, wall: GARAGE_WALL, roof: GARAGE_ROOF, lit: 0, gear: 0 };
      // a shop mapped as a hotel (Sleep Number) is a retail pad, not a motel
      const b: Look = isHotelShop(a) ? { ...base, name: 'retail-pad', facade: 'shop', height: 5.2, heightFrom: 'estimate' } : base;
      const med = mediterraneanLook(b, rnd, area);
      return placeLook(a, med)?.look ?? med;
    },
    dress(parts: Parts, ring, look, area, rnd) {
      if (look.name.startsWith(GARAGE_PREFIX)) {
        addGarage(parts, ring, look.height);
        return;
      }
      // every flat roof carries its units, vents and skylights (S2-N; the roofs of the Mediterranean blocks and of the plain boxes alike)
      addRoofUnits(parts, ring, look.height);
      // the plain modern places (a cinema, a supermarket, a steakhouse bar) have no arcade, tile or tower
      if (look.name.startsWith(MODERN_PREFIX)) {
        // the plain boxes (no window picture) get the cladding-panel dressing; the ones with a picture of their own keep it
        if (look.name.endsWith('traced/element')) {
          addPanelHotel(parts, ring, look.height, 5);
          addHotelPortal(parts, ring, look.height);
        }
        else if (look.plain) {
          addModernPanels(parts, ring, look.wall, look.height, MODERN_BANDS[look.name.slice(MODERN_PREFIX.length + 1)] ?? null);
          // the north 55 m of the AMC block is the Guitar Center: cream stone panels (photo notes look/references/S2/guitar-center)
          if (look.name === `${MODERN_PREFIX}-way/172739681`) {
            addStoneBlock(parts, ring, look.height, GUITAR_CENTER_NORTH_M, GUITAR_CENTER_WALL);
            addStoneTower(parts, ring, look.height, GUITAR_CENTER_NORTH_M, GUITAR_CENTER_WALL);
          }
        }
        // the retail pads (shop glass, no tile) get the flat bronze canopy over the walk
        else if (look.facade === 'shop') {
          addPadCanopy(parts, ring, look.height, streets);
          addPadFronts(parts, ring, look.height, streets, look.name === `${MODERN_PREFIX}-way/206891029`, stores);
        }
        return;
      }
      // the Raiders Preview Center (OSM way 206891033): black dome awnings over every arch
      addMediterranean(parts, ring, look, area, streets, rnd, { bays: true, domeAwnings: look.name === 's2-spanish-way/206891033', hipAll: TILE_ALL_ROUND.has(look.name.slice('s2-spanish-'.length)), stores });
    },
  };
}

/** The Guitar Center is the north end of the AMC block (OSM way 172739681): 55 m of it, in the cream limestone-coloured panels of its photo. */
export const GUITAR_CENTER_NORTH_M = 55;
export const GUITAR_CENTER_WALL = 0xe6d3a6;

/** The pavement of the shopping core: a 60 m ribbon of concrete and a 28 m ribbon of brick-red along each street (vertex colour, no picture) that the roads cover where they run. */
export const PLAZA_HALF_WIDTH_M = 30;
export const PAVEMENT_HALF_WIDTH_M = 14;
/** A flat ribbon of constant width along a polyline (buildingGen `addRibbon`), but with the quads of a bend overlapped by at most 2 m instead of half the width: a 9 m half width would stick a spike out of every street end. */
function paveRibbon(parts: Parts, pts: readonly [number, number][], origin: { x: number; z: number }, half: number, y: number, color: number, brick = false): void {
  const p = part(parts, brick ? BRICK_KEY : 'ground/1');
  const col = lin(color);
  const ext = Math.min(half * 0.5, 2);
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = pts[i][0] - origin.x;
    const az = pts[i][1] - origin.z;
    const bx = pts[i + 1][0] - origin.x;
    const bz = pts[i + 1][1] - origin.z;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) continue;
    const nx = ((bz - az) / len) * half;
    const nz = (-(bx - ax) / len) * half;
    const ex = ((bx - ax) / len) * ext;
    const ez = ((bz - az) / len) * ext;
    const base = p.pos.length / 3;
    p.pos.push(ax - ex + nx, y, az - ez + nz, bx + ex + nx, y, bz + ez + nz, bx + ex - nx, y, bz + ez - nz, ax - ex - nx, y, az - ez - nz);
    for (const [s, u] of [[-ext, half], [len + ext, half], [len + ext, -half], [-ext, -half]]) {
      p.nrm.push(0, 1, 0);
      p.col.push(col[0], col[1], col[2]);
      p.uv.push(brick ? s : 0, brick ? u : 0); // metres, the same as the slabs' on top
    }
    const up = (bz - az) * (bx + ex + nx - (ax - ex + nx)) - (bx - ax) * (bz + ez + nz - (az - ez + nz));
    if (up > 0) p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}

/** The part the brick goes in: drawn after the concrete of `ground/1` (the number is its place in the order) and before what lies on either. */
export const BRICK_KEY = 'ground/1.5/brick';

/** Slab size of the stamped pavement, metres along and across the street. */
export const SLAB_ALONG_M = 3;
export const SLAB_ACROSS_M = 2;
/** The slab tint for slab (row, column) of a way: deterministic, from the way's id. */
export const slabTint = (wayId: number, row: number, col: number): number => MED_PAVER_TINTS[hash32(`slab@${wayId}/${row}/${col}`) % MED_PAVER_TINTS.length];

/** The brick layer as tinted slabs (flat quads, vertex colour, same y and layer as the ribbon, drawn on top of it): rows of SLAB_ALONG_M along each segment, columns of SLAB_ACROSS_M across, every other row shifted half a slab (running bond). */
function paveSlabs(parts: Parts, wayId: number, pts: readonly [number, number][], origin: { x: number; z: number }, half: number, y: number): number {
  const p = part(parts, BRICK_KEY);
  const cols = Math.round((2 * half) / SLAB_ACROSS_M);
  const across = (2 * half) / cols;
  let row0 = 0;
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = pts[i][0] - origin.x;
    const az = pts[i][1] - origin.z;
    const bx = pts[i + 1][0] - origin.x;
    const bz = pts[i + 1][1] - origin.z;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) continue;
    const tx = (bx - ax) / len;
    const tz = (bz - az) / len;
    const nx = tz;
    const nz = -tx;
    const rows = Math.max(1, Math.round(len / SLAB_ALONG_M));
    const along = len / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (row0 + r) % 2 ? along / 2 : 0;
      for (let c = 0; c < cols; c++) {
        const col = lin(slabTint(wayId, row0 + r, c));
        const s0 = Math.max(0, r * along - shift);
        const s1 = Math.min(len, r * along - shift + along);
        if (s1 - s0 < 0.01) continue;
        const u0 = -half + c * across;
        const u1 = u0 + across;
        const base = p.pos.length / 3;
        p.pos.push(ax + tx * s0 + nx * u0, y, az + tz * s0 + nz * u0, ax + tx * s1 + nx * u0, y, az + tz * s1 + nz * u0, ax + tx * s1 + nx * u1, y, az + tz * s1 + nz * u1, ax + tx * s0 + nx * u1, y, az + tz * s0 + nz * u1);
        for (const [s, u] of [[s0, u0], [s1, u0], [s1, u1], [s0, u1]]) {
          p.nrm.push(0, 1, 0);
          p.col.push(col[0], col[1], col[2]);
          p.uv.push(s, u); // metres, for the bricks (buildingKit.ts)
        }
        const up = tz * nx - tx * nz;
        if (up > 0) p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        n++;
      }
    }
    row0 += rows;
  }
  return n;
}

/** How close a building must be for a street to be paved beside it: the concrete under the plazas, and the brick walk. Beyond that the street runs between car parks and bare ground, as it does there. */
export const PLAZA_NEAR_M = 26;
export const PAVER_NEAR_M = 20;
/** The spacing the streets are cut at when deciding where they have buildings beside them. */
export const PAVE_STEP_M = 6;

/**
 * The stretches of a polyline that have a building within `within` metres of them: the line is cut every PAVE_STEP_M, each cut point is kept when some ring is that near, and each run of
 * kept points (padded by one point on each side, so the paving reaches past the last building by a step) is one polyline. Pure and deterministic.
 */
export function nearRuns(pts: readonly Pt[], rings: readonly Pt[][], within: number): Pt[][] {
  const dense: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / PAVE_STEP_M));
    for (let k = 0; k < n; k++) dense.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  if (pts.length) dense.push(pts[pts.length - 1]);
  const near = dense.map(([x, z]) => rings.some((r) => mayReach(r, x, z, within) && (inRing([x, z], r) || edgeDist(r, x, z) <= within)));
  const runs: Pt[][] = [];
  let i = 0;
  while (i < dense.length) {
    if (!near[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < dense.length && near[j + 1]) j++;
    runs.push(dense.slice(Math.max(0, i - 1), Math.min(dense.length, j + 2)));
    i = j + 1;
  }
  return runs.filter((r) => r.length >= 2);
}

export function addPavement(parts: Parts, chunks: readonly { ways: readonly NamedWay[] }[], tile: S2Tile, origin: { x: number; z: number }, rings?: readonly Pt[][]): number {
  const here = streetWays(chunks, SHOPPING_STREETS).filter((w) => {
    const xs = w.pts.map((p) => p[0]);
    const zs = w.pts.map((p) => p[1]);
    return !(Math.max(...xs) < tile.x0 || Math.min(...xs) > tile.x1 || Math.max(...zs) < tile.z0 || Math.min(...zs) > tile.z1);
  });
  // with the buildings known, only the stretches that have one beside them are paved (the car-park approaches are not plazas)
  const runsOf = (pts: [number, number][], within: number): [number, number][][] => (rings ? (nearRuns(pts, rings, within) as [number, number][][]) : [pts]);
  // concrete first, brick on top of every street's concrete (painter's order inside the layer)
  for (const w of here) for (const r of runsOf(w.pts, PLAZA_NEAR_M)) paveRibbon(parts, r, origin, PLAZA_HALF_WIDTH_M, GROUND_Y, MED_PLAZA);
  for (const w of here) for (const r of runsOf(w.pts, PAVER_NEAR_M)) paveRibbon(parts, r, origin, PAVEMENT_HALF_WIDTH_M, GROUND_Y, MED_PAVER, true);
  for (const w of here) runsOf(w.pts, PAVER_NEAR_M).forEach((r, k) => paveSlabs(parts, w.id * 100 + k, r, origin, PAVEMENT_HALF_WIDTH_M, GROUND_Y));
  return here.length;
}

// ---------------------------------------------------------------- street trees and lanterns (OpenStreetMap has no tree nodes in Town Square: these are placed by rule)

type Pt = [number, number];

/** The outlines of the site's buildings, world metres (the ground the trees and lanterns keep off). */
export function buildingRings(chunks: readonly AreaChunk[]): Pt[][] {
  const out: Pt[][] = [];
  const seen = new Set<string>();
  for (const c of chunks) {
    for (const a of c.areas) {
      if ((a.k !== 'building' && a.k !== 'part') || seen.has(a.id)) continue;
      seen.add(a.id);
      const [cx, cz] = centroid(a.polys[0].o);
      if (isTownSquare(a, cx, cz)) for (const p of a.polys) out.push(p.o);
    }
  }
  return out;
}

const edgeDist = (r: Pt[], x: number, z: number): number => {
  let best = Infinity;
  for (let i = 0; i < r.length; i++) {
    const [ax, az] = r[i];
    const [bx, bz] = r[(i + 1) % r.length];
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
};

/** A point is free when it is outside every building and at least `margin` m from its walls. */
const free = (rings: readonly Pt[][], x: number, z: number, margin: number): boolean => !rings.some((r) => mayReach(r, x, z, margin) && (inRing([x, z], r) || edgeDist(r, x, z) < margin));

/** Points every `step` m along a polyline, `off` m to one side (+1 left of the direction of travel, -1 right), with their unit direction. Deterministic: the phase comes from `seed`. */
function alongSide(pts: readonly Pt[], step: number, off: number, side: 1 | -1, seed: number, each: (x: number, z: number, tx: number, tz: number) => void): void {
  let carry = (seed % 1000) / 1000 * step;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.5) continue;
    const tx = (bx - ax) / len;
    const tz = (bz - az) / len;
    for (let d = carry; d < len; d += step) each(ax + tx * d + tz * off * side, az + tz * d - tx * off * side, tx, tz);
    carry = (carry + Math.ceil((len - carry) / step) * step) - len;
    if (carry >= step) carry -= step;
  }
}

export const STREET_TREE_STEP_M = 15;
export const STREET_TREE_OFFSET_M = 7.4;
/** A street tree is not planted within this many metres of the line in front of a wall sign (world metres; the points come from s2Places `signFronts`). */
export const SIGN_CLEAR_M = 3.2;

/** The street trees of a tile (a tree never stands in front of a named place's wall sign: `clear` are points on the line out from each sign, world metres): palms (six in ten) and broadleaf trees along both sides of the shopping streets, off the buildings and each other. District-local. */
export function streetTrees(tile: S2Tile, origin: { x: number; z: number }, areas: readonly AreaChunk[], roads: readonly { ways: readonly NamedWay[] }[], clear: readonly { x: number; z: number }[] = []): Tree[] {
  const rings = buildingRings(areas);
  const out: Tree[] = [];
  for (const w of streetWays(roads, SHOPPING_STREETS)) {
    for (const side of [1, -1] as const) {
      alongSide(w.pts, STREET_TREE_STEP_M, STREET_TREE_OFFSET_M, side, hash32(`st${w.id}/${side}`), (x, z) => {
        if (x < tile.x0 || x >= tile.x1 || z < tile.z0 || z >= tile.z1) return;
        if (!free(rings, x, z, 2.5)) return;
        if (clear.some((c) => Math.hypot(c.x - x, c.z - z) < SIGN_CLEAR_M)) return;
        if (out.some((o) => Math.hypot(o.x + origin.x - x, o.z + origin.z - z) < 5)) return;
        const seed = hash32(`tree@${Math.round(x)},${Math.round(z)}`);
        const u = ((seed >>> 8) % 1000) / 1000;
        const palm = seed % 10 < 6;
        out.push({ x: x - origin.x, z: z - origin.z, palm, h: palm ? 8 + u * 4 : 5 + u * 2.5, seed: seed % 1000 });
      });
    }
  }
  out.sort((a, b) => a.z - b.z || a.x - b.x);
  return out;
}

export interface StreetPiece {
  /** District-local metres. */
  x: number;
  z: number;
  /** The direction the piece faces (unit vector, toward the street). */
  fx: number;
  fz: number;
}

export interface Furniture {
  benches: StreetPiece[];
  bins: StreetPiece[];
  /** Terracotta planters (their facing is unused). */
  planters: StreetPiece[];
}

export const FURNITURE_BENCH_STEP_M = 33;
export const FURNITURE_OFFSET_M = 6.6;
export const FURNITURE_PLANTER_STEP_M = 17;
export const FURNITURE_PLANTER_OFFSET_M = 8.3;
/** A piece of furniture stands only within this many metres of a building wall. */
export const FURNITURE_FRONT_M = 11;

/**
 * Benches (with a trash can beside each), and terracotta planters, along the shopping streets by rule (the photos: iron-and-wood benches and black bins on the brick sidewalks, pots under the arcades).
 * Off the buildings (2 m), 2.2 m from every tree and 1.8 m from every lantern pole, and out of the line in front of a sign (`clear`). Deterministic.
 */
export function furnitureOf(tile: S2Tile, origin: { x: number; z: number }, areas: readonly AreaChunk[], roads: readonly { ways: readonly NamedWay[] }[], trees: readonly { x: number; z: number }[], lanterns: readonly { x: number; z: number }[], clear: readonly { x: number; z: number }[] = []): Furniture {
  const rings = buildingRings(areas);
  const out: Furniture = { benches: [], bins: [], planters: [] };
  const ok = (x: number, z: number, treeGap: number, poleGap: number): boolean => {
    if (x < tile.x0 || x >= tile.x1 || z < tile.z0 || z >= tile.z1) return false;
    if (!free(rings, x, z, 2)) return false;
    // only where a shop front is close (a street along a car park or the desert gets none)
    if (!rings.some((r) => mayReach(r, x, z, FURNITURE_FRONT_M) && edgeDist(r, x, z) < FURNITURE_FRONT_M)) return false;
    if (clear.some((c) => Math.hypot(c.x - x, c.z - z) < SIGN_CLEAR_M)) return false;
    if (trees.some((t) => Math.hypot(t.x + origin.x - x, t.z + origin.z - z) < treeGap)) return false;
    if (lanterns.some((l) => Math.hypot(l.x + origin.x - x, l.z + origin.z - z) < poleGap)) return false;
    return true;
  };
  const taken = (x: number, z: number, gap: number): boolean => [...out.benches, ...out.bins, ...out.planters].some((p) => Math.hypot(p.x + origin.x - x, p.z + origin.z - z) < gap);
  for (const w of streetWays(roads, SHOPPING_STREETS)) {
    for (const side of [1, -1] as const) {
      alongSide(w.pts, FURNITURE_BENCH_STEP_M, FURNITURE_OFFSET_M, side, hash32(`fb${w.id}/${side}`), (x, z, tx, tz) => {
        const fx = -tz * side;
        const fz = tx * side;
        // the bin stands 1.5 m along the street from the bench
        const bx = x + tx * 1.7;
        const bz = z + tz * 1.7;
        if (!ok(x, z, 2.4, 2) || !ok(bx, bz, 1.8, 1.4) || taken(x, z, 3)) return;
        out.benches.push({ x: x - origin.x, z: z - origin.z, fx, fz });
        out.bins.push({ x: bx - origin.x, z: bz - origin.z, fx, fz });
      });
      alongSide(w.pts, FURNITURE_PLANTER_STEP_M, FURNITURE_PLANTER_OFFSET_M, side, hash32(`fp${w.id}/${side}`), (x, z, tx, tz) => {
        if (!ok(x, z, 2.2, 1.8) || taken(x, z, 2.5)) return;
        out.planters.push({ x: x - origin.x, z: z - origin.z, fx: -tz * side, fz: tx * side });
      });
    }
  }
  for (const k of ['benches', 'bins', 'planters'] as const) out[k].sort((a, b) => a.z - b.z || a.x - b.x);
  return out;
}

/** Where shoppers walk: this far from a street's middle, whichever is clear, tried from the middle of the brick outward and then in toward the kerb. */
const WALK_OFFSETS_M = [9.6, 10.2, 9, 10.8, 8.4, 11.4, 7.6];
const WALK_STEP_M = 2;
/** Clear of the wall: the arcades' columns stand 0.7 m out from it. */
const WALK_WALL_M = 1.7;
/** People per 100 m of each side at its busiest: a shopping street in the evening, about as thick as the Boulevard at a resort's front. */
export const SHOPPERS = 22;

/**
 * The walks along both sides of the shopping streets, world metres: on the brick between the planters and the arcades, off the roads (`onRoad`) and the buildings, only where there are
 * shops to walk past. What still stands in the way (trees, benches, pots) is steered round afterwards. Deterministic.
 */
export function shopperWalks(tile: S2Tile, areas: readonly AreaChunk[], roads: readonly { ways: readonly NamedWay[] }[], onRoad: (x: number, z: number) => boolean): { id: string; kind: 'sidewalk'; points: number[]; width: number; y: number; density: number; flow: 0 }[] {
  const rings = buildingRings(areas);
  const out: ReturnType<typeof shopperWalks> = [];
  const round = (v: number): number => Math.round(v * 1000) / 1000;
  for (const w of streetWays(roads, SHOPPING_STREETS)) {
    for (const side of [1, -1] as const) {
      let run: number[] = [];
      let last = 0;
      const end = (): void => {
        if (run.length >= 2 * 5) out.push({ id: `shoppers/${w.id}/${side}/${out.length}`, kind: 'sidewalk', points: run, width: 1.8, y: 0, density: SHOPPERS, flow: 0 });
        run = [];
        last = 0;
      };
      for (let i = 0; i + 1 < w.pts.length; i++) {
        const [ax, az] = w.pts[i];
        const [bx, bz] = w.pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.ceil(len / WALK_STEP_M));
        for (let k = i ? 1 : 0; k <= n && len > 0.5; k++) {
          const [mx, mz] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
          const at = (o: number): [number, number] => [mx + ((bz - az) / len) * o * side, mz - ((bx - ax) / len) * o * side];
          const ok = (o: number): boolean => {
            const [x, z] = at(o);
            if (x < tile.x0 || x >= tile.x1 || z < tile.z0 || z >= tile.z1 || onRoad(x, z)) return false;
            return free(rings, x, z, WALK_WALL_M) && rings.some((r) => mayReach(r, x, z, FURNITURE_FRONT_M) && edgeDist(r, x, z) < FURNITURE_FRONT_M);
          };
          // the line they are on as long as it is clear, else the first that is and is one step to the side
          const o = last && ok(last) ? last : WALK_OFFSETS_M.find((q) => (!last || Math.abs(q - last) <= 1.3) && ok(q));
          if (o === undefined) {
            end();
            continue;
          }
          last = o;
          run.push(...at(o).map(round));
        }
      }
      end();
    }
  }
  return out;
}

export interface Lantern {
  /** District-local metres. */
  x: number;
  z: number;
  /** Which way the arm reaches (radians, toward the street). */
  yaw: number;
}

export const LANTERN_STEP_M = 22;
export const LANTERN_OFFSET_M = 5.8;

/** The wrought-iron lantern poles of the shopping streets (every 22 m, alternating sides), off the buildings. */
export function lanternsOf(tile: S2Tile, origin: { x: number; z: number }, areas: readonly AreaChunk[], roads: readonly { ways: readonly NamedWay[] }[]): Lantern[] {
  const rings = buildingRings(areas);
  const out: Lantern[] = [];
  for (const w of streetWays(roads, SHOPPING_STREETS)) {
    for (const side of [1, -1] as const) {
      alongSide(w.pts, LANTERN_STEP_M * 2, LANTERN_OFFSET_M, side, hash32(`ln${w.id}/${side}`) + (side === 1 ? 0 : 500), (x, z, tx, tz) => {
        if (x < tile.x0 || x >= tile.x1 || z < tile.z0 || z >= tile.z1) return;
        if (!free(rings, x, z, 1.2)) return;
        out.push({ x: x - origin.x, z: z - origin.z, yaw: Math.atan2(tx * side, -tz * side) });
      });
    }
  }
  out.sort((a, b) => a.z - b.z || a.x - b.x);
  return out;
}
