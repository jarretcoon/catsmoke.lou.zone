// Graceland Wedding Chapel, 619 S Las Vegas Boulevard, after photographs: the steep white clapboard house with the blue bargeboards and the porch, the
// river-stone tower with its clock and its white steeple, the low blue-roofed wing with the stained glass, the gazebo, and the pale blue board on its pole.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { Garden, LANTANA } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, arc, box, fence, hangCell, house, lowWall, plate, sheetOf, solid, spire, urn, wall } from './heroChapelKit.ts';
import * as A from './heroChapelArt.ts';
import * as C from './heroChapelsPlan.ts';
import { std } from './heroParisKit.ts';
import { HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';
import { standers } from './standers.ts';

const ME = C.CHAPELS.graceland;
const WHITE = 0xf4f3ee;
const BLUE = 0x1c62ab;
const SLATE = 0x7f90a3;
const STONE = 0xe6dfd2;

export function* graceland(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'river');
  const F = Frame.of(C.GRACE, ME.origin);
  const [H, P, T, W] = [C.GRACE_HOUSE, C.GRACE_PORCH, C.GRACE_TOWER, C.GRACE_WING];

  // ---- the steep house and its porch
  house(k, F.at(H.u, H.v), { w: H.w, d: H.d, eaves: H.eaves, rise: H.rise, wall: k.boards, c: WHITE, roof: SLATE, trim: BLUE });
  solid(b, F, H.u - H.w / 2, H.u + H.w / 2, H.v - H.d, H.v, 0, H.eaves + 1.4);
  const porch = P.v - H.v;
  house(k, F.at(P.u, P.v), { w: P.w, d: porch, eaves: P.eaves, rise: P.rise, over: 0.3, overFront: 0.3, overBack: 0, wall: k.boards, c: WHITE, roof: SLATE, trim: BLUE, sides: false, back: false, gableOnly: true });
  const post = P.w / 2 - 0.2;
  for (const s of [-1, 1]) {
    const u = P.u + s * post;
    box(k.plain, F, u - 0.13, u + 0.13, 0, 0.18, P.v - 0.23, P.v + 0.03, WHITE, false);
    k.plain.post(...F.g(u, P.v - 0.1), 0.095, 0.18, P.eaves - 0.3, WHITE, 10, 0.085);
    box(k.plain, F, u - 0.13, u + 0.13, P.eaves - 0.3, P.eaves - 0.14, P.v - 0.23, P.v + 0.03, WHITE);
    box(k.plain, F, u - 0.07, u + 0.07, P.eaves - 0.14, P.eaves, H.v, P.v, WHITE);
    solid(b, F, u - 0.13, u + 0.13, P.v - 0.23, P.v + 0.03, 0, P.eaves);
    fence(b, k.plain, [F.g(u, P.v - 0.2), F.g(u, H.v)], { h: 0.92, gap: 0.12, bar: 0.034, c: WHITE, span: 1.6 });
  }
  box(k.plain, F, P.u - post, P.u + post, P.eaves - 0.14, P.eaves + 0.02, P.v - 0.17, P.v, WHITE);
  hangCell(k.art, k.art.cell(190, 380, A.panelDoor), F, P.u, 0, 1.36, 2.62, H.v + 0.03);
  // lamps: over the door and on the wall
  box(k.lamp, F, P.u - 0.14, P.u + 0.14, P.eaves - 0.2, P.eaves - 0.06, H.v + 0.6, H.v + 0.88, 0xffe2a8);
  for (const u of [H.u - 1.95, H.u + 1.95]) {
    box(k.plain, F, u - 0.07, u + 0.07, 2.1, 2.46, H.v, H.v + 0.16, 0x2a2d31);
    box(k.lamp, F, u - 0.05, u + 0.05, 2.14, 2.4, H.v + 0.08, H.v + 0.19, 0xffdc98);
  }
  // the vent in the gable
  hangCell(k.art, k.art.cell(80, 80, A.louvres), F, H.u + 0.05, H.eaves + 1.72, 0.44, 0.44, H.v + 0.02);
  yield 'graceland house';

  // ---- the tower of river stone, the clock, the steeple
  const t = T.half;
  box(k.stone, F, T.u - t, T.u + t, 0, T.top, T.v - t, T.v + t, STONE, false);
  solid(b, F, T.u - t, T.u + t, T.v - t, T.v + t, 0, T.top + 1);
  box(k.plain, F, T.u - t - 0.09, T.u + t + 0.09, T.top, T.top + 0.17, T.v - t - 0.09, T.v + t + 0.09, 0xe9e2d3);
  const c = t - 0.1;
  box(k.stone, F, T.u - c, T.u + c, T.top + 0.17, T.top + 1.6, T.v - c, T.v + c, STONE, false);
  box(k.plain, F, T.u - t, T.u + t, T.top + 1.6, T.top + 1.76, T.v - t, T.v + t, 0xe9e2d3);
  spire(k.plain, F, T.u, T.v, c - 0.08, T.top + 1.76, T.top + 5.4, 0xfbfaf6);
  const [dial, slats] = [k.art.cell(150, 150, A.clock), k.art.cell(90, 140, A.louvres)];
  hangCell(k.art, dial, F, T.u, T.top + 0.32, 1.1, 1.1, T.v + c + 0.03);
  hangCell(k.art, dial, F.turn(T.u - c, T.v, 3), 0, T.top + 0.32, 1.1, 1.1, 0.03);
  hangCell(k.art, slats, F.turn(T.u + c, T.v, 1), 0, T.top + 0.4, 0.6, 0.95, 0.03);

  // ---- the low wing: boards, stained glass, a bright blue roof of standing seams
  const u0 = H.u + H.w / 2;
  wall(k.boards, F, u0, W.v, W.u1, W.v, 0, W.eaves, WHITE);
  const side = F.turn(W.u1, W.v, 1);
  const deep = W.v - W.back;
  side.p(0, 0, 0);
  k.boards.fan([side.p(0, 0, 0), side.p(deep, 0, 0), side.p(deep, W.top - 0.1, 0), side.p(3.9, W.top - 0.1, 0), side.p(0, W.eaves, 0)], [[0, 0], [deep, 0], [deep, W.top - 0.1], [3.9, W.top - 0.1], [0, W.eaves]], WHITE);
  wall(k.boards, F, W.u1, W.back, u0, W.back, 0, W.top - 0.1, WHITE);
  solid(b, F, u0, W.u1, W.back, W.v, 0, W.top - 0.6);
  const [low, over, ridge] = [W.eaves - 0.14, W.v + 0.62, W.v - 3.9];
  const roofBlue = 0x1a4fae;
  sheetOf(k.plain, F, [u0, low + 0.12, over], [W.u1 + 0.25, low + 0.12, over], [W.u1 + 0.25, W.top, ridge], [u0, W.top, ridge], roofBlue);
  sheetOf(k.plain, F, [u0, low, W.v], [W.u1 + 0.25, low, W.v], [W.u1 + 0.25, low, over], [u0, low, over], 0xe9ecef);
  wall(k.plain, F, u0, over, W.u1 + 0.25, over, low, low + 0.14, BLUE);
  sheetOf(k.plain, F, [u0, W.top, ridge], [W.u1 + 0.25, W.top, ridge], [W.u1 + 0.25, W.top, W.back - 0.1], [u0, W.top, W.back - 0.1], 0xc9ccce);
  wall(k.plain, F, W.u1 + 0.25, over, W.u1 + 0.25, W.back - 0.1, W.top - 0.14, W.top, BLUE);
  for (let u = u0 + 1.8; u < W.u1 + 0.2; u += 0.52) k.plain.bar(F.p(u, low + 0.14, over), F.p(u, W.top + 0.02, ridge), 0.045, 0x1645a0);
  const [iris, light] = [k.art.cell(190, 300, A.stained(true)), k.art.cell(80, 190, A.stained(false))];
  for (const u of [0.42, 1.02]) hangCell(k.art, light, F, u, 0.95, 0.42, 1.02, W.v + 0.025);
  hangCell(k.art, iris, F, 3.3, 0.72, 1.12, 1.72, W.v + 0.025);
  hangCell(k.art, light, F, 4.5, 0.95, 0.42, 1.02, W.v + 0.025);
  yield 'graceland wing';

  // ---- the board on its pole, square to the street
  const [B, high, wide] = [C.GRACE_POLE, 2.6, 4.5];
  const foot = F.g(B.u, B.v);
  k.plain.post(...foot, B.r, 0, 7.9, BLUE, 14);
  k.plain.post(...foot, B.r + 0.05, 0, 0.5, 0x174f8c, 14);
  b.collider(foot[0] - B.r, foot[0] + B.r, foot[1] - B.r, foot[1] + B.r, 0, 8, true);
  const ring = A.GRACE_BOARD.map(([x, y]) => [(x - 0.5) * wide, 7.7 + (1 - y) * high] as const).reverse();
  const [face, plate619, card] = [k.art.cell(720, 416, A.graceBoard), k.art.cell(190, 100, A.plate619), k.art.cell(190, 420, A.graceCard)];
  const [letters, edge] = [letterFace(b, { color: 0xf2ead8, glow: 0xffc468, night: 1.35, day: 0.1, bulbs: 0.125 }), std(b, { color: 0x27406e, roughness: 0.5 })];
  for (const q of [1, 3]) {
    const S = F.turn(B.u, B.v, q);
    if (q === 1) plate(k.plain, S, ring, 0.24, 0x1b4d92, 0.48, 0x174f9c);
    hangCell(k.art, face, S, 0, 7.7, wide, high, 0.255);
    for (const [text, y, w] of [['WEDDING', 9.34, 3.55], ['CHAPEL', 8.62, 3.0]] as const) {
      const [x, , z] = S.p(0, y, 0.26);
      hang(b, placed(solidWords(text, '900 #px "Arial Black", Arial, sans-serif', w, 0.62, 0.11, 0.05), x, y, z, S.yaw), letters, edge);
    }
    box(k.plain, S, -0.6, 0.6, 5.3, 5.94, 0.2, 0.24, 0xe6f0f7);
    hangCell(k.art, plate619, S, 0, 5.3, 1.2, 0.64, 0.25);
    // the card at its foot
    const K = F.turn(B.u + 1.25, B.v + 1.25, q);
    if (q === 1) {
      box(k.plain, K, -0.47, 0.47, 0.32, 2.3, -0.03, 0.03, 0xf0efea);
      for (const u of [-0.47, 0.47]) box(k.plain, K, u - 0.05, u + 0.05, 0, 2.4, -0.05, 0.05, WHITE, false);
      solid(b, K, -0.5, 0.5, -0.06, 0.06, 0, 2.4);
    }
    hangCell(k.art, card, K, 0, 0.36, 0.86, 1.92, 0.035);
  }

  // ---- the yard's fence and its gate with the guitar player
  const Y = C.GRACE_FENCE;
  box(k.plain, F, Y.u0, Y.u1, 0.08, 1.85, Y.v - 0.04, Y.v + 0.02, WHITE);
  for (let u = Y.u0; u <= Y.u1 + 0.01; u += (Y.u1 - Y.u0) / 3) box(k.plain, F, u - 0.07, u + 0.07, 0, 2.02, Y.v - 0.07, Y.v + 0.07, 0xffffff, false);
  hangCell(k.art, k.art.cell(280, 300, A.guitarGate), F, (Y.u1 + H.u - H.w / 2) / 2, 0.06, H.u - H.w / 2 - Y.u1 - 0.1, 1.82, Y.v);
  solid(b, F, Y.u0, H.u - H.w / 2, Y.v - 0.08, Y.v + 0.08, 0, 2);
  yield 'graceland board';

  // ---- the gazebo
  gazebo(b, k, F.at(C.GRACE_GAZEBO.u, C.GRACE_GAZEBO.v), C.GRACE_GAZEBO.r);
  // the two curved walls of river stone at the path, an urn on either hand
  const [left, right] = [arc(3.9, 0.85, 1.5, 2, Math.PI, Math.PI * 1.45, 7), arc(2.2, 0.85, 1.75, 1.6, 0, -Math.PI * 0.4, 7)];
  for (const l of [left, right]) lowWall(b, k.stone, l.map(([u, v]) => F.g(u, v)), 0.34, (s) => 0.3 + 0.42 * Math.sin(Math.min(1, s * 1.3) * Math.PI * 0.6), 0xf0eade);
  for (const u of [1.85, 4.3]) {
    urn(k.plain, ...F.g(u, 0.7), 0.78, 0xefece4);
    b.collider(F.g(u, 0.7)[0] - 0.3, F.g(u, 0.7)[0] + 0.3, F.g(u, 0.7)[1] - 0.3, F.g(u, 0.7)[1] + 0.3, 0, 0.78, false);
  }
  yield* k.finish();
}

