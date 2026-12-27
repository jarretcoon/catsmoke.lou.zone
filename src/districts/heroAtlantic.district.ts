// Atlantic Aviation on Tropicana Avenue (`?district=heroAtlantic`), after photographs: the wall with the big blue name over the way through, the block tower with the city's
// name in script, the curved glass of the lobby under its white canopy, and on the ramp the great steel canopy on two dark columns. Where: atlanticPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { YARD_TILE_M, paintGroundPictures, yardTexture } from '../world/stripGround.ts';
import './heroAtlanticMenu.ts';
import { buildBeds } from './airportBeds.ts';
import { chance, inRing } from './airportPlan.ts';
import type { Plant } from './airportPlan.ts';
import { HAND_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, plate, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { boulder } from './heroNorthKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { fill } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { DATE, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import * as S from './atlanticPlan.ts';

const ME = S.ATLANTIC;
const O = ME.origin;
const W = new Frame(-O.x, -O.z, 0);
const TAN = 0xb7ae9f;
const FOOT = 0x9b9892;
const BLOCK = 0xc9c6be;
const WHITE = 0xefefeb;
const BLUE = 0x1c62b7;
const SKY = 0x58b2dc;
const INK = 0x1a1c1f;
const STEEL = 0x3b4148;

type P = readonly [number, number];
const loc = ([x, z]: P): P2 => [x - O.x, z - O.z];
/** A wall's front from its left end to its right as somebody outside sees it, and its length. */
function side([ax, az]: P, [cx, cz]: P): [Frame, number] {
  return [new Frame(ax - O.x, az - O.z, Math.atan2(az - cz, cx - ax)), Math.hypot(cx - ax, cz - az)];
}
/** A picture on a front, its middle at (u, y). */
const hang = (k: Kit, c: Cell, F: Frame, u: number, y: number, w: number, h: number, v: number): void => hangCell(k.art, c, F, u, y - h / 2, w, h, v);

/** Glass in a grid; after dark the rooms behind it are lit. */
const panes = (cols: number, rows: number, lit = '#e9c68c', bar = '#23272b'): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w * 0.5, h);
  for (const [t, c] of (dark ? [[0, '#fff0cf'], [0.6, lit], [1, '#9a7443']] : [[0, '#7f9fb2'], [0.4, '#36526a'], [1, '#1c2a36']]) as [number, string][]) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.fillStyle = bar;
  for (let i = 0; i <= cols; i++) g.fillRect((w * i) / cols - 2, 0, 4, h);
  for (let i = 0; i <= rows; i++) g.fillRect(0, (h * i) / rows - 2, w, 4);
};
const doors: Paint = (g, w, h, dark) => {
  panes(4, 1, '#f0cf96')(g, w, h, dark);
  fill(g, '#c4c8cc', w * 0.47, h * 0.45, w * 0.012, h * 0.2);
  fill(g, '#c4c8cc', w * 0.52, h * 0.45, w * 0.012, h * 0.2);
};

/** The eagle over its peak, `h` high, its middle at u. */
function emblem(k: Kit, F: Frame, u: number, y: number, h: number, v: number): void {
  const at = (list: readonly P2[], d: number, c: number, out: number): void => plate(k.lamp, F, list.map(([p, q]): P2 => [u + p * h, y + q * h]), v + d, c, out, shade(c, 0.7));
  at([[-0.2, -0.5], [1.32, -0.62], [0.34, 0.62], [-0.12, 0.2]], 0, 0xf3f6f8, 0.05);
  at([[0, -0.32], [1.1, -0.5], [0.34, 0.5], [0.02, 0.2]], 0.06, SKY, 0.05);
  // the wing in its feathers, the back, the head
  for (let i = 0; i < 5; i++) at([[-0.28 + i * 0.07, -0.3], [-1.05 + i * 0.13, 0.12 + i * 0.075], [-0.82 + i * 0.13, 0.22 + i * 0.07], [0.02 + i * 0.05, -0.12]], 0.1 + i * 0.012, BLUE, 0.03);
  at([[-0.62, -0.52], [-0.3, -0.34], [0.42, -0.3], [0.86, -0.42], [0.52, -0.16], [0.02, -0.08], [-0.34, -0.2]], 0.17, BLUE, 0.03);
}
/** The name, `wide` in all, with the eagle where its third letter would be. */
function name(k: Kit, F: Frame, u: number, y: number, wide: number, v: number): void {
  const h = wide * 0.095;
  for (const [text, at, w] of [['ATL', -0.335, 0.3], ['NTIC', 0.3, 0.4]] as const) {
    raised(k, F, words(text, SANS_FONT, wide * w, h, 0.09), u + wide * at, y, v, 0.08, 0xf3f6f8, 0xc9cdd1);
    raised(k, F, words(text, SANS_FONT, wide * w, h), u + wide * at, y, v + 0.08, 0.08, BLUE, shade(BLUE, 0.6));
  }
  emblem(k, F, u - wide * 0.045, y, h * 1.5, v);
}

