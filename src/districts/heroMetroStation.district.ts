// The Metro station south of Mandalay Bay (South Central Area Command): brown ribbed block with rows of narrow blue-green windows, cream stucco and a wide low
// gable over it with the name in small letters, red tiles over the middle, a brick tower open at the top beside the doors, a steel canopy, bollards, the flag,
// gravel with shrubs, and Metro's own cruisers in the bays before it. Numbers: metroStationPlan.ts; behind the doors: insideMetroStation.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { parkCruisers } from '../world/parkedCruisers';
import { words } from './boneyardKit.ts';
import { boxOf, clad, flagpole, pierced, raised, shade, slope } from './civicKit.ts';
import type { Hole } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import * as S from './metroStationPlan.ts';
import { SANS, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

const ME = S.STATION;
const [BRICK, STUCCO, TRIM, CLAY] = [0xb4836a, 0xf0e2c6, 0xc98a5a, 0xc04a34];
const [STEEL, DARK] = [0xaab0b4, 0x2b2f33];
/** Where the brown block ends and the stucco begins, and the walls' tops. */
const BAND = 3.6;
const FLAT = 5.4;
/** Eaves and ridge of the two gables. */
const NORTH = { eaves: 6.1, top: 9 } as const;
const SOUTH = { eaves: 5, top: 7.2 } as const;

interface Station {
  F: Frame;
  k: Kit;
  brick: Faces;
  plaster: Faces;
  tiles: Faces;
  slit: Cell;
  pane: Cell;
  grid: Cell;
}
const made = new WeakMap<DistrictBuilder, Station>();
function station(b: DistrictBuilder): Station {
  let q = made.get(b);
  if (q) return q;
  const k = Kit.of(b, 'block');
  q = {
    F: new Frame(ME.frame.x - ME.origin.x, ME.frame.z - ME.origin.z, ME.frame.yaw), k,
    brick: new Faces(), plaster: new Faces(), tiles: new Faces(),
    slit: k.art.cell(40, 210, bars(1, 7)), pane: k.art.cell(170, 120, bars(4, 1)), grid: k.art.cell(150, 150, squares),
  };
  made.set(b, q);
  return q;
}

/** Blue-green glass in a frame of its own colour. */
const bars = (cols: number, rows: number): Paint => (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, w * 0.4, h);
  for (const [t, c] of dark ? [[0, '#e9d9a6'], [0.6, '#c9b67c'], [1, '#8f8a62']] as const : [[0, '#6fb0b4'], [0.45, '#3f868d'], [1, '#235a63']] as const) sky.addColorStop(t, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const frame = dark ? '#2f5f63' : '#1f6d74';
  for (let i = 0; i <= cols; i++) fill(g, frame, Math.min(w - 4, Math.max(0, (w * i) / cols - 2)), 0, 4, h);
  for (let i = 0; i <= rows; i++) fill(g, frame, 0, Math.min(h - 4, Math.max(0, (h * i) / rows - 2)), w, 4);
};
/** Frosted squares in a pale grid, by the staff's door. */
const squares: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#d9c795' : '#7e8c90', 0, 0, w, h);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) fill(g, dark ? ['#e6d6a4', '#cdbb88'][(i + j) % 2] : ['#94a3a7', '#69787d', '#a7b4b6'][(i * 2 + j) % 3], (w * i) / 6 + 2, (h * j) / 6 + 2, w / 6 - 3, h / 6 - 3);
};

/** A wall of brown block with a row of narrow windows cut in it: `at` are their middles. */
function band(q: Station, F: Frame, u0: number, u1: number, v: number, at: readonly number[], top = BAND): void {
  const holes: Hole[] = at.map((u) => ({ u, w: 0.42, y0: 0.55, y1: 2.85 }));
  pierced(q.brick, F, u0, u1, 0, top, holes, v, BRICK, 0.24, shade(BRICK, 0.7));
  for (const h of holes) hangCell(q.k.art, q.slit, F, h.u, h.y0, h.w, h.y1 - h.y0, v - 0.23);
  // the ribs of the block, upright, between the windows
  for (let u = u0 + 0.45; u < u1 - 0.3; u += 0.62) {
    if (at.some((m) => Math.abs(m - u) < 0.36)) continue;
    wall(q.brick, F, u - 0.07, v + 0.035, u + 0.07, v + 0.035, 0, top, shade(BRICK, 1.12));
    wall(q.brick, F, u - 0.07, v, u - 0.07, v + 0.035, 0, top, shade(BRICK, 0.62));
    wall(q.brick, F, u + 0.07, v + 0.035, u + 0.07, v, 0, top, shade(BRICK, 0.8));
  }
}
const five = (u: number): number[] => [-2, -1, 0, 1, 2].map((i) => u + i * 0.72);