function gazebo(b: DistrictBuilder, k: Kit, F: Frame, r: number): void {
  const at = (i: number, rr: number): readonly [number, number] => [Math.sin((i * Math.PI) / 3 + Math.PI / 6) * rr, Math.cos((i * Math.PI) / 3 + Math.PI / 6) * rr];
  const cone = (r0: number, y0: number, r1: number, y1: number, c: number): void => {
    for (let i = 0; i < 6; i++) {
      const [p, q, s, t] = [at(i, r0), at(i + 1, r0), at(i + 1, r1), at(i, r1)];
      k.plain.quad(F.p(p[0], y0, p[1]), F.p(q[0], y0, q[1]), F.p(s[0], y1, s[1]), F.p(t[0], y1, t[1]), c, 0, 0, 0, 0);
    }
  };
  for (let i = 0; i < 6; i++) {
    const [p, q] = [at(i, r - 0.05), at(i + 1, r - 0.05)];
    const [x, z] = F.g(...p);
    k.plain.box(x, 1.2, z, 0.09, 2.4, 0.09, F.yaw, WHITE, false);
    b.collider(x - 0.07, x + 0.07, z - 0.07, z + 0.07, 0, 2.4, true);
    k.plain.bar(F.p(p[0], 2.34, p[1]), F.p(q[0], 2.34, q[1]), 0.12, WHITE);
    // the fretwork under the eaves: two curves from post to post
    for (const [m, y] of [[0.18, 1.98], [0.5, 2.2], [0.82, 1.98]]) k.plain.box(...F.p(p[0] + (q[0] - p[0]) * m, y + 0.06, p[1] + (q[1] - p[1]) * m), 0.05, 0.2, 0.05, F.yaw, WHITE, false);
    for (const [m0, y0, m1, y1] of [[0, 1.8, 0.28, 2.3], [1, 1.8, 0.72, 2.3]]) k.plain.bar(F.p(p[0] + (q[0] - p[0]) * m0, y0, p[1] + (q[1] - p[1]) * m0), F.p(p[0] + (q[0] - p[0]) * m1, y1, p[1] + (q[1] - p[1]) * m1), 0.05, WHITE);
    // the side towards the wing's door stays open
    if (i !== 5) fence(b, k.plain, [F.g(...p), F.g(...q)], { h: 0.85, gap: 0.12, bar: 0.03, c: WHITE, span: 2 });
  }
  cone(r + 0.24, 2.4, r + 0.26, 2.5, WHITE);
  cone(r + 0.26, 2.5, 0.34, 3.02, 0xe9e7e0);
  cone(0.3, 3.0, 0.3, 3.26, WHITE);
  cone(0.42, 3.26, 0.02, 3.62, 0xe9e7e0);
  k.plain.flat([0, 1, 2, 3, 4, 5].map((i) => F.g(...at(i, r + 0.24))), 2.4, false, 0xdfe5ea);
}