function* house(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { main, tower, lobby, wing } = S.HIGH;
  const T = S.THROUGH;
  // the street wall with the name, and the way through under it
  const [N, wide] = side(...S.NAME_WALL);
  for (const [u0, u1, y0, y1, c] of [[0, T.u0, 0, 4.6, FOOT], [T.u1, wide, 0, 4.6, FOOT], [T.u0, T.u1, T.h, 4.6, FOOT], [0, wide, 4.6, main + 0.5, TAN]] as const) wall(k.plain, N, u0, 0, u1, 0, y0, y1, c);
  wall(k.plain, N, T.u0, 0, T.u0, -T.deep, 0, T.h, shade(FOOT, 0.8));
  wall(k.plain, N, T.u1, -T.deep, T.u1, 0, 0, T.h, shade(FOOT, 0.8));
  wall(k.plain, N, T.u0, -T.deep, T.u1, -T.deep, 0, T.h, shade(FOOT, 0.7));
  sheetOf(k.plain, N, [T.u0, T.h, -T.deep], [T.u1, T.h, -T.deep], [T.u1, T.h, 0], [T.u0, T.h, 0], 0xd9d5cb);
  hang(k, k.art.cell(240, 130, doors), N, (T.u0 + T.u1) / 2 + 1.2, 1.4, 4.4, 2.76, -T.deep + 0.03);
  box(k.lamp, N, T.u0 + 1.4, T.u1 - 1.4, T.h - 0.06, T.h - 0.01, -3.3, -2.9, 0xfff0cf);
  hang(k, k.art.cell(700, 70, panes(12, 1)), N, wide / 2, 5.7, wide - 1.4, 1.7, 0.02);
  name(k, N, wide / 2 + 0.3, 7.75, 17.5, 0.03);
  for (const u of [14.4, 16.6]) hang(k, k.art.cell(70, 130, panes(1, 1, '#5a4c36')), N, u, 1.15, 1.1, 2.24, 0.02);
  yield 'atlantic name';
  // the tower
  const t = S.TOWER;
  for (let i = 0; i < 4; i++) {
    const [F, len] = side(t[i], t[(i + 1) % 4]);
    wall(k.stone, F, 0, 0, len, 0, 0, tower, BLOCK);
  }
  k.plain.flat(t.map(loc), tower, true, 0xbdbab2);
  solidRing(b, t.map(loc), 0, tower);
  const [TF, tw] = side(t[1], t[2]);
  raised(k, TF, words('Las Vegas', HAND_FONT, 4.6, 1.5), tw / 2, 9.2, 0.02, 0.07, INK, INK, k.plain);
  // the curved lobby: glass to its white brow
  for (let i = 1; i < S.LOBBY.length; i++) {
    const [F, len] = side(S.LOBBY[i], S.LOBBY[i - 1]);
    wall(k.plain, F, 0, 0, len, 0, lobby - 0.9, main + 0.5, i > 4 ? TAN : WHITE);
    hang(k, k.art.cell(Math.round(len * 34), 230, panes(Math.max(2, Math.round(len / 1.5)), 5, '#efcb92', '#dfe3e5')), F, len / 2, (lobby - 0.9) / 2, len, lobby - 0.9, 0.01);
    box(k.metal, F, -0.05, 0.05, 0, lobby - 0.9, 0, 0.12, WHITE, false);
    box(k.plain, F, -0.12, len + 0.12, lobby - 0.9, lobby - 0.4, 0, 0.9, WHITE);
    if (i === 2) {
      hang(k, k.art.cell(240, 130, doors), F, len / 2, 1.42, 3.8, 2.8, 0.05);
      box(k.plain, F, len / 2 - 2.3, len / 2 + 2.3, 2.95, 3.15, 0, 1.6, WHITE);
    }
  }
  // (and the straight piece from the glass to the tower)
  const [T0, t0] = side(S.LOBBY[0], t[0]);
  wall(k.plain, T0, 0, 0, t0, 0, lobby - 0.9, main + 0.5, WHITE);
  hang(k, k.art.cell(Math.round(t0 * 34), 230, panes(5, 5, '#efcb92', '#dfe3e5')), T0, t0 / 2, (lobby - 0.9) / 2, t0, lobby - 0.9, 0.01);
  box(k.plain, T0, 0, t0 + 0.12, lobby - 0.9, lobby - 0.4, 0, 0.9, WHITE);
  yield 'atlantic lobby';
  // the ramp side: the long wall, dark glass at its end, the block with the eagle, the doors
  const [R, rw] = side(...S.RAMP_WALL);
  wall(k.plain, R, 0, 0, rw, 0, 0, 2.4, FOOT);
  wall(k.plain, R, 0, 0, rw, 0, 2.4, 4.6, 0xe9e6de);
  wall(k.plain, R, 0, 0, rw, 0, 4.6, main + 0.5, TAN);
  hang(k, k.art.cell(480, 70, panes(9, 1)), R, 8, 6, 14.4, 1.9, 0.02);
  hang(k, k.art.cell(200, 330, panes(4, 6, '#c9a56c')), R, 19.2, 4.4, 5.4, 8.6, 0.03);
  raised(k, R, words('Las Vegas', HAND_FONT, 6.4, 1.7), 8.4, 8.2, 0.02, 0.07, INK, INK, k.plain);
  hang(k, k.art.cell(200, 130, doors), R, 6.4, 1.3, 3.8, 2.56, 0.02);
  box(k.plain, R, 3.6, 9.2, 0, 3.1, 0, 0.012, 0xc6c3bb, false);
  const [G, gw] = side(S.RAMP_WALL[1], S.RAMP_DOORS[0]);
  box(k.stone, G, 0, gw, 0, main + 0.9, -0.6, 0.7, BLOCK);
  solid(b, G, 0, gw, -0.6, 0.7, 0, main + 0.9);
  emblem(k, G, gw / 2, 7, 2, 0.73);
  const [D, dw] = side(...S.RAMP_DOORS);
  wall(k.plain, D, 0, 0, dw, 0, 0, main + 0.5, TAN);
  hang(k, k.art.cell(380, 100, panes(8, 2)), D, dw / 2, 6.3, dw - 0.8, 2.4, 0.02);
  hang(k, k.art.cell(380, 110, panes(8, 1)), D, dw / 2, 1.6, dw - 0.8, 3, 0.02);
  hang(k, k.art.cell(240, 130, doors), D, dw / 2 - 1.4, 1.42, 4, 2.8, 0.06);
  box(k.plain, D, dw / 2 - 4.4, dw / 2 + 3.4, 3.3, 3.8, 0, 2.6, 0xd6cdbc);
  yield 'atlantic ramp side';
  // the low wing with the name again, and its other walls
  const [A, aw] = side(...S.RAMP_WING);
  wall(k.plain, A, 0, 0, aw, 0, 0, wing + 0.4, TAN);
  hang(k, k.art.cell(700, 90, panes(14, 1)), A, aw / 2, 1.7, aw - 2, 2, 0.02);
  name(k, A, aw / 2 + 4, 4.1, 11, 0.03);
  for (let i = 1; i < S.WING.length - 1; i++) {
    const [F, len] = side(S.WING[i], S.WING[i - 1]);
    wall(k.plain, F, 0, 0, len, 0, 0, wing + 0.4, i === 1 ? FOOT : TAN);
  }
  // (the side it shares with the offices next door)
  const [K, kw] = side(S.NAME_WALL[1], S.RAMP_WALL[0]);
  wall(k.plain, K, 0, 0, kw, 0, 0, main + 0.5, shade(TAN, 0.92));
  // (the two-storey house looks over it)
  const [J, jw] = side(S.MAIN[0], S.LOBBY[S.LOBBY.length - 1]);
  wall(k.plain, J, 0, 0, jw, 0, wing, main + 0.5, TAN);
  for (const [ring, y, c] of [[S.MAIN, main, 0xcfccc4], [S.WING, wing, 0xc8c5bd]] as const) {
    k.plain.flat(ring.map(loc), y, true, c);
    for (let i = 0; i < ring.length; i++) {
      const [F, len] = side(ring[i], ring[(i + 1) % ring.length]);
      wall(k.plain, F, 0, 0, len, 0, y, y + (ring === S.MAIN ? 0.5 : 0.4), shade(TAN, 0.9));
    }
  }
  for (const [x, z] of [[1096, 1640], [1101, 1645], [1108, 1628], [1118, 1624], [1112, 1636]]) {
    box(k.plain, W, x - 1.2, x + 1.2, main, main + 1.2, z - 0.9, z + 0.9, 0xc3c6c7, false);
    box(k.metal, W, x - 0.7, x + 0.7, main + 1.2, main + 1.3, z - 0.5, z + 0.5, 0x5c6166, false);
  }
  // solid all but the way through
  const notch = [[T.u1, 0], [T.u1, -T.deep], [T.u0, -T.deep], [T.u0, 0]].map(([u, v]) => N.g(u, v));
  const main2 = S.MAIN.map(loc);
  const at = S.MAIN.findIndex((p) => p === S.NAME_WALL[1] || (p[0] === S.NAME_WALL[1][0] && p[1] === S.NAME_WALL[1][1]));
  solidRing(b, [...main2.slice(0, at + 1), ...notch, ...main2.slice(at + 1)], 0, T.h);
  solidRing(b, main2, T.h, main + 0.5);
  solidRing(b, S.WING.map(loc), 0, wing + 0.4);
  yield 'atlantic roofs';
}