/** A wide low gable at the front of a wing, its walls round it and its roof behind. */
function wing(q: Station, a: S.Box, y: { eaves: number; top: number }, slits: readonly number[], sides: { left: boolean; right: boolean }): void {
  const { F, k, plaster } = q;
  const [u0, u1, v0, v1] = a;
  const mid = (u0 + u1) / 2;
  band(q, F, u0, u1, v1, slits);
  const ring: P2[] = [[u0, BAND], [u1, BAND], [u1, y.eaves], [mid, y.top], [u0, y.eaves]];
  plaster.fan(ring.map(([u, h]) => F.p(u, h, v1 - 0.03)), ring, STUCCO);
  // the line where the two meet
  box(k.plain, F, u0, u1, BAND - 0.05, BAND + 0.07, v1 - 0.05, v1 + 0.05, shade(TRIM, 0.9));
  const side = (G: Frame, len: number): void => {
    band(q, G, 0, len, 0, len > 20 ? [...five(5), ...five(len / 2), ...five(len - 5)] : five(len / 2));
    wall(plaster, G, 0, -0.03, len, -0.03, BAND, y.eaves, STUCCO);
    box(k.plain, G, 0, len, BAND - 0.05, BAND + 0.07, -0.05, 0.05, shade(TRIM, 0.9));
  };
  if (sides.right) side(F.turn(u1, v1, 1), v1 - v0);
  if (sides.left) side(F.turn(u0, v0, 3), v1 - v0);
  const B = F.turn(u1, v0, 2);
  band(q, B, 0, u1 - u0, 0, five((u1 - u0) / 2));
  plaster.fan([B.p(0, BAND, 0), B.p(u1 - u0, BAND, 0), B.p(u1 - u0, y.eaves, 0), B.p((u1 - u0) / 2, y.top, 0), B.p(0, y.eaves, 0)], [[0, BAND], [u1 - u0, BAND], [u1 - u0, y.eaves], [(u1 - u0) / 2, y.top], [0, y.eaves]], STUCCO);
  // the roof: two pale slopes with a board of tan red along the gable and the eaves
  const [over, out, t] = [0.35, 0.3, 0.22];
  const fall = (y.top - y.eaves) / (mid - u0);
  for (const s of [-1, 1]) {
    const e = mid + s * (mid - u0 + over);
    const low = y.eaves - over * fall;
    const run: [P3, P3, P3, P3] = s > 0 ? [[e, low + t, v1 + out], [e, low + t, v0 - out], [mid, y.top + t, v0 - out], [mid, y.top + t, v1 + out]] : [[e, low + t, v0 - out], [e, low + t, v1 + out], [mid, y.top + t, v1 + out], [mid, y.top + t, v0 - out]];
    sheetOf(plaster, F, ...run, 0xd9d2c4);
    const edge = (w0: number, w1: number, h0: number, h1: number, v: number, back: boolean): void => {
      const c: [P3, P3, P3, P3] = [[w0, h0, v], [w1, h1, v], [w1, h1 + t + 0.08, v], [w0, h0 + t + 0.08, v]];
      sheetOf(k.plain, F, ...(back ? ([c[1], c[0], c[3], c[2]] as const) : c), TRIM);
    };
    const [l, r, hl, hr] = s > 0 ? [mid, e, y.top, low] : [e, mid, low, y.top];
    edge(l, r, hl - 0.05, hr - 0.05, v1 + out, false);
    edge(l, r, hl - 0.05, hr - 0.05, v0 - out, true);
    sheetOf(k.plain, F, [l, hl - 0.05, v1 - 0.03], [r, hr - 0.05, v1 - 0.03], [r, hr - 0.05, v1 + out], [l, hl - 0.05, v1 + out], shade(TRIM, 0.7));
    if (s > 0) wall(k.plain, F, e, v1 + out, e, v0 - out, low - 0.05, low + t + 0.02, TRIM);
    else wall(k.plain, F, e, v0 - out, e, v1 + out, low - 0.05, low + t + 0.02, TRIM);
  }
}