export function* gracelandGarden(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const F = Frame.of(C.GRACE, ME.origin);
  plazaFloor(b, ([[-8.3, -2], [7.6, -2], [7.6, 1.93], [-8.3, 1.4]] as const).map(([u, v]) => C.on(C.GRACE, u, v)), { base: '#a5745c', joint: '#6e4a3a', along: [Math.cos(C.GRACE.yaw), -Math.sin(C.GRACE.yaw)], slabs: 16, metres: 3.4, pattern: 'running' }, FLOOR_Y);
  yield 'graceland bricks';
  const g = new Garden();
  // lantana along the walk, sagos behind it, a clipped hedge before the tower
  for (const [u, v, r] of [[-2.55, 0.95, 0.5], [-1.75, 1.05, 0.55], [-0.95, 0.95, 0.5], [-0.15, 1.05, 0.52], [0.65, 0.9, 0.5], [1.15, 0.3, 0.45], [6.9, 0.9, 0.5], [7.2, 0.1, 0.55], [6.95, -0.8, 0.5]]) g.heap(...F.g(u, v), r, Math.round(u * 13 + 60), 26, LANTANA, 0, 0.75);
  for (const [u, v, l] of [[-2.2, 0.15, 0.95], [0.35, -0.55, 1.05], [2.45, -0.75, 0.9], [6.85, -1.7, 0.95]]) g.sago(...F.g(u, v), l, Math.round(u * 7 + 40));
  for (const u of [1.85, 4.3]) g.heap(...F.g(u, 0.7), 0.3, 9, 9, LANTANA, 0.74, 0.7);
  g.plant(b);
  yield 'graceland flowers';
  const at = (kind: number, u: number, v: number, s: number): number[] => [kind, ...C.on(C.GRACE, u, v), s];
  yield* plant(b, [
    ...at(LEAF, C.GRACE_TREE.u, C.GRACE_TREE.v, 5.4), ...at(HEDGE, -1.45, 0.2, C.GRACE.yaw + Math.PI / 2), ...at(SHRUB, 7.9, -2.4, 0.8), ...at(SHRUB, 7.7, -4.2, 0.9), ...at(LEAF, 8.6, -7.5, 6.5), ...at(SHRUB, -7.1, 0.35, 0.42), ...at(SHRUB, -9.4, -0.3, 0.55), ...at(SHRUB, -10.8, -0.3, 0.6), ...at(SHRUB, -12.3, -0.3, 0.55),
  ], ME.origin, blocked);
  const { id, hint } = sideCatalog('chapel', ME.name);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(ME.door[0] - ME.origin.x, 0, ME.door[1] - ME.origin.z), radius: 2.4, label: ME.name, hint, catalog: id });
  const [x, z] = F.g(-2.6, 4.2);
  b.light(0xffdca4, 3, 14, x, 3.2, z, 0);
  const stand = (u: number, v: number, yaw: number, pose: 'photo' | 'talk' | 'phone' | 'gawk') => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose });
  standers(b, 'wedding', [stand(-3.3, 2.5, 2.2, 'photo'), stand(3.3, -0.4, 0.3, 'talk'), stand(3, 0.35, 2.8, 'talk')]);
}
