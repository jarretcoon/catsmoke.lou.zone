// The Mediterranean building kit of Town Square (S2): cream, sand and ochre stucco, red barrel-tile roofs, arcades of round arches along the street fronts, iron balconies,
// and bell towers with copper domes. Pure geometry (no DOM, no canvas, no texture, no Math.random), so this kit
// adds no picture memory itself: the upper windows come from the shared `stucco` facade picture, the shops from cells of one sheet (shopCells.ts), everything else is colour on vertices. checks/unit/s2.test.mjs holds it to that.
//
// Look standard: Town Square Las Vegas as the photos show it (references S2/town-square-las-vegas: the corner building with two bell towers, the arcaded street frontage, the
// balconied cream and ochre fronts, and S2-D's street photos: white plaster, small windows, striped awnings). What is copied: the tile skirt round the roof, the arch rhythm of the ground floor, the iron
// balconies on the upper floors, the dome, belfry and finials of the towers, tile and Mission-parapet pavilions on the roofline, striped awnings, window surrounds (the shared `med` picture).
// What is not: the carved plaster mouldings and the spiral columns of the finest fronts.
import { addBox, inRing, lin, part, ringArea } from './buildingGen.ts';
import type { Look, Part, Parts, Ring } from './buildingGen.ts';
import { planBays } from './medBays.ts';
import type { BayType } from './medBays.ts';
import { roomCell, signCell, tradeOf } from './shopCells.ts';
import type { Cell } from './shopCells.ts';

/** Wall colours measured on the Town Square photos: cream, sand, ochre, peach, pale yellow, white and a tan. */
export const MED_WALLS = [0xf4efe3, 0xf1ebdc, 0xece0c4, 0xf4efe3, 0xe3d0a0, 0xdcb98a, 0xe6c9a4, 0xf1ebdc, 0xe9dc9c, 0xd7b79a] as const;
/** Flat roofs seen from above are warm cream-tan membrane (the 2018 oblique aerial, notes references S2/town-square-las-vegas/08: the roofs sample (195,176,140) in shade to (221,215,194) on the white boxes, never the cold grey-white they were; they render about 7% brighter than their colour); only the street fronts carry tile. */
export const MED_FLAT_ROOFS = [0xc9b992, 0xbfae88, 0xd0c4a0] as const;
/** Barrel tile: terracotta, three shades. */
export const MED_TILES = [0xb4532d, 0xa8492a, 0xbf5d33] as const;
/** The street fronts of Town Square change colour every few bays: mostly white plaster (the photos: the long fronts are white and cream with a tile band), butter, peach and ochre now and then, brown and sage rarely. */
export const MED_UNIT_COLOURS = [0xf6f1e6, 0xf6f1e6, 0xf6f1e6, 0xf4efe3, 0xf4efe3, 0xeadfbc, 0xe9d28f, 0xf0d9b8, 0xd9a860, 0xe0ae8c, 0xeedfb0, 0xbf8f6d, 0xc3c9ae] as const;
/** Shutter colours: slate blue, bottle green, brown. */
export const MED_SHUTTERS = [0x4d5c6a, 0x3f5546, 0x6a4a3c] as const;
export const MED_TRIM = 0xf0e6cf;
export const MED_COPPER = 0xb47a48;
export const MED_IRON = 0x2a2a2c;
/** Brick-red stamped pavement round the shopping streets. */
export const MED_PAVER = 0x7e4433;
/** The stamped-concrete slabs of that pavement (rose-brown, from the photo S2/town-square-park/07): each slab takes one of these by its place on the street, so the pavement is not one flat red. */
export const MED_PAVER_TINTS = [0x8a4f3a, 0x7e4433, 0x95594a, 0x74402f, 0x9d6a52, 0x84503f] as const;
/** The concrete under the whole shopping core (the plazas between the buildings are paved, not desert). */
export const MED_PLAZA = 0xc9bba5;

const EAVE_OVERHANG_M = 0.5;
const SKIRT_RUN_M = 3.2;
const SKIRT_RISE_M = 1.75;
const SKIRT_ROWS = 6;
/** The inner slope of a tile skirt runs this far back (times its drop) to the flat roof. */
const SKIRT_BACK_RATIO = 1.4;
const ARCADE_MIN_EDGE_M = 14;
/** With bays on, a front wall of 8 m or more gets its arcade and its bays (a shorter wall is a corner return). */
const BAY_MIN_EDGE_M = 8;
/** The stucco picture (buildingKit.ts) has floors 3.4 m apart with their windows from 1.0 to 2.7 m: the arcade fills the ground floor below the second-floor sills (4.4 m) and the balconies sit on them. */
const ARCADE_BAY_M = 4.0;
const ARCADE_FLOOR_M = 4.2;
const ARCH_SPRING_M = 2.7;
const BALCONY_MIN_HEIGHT_M = 9;
const BALCONY_EVERY_M = 10;
/** The sill of the first upper window above the arcade floor, and the storey pitch above it (the 3.4 m the shutters already use). */
const UPPER_SILL_M = 4.6;
const ROW_M = 3.4;
const TOWER_MIN_AREA_M2 = 1500;
/** Past this a building is a big box or a garage, not a street block: no tower (the photos show the towers on the street blocks). */
const TOWER_MAX_AREA_M2 = 6000;
/** How near a street (m) a wall has to be to be its front. */
export const FRONT_REACH_M = 26;

export type V3 = [number, number, number];

/**
 * The look of a Town Square building: stucco facade picture (shared), a colour from the palette, a flat membrane roof colour (the tile skirt of the street fronts is added by `addMediterranean`), no rooftop units.
 * Where the map has no height or floors the estimate is two floors (10.4 m) for a block, 9 m for a mid-size building, one tall floor (6 m) for a pad: the Town Square photos show
 * two- and three-storey fronts over arcades, and the pads are single-storey (`heightFrom` stays estimate and says so).
 */
export function mediterraneanLook(base: Look, rnd: () => number, area: number): Look {
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length) % xs.length];
  const height = base.heightFrom === 'estimate' ? (area >= 900 ? 10.4 : area >= 400 ? 9 : 6) : base.height;
  return { ...base, height, facade: 'med', wall: pick(MED_WALLS), roof: pick(MED_FLAT_ROOFS), lit: 0.35, gear: 0, plain: false, gable: false };
}

/** A quad of four points, wound so its front face looks along `n` whatever order the points came in. */
export function quad(p: Part, pts: [V3, V3, V3, V3], n: V3, col: [number, number, number]): void {
  const base = p.pos.length / 3;
  for (const q of pts) {
    p.pos.push(q[0], q[1], q[2]);
    p.nrm.push(n[0], n[1], n[2]);
    p.col.push(col[0], col[1], col[2]);
    p.uv.push(0, 0);
  }
  const ax = pts[1][0] - pts[0][0];
  const ay = pts[1][1] - pts[0][1];
  const az = pts[1][2] - pts[0][2];
  const bx = pts[2][0] - pts[0][0];
  const by = pts[2][1] - pts[0][1];
  const bz = pts[2][2] - pts[0][2];
  const dot = (ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2];
  if (dot >= 0) p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  else p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
}

/** A triangle fan (the round top of an arch): `centre` plus `rim` points, wound toward `n`. */
export function fan(p: Part, centre: V3, rim: V3[], n: V3, col: [number, number, number]): void {
  const base = p.pos.length / 3;
  p.pos.push(centre[0], centre[1], centre[2]);
  p.nrm.push(n[0], n[1], n[2]);
  p.col.push(col[0], col[1], col[2]);
  p.uv.push(0, 0);
  for (const q of rim) {
    p.pos.push(q[0], q[1], q[2]);
    p.nrm.push(n[0], n[1], n[2]);
    p.col.push(col[0], col[1], col[2]);
    p.uv.push(0, 0);
  }
  for (let i = 0; i + 1 < rim.length; i++) {
    const a = centre;
    const b = rim[i];
    const c = rim[i + 1];
    const cross = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const crossY = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const crossZ = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d = cross * n[0] + crossY * n[1] + crossZ * n[2];
    if (d >= 0) p.idx.push(base, base + 1 + i, base + 2 + i);
    else p.idx.push(base, base + 2 + i, base + 1 + i);
  }
}

/** The shop picture on a wall (shopCells.ts, the `shopfront` part): `cell` spread over the opening `u0` to `u1`, `y0` to `y1`. */
interface Pane {
  cell: Cell;
  u0: number;
  u1: number;
  y0: number;
  y1: number;
}
const WHITE: [number, number, number] = [1, 1, 1];

/** Lays points of a wall ([along, up]) as a quad of the picture; `put` places one in the world. Lettering reads the right way round whichever way the wall was drawn. */
function pane(parts: Parts, e: Edge, put: (u: number, y: number) => V3, pts: readonly [number, number][], w: Pane): void {
  const p = part(parts, 'shopfront');
  const first = p.uv.length / 2;
  const n: V3 = [e.nx, 0, e.nz];
  if (pts.length === 4) quad(p, pts.map(([u, y]) => put(u, y)) as [V3, V3, V3, V3], n, WHITE);
  else fan(p, put(pts[0][0], pts[0][1]), pts.slice(1).map(([u, y]) => put(u, y)), n, WHITE);
  const readsForward = e.tx * e.nz - e.tz * e.nx > 0;
  pts.forEach(([u, y], i) => {
    const k = (u - w.u0) / (w.u1 - w.u0);
    p.uv[(first + i) * 2] = w.cell[0] + (w.cell[2] - w.cell[0]) * (readsForward ? k : 1 - k);
    p.uv[(first + i) * 2 + 1] = w.cell[1] + ((w.cell[3] - w.cell[1]) * (y - w.y0)) / (w.y1 - w.y0);
  });
}

/** Shop windows side by side from `u0` to `u1`, about 3 m each: the two rooms of one trade by turns. */
function shopRow(parts: Parts, e: Edge, put: (u: number, y: number) => V3, u0: number, u1: number, y0: number, y1: number, trade: number): void {
  const n = Math.max(1, Math.round((u1 - u0) / 3));
  for (let k = 0; k < n; k++) {
    const a = u0 + ((u1 - u0) * k) / n;
    const b = u0 + ((u1 - u0) * (k + 1)) / n;
    pane(parts, e, put, [[a, y0], [b, y0], [b, y1], [a, y1]], { cell: roomCell(trade, (k & 1) as 0 | 1), u0: a, u1: b, y0, y1 });
  }
}

export interface Street {
  /** District-local metres. */
  pts: Ring;
}

/** The distance from a point to the nearest street and the unit vector from the point toward it. */
function toStreet(x: number, z: number, streets: readonly Street[]): { d: number; ux: number; uz: number } {
  let best = { d: Infinity, ux: 0, uz: 0 };
  for (const s of streets) {
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [ax, az] = s.pts[i];
      const [bx, bz] = s.pts[i + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const px = ax + dx * t - x;
      const pz = az + dz * t - z;
      const d = Math.hypot(px, pz);
      if (d < best.d) best = { d, ux: d > 0 ? px / d : 0, uz: d > 0 ? pz / d : 0 };
    }
  }
  return best;
}

export interface Edge {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  len: number;
  /** Unit along the edge, and the unit outward normal. */
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  /** A street lies within FRONT_REACH_M on the outward side. */
  front: boolean;
}

export function edgesOf(ring: Ring, streets: readonly Street[], reach = FRONT_REACH_M): Edge[] {
  const out: Edge[] = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) continue;
    const nx = dz / len;
    const nz = -dx / len;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const s = toStreet(mx, mz, streets);
    out.push({ ax, az, bx, bz, len, tx: dx / len, tz: dz / len, nx, nz, front: s.d < reach && s.ux * nx + s.uz * nz > 0.3 });
  }
  return out;
}

export const shade = (c: [number, number, number], k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];

/** How far it is from the middle of a wall, straight into the building, to the nearest other wall (Infinity if the ray meets none). */
function depthAcross(e: Edge, edges: readonly Edge[]): number {
  const mx = e.ax + e.tx * (e.len / 2);
  const mz = e.az + e.tz * (e.len / 2);
  const dx = -e.nx;
  const dz = -e.nz;
  let best = Infinity;
  for (const f of edges) {
    if (f === e) continue;
    const sx = f.bx - f.ax;
    const sz = f.bz - f.az;
    const den = dx * sz - dz * sx;
    if (Math.abs(den) < 1e-9) continue;
    const s = ((f.ax - mx) * sz - (f.az - mz) * sx) / den;
    const u = ((f.ax - mx) * dz - (f.az - mz) * dx) / den;
    if (s > 0.05 && u >= 0 && u <= 1 && s < best) best = s;
  }
  return best;
}

