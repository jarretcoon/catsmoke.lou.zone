// The Tesla store on East Sahara Avenue, after photographs: a white parapet on stone pillars with the glass set back behind them, the name under a round-topped rise with a brown
// metal roof running back from it, a red plaque at the left end, the grey wing with its awnings behind on the right, one tall palm, cars along the front and the new Roadster.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { forecourt } from '../../districts/hallKit.ts';
import { Frame, arc, box, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2 } from '../../districts/heroFaces.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, shop } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { FAN, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { CURB, RED, doorway, handOver, nameOn, onShow, showroom } from './teslaKit.ts';
import { TESLA_EAST as P } from './teslaEastPlan.ts';
import { Works, plantRoom } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = P.origin;
const F = new Frame(0, 0, P.yaw);
const U = P.half;
/** The glass behind the pillars, on the front and on the right side. */
const [GV, GU] = [-P.porch, U - P.porch];
const SIDE_END = -P.wing.from;
const [EAST, WING_END] = [U - 0.8 + P.wing.out, -P.wing.deep];
const H = { porch: 3.75, top: 6.5, rise: 7.75, wing: 5.5 } as const;
const [WHITE, SHADE, EDGE, GREY, STONE] = [0xf1f1ef, 0xe2e3e4, 0x55585d, 0x9a9da2, 0x8f9195];
const PILLARS: readonly (readonly [u: number, v: number])[] = [...[-14.75, -8.9, -3.05, 3.05, 8.9, 14.75].map((u) => [u, -0.45] as const), [14.75, -5.2], [14.75, -9.9]];

const plaque: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ec2430' : '#c4161f', 0, 0, w, h);
  fill(g, '#ffffff', w * 0.22, h * 0.26, w * 0.56, h * 0.1);
  fill(g, '#ffffff', w * 0.44, h * 0.42, w * 0.12, h * 0.34);
};
const pane: Paint = (g, w, h, dark) => {
  showroom(2, null)(g, w, h, dark);
};

function* front(w: Works, stone: Faces): Generator<string> {
  const { plain, lit, k } = w;
  // the parapet on the front and round the right side, its foot a flat ceiling over the walk
  wall(lit, F, -U, 0, U, 0, H.porch, H.top, WHITE);
  wall(lit, F, U, 0, U, SIDE_END, H.porch, H.top, SHADE);
  wall(lit, F, -U, -P.deep, -U, 0, 0, H.top, SHADE);
  wall(lit, F, -U, 0, -U, GV, H.porch, H.top, SHADE);
  wall(plain, F, 0.2, -P.deep, -U, -P.deep, 0, H.top, SHADE);
  sheetOf(plain, F, [-U, H.porch, GV], [U, H.porch, GV], [U, H.porch, 0], [-U, H.porch, 0], 0xd7d6d2);
  sheetOf(plain, F, [GU, H.porch, SIDE_END], [U, H.porch, SIDE_END], [U, H.porch, GV], [GU, H.porch, GV], 0xd7d6d2);
  for (const u of [-11.6, -5.8, 0, 5.8, 11.6]) box(k.lamp, F, u - 0.12, u + 0.12, H.porch - 0.03, H.porch, -1.75, -1.5, 0xfff0d2);
  for (const v of [-5.2, -10]) box(k.lamp, F, 13.2, 13.44, H.porch - 0.03, H.porch, v - 0.12, v + 0.12, 0xfff0d2);
  for (const [u0, u1] of [[-U - 0.08, -3.3], [3.3, U + 0.08]] as const) box(plain, F, u0, u1, H.top, H.top + 0.16, -0.35, 0.08, EDGE, false);
  box(plain, F, U - 0.35, U + 0.08, H.top, H.top + 0.16, SIDE_END, -0.35, EDGE, false);
  box(plain, F, -U - 0.08, -U + 0.35, H.top, H.top + 0.16, -P.deep, -0.35, EDGE, false);
  sheetOf(plain, F, [-U, 6.05, 0], [U, 6.05, 0], [U, 6.05, -P.deep], [-U, 6.05, -P.deep], 0xbcbab4);
  yield 'tesla east parapet';

  // the round-topped rise over the middle bay, its rim, and the brown roof that runs back from it
  const rim: P2[] = arc(0, H.top, 3.3, H.rise - H.top, Math.PI, 0, 14);
  plate(lit, F, [[-3.3, H.porch], [3.3, H.porch], ...[...rim].reverse()], 0.09, WHITE, 0.09, WHITE, false);
  for (const [i, [u, y]] of rim.entries()) {
    const q = rim[i + 1];
    if (!q) break;
    sheetOf(plain, F, [u, y + 0.16, 0.2], [q[0], q[1] + 0.16, 0.2], [q[0], q[1] + 0.16, -15], [u, y + 0.16, -15], i % 2 ? 0x6b4a3c : 0x634437);
    sheetOf(plain, F, [u, y - 0.06, 0.2], [q[0], q[1] - 0.06, 0.2], [q[0], q[1] + 0.16, 0.2], [u, y + 0.16, 0.2], EDGE);
  }
  plate(plain, F.turn(0, -15, 2), [[-3.3, 6.05], [3.3, 6.05], ...[...rim].reverse()], 0, SHADE, 0, SHADE, false);
  nameOn(plain, F, 0, 5.15, 0.68, 0.09, 0.14, 0x4b4e54);
  hangCell(k.art, k.art.cell(100, 120, plaque), F, -13.6, 5.05, 1, 1.25, 0.16);
  box(plain, F, -14.1, -13.1, 5.05, 6.3, 0, 0.15, RED);
  yield 'tesla east rise';

  // stone pillars: a foot, the shaft in courses, a flat dark cap, a lamp
  for (const [u, v] of PILLARS) {
    box(stone, F, u - 0.52, u + 0.52, 0, 0.75, v - 0.52, v + 0.52, STONE, false);
    box(stone, F, u - 0.4, u + 0.4, 0.75, 3.9, v - 0.4, v + 0.4, 0xa3a5a8, false);
    box(plain, F, u - 0.5, u + 0.5, 3.9, 4.02, v - 0.5, v + 0.5, EDGE);
    box(plain, F, u - 0.58, u + 0.58, 4.02, 4.16, v - 0.58, v + 0.58, EDGE);
    if (v > -1) {
      box(plain, F, u - 0.1, u + 0.1, 2.85, 3.25, v + 0.4, v + 0.55, 0x2b2d31);
      box(k.lamp, F, u - 0.07, u + 0.07, 2.8, 2.85, v + 0.42, v + 0.53, 0xffe2b0);
    }
  }
  yield 'tesla east pillars';

  // the glass behind them on a low stone wall, cars standing inside; the doors in the middle bay
  const glass = (G: Frame, u: number, wide: number, at: string | null, foot = 0.5): void => {
    box(stone, G, u - wide / 2, u + wide / 2, 0, foot, 0, 0.18, STONE, false);
    hangCell(k.art, k.art.cell(Math.round(wide * 62), 210, showroom(Math.max(2, Math.round(wide / 1.5)), at)), G, u, foot, wide, H.porch - foot, 0.03);
  };
  const L = F.at(0, GV), R = F.turn(GU, 0, 1);
  wall(plain, L, -U, 0, GU, 0, 0, H.porch, GREY);
  wall(plain, F, GU, GV, GU, SIDE_END, 0, H.porch, GREY);
  for (const [u, at] of [[-11.9, '#c9cdd2'], [-5.95, '#a3131c'], [8.4, '#dfe3e7']] as const) glass(L, u, 5.1, at);
  hangCell(k.art, k.art.cell(400, 240, doorway(4, (P.door + 3) / 6)), L, 0, 0, 5.8, H.porch, 0.03);
  // (seen from the right, the wall's own numbers run from the back to the front)
  for (const [v, at] of [[-6.3, '#2c4c86'], [-11, null]] as const) {
    const [x, z] = F.g(GU, v);
    glass(new Frame(x, z, R.yaw), 0, 3.9, at);
  }
  yield 'tesla east glass';
}