/** A flat-roofed block: brown below, stucco above, a lip round its roof. `faces`: front, right, back, left. */
function block(q: Station, a: S.Box, top: number, faces: readonly [boolean, boolean, boolean, boolean], slits = true): void {
  const { F, k, plaster } = q;
  const [u0, u1, v0, v1] = a;
  const [w, d] = [u1 - u0, v1 - v0];
  const sides: [Frame, number][] = [[F.turn(u0, v1, 0), w], [F.turn(u1, v1, 1), d], [F.turn(u1, v0, 2), w], [F.turn(u0, v0, 3), d]];
  sides.forEach(([G, len], i) => {
    if (!faces[i]) return;
    band(q, G, 0, len, 0, slits && len > 6 ? five(len / 2) : []);
    wall(plaster, G, 0, -0.03, len, -0.03, BAND, top, STUCCO);
    box(k.plain, G, 0, len, BAND - 0.05, BAND + 0.07, -0.05, 0.05, shade(TRIM, 0.9));
  });
  // the lip round the roof on every side, seen from above and from the higher roofs
  for (const [G, len] of sides) {
    box(k.plain, G, -0.1, len + 0.1, top, top + 0.18, -0.35, 0.1, TRIM);
    wall(k.plain, G.turn(len, -0.35, 2), 0, 0, len, 0, top - 0.4, top, shade(STUCCO, 0.8));
  }
  sheetOf(k.plain, F, [u0, top - 0.4, v1], [u1, top - 0.4, v1], [u1, top - 0.4, v0], [u0, top - 0.4, v0], 0xcdc7ba);
}

