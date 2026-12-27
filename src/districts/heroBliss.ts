// Bliss Wedding Chapel, 827 S Las Vegas Boulevard, after photographs: a white clapboard church on a foot of grey block, its ridge along the court from the
// west gable with three pointed windows to the open truss of the portico, the louvred steeple with a lantern, and the pole of neon hearts by the street.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import * as A from './heroChapelArt.ts';
import { Garden } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, arc, box, fence, hangCell, house, sheetOf, solid, solidRing, spire, wall } from './heroChapelKit.ts';
import * as C from './heroChapelsPlan.ts';
import type { P2, P3 } from './heroFaces.ts';
import { CYPRESS, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { standers } from './standers.ts';

const ME = C.CHAPELS.bliss;
const WHITE = 0xf5f4f0;
const SHADE = 0x5a5f68; // the roofs
const GREY = 0xcfcbc3; // the block
const TRIM = 0xfbfaf6;
/** How high the grey block goes round the walls. */
const FOOT = 1.05;

export function* bliss(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = Frame.of(C.BLISS, ME.origin);
  const [H, G, P] = [C.BLISS_HALL, C.BLISS_GABLE, C.BLISS_PORTICO];
  /** A course of grey block with a cap, along a wall of a frame. */
  const foot = (X: Frame, u0: number, u1: number, v = 0, h = FOOT): void => {
    wall(k.stone, X, u0, v + 0.1, u1, v + 0.1, 0, h, GREY);
    wall(k.stone, X, u1, v + 0.1, u1, v, 0, h, GREY);
    wall(k.stone, X, u0, v, u0, v + 0.1, 0, h, GREY);
    box(k.plain, X, u0, u1, h, h + 0.07, v, v + 0.15, 0xdedad2);
  };
  const [tall, small] = [k.art.cell(150, 420, A.gothic(6)), k.art.cell(130, 250, A.gothic(4))];

  // ---- the hall: its ridge runs along the court, its gable looks at the Boulevard
  const deep = H.v0 - H.v1;
  const long = H.u1 - H.u0;
  const W = F.turn(H.u0, (H.v0 + H.v1) / 2, 3); // the west gable
  house(k, W, { w: deep, d: long, eaves: H.eaves, rise: H.rise, over: 0.45, overFront: 0.6, overBack: 0.4, wall: k.boards, c: WHITE, roof: SHADE, trim: TRIM });
  solid(b, F, H.u0, H.u1, H.v1, H.v0, 0, H.eaves + 1.4);
  hangCell(k.art, tall, W, 0, 1.15, 1.25, 4.05, 0.03);
  for (const s of [-1, 1]) hangCell(k.art, tall, W, s * 1.5, 1.15, 1.1, 2.9, 0.03);
  foot(W, -deep / 2, deep / 2);
  // the curved braces under the gable's roof
  for (const s of [-1, 1]) brace(k, W, s, deep / 2 + 0.15, H.eaves - 0.3, H.rise * 0.62);
  for (const s of [-1, 1]) wash(k, W, s * 2.15);

  // ---- the big gable to the court
  house(k, F, { w: G.w, d: -(H.v0 + H.v1) / 2, eaves: G.eaves, rise: G.rise, over: 0.45, overFront: 0.6, overBack: 0, wall: k.boards, c: WHITE, roof: SHADE, trim: TRIM, back: false });
  solid(b, F, -G.w / 2, G.w / 2, H.v0, 0, 0, G.eaves + 1.5);
  hangCell(k.art, tall, F, 0, 1.3, 1.5, 4.5, 0.03);
  foot(F, -G.w / 2, G.w / 2);
  foot(F.turn(G.w / 2, H.v0 / 2, 1), H.v0 / 2, -H.v0 / 2);
  foot(F.turn(-G.w / 2, H.v0 / 2, 3), H.v0 / 2, -H.v0 / 2);
  for (const s of [-1, 1]) {
    brace(k, F, s, G.w / 2 + 0.15, G.eaves - 0.3, G.rise * 0.62);
    wash(k, F, s * 2.2);
  }
  hangCell(k.art, small, F, 4.65, 1.15, 0.95, 1.75, H.v0 + 0.03);
  foot(F, G.w / 2, P.u - P.w / 2, H.v0);
  hangCell(k.art, small, F, 10.9, 1.15, 0.95, 1.75, H.v0 + 0.03);
  foot(F, P.u + P.w / 2, H.u1, H.v0);
  yield 'bliss hall';

  // ---- the portico: an open truss on four posts, the name on its beam, glass doors in the lit back wall
  const O = F.at(P.u, P.v);
  const back = P.v - (H.v0 + H.v1) / 2;
  roofOnly(k, O, P.w, back, P.eaves, P.rise);
  const X = F.at(P.u, P.wall);
  wall(k.boards, X, -P.w / 2, 0, P.w / 2, 0, 0, P.eaves, WHITE);
  k.boards.fan([X.p(-P.w / 2, P.eaves, 0), X.p(P.w / 2, P.eaves, 0), X.p(0, P.eaves + P.rise, 0)], [[0, 0], [P.w, 0], [P.w / 2, P.rise]], WHITE);
  for (const s of [-1, 1]) {
    const S = F.turn(P.u + (s * P.w) / 2, (P.wall + H.v0) / 2, s > 0 ? 1 : 3);
    const half = (P.wall - H.v0) / 2;
    wall(k.boards, S, -half, 0, half, 0, 0, P.eaves, WHITE);
  }
  solid(b, F, P.u - P.w / 2, P.u + P.w / 2, H.v0, P.wall, 0, 4);
  hangCell(k.art, k.art.cell(330, 320, A.glassDoor), X, 0, 0.02, 2.7, 2.5, 0.03);
  box(k.plain, X, -1.5, 1.5, 2.54, 2.72, 0, 0.12, TRIM);
  const [front, post] = [-0.18, P.w / 2 - 0.14];
  for (const s of [-1, 1]) {
    for (const v of [front, P.wall - P.v + 0.2]) {
      const u = s * post;
      box(k.stone, O, u - 0.3, u + 0.3, 0, 0.5, v - 0.3, v + 0.3, GREY);
      box(k.plain, O, u - 0.34, u + 0.34, 0.5, 0.58, v - 0.34, v + 0.34, 0xdedad2);
      box(k.plain, O, u - 0.15, u + 0.15, 0.58, P.eaves - 0.55, v - 0.15, v + 0.15, TRIM, false);
      box(k.plain, O, u - 0.2, u + 0.2, 0.58, 0.8, v - 0.2, v + 0.2, TRIM);
      box(k.plain, O, u - 0.2, u + 0.2, P.eaves - 0.75, P.eaves - 0.55, v - 0.2, v + 0.2, TRIM);
      solid(b, O, u - 0.3, u + 0.3, v - 0.3, v + 0.3, 0, P.eaves);
    }
    box(k.plain, O, s * post - 0.12, s * post + 0.12, P.eaves - 0.55, P.eaves, P.wall - P.v, front, TRIM);
  }
  // the board with the name, over it the truss: a king post, a curved tie, two struts
  box(k.plain, O, -P.w / 2 + 0.02, P.w / 2 - 0.02, P.eaves - 0.95, P.eaves + 0.25, front - 0.1, front + 0.1, TRIM);
  hangCell(k.art, k.art.cell(480, 160, A.blissName), O, 0, P.eaves - 0.93, 3.4, 1.14, front + 0.115);
  const [y0, y1] = [P.eaves + 0.25, P.eaves + P.rise];
  k.plain.bar(O.p(0, y0, front), O.p(0, y1, front), 0.2, TRIM);
  const tie = arc(0, y0 - 0.1, P.w / 2 - 0.35, 1.75, 0.12, Math.PI - 0.12, 10);
  for (let i = 1; i < tie.length; i++) k.plain.bar(O.p(tie[i - 1][0], tie[i - 1][1], front), O.p(tie[i][0], tie[i][1], front), 0.17, TRIM);
  k.plain.bar(O.p(-0.72, y0 + 1.42, front), O.p(0.72, y0 + 1.42, front), 0.15, TRIM);
  // warm lamps under the roof
  for (const v of [-0.9, -2.2]) box(k.lamp, O, -0.14, 0.14, P.eaves + 1.5, P.eaves + 1.62, v - 0.14, v + 0.14, 0xffe0a0);
  for (const s of [-1, 1]) box(k.lamp, X, s * 1.62 - 0.07, s * 1.62 + 0.07, 1.75, 2.1, 0, 0.12, 0xffe0a0);
  yield 'bliss portico';

  // ---- the plain part behind: white boards over grey block along the street, a gable in the middle of it
  const ring: P2[] = [[H.u0 + 0.7, H.v1 - 0.64], [3.34, -22.73], [16.89, -9.85], [H.u1 + 0.2, -5.2], [H.u1 + 0.2, H.v1 + 0.1], [H.u0 + 0.7, H.v1 + 0.1]].map(([u, v]) => F.g(u, v));
  flat(k, ring, 4.1);
  solidRing(b, ring, 0, 4.1);
  const S = Frame.of(C.BLISS_STREET, ME.origin);
  const half = C.BLISS_STREET.w / 2;
  foot(S, -half, half - 0.9, 0, 1.9);
  house(k, S.at(2.3, 0.02), { w: 6.2, d: 7, eaves: 3.7, rise: 3.3, over: 0.45, overFront: 0.5, overBack: 0.3, wall: k.boards, c: WHITE, roof: SHADE, trim: TRIM });
  hangCell(k.art, k.art.cell(90, 120, A.louvres), S, 2.3, 4.6, 0.8, 1.05, 0.06);
  for (const u of [-7, -4.6, -2.2, 0.9, 3.7]) {
    box(k.lamp, S, u - 0.16, u + 0.16, 2.02, 2.1, 0.1, 0.24, 0xffe3ae);
    k.lamp.fan([S.p(u - 0.24, 1.94, 0.118), S.p(u + 0.24, 1.94, 0.118), S.p(u + 0.1, 2.0, 0.118)], [[0, 0], [0, 0], [0, 0]], 0xffe3ae);
  }
  yield 'bliss street side';

  // ---- the steeple on the ridge: louvres, a lantern with a light in it, a dark cap
  const [su, sv, r] = [H.u0 + 2.3, (H.v0 + H.v1) / 2, 0.8];
  box(k.boards, F, su - r, su + r, 5.4, 9.1, sv - r, sv + r, WHITE);
  const slats = k.art.cell(140, 220, A.louvres);
  for (let q = 0; q < 4; q++) {
    const Q = F.at(su, sv, (q * Math.PI) / 2);
    hangCell(k.art, slats, Q, 0, 7, 1.15, 1.9, r + 0.02);
    box(k.lamp, Q, -0.36, 0.36, 9.42, 10.15, 0.42, 0.44, 0xffe7b4);
    for (const s of [-1, 1]) box(k.plain, Q, s * 0.56 - 0.09, s * 0.56 + 0.09, 9.32, 10.3, 0.47, 0.65, TRIM);
  }
  box(k.plain, F, su - r - 0.16, su + r + 0.16, 9.1, 9.32, sv - r - 0.16, sv + r + 0.16, TRIM);
  box(k.plain, F, su - 0.86, su + 0.86, 10.3, 10.46, sv - 0.86, sv + 0.86, TRIM);
  spire(k.roof, F, su, sv, 0.92, 10.46, 11.2, SHADE, 0.36);
  spire(k.roof, F, su, sv, 0.36, 11.2, 13.4, SHADE);

  // ---- the hearts by the street
  const pole = S.g(C.BLISS_POLE.u, C.BLISS_POLE.v);
  k.plain.post(...pole, 0.17, 0, 9, 0x9aa0a6, 12);
  b.collider(pole[0] - 0.2, pole[0] + 0.2, pole[1] - 0.2, pole[1] + 0.2, 0, 9, true);
  const digits = k.art.cell(60, 170, A.number('827', '#3b5a8c', '#ffffff'));
  for (const q of [1, 3]) {
    const B = S.turn(C.BLISS_POLE.u, C.BLISS_POLE.v, q);
    // (WEDDING runs down the side of the building, whichever way one looks at it)
    hangCell(k.art, k.art.cell(330, 860, A.blissBoard(q === 3)), B, 0, 3.9, 2, 5.2, 0.2);
    hangCell(k.art, digits, B, 0, 2.5, 0.34, 0.95, 0.19);
    box(k.plain, B, 0.02, 0.5, 4.95, 8.0, -0.19, 0.19, 0x9a5a28);
    box(k.plain, B, -0.5, 0.0, 4.95, 8.0, -0.12, 0.12, 0x4a4b50);
  }
  yield 'bliss hearts';

  // ---- the iron fence round the west gable, piers of grey block with lanterns on them
  const V = Frame.of(C.BLISS_WEST, ME.origin);
  const corners = [V.g(-3.7, 0.2), V.g(-3.7, 1.9), V.g(3.9, 1.9), V.g(3.9, -0.3)];
  fence(b, k.metal, corners, { h: 1.7, gap: 0.12, bar: 0.026, c: 0x1c1d20, spikes: true, span: 1.9 });
  for (const [x, z] of [corners[1], V.g(0.1, 1.9), corners[2]]) {
    const Q = new Frame(x, z, V.yaw);
    box(k.stone, Q, -0.27, 0.27, 0, 1.65, -0.27, 0.27, GREY);
    box(k.plain, Q, -0.33, 0.33, 1.65, 1.75, -0.33, 0.33, 0xdedad2);
    box(k.metal, Q, -0.12, 0.12, 1.75, 1.82, -0.12, 0.12, 0x1c1d20);
    box(k.lamp, Q, -0.1, 0.1, 1.82, 2.12, -0.1, 0.1, 0xffdc98);
    spire(k.metal, Q, 0, 0, 0.17, 2.12, 2.3, 0x1c1d20);
    solid(b, Q, -0.27, 0.27, -0.27, 0.27, 0, 1.75);
  }
  yield 'bliss fence';
  yield* k.finish();
}

/** Boards up to `h` with a cap round the top, and a pale roof. */
function flat(k: Kit, ring: readonly P2[], h: number): void {
  const n = ring.length;
  let run = 0;
  for (let i = 0; i < n; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % n]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // (the ring runs with the building on its left: seen from outside each side goes from right to left)
    k.boards.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], WHITE, run, run + l, 0, h);
    run += l;
    const [nx, nz] = [(-(q[1] - p[1]) / l) * 0.12, ((q[0] - p[0]) / l) * 0.12];
    k.plain.quad([p[0] + nx, h - 0.28, p[1] + nz], [q[0] + nx, h - 0.28, q[1] + nz], [q[0] + nx, h + 0.06, q[1] + nz], [p[0] + nx, h + 0.06, p[1] + nz], TRIM, 0, 0, 0, 0);
    k.plain.quad([p[0] + nx, h + 0.06, p[1] + nz], [q[0] + nx, h + 0.06, q[1] + nz], [q[0], h + 0.06, q[1]], [p[0], h + 0.06, p[1]], TRIM, 0, 0, 0, 0);
  }
  k.plain.flat(ring, h - 0.1, true, 0xd6d3cc);
}