function* wing(w: Works): Generator<string> {
  const { plain, lit, k } = w;
  const at = U - 0.8;
  wall(lit, F, at, SIDE_END, EAST, SIDE_END, 0, H.wing, GREY);
  wall(lit, F, EAST, SIDE_END, EAST, WING_END, 0, H.wing, 0x8d9095);
  wall(plain, F, EAST, WING_END, 0, WING_END, 0, H.wing, 0x8d9095);
  wall(plain, F, U, SIDE_END, U, WING_END, H.wing - 0.5, H.top, SHADE);
  sheetOf(plain, F, [U, H.wing - 0.4, SIDE_END], [EAST, H.wing - 0.4, SIDE_END], [EAST, H.wing - 0.4, WING_END], [U, H.wing - 0.4, WING_END], 0xb1afa9);
  for (const [u0, u1, v0, v1] of [[at, EAST + 0.08, SIDE_END - 0.3, SIDE_END + 0.08], [EAST - 0.3, EAST + 0.08, WING_END, SIDE_END - 0.3]] as const) box(plain, F, u0, u1, H.wing, H.wing + 0.14, v0, v1, EDGE, false);
  const window = k.art.cell(170, 130, pane);
  const A = F.at(0, SIDE_END), B = F.turn(EAST, 0, 1);
  hangCell(k.art, window, A, at + 1.95, 0.9, 2.1, 1.75, 0.03);
  hangCell(k.art, window, A, at + 4.75, 0.9, 2.1, 1.75, 0.03);
  const awning = (G: Frame, u: number, wide: number): void => {
    box(plain, G, u - wide / 2, u + wide / 2, 2.85, 2.97, 0, 1.05, EDGE);
    for (const s of [-wide / 2 + 0.2, wide / 2 - 0.25]) box(plain, G, u + s, u + s + 0.05, 2.97, 3.5, 0, 0.5, EDGE, false);
  };
  awning(A, at + 3.35, 5.2);
  for (const v of [-17.5, -21.5, -27]) {
    const [x, z] = F.g(EAST, v);
    const G = new Frame(x, z, B.yaw);
    hangCell(k.art, window, G, 0, 0.9, 2.1, 1.75, 0.03);
    awning(G, 0, 2.5);
  }
  const roof: P2[] = ([[-12, -31], [12, -31], [12, -18], [-12, -18]] as const).map(([u, v]) => F.g(u, v));
  plantRoom(plain, roof, 6.05, 6, 23, () => true, P.yaw);
  yield 'tesla east wing';
}