function* walls(b: DistrictBuilder): Generator<string> {
  const q = station(b);
  const { F, k, brick, plaster } = q;
  const P = k.plain;
  // ---- the wing with the name
  const G = S.GABLE;
  wing(q, G, NORTH, [...five(20.2), ...five(27.2), ...five(33.2)], { left: false, right: true });
  // (its side stands free where it comes out before the middle, and over the middle's roof)
  const left = F.turn(G[0], S.MIDDLE[3], 3);
  band(q, left, 0, G[3] - S.MIDDLE[3], 0, []);
  wall(plaster, left, 0, -0.03, G[3] - S.MIDDLE[3], -0.03, BAND, NORTH.eaves, STUCCO);
  wall(plaster, F.turn(G[0], G[2], 3), 0, 0, S.MIDDLE[3] - G[2], 0, FLAT - 0.4, NORTH.eaves, STUCCO);
  yield 'station north wing';
  // ---- the other end
  const A = S.SOUTH;
  wing(q, A, SOUTH, [...five(-23.4), ...five(-14), ...five(-6.6).slice(0, 4)], { left: true, right: false });
  const right = F.turn(A[1], A[3], 1);
  band(q, right, 0, -S.MIDDLE[3], 0, []);
  wall(plaster, right, 0, -0.03, 13.6, -0.03, BAND, SOUTH.eaves, STUCCO);
  yield 'station south wing';
  block(q, S.REAR, 4.6, [false, true, true, true]);
  block(q, S.LINK, 4.4, [false, true, true, false], false);
  yield 'station rear';
  // ---- the middle: the doors under the canopy, the block that stands out beside them, the pier, the grid of frosted glass
  const [m0, m1, back, face] = S.MIDDLE;
  const E = S.ENTRY;
  const door: Hole = { u: E.u, w: E.w, y0: 0, y1: E.h };
  pierced(brick, F, m0, S.BUMP[0], 0, BAND, [door], face, shade(BRICK, 0.82), 0.4, 0x3a3f44);
  wall(plaster, F, m0, face, S.BUMP[0], face, BAND, FLAT, STUCCO);
  const [s0, s1, , sv] = S.BUMP;
  band(q, F, s0, s1, sv, [6.9, 7.55, 8.2], 2.95);
  wall(plaster, F, s0, sv - 0.02, s1, sv - 0.02, 2.95, FLAT + 0.2, STUCCO);
  wall(plaster, F.turn(s0, face, 3), 0, 0, sv - face, 0, 2.95, FLAT + 0.2, shade(STUCCO, 0.92));
  band(q, F.turn(s0, face, 3), 0, sv - face, 0, [], 2.95);
  // the big window with its flat arch
  const arch: P2[] = [[6.3, 3.45], [8.9, 3.45], [8.9, 4.7], [8.25, 4.93], [7.6, 5], [6.95, 4.93], [6.3, 4.7]];
  P.fan(arch.map(([u, y]) => F.p(7.6 + (u - 7.6) * 1.07, 4.2 + (y - 4.2) * 1.11, sv - 0.005)), arch, 0x1f6d74);
  hangCell(k.art, q.pane, F, 7.6, 3.5, 2.5, 1.2, sv + 0.012);
  P.fan(([[6.4, 4.69], [8.8, 4.69], [8.2, 4.86], [7.6, 4.93], [7, 4.86]] as P2[]).map(([u, y]) => F.p(u, y, sv + 0.01)), arch.slice(0, 5), 0x3f868d);
  const [p0, p1, , pv] = S.PIER;
  boxOf(brick, F, p0, p1, 0, 4, face, pv, BRICK, false);
  box(P, F, p0 - 0.06, p1 + 0.06, 4, 4.14, face, pv + 0.06, TRIM);
  pierced(brick, F, p1, m1, 0, BAND, [{ u: 13.6, w: 1.9, y0: 0, y1: 2.75 }, { u: 15.25, w: 0.9, y0: 0.4, y1: 2.75 }], face, BRICK, 0.24, shade(BRICK, 0.7));
  hangCell(k.art, q.grid, F, 13.6, 0, 1.9, 2.75, face - 0.16);
  hangCell(k.art, { ...q.grid, u1: 0.5 }, F, 15.25, 0.4, 0.9, 2.35, face - 0.16);
  wall(plaster, F, s1, face, m1, face, BAND, FLAT, STUCCO);
  box(P, F, s1, m1, BAND - 0.05, BAND + 0.09, face, face + 0.09, TRIM);
  // the flat roof of the middle, its lip, and its back
  sheetOf(P, F, [m0, FLAT - 0.4, face], [m1, FLAT - 0.4, face], [m1, FLAT - 0.4, back], [m0, FLAT - 0.4, back], 0xcdc7ba);
  box(P, F, m0, s0, FLAT, FLAT + 0.18, face - 0.35, face + 0.1, TRIM);
  box(P, F, s0 - 0.08, s1 + 0.08, FLAT + 0.2, FLAT + 0.38, face - 0.35, sv + 0.1, TRIM);
  box(P, F, s1, m1, FLAT, FLAT + 0.18, face - 0.35, face + 0.1, TRIM);
  const rear = F.turn(m1, back, 2);
  band(q, rear, 0, m1 - S.LINK[1], 0, five(5));
  wall(plaster, rear, 0, -0.03, m1 - S.LINK[1], -0.03, BAND, FLAT, STUCCO);
  yield 'station middle';
  // ---- over it the two higher roofs of red tile, lit from the front by a row of windows
  const crest = (u0: number, u1: number, v1: number, v0: number, low: number, high: number): void => {
    wall(plaster, F, u0, v1, u1, v1, FLAT - 0.4, low, shade(TRIM, 1.15));
    for (const [H, s] of [[F.turn(u1, v1, 1), 1], [F.turn(u0, v0, 3), -1]] as const) {
      const d = v1 - v0;
      const r: P2[] = s > 0 ? [[0, FLAT - 0.4], [d, FLAT - 0.4], [d, high], [0, low]] : [[0, FLAT - 0.4], [d, FLAT - 0.4], [d, low], [0, high]];
      plaster.fan(r.map(([u, y]) => H.p(u, y, 0)), r, STUCCO);
    }
    const R = F.turn(u1, v0, 2);
    wall(plaster, R, 0, 0, u1 - u0, 0, FLAT - 0.4, high, STUCCO);
    const o = 0.45;
    slope(q.tiles, F, [[u0 - o, low, v1 + o], [u1 + o, low, v1 + o]], [[u0 - o, high + 0.3, v0 - 0.1], [u1 + o, high + 0.3, v0 - 0.1]], CLAY);
    sheetOf(P, F, [u0 - o, low - 0.02, v1], [u1 + o, low - 0.02, v1], [u1 + o, low - 0.02, v1 + o], [u0 - o, low - 0.02, v1 + o], shade(TRIM, 0.7));
    wall(P, F, u0 - o, v1 + o, u1 + o, v1 + o, low - 0.24, low + 0.02, TRIM);
    // the rolls of tile up its two ends, and the high edge behind
    for (const u of [u0 - o, u1 + o]) q.tiles.bar(F.p(u, low + 0.05, v1 + o), F.p(u, high + 0.36, v0 - 0.1), 0.24, shade(CLAY, 0.86));
    q.tiles.bar(F.p(u0 - o, high + 0.36, v0 - 0.12), F.p(u1 + o, high + 0.36, v0 - 0.12), 0.26, shade(CLAY, 0.86));
    wall(P, R, -o, 0.12, u1 - u0 + o, 0.12, high - 0.1, high + 0.36, TRIM);
  };
  crest(4.6, 15.2, -8.4, -13.4, 6.9, 8.3);
  crest(-0.2 + 0.4, 4.2, -9.4, -13.4, 6.1, 7.1);
  yield 'station tiles';
  // ---- the tower: two pairs of legs, a room of air, a slot, square openings at the top on all four sides
  const [t0, t1, w0, w1] = S.TOWER;
  const [tw, td, high] = [t1 - t0, w1 - w0, 7.5];
  for (const [H, len] of [[F.turn(t0, w1, 0), tw], [F.turn(t1, w1, 1), td], [F.turn(t1, w0, 2), tw], [F.turn(t0, w0, 3), td]] as [Frame, number][]) {
    const c = len / 2;
    const inner = shade(BRICK, 0.7);
    pierced(brick, H, 0, len, 0, 3.2, [{ u: c, w: len - 1.1, y0: 0, y1: 3.1 }], 0, BRICK, 0.55, inner);
    pierced(brick, H, 0, len, 3.2, 5.3, [{ u: c, w: 0.36, y0: 4, y1: 4.95 }], 0, BRICK, 0.4, inner);
    pierced(brick, H, 0, len, 5.3, high, [{ u: c, w: 0.95, y0: 5.6, y1: 6.6 }], 0, BRICK, 0.4, inner);
    // (its inside, seen through the openings of the other sides)
    pierced(brick, H.turn(len, -0.4, 2), 0.4, len - 0.4, 3.2, 5.3, [{ u: c, w: 0.36, y0: 4, y1: 4.95 }], 0, inner, 0.01, inner);
    pierced(brick, H.turn(len, -0.4, 2), 0.4, len - 0.4, 5.3, high, [{ u: c, w: 0.95, y0: 5.6, y1: 6.6 }], 0, inner, 0.01, inner);
  }
  box(P, F, t0 - 0.1, t1 + 0.1, high, high + 0.16, w0 - 0.1, w1 + 0.1, 0xe2d2b4);
  sheetOf(P, F, [t0, 3.1, w0], [t1, 3.1, w0], [t1, 3.1, w1], [t0, 3.1, w1], shade(BRICK, 0.6));
  for (const [u, v] of [[t0, w0], [t1 - 0.55, w0], [t0, w1 - 0.55], [t1 - 0.55, w1 - 0.55]]) {
    solid(b, F, u, u + 0.55, v, v + 0.55, 0, 3.1);
    for (const [H, a] of [[F.turn(u, v + 0.55, 0), 0], [F.turn(u + 0.55, v + 0.55, 1), 1], [F.turn(u + 0.55, v, 2), 2], [F.turn(u, v, 3), 3]] as [Frame, number][]) wall(brick, H, 0, -0.004, 0.55, -0.004, 0, 3.1, shade(BRICK, a % 2 ? 0.78 : 0.88));
  }
  solid(b, F, t0, t1, w0, w1, 3.1, high + 0.16);
  // ---- the canopy: a thin steel roof on two posts, its deck dark underneath
  const [c0, c1, d0, d1] = S.CANOPY;
  box(k.metal, F, c0, c1, 3.36, 3.6, d0, d1, STEEL);
  sheetOf(P, F, [c0 + 0.1, 3.355, d0], [c1 - 0.1, 3.355, d0], [c1 - 0.1, 3.355, d1 - 0.1], [c0 + 0.1, 3.355, d1 - 0.1], 0x6b7074);
  box(k.metal, F, c0 + 0.2, c1 - 0.2, 4.15, 4.27, d0, d1 - 0.9, STEEL);
  for (const u of [c0 + 0.5, c1 - 0.4]) {
    k.metal.bar(F.p(u, 0, d1 - 0.35), F.p(u, 3.36, d1 - 0.35), 0.14, STEEL);
    k.metal.bar(F.p(u, 3.6, d1 - 1.2), F.p(u, 4.15, d1 - 1.2), 0.09, STEEL);
    solid(b, F, u - 0.09, u + 0.09, d1 - 0.44, d1 - 0.26, 0, 3.36);
  }
  for (const [u, v] of [[0.9, -0.4], [4.2, -0.4]]) {
    const [x, z] = F.g(u, v);
    k.lamp.box(x, 3.34, z, 0.5, 0.03, 0.5, F.yaw, 0xfff0cc);
    b.light(0xffe6b8, 14, 15, x, 2.9, z, 0.05);
  }
  yield 'station tower';
  // ---- the letters
  const name = [['Las Vegas Metropolitan Police Department', 10.6, 0.46, 5.02], ['South Central Area Command', 7.2, 0.4, 4.5]] as const;
  for (const [text, w, h, y] of name) raised(k, F, words(text, '700 #px Georgia, serif', w, h, 0.05, 1000), 27.4, y, G[3], 0.05, 0x54301f, 0x3a2015, P);
  hangCell(k.art, k.art.cell(430, 34, (g, w, h) => type(g, '4860 LAS VEGAS BOULEVARD SOUTH', w / 2, h / 2, w * 0.98, h * 0.8, { font: SANS, color: '#5a3626' })), F, 27.4, 3.93, 4.2, 0.33, G[3] + 0.005);
  hangCell(k.art, k.art.cell(300, 44, (g, w, h, dark) => {
    fill(g, dark ? '#2c5a8f' : '#1f3f66', 0, 0, w, h);
    type(g, 'PUBLIC ENTRANCE', w / 2, h / 2, w * 0.86, h * 0.56, { font: SANS, color: '#ffffff' });
  }), F, E.u, 2.62, 3, 0.44, face + 0.03);
  yield 'station letters';
  // ---- lamps in the ground before the gable, and on the walls
  for (const u of [20.2, 27.4, 33.4]) {
    const [x, z] = F.g(u, G[3] + 2);
    k.metal.box(x, 0.12, z, 0.32, 0.24, 0.2, F.yaw, DARK);
    k.lamp.box(x, 0.245, z, 0.26, 0.02, 0.14, F.yaw, 0xffe6b8);
  }
  for (const u of [-23.4, -9.6]) {
    k.lamp.box(...F.p(u, 3.95, 0.12), 0.34, 0.16, 0.2, F.yaw, 0xffe6b8);
    b.light(0xffe0ae, 8, 13, ...F.p(u, 3.5, 1.4), 0.05);
  }
  const [gx, gz] = F.g(27, G[3] + 2.6);
  b.light(0xffe0ae, 12, 18, gx, 1.6, gz, 0.05);
  // ---- what stops him: the wings and blocks as they stand (the room's own space is taken out while it is loaded)
  for (const [a, top] of [[S.GABLE, NORTH.eaves], [S.SOUTH, SOUTH.eaves], [S.MIDDLE, FLAT], [S.REAR, 4.6], [S.LINK, 4.4]] as const) solid(b, F, a[0], a[1], a[2], a[3], 0, top, false);
  solid(b, F, s0, s1, face, sv, 0, FLAT);
  solid(b, F, p0, p1, face, pv, 0, 4);
  clad(b, brick, 'stucco', 0xffd9b0, 0.14); // (split block: a rough face, its joints too fine to see)
  yield 'station brick';
  clad(b, plaster, 'stucco', 0xffe3bc, 0.3);
  clad(b, q.tiles, 'tiles', 0xffd0a0, 0.06);
}