/** The canopy over the ramp: a skin over a net of steel, thick in its middle and thin at its edges, rising toward the airplanes. */
function* canopy(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [F] = side(...S.RAMP_DOORS);
  const [n, m] = [10, 6];
  const top = (i: number, j: number): P3 => {
    const [s, t] = [i / n, j / m];
    const deep = 5 + 13.5 * Math.sin(Math.PI * (0.1 + 0.72 * s));
    return F.p(-9 + 29 * s, 9.9 + 3.4 * s + 1.4 * t + 0.9 * Math.sin(Math.PI * s), 0.9 + deep * t);
  };
  const low = (i: number, j: number): P3 => {
    const [a, c] = [top(i, j), top(i + 1, j + 1)];
    const [s, t] = [(i + 0.5) / n, (j + 0.5) / m];
    return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.35 - 1.5 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t), (a[2] + c[2]) / 2];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, c, d, e] = [top(i, j), top(i + 1, j), top(i + 1, j + 1), top(i, j + 1)];
    k.plain.quad(e, d, c, a, 0xe8e6de);
    k.plain.quad(a, c, d, e, 0xb3a893);
    const q = low(i, j);
    for (const p of [a, c, d, e]) k.metal.bar(q, p, 0.055, 0x5d5a54);
    if (i < n - 1) k.metal.bar(q, low(i + 1, j), 0.075, 0x5d5a54);
    if (j < m - 1) k.metal.bar(q, low(i, j + 1), 0.075, 0x5d5a54);
  }
  for (let i = 0; i < n; i++) for (const j of [0, m]) k.metal.bar(top(i, j), top(i + 1, j), 0.14, STEEL);
  for (let j = 0; j < m; j++) for (const i of [0, n]) k.metal.bar(top(i, j), top(i, j + 1), 0.14, STEEL);
  yield 'atlantic canopy';
  for (const [i, [u, v]] of S.COLUMNS.entries()) {
    const [x, z] = F.g(u, v);
    const y = i ? 12.4 : 17.4;
    k.plain.post(x, z, 0.75, 0, 0.9, 0xb9b6ae, 16);
    k.metal.post(x, z, 0.42, 0.9, y, STEEL, 16);
    for (const h of [7.6, 8.1]) k.metal.post(x, z, 0.62, h, h + 0.22, STEEL, 16);
    k.metal.flat(Array.from({ length: 16 }, (_, a): P2 => [x + Math.cos((-a * Math.PI) / 8) * 0.42, z + Math.sin((-a * Math.PI) / 8) * 0.42]), y, true, STEEL);
    b.collider(x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0, y, true);
    for (const [p, q] of [[2, 1], [5, 5], [2, 4]]) k.metal.bar([x, 8.6, z], low(Math.min(n - 1, p + i * 4), q), 0.13, STEEL);
  }
  const [mx, mz] = F.g(...S.COLUMNS[0]);
  for (const [i, j] of [[n, m], [n, 2], [0, 3]]) k.metal.bar([mx, 17.2, mz], top(i, j), 0.07, STEEL);
  solid(b, F, -6, 19, 2, 16, 11, 14, false);
  for (const u of [-2, 4, 10, 15]) box(k.lamp, F, u - 0.3, u + 0.3, 8.62, 8.78, 0.05, 0.35, 0xfff1d2);
  b.light(0xffe2b0, 60, 34, ...F.p(5, 8, 8), 0);
  yield 'atlantic columns';
}