/** The tile skirt: a sloped band of red tile along the roof edge of each street front (6 courses, a hair darker and lighter in turn), and the drop behind it down to the flat roof. */
export function tileSkirt(parts: Parts, edges: Edge[], H: number, tile: [number, number, number]): void {
  const roof = part(parts, 'roof');
  const yE = H + 0.75;
  for (const e of edges) {
    if (!e.front || e.len < 5.5) continue;
    // a shallow building (the kiosk by the splash pad, a 5 m deep shop) has no room for 3.2 m of tile from each side: the two skirts meet at a ridge
    const depth = depthAcross(e, edges);
    const run = Math.min(SKIRT_RUN_M, e.len / 2 - 0.2, depth / 2 - 0.1);
    const rise = (SKIRT_RISE_M * run) / SKIRT_RUN_M;
    const inx = -e.nx;
    const inz = -e.nz;
    // the point of the skirt at depth i (0 = the eave, run = the top), left and right: the ends close in at 45 degrees like a hip roof
    const at = (i: number, right: boolean): V3 => {
      const over = i === 0 ? EAVE_OVERHANG_M : 0;
      const along = right ? e.len - i : i;
      const bx = e.ax + e.tx * along + inx * i - inx * over;
      const bz = e.az + e.tz * along + inz * i - inz * over;
      return [bx, yE + (rise * i) / run, bz];
    };
    for (let r = 0; r < SKIRT_ROWS; r++) {
      const i0 = (run * r) / SKIRT_ROWS;
      const i1 = (run * (r + 1)) / SKIRT_ROWS;
      const col = shade(tile, r % 2 ? 1.07 : 0.93);
      // up-slope normal: out of the roof, tilted away from the building
      const sl = Math.hypot(run, rise);
      quad(roof, [at(i0, false), at(i0, true), at(i1, true), at(i1, false)], [(e.nx * rise) / sl, run / sl, (e.nz * rise) / sl], col);
    }
    // behind the ridge the tile falls to the flat roof on a steeper inner slope, as the back of a hip roof does (S2-R: it was a bare vertical wall, a dark maroon slab from every street the far edge of a roof faces)
    const top0 = at(run, false);
    const top1 = at(run, true);
    const drop = top0[1] - H;
    const back = Math.min(drop * SKIRT_BACK_RATIO, Math.max(0.2, depth - run - 0.2));
    const inner = Math.hypot(back, drop);
    quad(roof, [top0, top1, [top1[0] + inx * back, H, top1[2] + inz * back], [top0[0] + inx * back, H, top0[2] + inz * back]], [(inx * drop) / inner, back / inner, (inz * drop) / inner], tile);
  }
}

/** A cornice under the eave: a deep cream band that overhangs the wall. */
export function cornice(parts: Parts, edges: Edge[], H: number, trim: [number, number, number]): void {
  const p = part(parts, 'paint');
  for (const e of edges) {
    if (e.len < 3) continue;
    addBox(p, (e.ax + e.bx) / 2, H + 0.2, (e.az + e.bz) / 2, e.len + 0.5, 0.5, 1.0, Math.atan2(e.bz - e.az, e.bx - e.ax), trim);
  }
}

/**
 * The street fronts: along each wall that faces a street, bays of round arches over dark shop glass (the glass is the `shopglass` part, whose material the district makes: slate by day, a warm glow by night), cream pilasters between them, and a band over the arches. Returns nothing to collide with: the building's own footprint box already blocks the wall.
 */
/** Awning stripe pairs seen on the Town Square fronts: bottle green, black, navy, terracotta and burgundy, each with cream. */
const AWNING_PAIRS: [number, number][] = [[0x3f6b45, 0xf0e9d6], [0x1c1c1e, 0xf0e9d6], [0x23395f, 0xf0e9d6], [0xb4532d, 0xf0e9d6], [0x6d2432, 0xf0e9d6], [0x6f8a3c, 0xf0e9d6]];

/** A striped awning over a bay: a sloped canopy of 6 stripes from the wall at 3.15 m down to 2.55 m 0.95 m out, and a plain valance on its front edge. */
function awning(parts: Parts, e: Edge, uc: number, w: number, pair: [number, number]): void {
  const paint = part(parts, 'paint');
  const pt = (u: number, y: number, o: number): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
  const stripes = 6;
  const c0 = lin(pair[0]);
  const c1 = lin(pair[1]);
  const slope = Math.hypot(0.95, 0.6);
  const n: V3 = [(e.nx * 0.6) / slope, 0.95 / slope, (e.nz * 0.6) / slope];
  for (let s = 0; s < stripes; s++) {
    const a = uc - w / 2 + (w * s) / stripes;
    const b = uc - w / 2 + (w * (s + 1)) / stripes;
    quad(paint, [pt(a, 3.15, 0.1), pt(b, 3.15, 0.1), pt(b, 2.55, 0.95), pt(a, 2.55, 0.95)], n, s % 2 ? c1 : c0);
    quad(paint, [pt(a, 2.33, 0.95), pt(b, 2.33, 0.95), pt(b, 2.55, 0.95), pt(a, 2.55, 0.95)], [e.nx, 0, e.nz], s % 2 ? c1 : shade(c0, 0.85));
  }
}

/** The tint of a shop window's lower half (a lit interior seen through the glass: tan, sand, cool grey, walnut, cream, umber) and of the reflective upper half. Vertex colours on the `shopglass` part, whose material is white. */
const SHOP_INTERIORS = [0x8a6f52, 0xa38a68, 0x6d7a84, 0x7a5a45, 0xb09a7a, 0x5c4a3d] as const;
const SHOP_UPPER = 0x46545d;

/** The black of a Raiders dome awning (photo S2/raiders-preview-center/04). */
const DOME_BLACK = 0x17171a;
/** The dome is a grid of 4 rings by 10 gores; its skirt drops 0.22 m below the spring line. */
const DOME_RINGS = 4;
const DOME_GORES = 10;
const DOME_SKIRT_M = 0.22;

type GridVertex = { pos: V3; nrm: V3; col: [number, number, number] };

/** A grid of vertices with their own normals (rows of equal length), cut into triangles each wound toward the normals of its corners; the collapsed cells at a pole are skipped. */
function smoothGrid(p: Part, rows: GridVertex[][]): void {
  const base = p.pos.length / 3;
  const w = rows[0].length;
  for (const row of rows) {
    for (const v of row) {
      p.pos.push(v.pos[0], v.pos[1], v.pos[2]);
      p.nrm.push(v.nrm[0], v.nrm[1], v.nrm[2]);
      p.col.push(v.col[0], v.col[1], v.col[2]);
      p.uv.push(0, 0);
    }
  }
  const tri = (ia: [number, number], ib: [number, number], ic: [number, number]): void => {
    const A = rows[ia[0]][ia[1]];
    const B = rows[ib[0]][ib[1]];
    const C = rows[ic[0]][ic[1]];
    const ux = B.pos[0] - A.pos[0];
    const uy = B.pos[1] - A.pos[1];
    const uz = B.pos[2] - A.pos[2];
    const vx = C.pos[0] - A.pos[0];
    const vy = C.pos[1] - A.pos[1];
    const vz = C.pos[2] - A.pos[2];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-12) return;
    const dot = cx * (A.nrm[0] + B.nrm[0] + C.nrm[0]) + cy * (A.nrm[1] + B.nrm[1] + C.nrm[1]) + cz * (A.nrm[2] + B.nrm[2] + C.nrm[2]);
    const i0 = base + ia[0] * w + ia[1];
    const i1 = base + ib[0] * w + ib[1];
    const i2 = base + ic[0] * w + ic[1];
    if (dot >= 0) p.idx.push(i0, i1, i2);
    else p.idx.push(i0, i2, i1);
  };
  for (let i = 0; i + 1 < rows.length; i++) {
    for (let j = 0; j + 1 < w; j++) {
      tri([i, j], [i, j + 1], [i + 1, j + 1]);
      tri([i, j], [i + 1, j + 1], [i + 1, j]);
    }
  }
}

/**
 * A dome awning over an arch window (photo S2/raiders-preview-center/04): a quarter of an ellipsoid standing on its spring line against the wall, `a` half-wide, `b` high and `c` out
 * from the wall, with a normal at every vertex so the black fabric shades like cloth, ten gores in two alternating blacks, a straight skirt round the hem and a flat soffit under it
 * (the pavement looks up into it). `uc` is the bay's centre along the wall, `y0` the spring line and `o0` the wall offset.
 */
function domeAwning(parts: Parts, e: Edge, uc: number, a: number, b: number, c: number, y0: number, o0: number): void {
  const p = part(parts, 'paint');
  const black = lin(DOME_BLACK);
  const alt = shade(black, 2.4);
  const at = (u: number, y: number, o: number): V3 => [e.ax + e.tx * (uc + u) + e.nx * (o0 + o), y0 + y, e.az + e.tz * (uc + u) + e.nz * (o0 + o)];
  const out = (u: number, y: number, o: number): V3 => {
    const nu = u / (a * a);
    const ny = y / (b * b);
    const no = o / (c * c);
    const l = Math.hypot(nu, ny, no) || 1;
    return [(e.tx * nu + e.nx * no) / l, ny / l, (e.tz * nu + e.nz * no) / l];
  };
  const rows: GridVertex[][] = [];
  for (let i = 0; i <= DOME_RINGS; i++) {
    const psi = (Math.PI / 2) * (i / DOME_RINGS);
    const row: GridVertex[] = [];
    for (let j = 0; j <= DOME_GORES; j++) {
      const th = Math.PI * (j / DOME_GORES);
      const u = a * Math.cos(psi) * Math.cos(th);
      const y = b * Math.sin(psi);
      const o = c * Math.cos(psi) * Math.sin(th);
      row.push({ pos: at(u, y, o), nrm: out(u, y, o), col: j % 2 ? alt : black });
    }
    rows.push(row);
  }
  smoothGrid(p, rows);
  // the skirt: the spring-line ring and the same ring dropped, normals level
  const skirt: GridVertex[][] = [];
  for (const y of [0, -DOME_SKIRT_M]) {
    const row: GridVertex[] = [];
    for (let j = 0; j <= DOME_GORES; j++) {
      const th = Math.PI * (j / DOME_GORES);
      const u = a * Math.cos(th);
      const o = c * Math.sin(th);
      row.push({ pos: at(u, y, o), nrm: out(u, 0, o), col: j % 2 ? alt : black });
    }
    skirt.push(row);
  }
  smoothGrid(p, skirt);
  // the soffit: a flat half-ellipse at the hem, facing down
  const rim: V3[] = [];
  for (let j = 0; j <= DOME_GORES; j++) {
    const th = Math.PI * (j / DOME_GORES);
    rim.push(at(a * Math.cos(th), -DOME_SKIRT_M, c * Math.sin(th)));
  }
  fan(p, at(0, -DOME_SKIRT_M, 0), rim, [0, -1, 0], black);
}

/** A six-sided column shaft: one flat quad a side, outward normals, no caps (the base and the capital hide the ends). */
function column(p: Part, cx: number, cz: number, r: number, y0: number, y1: number, col: [number, number, number]): void {
  const SIDES = 6;
  for (let i = 0; i < SIDES; i++) {
    const a0 = (Math.PI * 2 * i) / SIDES;
    const a1 = (Math.PI * 2 * (i + 1)) / SIDES;
    const am = (a0 + a1) / 2;
    quad(p, [[cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r], [cx + Math.cos(a1) * r, y1, cz + Math.sin(a1) * r], [cx + Math.cos(a0) * r, y1, cz + Math.sin(a0) * r]], [Math.cos(am), 0, Math.sin(am)], col);
  }
}

/** The widths of the bays of an arcade: each 0.8 to 1.2 of an even share, scaled to fill the span exactly (a place's hash, not the random stream). */
function arcadeWidths(e: Edge, nb: number, span: number): number[] {
  const raw: number[] = [];
  for (let k = 0; k < nb; k++) raw.push(0.8 + 0.4 * hash01(e.ax * 1.3 + k * 2.7, e.az * 0.7 + k * 5.1));
  const sum = raw.reduce((s, v) => s + v, 0);
  return raw.map((v) => (v * span) / sum);
}

/** One store of a street front: where its door is (district-local metres), which way it looks, and what its window shows. */
export interface StoreDoor {
  x: number;
  z: number;
  nx: number;
  nz: number;
  /** Index in TRADES. */
  trade: number;
}
/** Who asks for doors: `trade` says what the store whose front runs `half` metres either side of a point sells, when somebody known lives there; `door` hears of every door drawn. */
export interface Stores {
  trade(x: number, z: number, nx: number, nz: number, half: number): number | undefined;
  door(d: StoreDoor): void;
}

/** A pair of glass doors in a shop window: iron stiles and head, a kick plate, two brass pulls. The room of the shop picture is what is seen through them. */
function shopDoors(parts: Parts, n: V3, P: (u: number, y: number, o: number) => V3, uc: number, o: number): void {
  const steel = part(parts, 'steel');
  const iron = lin(MED_IRON), brass = lin(0xc9a35a);
  const bar = (u0: number, u1: number, y0: number, y1: number, d: number, c: [number, number, number]): void => quad(steel, [P(u0, y0, d), P(u1, y0, d), P(u1, y1, d), P(u0, y1, d)], n, c);
  for (const s of [-1, 1]) {
    const [a, c] = [uc + s * 0.03, uc + s * 0.92];
    bar(Math.min(a, a + s * 0.07), Math.max(a, a + s * 0.07), 0.04, 2.3, o, iron);
    bar(Math.min(c, c + s * 0.08), Math.max(c, c + s * 0.08), 0.04, 2.38, o, iron);
    bar(Math.min(a, c), Math.max(a, c), 0.04, 0.36, o + 0.002, iron);
    const h = uc + s * 0.17;
    bar(h - 0.022, h + 0.022, 0.85, 1.45, o + 0.05, brass);
    quad(steel, [P(h + s * 0.022, 0.85, o), P(h + s * 0.022, 0.85, o + 0.05), P(h + s * 0.022, 1.45, o + 0.05), P(h + s * 0.022, 1.45, o)], n, brass);
  }
  bar(uc - 1, uc + 1, 2.28, 2.42, o + 0.003, iron);
}