/** A curved brace from the foot of a gable's roof to its middle. */
function brace(k: Kit, X: Frame, s: number, half: number, y: number, rise: number): void {
  const pts = arc(0, y, half, rise, 0.1, Math.PI / 2, 8);
  for (let i = 1; i < pts.length; i++) k.plain.bar(X.p(pts[i - 1][0] * s, pts[i - 1][1], 0.42), X.p(pts[i][0] * s, pts[i][1], 0.42), 0.13, TRIM);
}

/** The light one of the lamps in the ground throws up a gable: a pale tongue on the boards, after dark. */
function wash(k: Kit, X: Frame, u: number): void {
  box(k.metal, X, u - 0.1, u + 0.1, 0, 0.12, 0.45, 0.65, 0x1c1d20);
  box(k.lamp, X, u - 0.07, u + 0.07, 0.12, 0.14, 0.48, 0.62, 0xffe2a8);
}

/** A gabled roof with nothing under it, its rafters showing. */
function roofOnly(k: Kit, O: Frame, w: number, d: number, eaves: number, rise: number): void {
  const [h, over, front, t] = [w / 2, 0.5, 0.45, 0.2];
  const fall = rise / h;
  const [a, low, top] = [h + over, eaves - over * fall, eaves + rise];
  for (const s of [1, -1]) {
    const q = (u: number, y: number, v: number): P3 => [u * s, y, v];
    const face = (p: P3[], c: number, roof = false): void => {
      const [m, n, o, r] = s > 0 ? p : [p[1], p[0], p[3], p[2]];
      sheetOf(roof ? k.roof : k.plain, O, m, n, o, r, c);
    };
    face([q(a, low + t, front), q(a, low + t, -d), q(0, top + t, -d), q(0, top + t, front)], SHADE, true);
    face([q(0, top, front), q(0, top, -d), q(a, low, -d), q(a, low, front)], 0xf1e6cf);
    face([q(a, low, front), q(a, low, -d), q(a, low + t, -d), q(a, low + t, front)], TRIM);
    face([q(0, top, front), q(a, low, front), q(a, low + t, front), q(0, top + t, front)], TRIM);
  }
}

