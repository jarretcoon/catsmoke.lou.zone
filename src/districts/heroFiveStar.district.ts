// 5 Star Helicopter Tours (`?district=heroFiveStar`), after photographs: a gray hangar with ribbed piers, long roll-up windows, a balcony over the glass doors and its
// name in silver and yellow, looking out over the pads. Where: fiveStarPlan.ts. The helicopters on the pads are the airport's (airport.district.ts).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import './heroFiveStarMenu.ts';
import { SANS_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, solid, solidRing, wall } from './heroChapelKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import * as S from './fiveStarPlan.ts';

const ME = S.FIVE_STAR;
const O = ME.origin;
const GRAY = 0x77787a;
const DARK = 0x5a5c5f;
const PALE = 0xd8d9d7;
const RIB = 0x6d7073;
const RED = 0xc8402c;

/** A picture on a front, its middle at (u, y). */
const hang = (k: Kit, c: Cell, F: Frame, u: number, y: number, w: number, h: number, v: number): void => hangCell(k.art, c, F, u, y - h / 2, w, h, v);

/** A roll-up door of glass: panes in rows, the hangar lit behind them after dark. */
const rollUp = (cols: number, rows: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w, h);
  for (const [t, c] of (dark ? [[0, '#ffdca0'], [0.6, '#e2a65c'], [1, '#a8713a']] : [[0, '#7d929f'], [0.45, '#3d4a53'], [1, '#262d32']]) as [number, string][]) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d9dbd9';
  for (let i = 0; i <= cols; i++) g.fillRect((w * i) / cols - 2, 0, 4, h);
  for (let i = 0; i <= rows; i++) g.fillRect(0, (h * i) / rows - 3, w, 6);
};
/** Sliding glass doors with a sticker of the hours. */
const sliding: Paint = (g, w, h, dark) => {
  rollUp(4, 1)(g, w, h, dark);
  fill(g, '#ece9e0', w * 0.56, h * 0.42, w * 0.09, h * 0.16);
  fill(g, '#c8402c', w * 0.56, h * 0.42, w * 0.09, h * 0.035);
};