function arcade(parts: Parts, edges: Edge[], H: number, trim: [number, number, number], rnd: () => number, minEdge = ARCADE_MIN_EDGE_M, place: { wall?: number; dome?: boolean; stores?: Stores } = {}): void {
  const glass = part(parts, 'shopglass');
  const paint = part(parts, 'paint');
  const dark = lin(SHOP_UPPER);
  const colour = place.wall !== undefined ? lin(place.wall) : trim;
  const capital = shade(colour, 0.78);
  for (const e of edges) {
    if (!e.front || e.len < minEdge || H < 7) continue;
    const margin = 1.2;
    const nb = Math.max(2, Math.floor((e.len - 2 * margin) / ARCADE_BAY_M));
    const bws = arcadeWidths(e, nb, e.len - 2 * margin);
    const off = 0.06;
    const pt = (u: number, y: number, o = off): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
    const n: V3 = [e.nx, 0, e.nz];
    const front = hash01(e.ax, e.az);
    let signed = -1;
    let at0 = margin;
    // a store is two arches wide: the window in the first, the door in the second
    const from = (k: number): number => bws.slice(0, k).reduce((s, v) => s + v, margin);
    const homes = place.stores ? Array.from({ length: Math.ceil(nb / 2) }, (_, i) => {
      const [a, c] = [from(2 * i), from(Math.min(nb, 2 * i + 2))];
      const [x, , z] = pt((a + c) / 2, 0, 0);
      return place.stores!.trade(x, z, e.nx, e.nz, (c - a) / 2);
    }) : [];
    for (let k = 0; k < nb; k++) {
      const bw = bws[k];
      const uc = at0 + bw / 2;
      at0 += bw;
      const ow = bw * 0.74;
      const u0 = uc - ow / 2;
      const u1 = uc + ow / 2;
      // the head of the opening: most are round, a quarter are segmental (a flatter arch), one in seven is nearly square (a lintel); never taller than the band over the arcade
      const kind = hash01(e.ax + e.tx * uc, e.az + e.tz * uc + 3.3);
      const rf = kind < 0.6 ? 1 : kind < 0.86 ? 0.55 : 0.14;
      const rise = Math.min(ARCADE_FLOOR_M - 0.15 - ARCH_SPRING_M - 0.3, (ow / 2) * rf);
      const arch = (s: number, rx: number, ry: number, o: number): V3 => {
        const a = Math.PI * (s / 8);
        return pt(uc + Math.cos(a) * rx, ARCH_SPRING_M + Math.sin(a) * ry, o);
      };
      // the shop behind the glass: a room of the shop picture over the whole opening (the Raiders centre keeps its dark glass)
      const rim: V3[] = [];
      for (let s = 0; s <= 8; s++) rim.push(arch(s, ow / 2, rise, off));
      const trade = homes[k >> 1] ?? tradeOf(front, k);
      if (place.stores && (k & 1 || k === nb - 1) && (!place.dome || homes[k >> 1] !== undefined)) {
        shopDoors(parts, n, pt, uc, off + 0.03);
        const [x, , z] = pt(uc, 0, 0);
        place.stores.door({ x, z, nx: e.nx, nz: e.nz, trade });
      }
      if (place.dome) {
        quad(glass, [pt(u0, 0.15), pt(u1, 0.15), pt(u1, ARCH_SPRING_M), pt(u0, ARCH_SPRING_M)], n, dark);
        fan(glass, pt(uc, ARCH_SPRING_M), rim, n, dark);
      } else {
        const w: Pane = { cell: roomCell(trade, (k & 1) as 0 | 1), u0, u1, y0: 0.15, y1: ARCH_SPRING_M + rise };
        pane(parts, e, pt, [[u0, 0.15], [u1, 0.15], [u1, ARCH_SPRING_M], [u0, ARCH_SPRING_M]], w);
        const head = Array.from({ length: 9 }, (_, s): [number, number] => [uc + Math.cos((Math.PI * s) / 8) * (ow / 2), ARCH_SPRING_M + Math.sin((Math.PI * s) / 8) * rise]);
        pane(parts, e, pt, [[uc, ARCH_SPRING_M], ...head], w);
      }
      // the shop front in the arch: a centre mullion and a transom bar (dark iron), so the glass reads as a window and not a blank panel
      const sb = part(parts, 'steel');
      const ic = lin(MED_IRON);
      quad(sb, [pt(uc - 0.04, 0.15, off + 0.015), pt(uc + 0.04, 0.15, off + 0.015), pt(uc + 0.04, ARCH_SPRING_M + rise, off + 0.015), pt(uc - 0.04, ARCH_SPRING_M + rise, off + 0.015)], n, ic);
      quad(sb, [pt(u0, 2.3, off + 0.015), pt(u1, 2.3, off + 0.015), pt(u1, 2.38, off + 0.015), pt(u0, 2.38, off + 0.015)], n, ic);
      // the reveal: a dark ring just inside the moulding and a dark strip down each jamb, so the opening reads as set back into the wall
      const dk: [number, number, number] = [0.05, 0.05, 0.06];
      const rv = 0.2;
      for (let s = 0; s < 8; s++) {
        const ro = ow / 2;
        const ri = ow / 2 - rv;
        const yo = rise;
        const yi = Math.max(0.05, rise - rv);
        quad(glass, [arch(s, ri, yi, off + 0.01), arch(s, ro, yo, off + 0.01), arch(s + 1, ro, yo, off + 0.01), arch(s + 1, ri, yi, off + 0.01)], n, dk);
      }
      for (const [ua, ub] of [[u0, u0 + rv], [u1 - rv, u1]] as const) quad(glass, [pt(ua, 0.15, off + 0.01), pt(ub, 0.15, off + 0.01), pt(ub, ARCH_SPRING_M, off + 0.01), pt(ua, ARCH_SPRING_M, off + 0.01)], n, dk);
      // over some bays a striped awning; over every bay of the Raiders centre a black quarter-dome awning with gores and a skirt (the photo S2/raiders-preview-center/04)
      if (place.dome) {
        const da = ow / 2 + 0.3;
        const db = Math.min(ARCADE_FLOOR_M - 0.15 - ARCH_SPRING_M, 0.85 * da);
        const dp = Math.min(1.35, Math.max(1.0, 0.7 * da));
        domeAwning(parts, e, uc, da, db, dp, ARCH_SPRING_M, off + 0.04);
        rnd();
        rnd();
      } else if (rnd() < 0.42) awning(parts, e, uc, ow * 0.96, AWNING_PAIRS[Math.floor(rnd() * AWNING_PAIRS.length) % AWNING_PAIRS.length]);
      else if (rise >= 0.6 && signed !== k >> 1) {
        // the shop's sign in the head of the arch, where it is round enough to hold one and no awning hides it: one a shop
        signed = k >> 1;
        const sw = Math.min(ow * 0.7, 2.1);
        const by0 = ARCH_SPRING_M + 0.12;
        const w: Pane = { cell: signCell(trade), u0: uc - sw / 2, u1: uc + sw / 2, y0: by0, y1: by0 + Math.min(sw / 2, rise * 0.62) };
        pane(parts, e, (u, y) => pt(u, y, off + 0.035), [[w.u0, w.y0], [w.u1, w.y0], [w.u1, w.y1], [w.u0, w.y1]], w);
      }
      // the moulded ring round the arch
      for (let s = 0; s < 8; s++) quad(paint, [arch(s, ow / 2, rise, off + 0.02), arch(s, ow / 2 + 0.3, rise + 0.3, off + 0.02), arch(s + 1, ow / 2 + 0.3, rise + 0.3, off + 0.02), arch(s + 1, ow / 2, rise, off + 0.02)], n, trim);
      // jambs of the same moulding up the sides
      for (const [ua, ub] of [[u0 - 0.3, u0], [u1, u1 + 0.3]] as const) quad(paint, [pt(ua, 0.15, off + 0.02), pt(ub, 0.15, off + 0.02), pt(ub, ARCH_SPRING_M, off + 0.02), pt(ua, ARCH_SPRING_M, off + 0.02)], n, trim);
    }
    // between the bays: a column on a base with a carved capital (a six-sided shaft, a plinth and an abacus), and the band over the arcade
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    let up = margin;
    for (let k = 0; k <= nb; k++) {
      const cx = e.ax + e.tx * up + e.nx * 0.3;
      const cz = e.az + e.tz * up + e.nz * 0.3;
      column(paint, cx, cz, 0.27, 0.35, ARCADE_FLOOR_M - 0.35, colour);
      addBox(paint, cx, 0, cz, 0.78, 0.35, 0.78, yaw, shade(colour, 0.92));
      addBox(paint, cx, ARCADE_FLOOR_M - 0.35, cz, 0.84, 0.35, 0.84, yaw, capital);
      if (k < nb) up += bws[k];
    }
    addBox(paint, (e.ax + e.bx) / 2 + e.nx * 0.25, ARCADE_FLOOR_M, (e.az + e.bz) / 2 + e.nz * 0.25, e.len, 0.3, 0.5, yaw, trim);
  }
}

/**
 * Facade units: each arcaded front is cut into units of 12 to 24 m, each with its own wall colour (an overlay of the shared stucco picture, a hair proud of the wall, laid so that the
 * picture's windows sit over the middle of the arches) and a wide pier between units. A third of the units get shutters on their upper windows. Flat colour on the existing picture:
 * nothing is painted, so no memory is added. Returns nothing.
 */
function units(parts: Parts, edges: Edge[], H: number, base: [number, number, number], trim: [number, number, number], rnd: () => number): void {
  const wall = part(parts, 'wall/med');
  const paint = part(parts, 'paint');
  const off = 0.03;
  let last = -1;
  for (const e of edges) {
    if (!e.front || e.len < ARCADE_MIN_EDGE_M || H < 7) continue;
    const margin = 1.2;
    const nb = Math.max(2, Math.floor((e.len - 2 * margin) / ARCADE_BAY_M));
    const bw = (e.len - 2 * margin) / nb;
    const n: V3 = [e.nx, 0, e.nz];
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    const pt = (u: number, y: number, o: number): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
    let k0 = 0;
    while (k0 < nb) {
      // unit widths of 3, 4, 5 or 6 bays (12 to 24 m); a short remainder joins the last unit
      let w = 3 + Math.floor(rnd() * 4);
      if (nb - k0 - w < 3) w = nb - k0;
      const k1 = k0 + w;
      const u0 = k0 === 0 ? 0 : margin + bw * k0;
      const u1 = k1 === nb ? e.len : margin + bw * k1;
      let pick = Math.floor(rnd() * MED_UNIT_COLOURS.length);
      if (pick === last) pick = (pick + 1) % MED_UNIT_COLOURS.length;
      last = pick;
      const col = lin(MED_UNIT_COLOURS[pick]);
      // the picture repeats every 12 m with a window centred 2.05 m into each 4 m: scale so a bay is exactly 4 m of picture
      const uv = (u: number): number => (u - margin) * (4 / bw) / 12;
      const b = wall.pos.length / 3;
      for (const [u, y] of [[u0, 0], [u1, 0], [u1, H], [u0, H]] as const) {
        const q = pt(u, y, off);
        wall.pos.push(q[0], q[1], q[2]);
        wall.nrm.push(n[0], n[1], n[2]);
        wall.col.push(col[0], col[1], col[2]);
      }
      wall.uv.push(uv(u0), 0, uv(u1), 0, uv(u1), H / 6.8, uv(u0), H / 6.8);
      wall.idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
      // a wide pier between units
      if (k1 < nb) addBox(paint, e.ax + e.tx * u1 + e.nx * 0.18, 0, e.az + e.tz * u1 + e.nz * 0.18, 0.9, H, 0.36, yaw, trim);
      // shutters on a third of the units: both sides of each upper window
      if (rnd() < 0.34) {
        const sh = lin(MED_SHUTTERS[Math.floor(rnd() * MED_SHUTTERS.length) % MED_SHUTTERS.length]);
        for (let f = 1; f * 3.4 + 2.9 <= H; f++) {
          for (let k = k0; k < k1; k++) {
            const uc = margin + bw * (k + 0.5);
            for (const side of [-1, 1]) {
              const ua = uc + side * 1.2;
              quad(paint, [pt(ua - 0.27, f * 3.4 + 1.0, off + 0.04), pt(ua + 0.27, f * 3.4 + 1.0, off + 0.04), pt(ua + 0.27, f * 3.4 + 2.7, off + 0.04), pt(ua - 0.27, f * 3.4 + 2.7, off + 0.04)], n, sh);
            }
          }
        }
      }
      k0 = k1;
    }
  }
  void base;
}