function* front(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const lay = collector();
  const flat = roof(S.ASPHALT.map(([x, z]): Pt => [x - O.x, z - O.z]), SITE_PAVING_Y);
  const uv = flat.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 8) / YARD_TILE_M, (uv.getY(i) * 8) / YARD_TILE_M);
  yield* paintGroundPictures(); // (a band at a time, if nobody has yet)
  const asphalt = b.res.material(lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: yardTexture(b.res), color: 0xa2a2a6, roughness: 1, ...SITE_PAVING }), { kind: 'asphalt', wear: 0.6 })));
  lay.put(flat, b.nightGlow(asphalt, 0, GROUND_NIGHT), false);
  lay.done(b);
  const [N, wide] = side(...S.NAME_WALL);
  const strip = [[-0.5, 0], [wide, 0], [wide, 2.6], [-0.5, 2.6]].map(([u, v]): P => { const [x, z] = N.g(u, v); return [x + O.x, z + O.z]; });
  plazaFloors(b, [strip, [[1101.5, 1613.6], [1108.6, 1606.1], [1114.9, 1604.4], [1122.6, 1604.6], [1129.8, 1606.8], [1132, 1603.4], [1123.4, 1601.2], [1113.6, 1601.2], [1106.6, 1602.9], [1099.6, 1611]]], { base: '#c9c4b8', joint: '#979287', along: [1, 0], slabs: 4, metres: 6 }, 0.012);
  yield 'atlantic ground';
  for (const [x0, x1, z, way] of S.ROWS) for (let i = 0, n = Math.floor((x1 - x0) / S.STALL.w); i <= n; i++) {
    const x = x0 + i * S.STALL.w;
    const [p, q] = [Math.min(z, z + way * S.STALL.d), Math.max(z, z + way * S.STALL.d)];
    sheetOf(k.plain, W, [x - 0.05, 0.004, q], [x + 0.05, 0.004, q], [x + 0.05, 0.004, p], [x - 0.05, 0.004, p], 0xe9e9e4);
  }
  const PAINT = [0x15171a, 0xe9eaec, 0x2c3138, 0x8b9096, 0x1d2a44, 0x5a1c20];
  const cars: LotCar[] = [];
  for (const [r, [x0, x1, z, way]] of S.ROWS.entries()) for (let i = 0; i < Math.floor((x1 - x0) / S.STALL.w); i++) {
    if (chance(i * 13 + r, z, 11) > 0.62) continue;
    cars.push({ x: x0 + (i + 0.5) * S.STALL.w - O.x, z: z + way * 2.7 - O.z, yaw: way > 0 ? Math.PI : 0, kind: chance(i, z + r, 12) < 0.4 ? 0 : 1, color: PAINT[Math.floor(chance(i, z, 13) * PAINT.length)] });
  }
  plantLotCars(b, cars);
  yield 'atlantic cars';
  // the gravel along Tropicana: pink, with boulders, brush and tall palms
  const plants: Plant[] = [];
  for (const [n, ring] of S.BEDS.entries()) {
    k.plain.flat(ring.map(loc), 0.07, true, 0xc49a7d);
    for (let i = 0; i < ring.length; i++) {
      const [F, len] = side(ring[(i + 1) % ring.length], ring[i]);
      box(k.plain, F, 0, len, 0, 0.14, -0.16, 0, 0xc6c2b8);
    }
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (let i = 0; i < 110; i++) {
      const [x, z, u] = [x0 + chance(i, n, 31) * (x1 - x0), z0 + chance(n, i, 32) * (z1 - z0), chance(i, n, 33)];
      const r = u < 0.2 ? 0.75 + u * 1.5 : 0.3 + u * 0.35;
      if (![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([p, q]) => inRing(x + p, z + q, ring as unknown as Pt[])) || S.PALMS.some((p) => Math.hypot(p[0] - x, p[1] - z) < r + 0.6) || S.LAMPS.some((p) => Math.hypot(p[0] - x, p[1] - z) < r + 0.4)) continue;
      if (plants.some((p) => Math.hypot(p.x - x, p.z - z) < (p.r + r) * 0.9)) continue;
      if (i % 11 === 0) boulder(k.plain, x - O.x, z - O.z, 0.5 + u * 0.7, i, 0xb5835f);
      else plants.push({ x, z, palm: false, r, seed: i * 3 + n });
    }
  }
  yield 'atlantic beds';
  yield* buildBeds(b, plants, [O.x, O.z]);
  yield* plant(b, S.PALMS.flatMap(([x, z, h]) => [DATE, x, z, h]), O);
  plantLotLamps(b, S.LAMPS.map(([x, z]) => ({ x: x - O.x, z: z - O.z, yaw: 0 })));
  // the white canopy over the drive
  const Q = S.PORTE;
  const ring = Q.ring.map(loc);
  k.plain.flat(ring, Q.y + 0.3, true, WHITE);
  k.plain.flat([...ring].reverse(), Q.y, false, 0xdcdad2);
  for (let i = 0; i < ring.length; i++) {
    const [F, len] = side(Q.ring[(i + 1) % ring.length], Q.ring[i]);
    box(k.plain, F, 0, len, Q.y, Q.y + 0.3, -0.05, 0.02, WHITE, false);
  }
  for (const [x, z] of Q.posts) {
    k.plain.post(x - O.x, z - O.z, 0.14, 0, Q.y, WHITE, 12);
    b.collider(x - O.x - 0.14, x - O.x + 0.14, z - O.z - 0.14, z - O.z + 0.14, 0, Q.y, true);
  }
  solidRing(b, ring, Q.y, Q.y + 0.3, false);
  yield 'atlantic drive';
  // a desk at each side of the house
  const [L, len] = side(S.LOBBY[2], S.LOBBY[1]);
  const [D, dw] = side(...S.RAMP_DOORS);
  for (const [F, u, v] of [[L, len / 2, 1.2], [D, dw / 2 - 1.4, 1.2]] as const) {
    const [x, z] = F.g(u, v);
    b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 2.2, label: 'Atlantic Aviation front desk', hint: 'popcorn, coffee and a very soft chair', catalog: 'atlantic-desk' });
  }
  for (const p of S.PEOPLE) b.crowd.tourists.push({ pts: p.pts.map(([x, z]): [number, number] => [x, z]), prop: p.prop, y: 0 });
  b.light(0xffe0ae, 30, 22, ...L.p(len / 2, 4, 3), 0);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, { id: ME.id, zone: ME.zone, origin: ME.origin, site: ME.site, seenFrom: 400, paving: null, estimate: { vertices: 45000, geometryMB: 3, canvasMB: 16 }, pieces: [house, canopy, front] });
}