function* grounds(b: DistrictBuilder): Generator<string> {
  const q = station(b);
  const { F, k } = q;
  const P = k.plain;
  const ring = ([u0, u1, v0, v1]: S.Box): S.P[] => [S.world(u0, v0), S.world(u0, v1), S.world(u1, v1), S.world(u1, v0)];
  const along: S.P = [Math.cos(ME.frame.yaw), -Math.sin(ME.frame.yaw)];
  const pave = { base: '#c4beb2', joint: '#948d80', along, slabs: 4, metres: 6 } as const;
  plazaFloor(b, ring(S.WALK), pave, FLOOR_Y);
  plazaFloor(b, ring(S.COURT), pave, FLOOR_Y);
  yield 'station pavement';
  // ---- gravel under the walls, raked, with a few boulders in it
  for (const bed of S.BEDS) plazaFloor(b, ring(bed), { base: '#b59a78', joint: '#a68a69', along, slabs: 12, metres: 3, pattern: 'running' }, FLOOR_Y - 0.002);
  let s = 11;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [u0, u1, v0, v1] of S.BEDS) for (let i = 0; i < 26; i++) {
    const [x, z] = F.g(u0 + 0.6 + r() * (u1 - u0 - 1.2), v0 + 0.6 + r() * (v1 - v0 - 1));
    const big = 0.08 + r() * r() * 0.34;
    P.post(x, z, big, 0, big * 0.9, [0xb7a184, 0xa08a6e, 0xc4b195, 0x8f7c66][i % 4], 6, big * 0.55);
  }
  yield 'station gravel';
  // ---- the bays kept for Metro: painted deeper than the lot's own, POLICE on the ground at the mouth of each
  const B = S.BAYS;
  const word = k.art.cell(190, 60, (g, w, h) => type(g, 'POLICE', w / 2, h / 2, w * 0.96, h * 0.9, { font: SANS, color: '#e8e6de' }));
  const flat = (u0: number, u1: number, v0: number, v1: number, y: number, c: number): void => sheetOf(P, F, [u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], c);
  flat(B.u - 0.2, B.u + B.n * B.w + 0.2, B.v0 - 0.1, B.v1 + 0.1, 0.03, 0x3d3e42);
  for (let i = 0; i <= B.n; i++) flat(B.u + i * B.w - 0.05, B.u + i * B.w + 0.05, B.v0, B.v1, 0.036, 0xe8e6de);
  for (let i = 0; i < B.n; i++) {
    const [u, v] = [B.u + (i + 0.5) * B.w, B.v1 - 0.55];
    k.art.quad(word, F.p(u - 0.8, 0.036, v - 0.26), F.p(u + 0.8, 0.036, v - 0.26), F.p(u + 0.8, 0.036, v + 0.26), F.p(u - 0.8, 0.036, v + 0.26));
    box(P, F, u - 0.85, u + 0.85, 0.02, 0.15, B.v0 + 0.1, B.v0 + 0.26, 0xb9b4aa);
  }
  // ---- the bollards, the flag, the board with the hours, a bin
  for (const [u, v] of S.BOLLARDS) {
    const [x, z] = F.g(u, v);
    k.metal.post(x, z, 0.09, 0, 0.98, 0x8f9498, 10);
    k.metal.post(x, z, 0.09, 0.98, 1.04, 0x8f9498, 10, 0.04);
    b.collider(x - 0.09, x + 0.09, z - 0.09, z + 0.09, 0, 1.04, true);
  }
  const [fu, fv] = S.FLAG;
  flagpole(k, F, fu, fv, 0, 9.4, 2.4);
  k.plain.post(...F.g(fu, fv), 0.42, 0, 0.16, 0xb8b2a6, 16);
  solid(b, F, fu - 0.12, fu + 0.12, fv - 0.12, fv + 0.12, 0, 9);
  // ---- the island with the mesquite
  const [mu, mv] = S.MESQUITE;
  box(P, F, mu - 1.2, mu + 1.2, 0, 0.16, mv - 2.4, mv + 2.4, 0xbdb7ab);
  flat(mu - 1.06, mu + 1.06, mv - 2.26, mv + 2.26, 0.165, 0xa88d6c);
  solid(b, F, mu - 1.2, mu + 1.2, mv - 2.4, mv + 2.4, 0, 0.16, false);
  yield 'station bays';
  const at = (kind: number, list: readonly S.P[], size: (i: number) => number): number[] => list.flatMap(([u, v], i) => [kind, ...S.world(u, v), size(i)]);
  yield* plant(b, [...at(SHRUB, S.SHRUBS, (i) => 0.6 + (i % 4) * 0.12), ...at(LEAF, S.TREES, (i) => 3.4 + (i % 3) * 0.4), ...at(LEAF, [S.MESQUITE], () => 6.6)], ME.origin);
  yield 'station plants';
  parkCruisers(b, S.CRUISERS.map((bay) => {
    const [x, z] = S.cruiser(bay);
    return { x: x - ME.origin.x, z: z - ME.origin.z, yaw: ME.frame.yaw + Math.PI };
  }));
  yield 'station cruisers';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 340, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 4, canvasMB: 12 },
    pieces: [walls, grounds],
  });
}