/** A tile pent roof over the arcade (the other dressing of a front in the photos, instead of balconies): three courses of barrel tile sloping up to the wall above the arches. */
function pentRoof(parts: Parts, edges: Edge[], H: number, tile: [number, number, number]): void {
  if (H < BALCONY_MIN_HEIGHT_M) return;
  const roof = part(parts, 'roof');
  const y0 = ARCADE_FLOOR_M + 0.35;
  const y1 = ARCADE_FLOOR_M + 1.25;
  const out0 = 1.1;
  const rows = 3;
  const paint = part(parts, 'paint');
  const yaw0 = (e: Edge): number => Math.atan2(e.bz - e.az, e.bx - e.ax);
  for (const e of edges) {
    if (!e.front || e.len < ARCADE_MIN_EDGE_M) continue;
    const at = (k: number, end: 0 | 1): V3 => {
      const o = out0 * (1 - k);
      const u = end === 0 ? 0 : e.len;
      return [e.ax + e.tx * u + e.nx * o, y0 + (y1 - y0) * k, e.az + e.tz * u + e.nz * o];
    };
    const sl = Math.hypot(out0, y1 - y0);
    for (let r = 0; r < rows; r++) quad(roof, [at(r / rows, 0), at(r / rows, 1), at((r + 1) / rows, 1), at((r + 1) / rows, 0)], [(e.nx * (y1 - y0)) / sl, out0 / sl, (e.nz * (y1 - y0)) / sl], shade(tile, r % 2 ? 1.07 : 0.93));
    // the fascia at the eave, and a corbel under it on every pilaster so the roof is carried
    const f0 = at(0, 0);
    const f1 = at(0, 1);
    quad(roof, [[f0[0], f0[1] - 0.22, f0[2]], [f1[0], f1[1] - 0.22, f1[2]], f1, f0], [e.nx, 0, e.nz], shade(tile, 0.7));
    const margin = 1.2;
    const nb = Math.max(2, Math.floor((e.len - 2 * margin) / ARCADE_BAY_M));
    const bw = (e.len - 2 * margin) / nb;
    for (let k = 0; k <= nb; k++) {
      const u = margin + bw * k;
      addBox(paint, e.ax + e.tx * u + e.nx * 0.55, y0 - 0.5, e.az + e.tz * u + e.nz * 0.55, 0.3, 0.5, 1.1, yaw0(e), lin(MED_TRIM));
    }
  }
}

/** Iron balconies on the upper floors of a street front: a cream slab on corbels, a rail and its balusters. */
function balconies(parts: Parts, edges: Edge[], H: number, trim: [number, number, number]): void {
  if (H < BALCONY_MIN_HEIGHT_M) return;
  const paint = part(parts, 'paint');
  const steel = part(parts, 'steel');
  const iron = lin(MED_IRON);
  const yb = ARCADE_FLOOR_M + 0.3;
  for (const e of edges) {
    if (!e.front || e.len < ARCADE_MIN_EDGE_M) continue;
    const n = Math.max(1, Math.floor(e.len / BALCONY_EVERY_M));
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    for (let k = 0; k < n; k++) {
      const u = (e.len * (k + 0.5)) / n;
      const cx = e.ax + e.tx * u;
      const cz = e.az + e.tz * u;
      const w = 5.6;
      addBox(paint, cx + e.nx * 0.6, yb, cz + e.nz * 0.6, w, 0.25, 1.2, yaw, trim);
      // rail: top bar, bottom bar, balusters
      addBox(steel, cx + e.nx * 1.15, yb + 1.3, cz + e.nz * 1.15, w, 0.09, 0.09, yaw, iron);
      addBox(steel, cx + e.nx * 1.15, yb + 0.25, cz + e.nz * 1.15, w, 0.07, 0.07, yaw, iron);
      for (let b = 0; b <= 14; b++) {
        const du = (b / 14 - 0.5) * (w - 0.1);
        addBox(steel, cx + e.tx * du + e.nx * 1.15, yb + 0.25, cz + e.tz * du + e.nz * 1.15, 0.05, 1.05, 0.05, yaw, iron);
      }
    }
  }
}

/**
 * Roofline pavilions on the street fronts (the photos: a tile gable over a unit here, a Mission-style curved parapet there, every 20 to 40 m): one every ~32 m of a long front, kept clear of the corners
 * where the towers stand. A gable is 8 m wide with a 3.2 m rise, tile on both slopes, a ridge cap and pale bargeboards; a parapet is 7 m wide with a half-round top and a ball finial. Both stand on the cornice.
 */
function pavilions(parts: Parts, edges: Edge[], H: number, wall: [number, number, number], trim: [number, number, number], tile: [number, number, number], rnd: () => number): number {
  const paint = part(parts, 'paint');
  const roof = part(parts, 'roof');
  let made = 0;
  for (const e of edges) {
    if (!e.front || e.len < 26 || H < 7) continue;
    const n = Math.max(1, Math.floor((e.len - 16) / 32));
    for (let k = 0; k < n; k++) {
      const uc = 8 + ((e.len - 16) * (k + 0.5)) / n;
      const gable = rnd() < 0.6;
      const pt = (u: number, y: number, o: number): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
      const y0 = H + 0.7;
      const nf: V3 = [e.nx, 0, e.nz];
      const nb: V3 = [-e.nx, 0, -e.nz];
      if (gable) {
        const w = 8;
        const rise = 3.2;
        const depth = 6.5;
        const o0 = 0.1;
        const o1 = o0 - depth;
        // the gable face and its back
        quad(paint, [pt(uc - w / 2, y0, o0), pt(uc + w / 2, y0, o0), pt(uc, y0 + rise, o0), pt(uc, y0 + rise, o0)], nf, wall);
        quad(paint, [pt(uc - w / 2, y0, o1), pt(uc + w / 2, y0, o1), pt(uc, y0 + rise, o1), pt(uc, y0 + rise, o1)], nb, wall);
        // a round window in the gable
        const wc: V3 = pt(uc, y0 + 1.15, o0 + 0.03);
        const rim: V3[] = [];
        for (let s = 0; s <= 10; s++) {
          const a = (2 * Math.PI * s) / 10;
          rim.push([wc[0] + e.tx * Math.cos(a) * 0.55, wc[1] + Math.sin(a) * 0.55, wc[2] + e.tz * Math.cos(a) * 0.55]);
        }
        fan(part(parts, 'gear'), wc, rim, nf, lin(0x2b2018));
        // the two tile slopes
        const sl = Math.hypot(rise, w / 2);
        for (const side of [-1, 1] as const) {
          const nn: V3 = [(e.tx * side * rise) / sl, (w / 2) / sl, (e.tz * side * rise) / sl];
          for (let r = 0; r < 4; r++) {
            const a0 = r / 4;
            const a1 = (r + 1) / 4;
            const col = shade(tile, r % 2 ? 1.07 : 0.93);
            // course r spans eave (a=0) to ridge (a=1): u moves from the eave edge to the centre, y rises
            const eu = uc + side * (w / 2 + 0.25);
            const P = (a: number, o: number): V3 => pt(eu - side * (w / 2 + 0.25) * a, y0 - 0.2 + (rise + 0.2) * a, o);
            quad(roof, [P(a0, o0 + 0.35), P(a0, o1), P(a1, o1), P(a1, o0 + 0.35)], nn, col);
          }
          // the bargeboard along the front edge of the slope
          const pa = pt(uc + side * (w / 2 + 0.25), y0 - 0.2, o0 + 0.35);
          const pb = pt(uc, y0 + rise + 0.05, o0 + 0.35);
          quad(paint, [pa, pb, [pb[0], pb[1] - 0.26, pb[2]], [pa[0], pa[1] - 0.26, pa[2]]], nf, trim);
        }
        // the ridge cap
        addBox(roof, (pt(uc, 0, o0 + 0.35)[0] + pt(uc, 0, o1)[0]) / 2, y0 + rise - 0.02, (pt(uc, 0, o0 + 0.35)[2] + pt(uc, 0, o1)[2]) / 2, 0.32, 0.22, depth + 0.35, Math.atan2(e.tz, e.tx), shade(tile, 0.8));
      } else {
        const w = 7;
        const h0 = 0.7;
        const arch = 1.3;
        const o0 = 0.1;
        const th = 0.45;
        const pts: V3[] = [];
        for (let s = 0; s <= 12; s++) {
          const a = Math.PI * (s / 12);
          pts.push(pt(uc + Math.cos(Math.PI - a) * (w / 2) * -1, y0 + h0 + Math.sin(a) * arch, o0));
        }
        // front and back faces: the base rectangle is a fan from the base centre over the arc
        const base: V3 = pt(uc, y0, o0);
        fan(paint, base, [pt(uc - w / 2, y0, o0), pt(uc + w / 2, y0, o0), ...pts, pt(uc - w / 2, y0, o0)], nf, wall);
        const baseB: V3 = pt(uc, y0, o0 - th);
        const ptsB: V3[] = pts.map((q) => [q[0] - e.nx * th, q[1], q[2] - e.nz * th]);
        fan(paint, baseB, [pt(uc - w / 2, y0, o0 - th), pt(uc + w / 2, y0, o0 - th), ...ptsB, pt(uc - w / 2, y0, o0 - th)], nb, wall);
        // the cap over the arc
        for (let s = 0; s + 1 < pts.length; s++) {
          const a = pts[s];
          const b = pts[s + 1];
          const c: V3 = [b[0] - e.nx * th, b[1], b[2] - e.nz * th];
          const d: V3 = [a[0] - e.nx * th, a[1], a[2] - e.nz * th];
          quad(paint, [a, b, c, d], [0, 1, 0], trim);
        }
        // a ball finial on top
        const top = pts[6];
        addBox(paint, top[0] - e.nx * (th / 2), top[1], top[2] - e.nz * (th / 2), 0.4, 0.5, 0.4, Math.atan2(e.tz, e.tx), trim);
        addBox(paint, top[0] - e.nx * (th / 2), top[1] + 0.5, top[2] - e.nz * (th / 2), 0.26, 0.26, 0.26, Math.atan2(e.tz, e.tx), trim);
        // a pale ledge under it where it meets the cornice
        addBox(paint, base[0], y0, base[2] - e.nx * 0, w + 0.5, 0.12, th + 0.2, Math.atan2(e.tz, e.tx), trim);
      }
      made++;
    }
  }
  return made;
}

/** A dome: a hemisphere of `lon` x `lat` quads at (cx, y, cz), smooth normals, one colour. */
function dome(p: Part, cx: number, y: number, cz: number, r: number, col: [number, number, number], lon = 12, lat = 4): void {
  const base = p.pos.length / 3;
  for (let j = 0; j <= lat; j++) {
    const phi = (Math.PI / 2) * (j / lat);
    for (let i = 0; i < lon; i++) {
      const th = (2 * Math.PI * i) / lon;
      const nx = Math.cos(phi) * Math.cos(th);
      const ny = Math.sin(phi);
      const nz = Math.cos(phi) * Math.sin(th);
      p.pos.push(cx + nx * r, y + ny * r * 1.05, cz + nz * r);
      p.nrm.push(nx, ny, nz);
      p.col.push(col[0], col[1], col[2]);
      p.uv.push(0, 0);
    }
  }
  for (let j = 0; j < lat; j++) {
    for (let i = 0; i < lon; i++) {
      const a = base + j * lon + i;
      const b = base + j * lon + ((i + 1) % lon);
      const c = base + (j + 1) * lon + ((i + 1) % lon);
      const d = base + (j + 1) * lon + i;
      p.idx.push(a, c, b, a, d, c);
    }
  }
}