function* house(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = new Frame(S.FRONT.x - O.x, S.FRONT.z - O.z, S.FRONT.yaw);
  const { WIDE: W, DEEP: D, HIGH: H } = S;
  // the walls (the front has the balcony cut into it), the roof and its edge
  const deck: readonly [number, number, number] = [6.1, 8.5, 2.1];
  const [l0, l1] = S.LOBBY;
  for (const [u0, u1, y0, y1] of [[0, l0, 0, H], [l1, W, 0, H], [l0, l1, 0, deck[0]], [l0, l1, deck[1], H]]) wall(k.plain, F, u0, 0, u1, 0, y0, y1, GRAY);
  wall(k.plain, F, W, 0, W, -D, 0, H, GRAY);
  wall(k.plain, F, W, -D, 0, -D, 0, H, GRAY);
  wall(k.plain, F, 0, -D, 0, 0, 0, H, GRAY);
  k.plain.flat([F.g(0, 0), F.g(W, 0), F.g(W, -D), F.g(0, -D)], H - 0.5, true, 0xcfcfca);
  k.plain.flat([F.g(0, -D), F.g(W, -D), F.g(W, 0), F.g(0, 0)].reverse(), H - 0.5, true, 0xcfcfca);
  for (const [u0, u1, v0, v1] of [[0, W, -0.3, 0], [0, W, -D, -D + 0.3], [0, 0.3, -D, 0], [W - 0.3, W, -D, 0]]) box(k.plain, F, u0, u1, H - 0.5, H + 0.02, v0, v1, DARK, false);
  for (const [u, v] of [[8, -8], [17, -15], [28, -9]]) box(k.plain, F, u - 1.1, u + 1.1, H - 0.5, H + 0.6, v - 0.8, v + 0.8, 0xbfc2c3, false);
  solidRing(b, S.RING.map(([x, z]) => [x - O.x, z - O.z] as const), 0, H);
  for (const [i, F2, wide] of [[0, F.turn(W, 0, 1), D], [1, F.turn(W, -D, 2), W], [2, F.turn(0, -D, 3), D]] as const) for (let u = 5.8; u < wide - 1; u += 5.8) box(k.plain, F2, u - 0.03, u + 0.03, 0, H - 0.5, 0, 0.012, shade(GRAY, 0.82 + i * 0.01), false);
  // the concrete it stands on, wide before the doors
  plazaFloors(b, [[[-4, 11], [W + 9, 11], [W + 9, -D - 4], [-4, -D - 4]].map(([u, v]): readonly [number, number] => { const [x, z] = F.g(u, v); return [x + O.x, z + O.z]; })], { base: '#b6b4ad', joint: '#807e78', along: [Math.cos(F.yaw), -Math.sin(F.yaw)], slabs: 3, metres: 15 }, -0.004);
  yield 'five star walls';
  // the front: the pale band the name is on, the piers, the big doors
  box(k.plain, F, S.DOORS[0] - 0.5, 36, 9.1, H + 0.02, 0, 0.22, PALE);
  for (const [u0, u1] of S.PIERS) {
    box(k.metal, F, u0, u1, 0, 9.1, 0, 0.3, RIB);
    for (let y = 0.2; y < 9; y += 0.24) box(k.metal, F, u0, u1, y, y + 0.09, 0.3, 0.36, shade(RIB, 1.22), false);
    solid(b, F, u0, u1, 0, 0.36, 0, 9.1);
  }
  const [d0, d1] = S.DOORS;
  for (const s of [0, 1]) box(k.plain, F, d0 + (s * (d1 - d0)) / 2 + 0.05, d0 + ((s + 1) * (d1 - d0)) / 2 - 0.05, 0.05, 8.9, 0.02, 0.14 + s * 0.08, 0xc6c8c8);
  for (let u = d0 + 1.07; u < d1; u += 1.07) box(k.plain, F, u - 0.02, u + 0.02, 0.05, 8.9, 0.22, 0.235, 0xa9acad, false);
  box(k.metal, F, d0 - 0.3, d1 + 0.1, 8.85, 9.1, 0, 0.4, DARK);
  raised(k, F, words('5 STAR', SANS_FONT, 7.4, 1.75), 10, 10.9, 0.22, 0.14, 0xe4e7ea, 0x2c2f33);
  raised(k, F, words('HELICOPTERS', SANS_FONT, 13, 1.3), 21.6, 10.8, 0.22, 0.12, 0xffd21e, 0x9c7d12);
  yield 'five star front';
  const pane = k.art.cell(260, 150, rollUp(6, 4));
  const [a0, a1] = S.BAY;
  box(k.plain, F, a0, a1, 7.1, 9.1, 0, 0.1, PALE, false);
  box(k.plain, F, a0, a1, 3, 4.2, 0, 0.1, PALE, false);
  hang(k, pane, F, (a0 + a1) / 2, 5.65, a1 - a0 - 0.2, 2.9, 0.06);
  hang(k, pane, F, (a0 + a1) / 2, 1.52, a1 - a0 - 0.2, 2.96, 0.06);
  // the way in for the crews, its window above, its red blade
  const [w0, w1] = S.WAY_IN;
  const mid = (w0 + w1) / 2;
  box(k.plain, F, w0, w1, 3.6, 9.1, 0, 0.1, PALE, false);
  hang(k, k.art.cell(120, 150, rollUp(2, 4)), F, mid, 6.1, 1.9, 2.6, 0.13);
  hang(k, k.art.cell(140, 130, sliding), F, mid, 1.3, 2.7, 2.56, 0.05);
  box(k.plain, F, w0 - 0.2, w1 + 0.2, 3, 3.16, 0, 1.5, RED);
  // the lobby's doors, and the balcony over them
  const c = (l0 + l1) / 2;
  hang(k, k.art.cell(280, 130, sliding), F, c, 1.45, l1 - l0 - 0.6, 2.86, 0.05);
  hang(k, k.art.cell(280, 60, rollUp(7, 1)), F, c, 3.5, l1 - l0 - 0.6, 1.1, 0.05);
  box(k.plain, F, l0, l1, 4.5, deck[0], 0, 0.12, PALE, false);
  k.plain.quad(F.p(l0, deck[0], 0), F.p(l1, deck[0], 0), F.p(l1, deck[0], -deck[2]), F.p(l0, deck[0], -deck[2]), 0xb9bab6);
  k.plain.quad(F.p(l0, deck[1], -deck[2]), F.p(l1, deck[1], -deck[2]), F.p(l1, deck[1], 0), F.p(l0, deck[1], 0), 0xd8b98a);
  wall(k.plain, F, l0, 0, l0, -deck[2], deck[0], deck[1], 0xc7884a);
  wall(k.plain, F, l1, -deck[2], l1, 0, deck[0], deck[1], 0xc7884a);
  wall(k.plain, F, l0, -deck[2], l1, -deck[2], deck[0], deck[1], 0xc7884a);
  hang(k, k.art.cell(260, 110, rollUp(6, 3)), F, c + 0.8, 7.25, 5, 2.1, -deck[2] + 0.05);
  for (const y of [0.35, 0.65, 0.95]) k.metal.bar(F.p(l0, deck[0] + y, 0.04), F.p(l1, deck[0] + y, 0.04), 0.045, 0x2c2f33);
  for (let u = l0 + 0.05; u < l1; u += 1.47) k.metal.bar(F.p(u, deck[0], 0.04), F.p(u, deck[0] + 0.95, 0.04), 0.05, 0x2c2f33);
  box(k.lamp, F, c - 2, c + 2, deck[1] - 0.06, deck[1] - 0.01, -1.4, -1.1, 0xffe0a4);
  // floods along the top, and one box of light at the left end
  for (const u of [5.2, 13, 20.5, 27.8, 35.6]) {
    k.metal.bar(F.p(u, H - 0.2, 0.1), F.p(u, H + 0.1, 0.9), 0.07, DARK);
    box(k.lamp, F, u - 0.28, u + 0.28, H - 0.12, H + 0.1, 0.85, 1.05, 0xfff3d6);
  }
  box(k.lamp, F, 1.6, 2.9, 5.2, 5.8, 0, 0.12, 0xf4f6ff);
  yield 'five star bays';
}