/** The flat roof over the service lane on the left side, on four posts and the wall. */
function service(w: Works): void {
  const { b, plain, k } = w;
  const C = new Frame(6179.6 - O.x, -3352.2 - O.z, 0.044);
  box(plain, C, -9.2, 8.9, 3.2, 3.6, -4.5, 4.5, EDGE);
  box(plain, C, -9.25, 8.9, 3.3, 3.42, -4.56, 4.56, 0xd9dadb, false);
  solid(b, C, -9.2, 8.9, -4.5, 4.5, 3.2, 3.6, false);
  for (const u of [-8.8, -0.6]) for (const v of [-4.1, 4.1]) {
    const [x, z] = C.g(u, v);
    plain.post(x, z, 0.12, 0, 3.2, 0x8c9095, 10);
    b.collider(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 0, 3.2, true);
  }
  for (const u of [-6, 0, 6]) box(k.lamp, C, u - 0.6, u + 0.6, 3.16, 3.2, -0.08, 0.08, 0xfff4e0);
}

function* yard(w: Works, blocked: Blocked): Generator<string> {
  const { b, plain } = w;
  service(w);
  const walk = new Faces();
  sheetOf(walk, F, [-U, CURB, 1.4], [U + 1.2, CURB, 1.4], [U + 1.2, CURB, SIDE_END], [-U, CURB, SIDE_END], 0xffffff);
  for (const [u0, u1, v0, v1] of [[-U, U + 1.35, 1.4, 1.55], [-U - 0.15, -U, GV, 1.55], [U + 1.2, U + 1.35, SIDE_END, 1.4]] as const) box(plain, F, u0, u1, 0, CURB, v0, v1, 0xb9b7b1, false);
  walk.mesh(b, forecourt(b, '#c59a6c', '#a87f55'), false);
  // the rail beside the ramp to the side door
  for (const v of [-6.4, -8, -9.6, -11.2]) plain.post(...F.g(U - 0.9, v), 0.03, 0, 1, 0x6a6d72, 6);
  for (const y of [0.55, 1]) box(plain, F, U - 0.93, U - 0.87, y - 0.03, y, -11.2, -6.4, 0x6a6d72);
  solid(b, F, U - 0.98, U - 0.82, -11.2, -6.4, 0, 1);
  const green: number[] = [];
  for (const [kind, u, v, size] of [[FAN, EAST + 2.6, SIDE_END - 1.5, 9.5], [SHRUB, EAST + 1.2, SIDE_END - 5.5, 0.5], [SHRUB, EAST + 1.2, SIDE_END - 10, 0.5], [SHRUB, -U - 1.1, -6, 0.5], [SHRUB, -U - 1.1, -12, 0.5]] as const) {
    const [x, z] = F.g(u, v);
    green.push(kind, x + O.x, z + O.z, size);
  }
  yield* onShow(b, plain, F, O, [-13.6, -10.7, -7.8, -4.9, 13.4].map((u) => [u, 5] as const), [8.2, 4.9, 0.5], blocked);
  yield* plant(b, green, O, blocked);
  yield 'tesla east yard';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* front(w, w.k.stone);
  yield* wing(w);
  yield* yard(w, blocked);
  yield* w.lay({ up: { glow: 0xf6f2ff, night: 0.4, y: 0, reach: 7 }, night: 0.22 });
  for (const [u, v] of PILLARS) solid(b, F, u - 0.5, u + 0.5, v - 0.5, v + 0.5, 0, H.porch);
  solid(b, F, -U, GU, -P.deep, GV + 0.02, 0, H.porch);
  solid(b, F, GU - 1, EAST, WING_END, SIDE_END + 0.02, 0, H.wing - 0.4);
  // the parapet and its roof: over his head on the walk, under his feet up there
  solid(b, F, -U, U, -P.deep, 0, H.porch, 6.05, false);
  const [x, z] = F.g(0, -P.deep / 2);
  b.building(x, z, U * 2, P.deep, '#e2e3e4', 'Tesla');
  const [dx, dz] = F.g(P.door, GV + 1);
  shop(b, O, dx + O.x, dz + O.z, 'Tesla', 'the new Roadster: buy one, or pay by the month', 'dealer');
  handOver(b, F, O, 1.6, 5.2);
  yield 'tesla east solids';
  yield* w.k.finish();
}

const SITE = { x0: 6169, x1: 6242, z0: -3370, z1: -3308 } as const;
export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.4);
  return { id: 'valley-tesla-east', zone: 'Tesla', origin: O, site: SITE, seenFrom: 500, paving: null, estimate: { vertices: 26000, geometryMB: 2, canvasMB: 6 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