/** Bell towers: one at the best corner of a big block (two on a very big one). Returns the corners used, for the tests. */
function towers(parts: Parts, ring: Ring, edges: Edge[], H: number, area: number, wall: [number, number, number], trim: [number, number, number], pickBit: number): [number, number][] {
  if (area < TOWER_MIN_AREA_M2 || area > TOWER_MAX_AREA_M2 || H < 9) return [];
  type Cand = { x: number; z: number; ix: number; iz: number; yaw: number; score: number };
  const cands: Cand[] = [];
  const m = edges.length;
  for (let i = 0; i < m; i++) {
    const prev = edges[(i + m - 1) % m];
    const next = edges[i];
    if (prev.len < 10 || next.len < 10) continue;
    // a convex, nearly right-angled corner (the ring runs positive, so a convex corner turns with a positive cross product)
    const cross = prev.tx * next.tz - prev.tz * next.tx;
    const dot = prev.tx * next.tx + prev.tz * next.tz;
    if (Math.abs(dot) > 0.35 || cross <= 0) continue;
    const score = (prev.front ? 2 : 0) + (next.front ? 2 : 0) + ((pickBit >> (i % 16)) & 1) * 0.5;
    cands.push({ x: next.ax, z: next.az, ix: -prev.nx - next.nx, iz: -prev.nz - next.nz, yaw: Math.atan2(next.tz, next.tx), score });
  }
  cands.sort((p, q) => q.score - p.score || p.x - q.x || p.z - q.z);
  const want = 1;
  const used: Cand[] = [];
  for (const c of cands) {
    if (c.score < 2) break; // a tower stands at a corner of a street front
    if (used.length >= want) break;
    if (used.some((u) => Math.hypot(u.x - c.x, u.z - c.z) < 25)) continue;
    used.push(c);
  }
  const paint = part(parts, 'paint');
  const gear = part(parts, 'gear');
  const roof = part(parts, 'roof');
  const copper = lin(MED_COPPER);
  const hole = lin(0x2b2018);
  for (const c of used) {
    const half = 2.8;
    const cx = c.x + c.ix * (half * 0.9);
    const cz = c.z + c.iz * (half * 0.9);
    const base = H + 0.2;
    const shaftTop = H + 6.4;
    const beltTop = shaftTop + 0.6;
    const top = beltTop + 3.6; // top of the belfry
    const light = lin(0xf0e4c6);
    const bw = half * 1.62;
    const cc = Math.cos(c.yaw);
    const ss = Math.sin(c.yaw);
    addBox(paint, cx, base, cz, half * 2, shaftTop - base, half * 2, c.yaw, wall); // the shaft
    addBox(paint, cx, base + 2.9, cz, half * 2 + 0.3, 0.3, half * 2 + 0.3, c.yaw, trim); // a belt course a third of the way up
    addBox(paint, cx, shaftTop, cz, half * 2 + 0.8, 0.6, half * 2 + 0.8, c.yaw, trim); // the deep belt course under the belfry
    addBox(paint, cx, beltTop, cz, bw, top - beltTop, bw, c.yaw, light); // the lighter belfry
    addBox(paint, cx, top, cz, bw + 0.9, 0.55, bw + 0.9, c.yaw, trim); // the crowning cornice
    addBox(paint, cx, top + 0.55, cz, bw + 0.3, 0.2, bw + 0.3, c.yaw, light); // the drum under the dome
    // the openings on each face: two small arched windows stepped up the shaft (the photos: lower left, upper right) and a big arched bell opening in the belfry, each with a pale moulding
    for (let f = 0; f < 4; f++) {
      const a = c.yaw + (f * Math.PI) / 2;
      const fx = Math.cos(a);
      const fz = Math.sin(a);
      const nx = fz;
      const nz = -fx;
      const opening = (u: number, hw: number, y0: number, y1: number, d: number, ring: number): void => {
        const px = cx + nx * (d + 0.05);
        const pz = cz + nz * (d + 0.05);
        const o = (uu: number, y: number, k = 0): V3 => [px + fx * uu + nx * k, y, pz + fz * uu + nz * k];
        quad(gear, [o(u - hw, y0), o(u + hw, y0), o(u + hw, y1), o(u - hw, y1)], [nx, 0, nz], hole);
        const rim: V3[] = [];
        for (let q = 0; q <= 8; q++) {
          const ang = Math.PI * (q / 8);
          rim.push(o(u + Math.cos(ang) * hw, y1 + Math.sin(ang) * hw));
        }
        fan(gear, o(u, y1), rim, [nx, 0, nz], hole);
        // the moulding: a ring of pale quads round the arch and a strip up each jamb
        for (let q = 0; q < 8; q++) {
          const a0 = Math.PI * (q / 8);
          const a1 = Math.PI * ((q + 1) / 8);
          const ro = hw + ring;
          quad(paint, [o(u + Math.cos(a0) * hw, y1 + Math.sin(a0) * hw, 0.02), o(u + Math.cos(a0) * ro, y1 + Math.sin(a0) * ro, 0.02), o(u + Math.cos(a1) * ro, y1 + Math.sin(a1) * ro, 0.02), o(u + Math.cos(a1) * hw, y1 + Math.sin(a1) * hw, 0.02)], [nx, 0, nz], trim);
        }
        for (const [ua, ub] of [[u - hw - ring, u - hw], [u + hw, u + hw + ring]] as const) quad(paint, [o(ua, y0 - ring, 0.02), o(ub, y0 - ring, 0.02), o(ub, y1, 0.02), o(ua, y1, 0.02)], [nx, 0, nz], trim);
      };
      opening(-0.95, 0.42, base + 1.2, base + 2.2, half, 0.14);
      opening(0.95, 0.42, base + 3.9, base + 4.9, half, 0.14);
      opening(0, 0.85, beltTop + 0.5, top - 1.5, bw / 2, 0.22);
      // a stepped parapet in front of the belfry foot (the Mission-style shoulder of the photos)
      for (const [w, h] of [[3.6, 0.35], [2.4, 0.7], [1.2, 1.05]] as const) addBox(paint, cx + nx * (bw / 2 + 0.16), beltTop, cz + nz * (bw / 2 + 0.16), w, h, 0.3, a, trim);
    }
    // pinnacles on the four corners of the crowning cornice
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const ox = (bw / 2 + 0.3) * sx;
      const oz = (bw / 2 + 0.3) * sz;
      const px = cx + ox * cc - oz * ss;
      const pz = cz + ox * ss + oz * cc;
      addBox(paint, px, top + 0.55, pz, 0.36, 0.7, 0.36, c.yaw, trim);
      addBox(paint, px, top + 1.25, pz, 0.2, 0.55, 0.2, c.yaw, trim);
    }
    dome(roof, cx, top + 0.75, cz, half * 0.86, lin(0xc08a4c), 16, 6);
    addBox(gear, cx, top + 0.75 + half * 0.9, cz, 0.45, 0.8, 0.45, c.yaw, lin(0xc9a24a)); // the gold lantern
    addBox(paint, cx, top + 0.75 + half * 0.9 + 0.8, cz, 0.14, 1.2, 0.14, c.yaw, trim); // finial
  }
  return used.map((c) => [c.x, c.z]);
}

/** A lower band on a plain modern box (the tan podium of the AMC in the photos S2/amc-town-square-18/08 and 09): colour and height in metres. */
export interface ModernBand {
  color: number;
  height: number;
}

/**
 * The panel dressing of a plain modern box (cinema, supermarket, wine store): an optional lower band, thin dark reveals every 3.4 m up the wall and joints every 6 m, as flat dark quads
 * a hair proud of the wall, so a 166 m wall reads as cladding panels and not one smooth slab. Flat colour, no picture. Returns the number of quads made.
 */
export function addModernPanels(parts: Parts, ring: Ring, wall: number, H: number, band: ModernBand | null): number {
  const p = part(parts, 'paint');
  const joint = shade(lin(wall), 0.72);
  let n = 0;
  for (const e of edgesOf(ring, [])) {
    if (e.len < 8) continue;
    const off = 0.05;
    const pt = (u: number, y: number): V3 => [e.ax + e.tx * u + e.nx * off, y, e.az + e.tz * u + e.nz * off];
    const nn: V3 = [e.nx, 0, e.nz];
    const yTop = H - 0.1;
    const y0 = band ? band.height : 0;
    if (band) {
      const bc = lin(band.color);
      quad(p, [pt(0, 0), pt(e.len, 0), pt(e.len, band.height), pt(0, band.height)], nn, bc);
      quad(p, [pt(0, band.height - 0.1), pt(e.len, band.height - 0.1), pt(e.len, band.height + 0.04), pt(0, band.height + 0.04)], nn, shade(bc, 0.6));
      n += 2;
    }
    for (let y = y0 + 3.4; y < yTop - 1; y += 3.4) {
      quad(p, [pt(0, y), pt(e.len, y), pt(e.len, y + 0.07), pt(0, y + 0.07)], nn, joint);
      n++;
    }
    const nv = Math.floor(e.len / 6);
    for (let k = 1; k <= nv; k++) {
      const u = (e.len * k) / (nv + 1);
      quad(p, [pt(u - 0.04, y0), pt(u + 0.04, y0), pt(u + 0.04, yTop), pt(u - 0.04, yTop)], nn, joint);
      n++;
    }
  }
  return n;
}

/**
 * The elevation of a modern panel hotel (the Element by Westin in the photos S2/element-las-vegas-airport/09 and 10): on every long wall a stone-block plinth and, on each upper storey, a grey
 * recessed band with a row of teal-tinted windows, each beside a dark louvre panel, between pale panel piers at the corners. Flat colour: the glass goes in the lit `shopglass` part (it
 * glows at night), the rest in `paint`. The wall itself stays the plain panel colour. Returns the number of quads made.
 */
export function addPanelHotel(parts: Parts, ring: Ring, H: number, storeys: number): number {
  const paint = part(parts, 'paint');
  const glass = part(parts, 'shopglass');
  const plinth = lin(0xcdc8bd);
  const joint = lin(0xa9a49a);
  const recess = lin(0x77797d);
  const louvre = lin(0x3f3d3b);
  const teal = lin(0x86aaa0);
  const fh = H / storeys;
  let n = 0;
  for (const e of edgesOf(ring, [])) {
    if (e.len < 8) continue;
    const pt = (u: number, y: number, d: number): V3 => [e.ax + e.tx * u + e.nx * d, y, e.az + e.tz * u + e.nz * d];
    const nn: V3 = [e.nx, 0, e.nz];
    // the plinth: pale block course to 1.1 m with a joint every 0.55 m
    quad(paint, [pt(0, 0, 0.05), pt(e.len, 0, 0.05), pt(e.len, 1.1, 0.05), pt(0, 1.1, 0.05)], nn, plinth);
    quad(paint, [pt(0, 0.54, 0.06), pt(e.len, 0.54, 0.06), pt(e.len, 0.58, 0.06), pt(0, 0.58, 0.06)], nn, joint);
    n += 2;
    for (let k = 1; k < storeys; k++) {
      const y0 = k * fh + 0.35;
      const y1 = y0 + 1.7;
      quad(paint, [pt(1.3, y0, 0.05), pt(e.len - 1.3, y0, 0.05), pt(e.len - 1.3, y1, 0.05), pt(1.3, y1, 0.05)], nn, recess);
      n++;
      for (let u = 2.2; u + 2.3 < e.len - 1.3; u += 3.1) {
        quad(glass, [pt(u, y0 + 0.22, 0.09), pt(u + 1.4, y0 + 0.22, 0.09), pt(u + 1.4, y1 - 0.2, 0.09), pt(u, y1 - 0.2, 0.09)], nn, teal);
        quad(paint, [pt(u + 1.6, y0 + 0.22, 0.09), pt(u + 2.4, y0 + 0.22, 0.09), pt(u + 2.4, y1 - 0.2, 0.09), pt(u + 1.6, y1 - 0.2, 0.09)], nn, louvre);
        n += 2;
      }
    }
  }
  return n;
}

/**
 * The cream stone wall of the Guitar Center block (the photo of its entrance tower, notes look/references/S2/guitar-center: large limestone-coloured panels with thin joints, a stepped
 * plinth, the red script sign on a white pick above): over the northernmost `northM` metres of a big box's walls the grey wall and tan band are covered by one cream colour, with a joint
 * every metre up and every 2.4 m along, and a plinth ledge at the foot. Flat colour on the paint part. Returns the number of quads made.
 */
export function addStoneBlock(parts: Parts, ring: Ring, H: number, northM: number, wall: number): number {
  const p = part(parts, 'paint');
  const col = lin(wall);
  const joint = shade(col, 0.8);
  const ledge = shade(col, 0.93);
  const limit = Math.min(...ring.map((q) => q[1])) + northM;
  let n = 0;
  for (const e of edgesOf(ring, [])) {
    if (e.len < 8) continue;
    // the part of the edge that lies in the north zone (z at or under the limit)
    let u0 = 0;
    let u1 = e.len;
    if (Math.abs(e.tz) < 1e-6) {
      if (e.az > limit) continue;
    } else {
      const uc = (limit - e.az) / e.tz;
      if (e.tz > 0) u1 = Math.min(e.len, uc);
      else u0 = Math.max(0, uc);
    }
    if (u1 - u0 < 3) continue;
    const off = 0.07;
    const pt = (u: number, y: number, o = off): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
    const nn: V3 = [e.nx, 0, e.nz];
    const top = H - 0.1;
    quad(p, [pt(u0, 0, off), pt(u1, 0, off), pt(u1, top, off), pt(u0, top, off)], nn, col);
    n++;
    for (let y = 1; y < top - 0.4; y += 1) {
      quad(p, [pt(u0, y, off + 0.005), pt(u1, y, off + 0.005), pt(u1, y + 0.035, off + 0.005), pt(u0, y + 0.035, off + 0.005)], nn, joint);
      n++;
    }
    for (let u = u0 + 2.4; u < u1 - 0.5; u += 2.4) {
      quad(p, [pt(u, 0.3, off + 0.005), pt(u + 0.035, 0.3, off + 0.005), pt(u + 0.035, top, off + 0.005), pt(u, top, off + 0.005)], nn, joint);
      n++;
    }
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    const mid = pt((u0 + u1) / 2, 0, 0.28);
    addBox(p, mid[0], 0, mid[2], u1 - u0, 0.3, 0.42, yaw, ledge);
    n += 6;
  }
  return n;
}

/**
 * The flat canopy of a retail pad (Tommy Bahama's in the photo S2/tommy-bahamas/08: a deep bronze-brown fascia, a cream underside, standing 2.2 m out over the walk) along each wall of 8 m or
 * more (a pad's shop front may face the street, the plaza or the car park: the map does not say which): three flat-colour quads a wall (fascia, underside, top). Returns the number of quads made.
 */
export function addPadCanopy(parts: Parts, ring: Ring, H: number, streets: readonly Street[]): number {
  const p = part(parts, 'paint');
  const bronze = lin(0x4a4038);
  const under = lin(0xe6e0d2);
  let n = 0;
  for (const e of edgesOf(ring, streets)) {
    if (e.len < 8) continue;
    const y0 = Math.min(3.6, H - 1.2);
    const y1 = y0 + 0.5;
    const out = 2.2;
    const u0 = 0.8;
    const u1 = e.len - 0.8;
    const at = (u: number, d: number, y: number): V3 => [e.ax + e.tx * u + e.nx * d, y, e.az + e.tz * u + e.nz * d];
    quad(p, [at(u0, out, y0), at(u1, out, y0), at(u1, out, y1), at(u0, out, y1)], [e.nx, 0, e.nz], bronze);
    quad(p, [at(u0, 0, y0), at(u1, 0, y0), at(u1, out, y0), at(u0, out, y0)], [0, -1, 0], under);
    quad(p, [at(u0, 0, y1), at(u1, 0, y1), at(u1, out, y1), at(u0, out, y1)], [0, 1, 0], bronze);
    n += 3;
  }
  return n;
}