function* side(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = new Frame(S.FRONT.x - O.x, S.FRONT.z - O.z, S.FRONT.yaw);
  // the low house on the north side: two gray boxes, their windows to the pads and to the north
  const N = F.turn(S.WIDE, 0, 1);
  const { u0, u1, out, h } = S.LOW;
  const step = u0 + 5.6;
  box(k.plain, N, u0, step, 0, h, 0, out, 0x9a9c9d);
  box(k.plain, N, step, u1, 0, h - 0.7, 0, out - 0.9, 0x86888a);
  solid(b, N, u0, step, 0, out, 0, h);
  solid(b, N, step, u1, 0, out - 0.9, 0, h - 0.7);
  const E = F.at(S.WIDE, -u0);
  hang(k, k.art.cell(200, 150, rollUp(4, 4)), E, out / 2 + 0.4, 1.9, 3.7, 3.4, 0.02);
  hang(k, k.art.cell(200, 150, rollUp(4, 4)), N, u0 + 2.8, 1.9, 3.6, 3.4, out + 0.02);
  for (const u of [step + 2, step + 5.6]) hang(k, k.art.cell(120, 120, rollUp(3, 3)), N, u, 1.9, 2.4, 2, out - 0.88);
  // yellow posts before the doors
  for (const u of [21.9, 26.2, 35.2]) {
    k.plain.post(...F.g(u, 1.7), 0.09, 0, 1, 0xe6b422, 10);
    solid(b, F, u - 0.09, u + 0.09, 1.61, 1.79, 0, 1);
  }
  // the wind sock on the roof
  const pole = F.g(33, -3);
  k.metal.bar([pole[0], S.HIGH - 0.5, pole[1]], [pole[0], S.HIGH + 3.2, pole[1]], 0.07, 0xd8dade);
  for (let i = 0; i < 4; i++) {
    const [r, q] = [0.3 - i * 0.045, 0.3 - (i + 1) * 0.045];
    const at = (n: number, d: number, a: number): readonly [number, number, number] => [pole[0] + 0.1 + n * 0.5, S.HIGH + 3 - n * 0.12 + Math.sin(a) * d, pole[1] + Math.cos(a) * d];
    for (let j = 0; j < 8; j++) {
      const [a, c] = [(j * Math.PI) / 4, ((j + 1) * Math.PI) / 4];
      k.plain.quad(at(i, r, a), at(i, r, c), at(i + 1, q, c), at(i + 1, q, a), i % 2 ? 0xf3efe6 : 0xe8622a);
      k.plain.quad(at(i, r, c), at(i, r, a), at(i + 1, q, a), at(i + 1, q, c), i % 2 ? 0xd9d5cc : 0xb74a1e);
    }
  }
  const [sx, sz] = F.g((S.LOBBY[0] + S.LOBBY[1]) / 2, 1.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(sx, 0, sz), radius: 2.4, label: '5 Star Helicopter Tours front desk', hint: 'a headset, a water, a photo of himself', catalog: 'five-star-desk' });
  for (const [prop, pts] of [['none', [[24, 3.4], [30.6, 3], [30.4, 6]]], ['camera', [[17, 5], [28, 5.4]]], ['bag', [[33, 4.4], [38.5, 5.4]]]] as const) {
    b.crowd.tourists.push({ pts: pts.map(([u, v]): [number, number] => { const [x, z] = F.g(u, v); return [x + O.x, z + O.z]; }), prop, y: 0 });
  }
  b.light(0xffdca8, 26, 20, ...F.p(30.6, 4, 3), 0);
  yield 'five star side';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, { id: ME.id, zone: ME.zone, origin: ME.origin, site: ME.site, seenFrom: 400, paving: null, estimate: { vertices: 12000, geometryMB: 1, canvasMB: 12 }, pieces: [house, side] });
}