export function* blissCourt(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const F = Frame.of(C.BLISS, ME.origin);
  const k = Kit.of(b, 'block');
  // stamped pavers from the walk to the portico
  plazaFloor(b, [[2346.2, -4997.4], [2383, -4978.9], [2389.2, -4988.7], [2374.6, -5003.2], [2372, -5000], [2360, -4997.5], [2354.6, -5000], [2352.8, -5004.6], [2361, -5020], [2357.4, -5021.8], [2345.6, -5000.6]], { base: '#8d8479', joint: '#625b52', along: [Math.cos(C.BLISS.yaw), -Math.sin(C.BLISS.yaw)], slabs: 14, metres: 4.2, pattern: 'running' }, FLOOR_Y);
  yield 'bliss pavers';
  const g = new Garden();
  const V = Frame.of(C.BLISS_WEST, ME.origin);
  for (let i = 0; i < 9; i++) g.heap(...V.g(-3 + i * 0.78, 0.95 + (i % 2) * 0.3), 0.42, 70 + i, 8, [0xffffff, 0xf4e6c0], 0, 0.9);
  for (let i = 0; i < 4; i++) g.heap(...F.g(3.9 + i * 0.55, C.BLISS_HALL.v0 + 0.75), 0.36, 90 + i, 8, [0xffffff, 0xffd8e2], 0, 0.9);
  for (let i = 0; i < 4; i++) g.heap(...F.g(10.1 + i * 0.55, C.BLISS_HALL.v0 + 0.75), 0.36, 80 + i, 8, [0xffffff, 0xffd8e2], 0, 0.9);
  g.plant(b);
  // steel light posts along the drive's edge
  for (const [u, v] of [[-3.9, 1.6], [3.9, 2.6], [5.3, 3.2], [10.6, 3], [12.8, 1.2]] as const) {
    const [x, z] = F.g(u, v);
    k.metal.post(x, z, 0.09, 0, 0.85, 0xc6c9cb, 10);
    k.lamp.post(x, z, 0.085, 0.85, 1.0, 0xffe7b6, 10);
    k.metal.post(x, z, 0.09, 1.0, 1.06, 0xc6c9cb, 10);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 1.06, true);
  }
  const at = (f: C.Front, kind: number, u: number, v: number, s: number): number[] => [kind, ...C.on(f, u, v), s];
  yield* plant(b, [
    ...at(C.BLISS, CYPRESS, 5.35, C.BLISS_HALL.v0 + 0.8, 3.6), ...at(C.BLISS, CYPRESS, 10.35, C.BLISS_HALL.v0 + 0.8, 3.4),
    ...at(C.BLISS_STREET, LEAF, -6.4, 1.5, 4.6), ...at(C.BLISS_STREET, SHRUB, -0.6, 0.9, 0.5), ...at(C.BLISS_STREET, SHRUB, 3.2, 0.9, 0.5), ...at(C.BLISS_STREET, HEDGE, -3.4, 0.8, C.BLISS_STREET.yaw + Math.PI / 2), ...at(C.BLISS_STREET, HEDGE, -8, 0.8, C.BLISS_STREET.yaw + Math.PI / 2),
  ], ME.origin, blocked);
  const { id, hint } = sideCatalog('chapel', ME.name);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(ME.door[0] - ME.origin.x, 0, ME.door[1] - ME.origin.z), radius: 2.4, label: ME.name, hint, catalog: id });
  const [x, z] = F.g(C.BLISS_PORTICO.u, 0.4);
  b.light(0xffd9a0, 4, 13, x, 3, z, 0.1);
  const [wx, wz] = V.g(0, 3);
  b.light(0xffe0ae, 3, 12, wx, 2.2, wz, 0);
  const stand = (u: number, v: number, yaw: number, pose: 'photo' | 'talk' | 'phone' | 'gawk') => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose });
  standers(b, 'wedding', [stand(7.2, 2.6, 1.4, 'talk'), stand(8.1, 2.7, -1.6, 'talk'), stand(5.6, 6, 2.6, 'photo')]);
}