/** The stacked-stone tones of Tommy Bahama's wall (photo S2/tommy-bahamas/08): rust, tan and brown. */
const STONE_TONES = [0x9a6a4b, 0xb5805a, 0x7b5640, 0xc4915f, 0x8a6f5c, 0xa8785a] as const;
/** The black aluminium of a pad's shop-front frames (photo S2/tommy-bahamas/08). */
const PAD_FRAME = 0x1a1a1c;
/** Along a clothing shop, window by window: the trade (0 clothes, 1 shoes), which of its two rooms, and whether it is seen the other way round. */
const CLOTHES_ROW: ReadonlyArray<readonly [number, 0 | 1, boolean]> = [[0, 0, false], [1, 0, false], [0, 1, true], [0, 0, true], [1, 1, true], [0, 1, false], [1, 0, true]];
/** The brass marlin on Tommy Bahama's wall, as an outline in metres from its nose (u along the wall, y up), fanned from its middle. */
const MARLIN: readonly [number, number][] = [[0, 0.4], [0.3, 0.52], [0.55, 0.62], [0.8, 0.95], [1.05, 0.7], [1.25, 0.62], [1.55, 0.8], [1.45, 0.5], [1.6, 0.2], [1.3, 0.3], [1.1, 0.25], [0.9, 0.05], [0.7, 0.22], [0.4, 0.3]];

/**
 * The front of a modern retail pad (Tommy Bahama's, Sleep Number, Verizon: `addPadCanopy`'s walls) as a row of shop-front bays: black frames with a stallriser and a transom, a lit interior
 * (the clothing rooms of the shop picture; no doors: nobody can go in) (the photo S2/tommy-bahamas/08: one big black-framed glass
 * front). With `stone` (Tommy Bahama's only) the pylons at each end and the wall above the canopy are courses of stacked stone in six tones, and a brass marlin
 * hangs on the left pylon of each long wall. Flat colour on the existing parts, no picture. Returns the number of quads made.
 */
export function addPadFronts(parts: Parts, ring: Ring, H: number, streets: readonly Street[], stone: boolean, stores?: Stores): number {
  const paint = part(parts, 'paint');
  const frame = lin(PAD_FRAME);
  const edges = edgesOf(ring, streets).filter((e) => e.len >= 8);
  const longest = edges.reduce((m, e) => Math.max(m, e.len), 0);
  let n = 0;
  for (const e of edges) {
    const nrm: V3 = [e.nx, 0, e.nz];
    const at = (u: number, d: number, y: number): V3 => [e.ax + e.tx * u + e.nx * d, y, e.az + e.tz * u + e.nz * d];
    const seed = e.ax * 0.37 + e.az * 0.91;
    const yc = Math.min(3.6, H - 1.2);
    const pw = Math.min(2.4, e.len * 0.12);
    if (stone) {
      const course = (u0: number, u1: number, y0: number, y1: number): void => {
        let y = y0;
        for (let row = 0; y < y1 - 0.05; row++) {
          const h = Math.min(y1 - y, 0.3 + 0.18 * hash01(seed, row));
          let u = u0;
          for (let k = 0; u < u1 - 0.05; k++) {
            const w = Math.min(u1 - u, 0.45 + 0.7 * hash01(seed + row * 7.3, k));
            const col = lin(STONE_TONES[Math.floor(hash01(seed + k * 3.1, row * 5.7) * STONE_TONES.length) % STONE_TONES.length]);
            quad(paint, [at(u + 0.015, 0.03, y + 0.015), at(u + w - 0.015, 0.03, y + 0.015), at(u + w - 0.015, 0.03, y + h - 0.015), at(u + 0.015, 0.03, y + h - 0.015)], nrm, col);
            n++;
            u += w;
          }
          y += h;
        }
      };
      course(0.05, pw, 0, H);
      course(e.len - pw, e.len - 0.05, 0, H);
      course(pw, e.len - pw, yc + 0.55, H);
      if (e.len >= longest * 0.6) {
        const mc = lin(0xc9a24a);
        const mu = pw / 2 - 0.8;
        const my = 1.5;
        const rim: V3[] = MARLIN.map(([a, b]) => at(Math.max(0.1, mu + a), 0.06, my + b));
        fan(paint, at(mu + 0.8, 0.06, my + 0.5), rim.concat([rim[0]]), nrm, mc);
        n += MARLIN.length;
      }
    }
    // the glass front between the pylons (the whole wall when there is no stone)
    const gu0 = stone ? pw : 0.6;
    const gu1 = stone ? e.len - pw : e.len - 0.6;
    const nb = Math.max(1, Math.round((gu1 - gu0) / 2.6));
    const bw = (gu1 - gu0) / nb;
    const yTop = yc - 0.15;
    for (let k = 0; k < nb; k++) {
      const u0 = gu0 + bw * k;
      const u1 = u0 + bw;
      const fr = 0.1;
      // clothing shops: clothes and shoes by turns, some of the rooms the other way round, so that no window is like the one beside it
      const [trade, room, turned] = CLOTHES_ROW[k % CLOTHES_ROW.length];
      const [sx, , sz] = at((u0 + u1) / 2, 0, 0);
      if (stores && stores.trade(sx, sz, e.nx, e.nz, bw / 2) !== undefined) {
        shopDoors(parts, nrm, (u, y, o) => at(u, o, y), (u0 + u1) / 2, 0.1);
        stores.door({ x: sx, z: sz, nx: e.nx, nz: e.nz, trade });
      }
      const c = roomCell(trade, room);
      const w: Pane = { cell: turned ? [c[2], c[1], c[0], c[3]] : c, u0: u0 + fr, u1: u1 - fr, y0: 0.45, y1: yTop };
      pane(parts, e, (u, y) => at(u, 0.05, y), [[w.u0, w.y0], [w.u1, w.y0], [w.u1, w.y1], [w.u0, w.y1]], w);
      n++;
      // the black frame: stallriser, head, two jambs, a transom
      const fy = (y0: number, y1: number, a: number, b: number): void => {
        quad(paint, [at(a, 0.08, y0), at(b, 0.08, y0), at(b, 0.08, y1), at(a, 0.08, y1)], nrm, frame);
        n++;
      };
      fy(0.15, 0.45, u0, u1);
      fy(yTop, yTop + 0.12, u0, u1);
      fy(0.15, yTop + 0.12, u0, u0 + fr);
      fy(0.15, yTop + 0.12, u1 - fr, u1);
    }
  }
  return n;
}

export interface MediterraneanStats {
  edges: number;
  fronts: number;
  towers: number;
  /** Bays drawn on the street fronts (0 when bays are off or no front qualifies). */
  bays: number;
  /** The corners (district-local metres) the towers stand at, for the tests and the lab cameras. */
  towerCorners: [number, number][];
}

/**
 * The Mediterranean dressing of one building (the plain walls and flat roof are `addBuilding`'s): tile skirt, cornice, arcade and balconies on the street fronts, bell towers.
 * `ring` is the outline in district-local metres. `streets` are the shopping streets near it (local metres). Deterministic: no random stream beyond `rnd`.
 */
/** The bay types that stand on a tall (two- or three-storey) street front; the two low ones (curved eave, Mission parapet) are the pads' and keep the older dressing. */
export const TALL_BAYS: readonly BayType[] = ['arcade', 'carved-yellow', 'relief-cream', 'stepped-gable', 'green-mansard', 'brown-carved'];

/** Three wall tints, the trim and an accent (shutters, mansard, cornice) of each bay type, from the photos S2/town-square-las-vegas/11 and 05. */
const BAY_LOOK: Record<BayType, { walls: readonly [number, number, number]; trim: number; accent: number }> = {
  arcade: { walls: [0xf0e6c8, 0xe3d3a4, 0xe9e4d6], trim: 0xf4efe0, accent: 0x4d5c6a },
  'carved-yellow': { walls: [0xe6c76a, 0xd9ad55, 0xefd98f], trim: 0x5b3f2e, accent: 0x5b3f2e },
  'relief-cream': { walls: [0xf2e8cf, 0xf6f1e3, 0xece0c0], trim: 0xfaf5e6, accent: 0x6e7c97 },
  'stepped-gable': { walls: [0xdde6d8, 0xd3e3d6, 0xe3e6e0], trim: 0xf8f6ee, accent: 0x8fae98 },
  'green-mansard': { walls: [0xe9bd8f, 0xe8c97d, 0xeab07a], trim: 0xf3e9d0, accent: 0x6f9a86 },
  'brown-carved': { walls: [0x6f4d3a, 0x5e4030, 0x7d5640], trim: 0xc7a27c, accent: 0x2f2119 },
  'curved-eave': { walls: [0xeed9b0, 0xf0e2c0, 0xe9d4a8], trim: 0xf4efe0, accent: 0x3f6b45 },
  'mission-parapet': { walls: [0xf0e2c0, 0xeed9b0, 0xf4efe3], trim: 0xf8f4ea, accent: 0xb4532d },
};

/** A stable number in [0, 1) from a place, so a window is lit or dark by where it is and not by the random stream. */
const hash01 = (a: number, b: number): number => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** What stands on a Town Square flat roof: grey air-handling units, dark vent stacks and glass skylights (the 2018 aerial: every roof is stippled with them). */
const ROOF_UNIT_COLS = [0xa7a59e, 0x95948f, 0xb4b1a8, 0x8d8d8d] as const;
const ROOF_VENT = 0x5b5d61;
const ROOF_SKYLIGHT = 0x3d4852;
const ROOF_SKYLIGHT_FRAME = 0xd0ccc0;
/** One air-handling unit to every 230 m2 of roof, one skylight to every 480 m2, 2.5 m clear of every wall, and few enough that the biggest roof stays under 40 and 16. */
const ROOF_UNIT_M2 = 230;
const ROOF_SKYLIGHT_M2 = 480;
const ROOF_CLEAR_M = 2.5;

/**
 * The clutter on a flat roof (S2-N): the aerials (notes references S2/town-square-las-vegas 07 and 08) show every roof stippled with grey units, vent stacks and rows of skylights, not a blank slab.
 * `ring` is the footprint, `H` the roof height. Positions come from a hash of the building's own corners (never the random stream, so nothing else on the block moves), laid in the frame of the
 * longest wall, each box `ROOF_CLEAR_M` clear of every wall and clear of the last. Boxes only, in the `gear` and `steel` parts the kit already has. Returns how many were placed.
 */
export function addRoofUnits(parts: Parts, ring: Ring, H: number): number {
  const r = ringArea(ring) < 0 ? [...ring].reverse() : ring;
  const area = Math.abs(ringArea(ring));
  if (H < 4 || area < 250) return 0;
  let best = 0;
  let yaw = 0;
  let sx = 0;
  let sz = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i];
    const b = r[(i + 1) % r.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > best) {
      best = len;
      yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    }
    sx += a[0];
    sz += a[1];
  }
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const q of r) {
    const u = q[0] * c + q[1] * s;
    const v = -q[0] * s + q[1] * c;
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const placed: { x: number; z: number; r: number }[] = [];
  const gear = part(parts, 'gear');
  const steel = part(parts, 'steel');
  const tryPlace = (k: number, w: number, d: number): [number, number] | null => {
    const rad = Math.hypot(w, d) / 2;
    for (let t = 0; t < 24; t++) {
      const u = minU + (maxU - minU) * hash01(sx + k * 7.13 + t * 1.91, sz + k * 3.7);
      const v = minV + (maxV - minV) * hash01(sz * 0.5 + k * 5.3 + t * 2.3, sx * 0.7 + k * 1.1);
      const x = u * c - v * s;
      const z = u * s + v * c;
      const hw = w / 2 + ROOF_CLEAR_M;
      const hd = d / 2 + ROOF_CLEAR_M;
      const corner = (lx: number, lz: number): [number, number] => [x + lx * c - lz * s, z + lx * s + lz * c];
      if (![corner(-hw, -hd), corner(hw, -hd), corner(hw, hd), corner(-hw, hd), corner(0, -hd), corner(0, hd), corner(-hw, 0), corner(hw, 0)].every((p) => inRing(p, r))) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + rad + 1.5)) continue;
      placed.push({ x, z, r: rad });
      return [x, z];
    }
    return null;
  };
  const nUnits = Math.min(40, Math.floor(area / ROOF_UNIT_M2));
  const nSky = Math.min(16, Math.floor(area / ROOF_SKYLIGHT_M2));
  let n = 0;
  for (let k = 0; k < nUnits; k++) {
    const kind = hash01(sx + k * 2.3, sz + k * 9.1);
    if (kind < 0.15) {
      // a vent stack
      const at = tryPlace(k, 0.5, 0.5);
      if (!at) continue;
      addBox(steel, at[0], H, at[1], 0.5, 1.2 + 0.8 * hash01(k, sx), 0.5, yaw, lin(ROOF_VENT));
    } else {
      const big = kind > 0.8;
      const w = big ? 3.6 : 1.8 + 1.4 * hash01(k * 1.7, sz);
      const d = big ? 2.2 : 1.2 + 0.8 * hash01(sx, k * 2.9);
      const h = big ? 1.5 : 0.9 + 0.5 * hash01(k * 3.1, sx + sz);
      const at = tryPlace(k, w, d);
      if (!at) continue;
      addBox(gear, at[0], H, at[1], w, h, d, yaw, lin(ROOF_UNIT_COLS[Math.floor(hash01(k * 5.1, sx - sz) * ROOF_UNIT_COLS.length) % ROOF_UNIT_COLS.length]));
    }
    n++;
  }
  for (let k = 0; k < nSky; k++) {
    const at = tryPlace(100 + k, 3.2, 1.6);
    if (!at) continue;
    // a low frame with dark glass on it
    addBox(steel, at[0], H, at[1], 3.2, 0.25, 1.6, yaw, lin(ROOF_SKYLIGHT_FRAME));
    addBox(steel, at[0], H + 0.25, at[1], 2.8, 0.1, 1.2, yaw, lin(ROOF_SKYLIGHT));
    n++;
  }
  return n;
}

/**
 * Street fronts as rows of different bays (S2-E, `medBays.ts`): along each front wall of 14 m or more on a building of 8 m or more, the wall is cut into bays of 6 to 14 m; each takes a type
 * (arcade, carved yellow, cream relief, stepped gable, green mansard, brown carved), one of three wall tints, its own window style and roofline. Over the whole bay a flat colour overlay
 * covers the shared stucco picture (the picture's identical windows would show through otherwise), then each upper storey gets its own windows: surrounds, sills, shutters, arched heads,
 * mullion crosses, and iron balconies, corbels, a stepped gable or a mansard where the type has them. A third of the windows are lit at night (the lit `shopglass` part), by place. Flat colour and
 * quads, no picture memory. Returns the number of bays drawn.
 */
function bayFronts(parts: Parts, edges: Edge[], H: number, rnd: () => number, placeWall?: number): number {
  const paint = part(parts, 'paint');
  const glass = part(parts, 'shopglass');
  const steel = part(parts, 'steel');
  const roof = part(parts, 'roof');
  const iron = lin(MED_IRON);
  const dark = lin(SHOP_UPPER);
  let nBays = 0;
  for (const e of edges) {
    if (!e.front || e.len < BAY_MIN_EDGE_M || H < 7) continue;
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    const n: V3 = [e.nx, 0, e.nz];
    const P = (u: number, y: number, o: number): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
    const bays = planBays(e.len, rnd, TALL_BAYS);
    let u0 = 0;
    for (const b of bays) {
      const u1 = u0 + b.w;
      const L = BAY_LOOK[b.type];
      const wall = placeWall === undefined ? lin(L.walls[b.tint]) : shade(lin(placeWall), [1, 0.94, 1.05][b.tint]);
      const trim = lin(L.trim);
      const acc = lin(L.accent);
      const w = b.w;
      nBays++;
      // the colour of the whole bay, and a pier on its left side
      quad(paint, [P(u0, 0, 0.03), P(u1, 0, 0.03), P(u1, H, 0.03), P(u0, H, 0.03)], n, wall);
      quad(paint, [P(u0, 0, 0.07), P(u0 + 0.45, 0, 0.07), P(u0 + 0.45, H, 0.07), P(u0, H, 0.07)], n, shade(trim, 0.92));
      // the pale vertical strips between the windows of the cream fronts (the photo: a panelled wall)
      if (b.type === 'relief-cream') {
        for (let q = 1; q * 1.05 < w; q++) quad(paint, [P(u0 + q * 1.05 - 0.03, ARCADE_FLOOR_M + 0.5, 0.045), P(u0 + q * 1.05 + 0.03, ARCADE_FLOOR_M + 0.5, 0.045), P(u0 + q * 1.05 + 0.03, H - 0.4, 0.045), P(u0 + q * 1.05 - 0.03, H - 0.4, 0.045)], n, shade(wall, 0.9));
      }
      // the upper storeys
      const tall = b.type === 'stepped-gable' || b.type === 'brown-carved';
      const wide = b.type === 'green-mansard';
      const ww = tall ? 0.95 : wide ? 2.7 : 1.25;
      const wh = tall ? 2.3 : 1.9;
      const ft = b.type === 'carved-yellow' ? 0.3 : 0.18;
      let row = 0;
      for (let yb = UPPER_SILL_M; yb + wh + 0.3 <= H - 0.2; yb += ROW_M, row++) {
        const nw = Math.max(1, Math.round(w / (wide ? 5 : 3.4)));
        const pitch = w / nw;
        for (let k = 0; k < nw; k++) {
          const uc = u0 + pitch * (k + 0.5);
          const a = uc - ww / 2;
          const c = uc + ww / 2;
          const yt = yb + wh;
          const lit = hash01(e.ax + e.tx * uc, e.az + e.tz * uc + yb) < 0.34;
          const gp = lit ? glass : paint;
          const gc = lit ? lin(SHOP_INTERIORS[Math.floor(hash01(uc, yb) * SHOP_INTERIORS.length) % SHOP_INTERIORS.length]) : dark;
          if (tall) {
            // a tall narrow window with a round head
            const spring = yt - ww / 2;
            quad(gp, [P(a, yb, 0.06), P(c, yb, 0.06), P(c, spring, 0.06), P(a, spring, 0.06)], n, gc);
            const rim: V3[] = [];
            for (let s = 0; s <= 6; s++) {
              const an = Math.PI * (s / 6);
              rim.push(P(uc + Math.cos(an) * (ww / 2), 0, 0.06).map((v, i) => (i === 1 ? spring + Math.sin(an) * (ww / 2) : v)) as V3);
            }
            fan(gp, P(uc, spring, 0.06), rim, n, gc);
            quad(paint, [P(a - ft, yb - 0.1, 0.075), P(a, yb - 0.1, 0.075), P(a, spring, 0.075), P(a - ft, spring, 0.075)], n, trim);
            quad(paint, [P(c, yb - 0.1, 0.075), P(c + ft, yb - 0.1, 0.075), P(c + ft, spring, 0.075), P(c, spring, 0.075)], n, trim);
          } else {
            quad(gp, [P(a, yb, 0.06), P(c, yb, 0.06), P(c, yt, 0.06), P(a, yt, 0.06)], n, gc);
            // the surround: lintel, jambs; a deeper lintel on the carved fronts
            const lintel = b.type === 'carved-yellow' ? 0.45 : ft;
            quad(paint, [P(a - ft, yt, 0.075), P(c + ft, yt, 0.075), P(c + ft, yt + lintel, 0.075), P(a - ft, yt + lintel, 0.075)], n, trim);
            quad(paint, [P(a - ft, yb - 0.1, 0.075), P(a, yb - 0.1, 0.075), P(a, yt, 0.075), P(a - ft, yt, 0.075)], n, trim);
            quad(paint, [P(c, yb - 0.1, 0.075), P(c + ft, yb - 0.1, 0.075), P(c + ft, yt, 0.075), P(c, yt, 0.075)], n, trim);
          }
          // a small triangular pediment over each window of the plain arcade fronts (the photo S2/town-square-las-vegas/11: arched and triangular heads)
          if (b.type === 'arcade' && !tall) fan(paint, P(a - ft - 0.1, yt + ft, 0.09), [P(c + ft + 0.1, yt + ft, 0.09), P(uc, yt + ft + 0.42, 0.09)], n, trim);
          // the sill, and a mullion cross
          quad(paint, [P(a - ft - 0.1, yb - 0.2, 0.11), P(c + ft + 0.1, yb - 0.2, 0.11), P(c + ft + 0.1, yb - 0.02, 0.11), P(a - ft - 0.1, yb - 0.02, 0.11)], n, trim);
          quad(steel, [P(uc - 0.03, yb, 0.08), P(uc + 0.03, yb, 0.08), P(uc + 0.03, yt - (tall ? ww / 2 : 0), 0.08), P(uc - 0.03, yt - (tall ? ww / 2 : 0), 0.08)], n, iron);
          for (const f of tall ? [0.3, 0.6] : [0.25, 0.5, 0.75]) quad(steel, [P(a, yb + wh * f, 0.08), P(c, yb + wh * f, 0.08), P(c, yb + wh * f + 0.05, 0.08), P(a, yb + wh * f + 0.05, 0.08)], n, iron);
          // a rosette on the pier between this window and the one above it (the scroll reliefs of the photos), on the relief and carved fronts
          if ((b.type === 'relief-cream' || b.type === 'brown-carved') && yb + wh + ROW_M < H) {
            const cy = yb + wh + (ROW_M - wh) / 2 + 0.05;
            const circle = (r: number, o: number): V3[] => Array.from({ length: 11 }, (_, s) => P(uc + Math.cos((s / 10) * 2 * Math.PI) * r, cy + Math.sin((s / 10) * 2 * Math.PI) * r, o));
            fan(paint, P(uc, cy, 0.09), circle(0.42, 0.09), n, shade(trim, b.type === 'relief-cream' ? 0.97 : 0.8));
            fan(paint, P(uc, cy, 0.1), circle(0.24, 0.1), n, shade(trim, b.type === 'relief-cream' ? 0.82 : 0.6));
          }
          // blue-grey shutters on the cream fronts
          if (b.type === 'relief-cream') {
            for (const s of [-1, 1] as const) {
              const sa = s < 0 ? a - ft - 0.55 : c + ft;
              quad(paint, [P(sa, yb - 0.05, 0.08), P(sa + 0.55, yb - 0.05, 0.08), P(sa + 0.55, yt + 0.05, 0.08), P(sa, yt + 0.05, 0.08)], n, acc);
            }
          }
          // a small iron balcony under each first-floor window of the carved fronts
          if (row === 0 && (b.type === 'carved-yellow' || b.type === 'brown-carved')) {
            const bw = ww + 0.9;
            addBox(paint, P(uc, 0, 0.45)[0], yb - 0.35, P(uc, 0, 0.45)[2], bw, 0.16, 0.9, yaw, trim);
            for (let q = 0; q <= 5; q++) {
              const du = (q / 5 - 0.5) * (bw - 0.1);
              quad(steel, [P(uc + du - 0.025, yb - 0.2, 0.88), P(uc + du + 0.025, yb - 0.2, 0.88), P(uc + du + 0.025, yb + 0.75, 0.88), P(uc + du - 0.025, yb + 0.75, 0.88)], n, iron);
            }
            quad(steel, [P(uc - bw / 2, yb + 0.72, 0.88), P(uc + bw / 2, yb + 0.72, 0.88), P(uc + bw / 2, yb + 0.8, 0.88), P(uc - bw / 2, yb + 0.8, 0.88)], n, iron);
          }
        }
        // the curved iron balcony of the cream relief fronts: one slab across the bay on corbels, a bellied rail
        if (row === 0 && b.type === 'relief-cream') {
          const bw = w - 1.6;
          const uc = (u0 + u1) / 2;
          addBox(paint, P(uc, 0, 0.55)[0], yb - 0.4, P(uc, 0, 0.55)[2], bw, 0.2, 1.1, yaw, trim);
          const nbal = Math.max(8, Math.round(bw * 1.6));
          const pos = (t: number): V3 => P(uc + (t - 0.5) * (bw - 0.1), 0, 0).map((v, i) => (i === 1 ? 0 : v)) as V3;
          for (let q = 0; q <= nbal; q++) {
            const t = q / nbal;
            const bulge = 0.9 + 0.35 * Math.sin(Math.PI * t);
            const du = (t - 0.5) * (bw - 0.1);
            quad(steel, [P(uc + du - 0.022, yb - 0.2, bulge), P(uc + du + 0.022, yb - 0.2, bulge), P(uc + du + 0.022, yb + 0.85, bulge), P(uc + du - 0.022, yb + 0.85, bulge)], n, iron);
          }
          for (let q = 0; q < nbal; q += 2) {
            const t0 = q / nbal;
            const t1 = Math.min(1, (q + 2) / nbal);
            const o0 = 0.9 + 0.35 * Math.sin(Math.PI * t0);
            const o1 = 0.9 + 0.35 * Math.sin(Math.PI * t1);
            const d0 = (t0 - 0.5) * (bw - 0.1);
            const d1 = (t1 - 0.5) * (bw - 0.1);
            quad(steel, [P(uc + d0, yb + 0.82, o0), P(uc + d1, yb + 0.82, o1), P(uc + d1, yb + 0.9, o1), P(uc + d0, yb + 0.9, o0)], [0, 1, 0], iron);
          }
          void pos;
        }
      }
      // the roofline of each type
      // a row of scroll brackets (a block over a smaller one) under the eave of the plain arcade and the carved fronts (the photo S2/town-square-las-vegas/11: big cream brackets under the cornice)
      if (b.type === 'arcade' || b.type === 'carved-yellow' || b.type === 'brown-carved') {
        const bc = shade(trim, 0.96);
        const by = b.type === 'arcade' ? H - 0.95 : H - 1.05;
        for (let q = 0; q * 2.0 + 1.0 < w; q++) {
          const cp = P(u0 + 1.0 + q * 2.0, 0, 0.32);
          addBox(paint, cp[0], by, cp[2], 0.3, 0.5, 0.42, yaw, bc);
          addBox(paint, cp[0], by - 0.25, cp[2], 0.18, 0.26, 0.28, yaw, shade(bc, 0.9));
        }
      }
      if (b.type === 'arcade') {
        addBox(paint, P((u0 + u1) / 2, 0, 0.3)[0], H - 0.4, P((u0 + u1) / 2, 0, 0.3)[2], w + 0.1, 0.35, 0.66, yaw, trim);
      } else if (b.type === 'carved-yellow' || b.type === 'brown-carved') {
        addBox(paint, P((u0 + u1) / 2, 0, 0.3)[0], H - 0.55, P((u0 + u1) / 2, 0, 0.3)[2], w + 0.3, 0.45, 0.7, yaw, b.type === 'carved-yellow' ? acc : trim);
      } else if (b.type === 'stepped-gable') {
        for (let s = 0; s < 3; s++) {
          const sw = w * [0.94, 0.66, 0.38][s];
          addBox(paint, P((u0 + u1) / 2, 0, 0.15)[0], H + 0.55 + s * 0.85, P((u0 + u1) / 2, 0, 0.15)[2], sw, 0.85, 0.5, yaw, wall);
          addBox(paint, P((u0 + u1) / 2, 0, 0.18)[0], H + 1.4 + s * 0.85 - 0.06, P((u0 + u1) / 2, 0, 0.18)[2], sw + 0.2, 0.1, 0.6, yaw, trim);
        }
      } else if (b.type === 'relief-cream') {
        for (let s = 0; s < 2; s++) {
          const sw = w * [0.62, 0.3][s];
          addBox(paint, P((u0 + u1) / 2, 0, 0.15)[0], H + 0.55 + s * 0.9, P((u0 + u1) / 2, 0, 0.15)[2], sw, 0.9, 0.5, yaw, wall);
        }
        for (let q = 0; q * 2.2 + 1.2 < w; q++) addBox(paint, P(u0 + 1.2 + q * 2.2, 0, 0.3)[0], H - 0.9, P(u0 + 1.2 + q * 2.2, 0, 0.3)[2], 0.34, 0.55, 0.4, yaw, trim);
      } else if (b.type === 'green-mansard') {
        quad(roof, [P(u0 + 0.2, H - 1.4, 0.5), P(u1 - 0.2, H - 1.4, 0.5), P(u1 - 0.2, H + 1.0, -0.1), P(u0 + 0.2, H + 1.0, -0.1)], [e.nx * 0.8, 0.6, e.nz * 0.8], acc);
        for (let q = 0; q * 2.4 + 1.2 < w; q++) addBox(paint, P(u0 + 1.2 + q * 2.4, 0, 0.3)[0], H - 1.9, P(u0 + 1.2 + q * 2.4, 0, 0.3)[2], 0.34, 0.5, 0.4, yaw, trim);
      }
      u0 = u1;
    }
  }
  return nBays;
}

/** Shop sign boards of the pads (the photos: black, navy, burgundy, green, brown), one per bay by its place. */
const PAD_SIGNS = [0x1c1c1e, 0x23395f, 0x6d2432, 0x2f5a3a, 0x4a3426] as const;

/**
 * The low street fronts (S2-E, one storey, 3.5 to 7 m: the retail pads, restaurants and shops that are not under the two- and three-storey rows): each front wall of 6 m or more
 * is cut into bays of 6 to 14 m by `planBays` (a curved-eave front or a Mission-parapet front), each with its own wall tint, a pier on its left, a storefront (lit shop glass under a dark
 * transom, mullions every 1.5 m, a cream surround), a sign board above it in one of five colours, an awning on some, and its roofline: a deep cornice cap, or a stepped parapet with a
 * half-round top and a round window. Flat colour and quads, no picture memory. Returns the number of bays drawn.
 */
function padFronts(parts: Parts, edges: Edge[], H: number, rnd: () => number, placeWall?: number, stores?: Stores): number {
  const paint = part(parts, 'paint');
  const glass = part(parts, 'shopglass');
  const steel = part(parts, 'steel');
  const iron = lin(MED_IRON);
  const dark = lin(SHOP_UPPER);
  let nBays = 0;
  for (const e of edges) {
    if (!e.front || e.len < 6 || H < 3.5) continue;
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    const n: V3 = [e.nx, 0, e.nz];
    const P = (u: number, y: number, o: number): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
    let u0 = 0;
    for (const b of planBays(e.len, rnd, ['curved-eave', 'mission-parapet'])) {
      const u1 = u0 + b.w;
      const uc = (u0 + u1) / 2;
      const L = BAY_LOOK[b.type];
      const wall = placeWall === undefined ? lin(L.walls[b.tint]) : shade(lin(placeWall), [1, 0.94, 1.05][b.tint]);
      const trim = lin(L.trim);
      const acc = lin(L.accent);
      nBays++;
      quad(paint, [P(u0, 0, 0.03), P(u1, 0, 0.03), P(u1, H, 0.03), P(u0, H, 0.03)], n, wall);
      quad(paint, [P(u0, 0, 0.07), P(u0 + 0.4, 0, 0.07), P(u0 + 0.4, H, 0.07), P(u0, H, 0.07)], n, shade(trim, 0.92));
      // the storefront
      const g0 = u0 + 0.9;
      const g1 = u1 - 0.9;
      const gh = Math.min(H - 1.3, 3.4);
      const [sx, , sz] = P(uc, 0, 0);
      const trade = stores?.trade(sx, sz, e.nx, e.nz, b.w / 2) ?? tradeOf(hash01(e.ax + e.tx * uc, e.az + e.tz * uc), 0);
      if (stores) {
        shopDoors(parts, n, P, uc, 0.09);
        stores.door({ x: sx, z: sz, nx: e.nx, nz: e.nz, trade });
      }
      shopRow(parts, e, (u, y) => P(u, y, 0.06), g0, g1, 0.15, gh, trade);
      const nm = Math.max(1, Math.round((g1 - g0) / 1.5));
      for (let k = 0; k <= nm; k++) {
        const um = g0 + ((g1 - g0) * k) / nm;
        quad(steel, [P(um - 0.04, 0.15, 0.08), P(um + 0.04, 0.15, 0.08), P(um + 0.04, gh, 0.08), P(um - 0.04, gh, 0.08)], n, iron);
      }
      quad(steel, [P(g0, gh * 0.64, 0.08), P(g1, gh * 0.64, 0.08), P(g1, gh * 0.64 + 0.07, 0.08), P(g0, gh * 0.64 + 0.07, 0.08)], n, iron);
      // the cream surround: jambs and lintel
      quad(paint, [P(g0 - 0.3, 0, 0.075), P(g0, 0, 0.075), P(g0, gh + 0.15, 0.075), P(g0 - 0.3, gh + 0.15, 0.075)], n, trim);
      quad(paint, [P(g1, 0, 0.075), P(g1 + 0.3, 0, 0.075), P(g1 + 0.3, gh + 0.15, 0.075), P(g1, gh + 0.15, 0.075)], n, trim);
      quad(paint, [P(g0 - 0.3, gh, 0.075), P(g1 + 0.3, gh, 0.075), P(g1 + 0.3, gh + 0.2, 0.075), P(g0 - 0.3, gh + 0.2, 0.075)], n, trim);
      // the sign board
      const sg = lin(PAD_SIGNS[Math.floor(hash01(uc * 3.1 + e.ax, e.az - uc) * PAD_SIGNS.length) % PAD_SIGNS.length]);
      if (H >= gh + 1.0) quad(paint, [P(g0, gh + 0.3, 0.085), P(g1, gh + 0.3, 0.085), P(g1, gh + 0.85, 0.085), P(g0, gh + 0.85, 0.085)], n, sg);
      if (H >= gh + 1.0) {
        const w: Pane = { cell: signCell(trade), u0: uc - 0.75, u1: uc + 0.75, y0: gh + 0.22, y1: gh + 0.97 };
        pane(parts, e, (u, y) => P(u, y, 0.1), [[w.u0, w.y0], [w.u1, w.y0], [w.u1, w.y1], [w.u0, w.y1]], w);
      }
      if (hash01(uc, e.ax * 0.37 + e.az) < 0.45) awning(parts, e, uc, (g1 - g0) * 0.92, AWNING_PAIRS[Math.floor(hash01(e.az, uc) * AWNING_PAIRS.length) % AWNING_PAIRS.length]);
      // the roofline
      if (b.type === 'curved-eave') {
        addBox(paint, P(uc, 0, 0.3)[0], H - 0.45, P(uc, 0, 0.3)[2], b.w + 0.3, 0.45, 0.7, yaw, trim);
      } else {
        const r = Math.min(b.w * 0.26, 1.9);
        addBox(paint, P(uc, 0, 0.12)[0], H, P(uc, 0, 0.12)[2], b.w * 0.78, 0.6, 0.45, yaw, wall);
        const rim = (o: number): V3[] => Array.from({ length: 9 }, (_, s) => P(uc + Math.cos(Math.PI * (s / 8)) * r, H + 0.6 + Math.sin(Math.PI * (s / 8)) * r, o));
        fan(paint, P(uc, H + 0.6, 0.36), rim(0.36), n, wall);
        fan(paint, P(uc, H + 0.6, -0.1), rim(-0.1), [-e.nx, 0, -e.nz], wall);
        addBox(paint, P(uc, 0, 0.12)[0], H + 0.52, P(uc, 0, 0.12)[2], b.w * 0.8, 0.1, 0.55, yaw, trim);
        if (H >= 4.8) {
          const cy = gh + 0.85 + (H - gh - 0.85) / 2;
          if (cy + 0.35 < H) {
            const ring = (rr: number, o: number): V3[] => Array.from({ length: 11 }, (_, s) => P(uc + Math.cos((s / 10) * 2 * Math.PI) * rr, cy + Math.sin((s / 10) * 2 * Math.PI) * rr, o));
            fan(paint, P(uc, cy, 0.09), ring(0.42, 0.09), n, trim);
            fan(glass, P(uc, cy, 0.1), ring(0.3, 0.1), n, dark);
          }
        }
      }
      u0 = u1;
    }
  }
  return nBays;
}

/** Drops the tiny jogs of a footprint (an edge shorter than `minLen`) by removing the vertex that ends it, never below four vertices. */
export function dropJogs(r: Ring, minLen = 1.6): Ring {
  const out = [...r];
  for (let guard = 0; guard < 64 && out.length > 4; guard++) {
    const i = out.findIndex((p, k) => Math.hypot(out[(k + 1) % out.length][0] - p[0], out[(k + 1) % out.length][1] - p[1]) < minLen);
    if (i < 0) break;
    out.splice((i + 1) % out.length, 1);
  }
  return out;
}

/**
 * The edges a free-standing building's tile roof runs along: all of them, all fronts, on the footprint without its tiny jogs (a 0.8 m notch in a kiosk wall would heap up wedges of tile).
 */
function hipEdges(r: Ring, streets: readonly Street[]): Edge[] {
  return edgesOf(dropJogs(r), streets).map((e) => ({ ...e, front: true }));
}

export function addMediterranean(parts: Parts, ring: Ring, look: Look, area: number, streets: readonly Street[], rnd: () => number, opts: { bays?: boolean; domeAwnings?: boolean; hipAll?: boolean; stores?: Stores } = {}): MediterraneanStats {
  const r = ringArea(ring) < 0 ? [...ring].reverse() : ring;
  const edges = edgesOf(r, streets);
  const H = look.height;
  const trim = lin(MED_TRIM);
  const tile = lin(MED_TILES[Math.floor(rnd() * MED_TILES.length) % MED_TILES.length]);
  // a building no street faces (the pavilions by the splash pad, a restroom, a kiosk) has its tile roof all round, not a bare tray with a parapet
  // (a plain four-sided footprint only: the jogs of an L-shaped one would heap up wedges of tile)
  const hip = opts.hipAll === true || (r.length <= 5 && !edges.some((e) => e.front && e.len >= 5.5));
  tileSkirt(parts, hip ? hipEdges(r, streets) : edges, H, tile);
  cornice(parts, edges, H, trim);
  // a place with a look of its own (Brio's peach, the Raiders centre's ochre) keeps its wall colour; the bays only change tint a little
  const placeWall = look.name.startsWith('s2-spanish') ? look.wall : undefined;
  arcade(parts, edges, H, trim, rnd, opts.bays ? BAY_MIN_EDGE_M : ARCADE_MIN_EDGE_M, { wall: placeWall, dome: opts.domeAwnings, stores: opts.stores });
  let bays = 0;
  if (opts.bays && H >= 7) bays = bayFronts(parts, edges, H, rnd, placeWall);
  else if (opts.bays && H < 7) bays = padFronts(parts, edges, H, rnd, placeWall, opts.stores);
  if (!bays) {
    units(parts, edges, H, lin(look.wall), trim, rnd);
    // two ways to dress an arcaded front (both in the photos): iron balconies on the upper floor, or a tile pent roof over the arches
    if (rnd() < 0.5) balconies(parts, edges, H, trim);
    else pentRoof(parts, edges, H, tile);
  }
  const t = towers(parts, r, edges, H, area, lin(look.wall), trim, Math.floor(rnd() * 65536));
  pavilions(parts, edges, H, lin(look.wall), trim, tile, rnd);
  return { edges: edges.length, fronts: edges.filter((e) => e.front).length, towers: t.length, bays, towerCorners: t };
}
