// The Tesla store on West Sahara Avenue, after photographs: a long pale house, the white block with the name before it, beside that the dark front over the glass doors with its
// red steel canopy, grey louvres in the wings, the number on the right end, the white board with two red bands high on its pole, cars along the front and the new Roadster by the door.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { forecourt } from '../../districts/hallKit.ts';
import { Frame, box, hangCell, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2 } from '../../districts/heroFaces.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { SANS, fill, shop, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { CURB, RED, doorway, handOver, namePaint, nameOn, onShow, showroom } from './teslaKit.ts';
import { TESLA_WEST as P } from './teslaWestPlan.ts';
import { Works, plantRoom } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = P.origin;
const F = new Frame(0, 0, P.yaw);
const [U, B, E] = [P.half, P.block, P.entry];
const H = { wing: 6.1, block: 7.7, dark: 7.15 } as const;
const [PALE, SIDE, CAP, SLATE, STEEL] = [0xdfe1e3, 0xcfd2d5, 0x4a4d52, 0x33363c, 0x8e9499];

const louvres: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#5d6064' : '#aeb3b8', 0, 0, w, h);
  for (let y = 5; y < h - 4; y += 7) {
    fill(g, dark ? '#3c3f43' : '#80868c', 5, y, w - 10, 3);
    fill(g, dark ? '#6d7075' : '#c9cdd1', 5, y + 3, w - 10, 1.5);
  }
  fill(g, dark ? '#46494d' : '#8f959b', w / 2 - 2, 0, 4, h);
};
const rollDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4d5054' : '#c3c7cb', 0, 0, w, h);
  for (let y = 0; y < h; y += h / 7) fill(g, dark ? '#3a3d40' : '#9aa0a5', 0, y, w, 3);
  for (let i = 0; i < 4; i++) fill(g, dark ? '#d8c79c' : '#4b555d', w * (0.08 + i * 0.23), h * 0.31, w * 0.15, h * 0.09);
};
const board: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ffffff' : '#f1f2f3', 0, 0, w, h);
  for (const y of [0, h * 0.83]) fill(g, dark ? '#e0202b' : '#c4161f', 0, y, w, h * 0.17);
  namePaint(g, w / 2, h / 2, w * 0.088, '#2b2e33');
};

function* house(w: Works): Generator<string> {
  const { plain, lit, k } = w;
  for (const [u0, u1] of [[-U, B.u0], [E.u1, U]] as const) {
    wall(lit, F, u0, 0, u1, 0, 0, H.wing, PALE);
    box(plain, F, u0 - (u0 < 0 ? 0.12 : 0), u1 + (u1 > 0 ? 0.12 : 0), H.wing, H.wing + 0.26, -0.3, 0.12, CAP, false);
    box(plain, F, u0, u1, 0, 0.45, 0, 0.05, SIDE, false);
  }
  for (const [u, v0, v1] of [[U, 0, -P.deep], [-U, -P.deep, 0]] as const) wall(lit, F, u, v0, u, v1, 0, H.wing, SIDE);
  wall(lit, F, U, -P.deep, -U, -P.deep, 0, H.wing, SIDE);
  for (const [u0, u1, v0, v1] of [[-U - 0.12, U + 0.12, -P.deep - 0.12, -P.deep + 0.3], [-U - 0.12, -U + 0.3, -P.deep, 0], [U - 0.3, U + 0.12, -P.deep, 0]] as const) box(plain, F, u0, u1, H.wing, H.wing + 0.26, v0, v1, CAP, false);
  sheetOf(plain, F, [-U, 5.55, 0], [U, 5.55, 0], [U, 5.55, -P.deep], [-U, 5.55, -P.deep], 0xc8c7c2);
  const roof: P2[] = ([[-22, -40], [22, -40], [22, -8], [-22, -8]] as const).map(([u, v]) => F.g(u, v));
  plantRoom(plain, roof, 5.55, 9, 17, () => true, P.yaw);
  yield 'tesla west walls';

  // the white block: two tall windows, the name over them, a dark cornice
  const back = -7;
  wall(lit, F, B.u0, B.out, B.u1, B.out, 0, H.block, 0xf2f3f4);
  wall(lit, F, B.u1, B.out, B.u1, back, 0, H.block, 0xe6e8ea);
  wall(lit, F, B.u0, back, B.u0, B.out, 0, H.block, 0xe6e8ea);
  wall(plain, F, B.u1, back, B.u0, back, H.wing - 0.6, H.block, SIDE);
  sheetOf(plain, F, [B.u0, H.block, B.out], [B.u1, H.block, B.out], [B.u1, H.block, back], [B.u0, H.block, back], SLATE);
  for (const [h, d] of [[0.2, 0.1], [0.2, 0.22], [0.14, 0.34]].map(([a, c], i, all) => [all.slice(0, i).reduce((s, q) => s + q[0], H.block - 0.12), c, a] as const).map(([y, d, t]) => [[y, t], d] as const)) box(plain, F, B.u0 - d, B.u1 + d, h[0], h[0] + h[1], back - d, B.out + d, CAP);
  nameOn(plain, F, (B.u0 + B.u1) / 2, 5.55, 0.74, B.out, 0.14, 0x34373c);
  for (const [u, car] of [[-1.85, '#b9bec4'], [2.2, '#a3131c']] as const) {
    hangCell(k.art, k.art.cell(210, 232, showroom(1, car)), F, u, 0.55, 3.2, 3.55, B.out + 0.03);
    box(plain, F, u - 1.68, u + 1.68, 0.45, 0.55, B.out, B.out + 0.1, STEEL, false);
    box(plain, F, u - 1.68, u + 1.68, 4.1, 4.2, B.out, B.out + 0.08, STEEL, false);
    for (const s of [-1.68, 1.6]) box(plain, F, u + s, u + s + 0.08, 0.45, 4.2, B.out, B.out + 0.08, STEEL, false);
  }
  yield 'tesla west block';

  // the dark front: glass and doors below, slate tiles above, the red canopy between
  const m = (E.u0 + E.u1) / 2, wide = E.u1 - E.u0;
  wall(plain, F, E.u0, E.out, E.u1, E.out, 3.95, H.dark, SLATE);
  for (let y = 4.7; y < H.dark - 0.2; y += 0.75) box(plain, F, E.u0, E.u1, y, y + 0.03, E.out, E.out + 0.015, 0x1f2125, false);
  for (let u = E.u0 + 1.45; u < E.u1 - 0.4; u += 1.45) box(plain, F, u, u + 0.03, 3.95, H.dark, E.out, E.out + 0.015, 0x1f2125, false);
  wall(plain, F, E.u1, E.out, E.u1, back, 0, H.dark, SLATE);
  wall(plain, F, E.u1, back, E.u0, back, H.wing - 0.6, H.dark, SLATE);
  sheetOf(plain, F, [E.u0, H.dark, E.out], [E.u1, H.dark, E.out], [E.u1, H.dark, back], [E.u0, H.dark, back], 0x2a2c31);
  box(plain, F, E.u0, E.u1 + 0.1, H.dark, H.dark + 0.2, E.out - 0.3, E.out + 0.1, 0x24262a, false);
  hangCell(k.art, k.art.cell(620, 270, doorway(5, (P.door - E.u0) / wide)), F, m, 0, wide, 3.95, E.out + 0.02);
  const [y, reach] = [3.72, E.out + 2.1];
  box(plain, F, E.u0 - 0.5, E.u1 + 0.5, y, y + 0.3, reach - 0.12, reach, RED);
  box(plain, F, E.u0 + 0.05, E.u1 + 0.5, y, y + 0.3, E.out + 0.03, E.out + 0.15, RED);
  for (let i = 0; i <= 12; i++) {
    const u = E.u0 + 0.1 + (i * (wide + 0.2)) / 12;
    box(plain, F, u, u + 0.09, y + 0.3, y + 0.46, u < B.u1 + 0.2 ? B.out + 0.05 : E.out, reach + 0.32, RED);
  }
  for (const u of [E.u0 + 1.6, m, E.u1 - 1.6]) box(k.lamp, F, u - 0.5, u + 0.5, y + 0.02, y + 0.06, E.out + 0.5, E.out + 0.6, 0xfff4e0);
  yield 'tesla west doors';

  // the wings: louvres in frames, small lamps, the number on the right end; roll-up doors for the service down the back
  for (const u of [-14.6, -11.4, -8.2, 16.4, 19.6]) {
    hangCell(k.art, k.art.cell(170, 200, louvres), F, u, 0.7, 2.3, 2.75, 0.03);
    box(plain, F, u - 1.25, u + 1.25, 3.45, 3.55, 0, 0.09, STEEL, false);
    box(plain, F, u - 1.25, u + 1.25, 0.6, 0.7, 0, 0.09, STEEL, false);
  }
  for (const u of [-22.5, -17.3, -6.1, 14.3, 22]) {
    box(plain, F, u - 0.14, u + 0.14, 3.9, 4.25, 0, 0.16, CAP);
    box(k.lamp, F, u - 0.1, u + 0.1, 3.86, 3.9, 0.02, 0.15, 0xffeccb);
  }
  hangCell(k.art, k.art.cell(150, 56, (g, cw, ch) => type(g, '7077', cw / 2, ch / 2, cw * 0.96, ch * 0.9, { color: '#33363b', font: SANS })), F, U - 2.3, 5.05, 1.7, 0.62, 0.03);
  const G = F.turn(0, -P.deep, 2);
  for (const u of [-20, -14.5, -9, 9, 14.5, 20]) hangCell(k.art, k.art.cell(210, 200, rollDoor), G, u, 0, 4.1, 3.9, 0.03);
  yield 'tesla west wings';
}

function* yard(w: Works, blocked: Blocked): Generator<string> {
  const { b, plain, k } = w;
  const walk = new Faces();
  sheetOf(walk, F, [-U, CURB, 4.4], [U, CURB, 4.4], [U, CURB, 0], [-U, CURB, 0], 0xffffff);
  for (const [u0, u1, v0, v1] of [[-U, U, 4.4, 4.55], [-U - 0.15, -U, 0, 4.55], [U, U + 0.15, 0, 4.55]] as const) box(plain, F, u0, u1, 0, CURB, v0, v1, 0xb9b7b1, false);
  walk.mesh(b, forecourt(b, '#bdbab3', '#96928b'), false);
  const green: number[] = [];
  for (const u of [-24, -20.6, -16.2, -5.4, 15, 18, 21.4, 24.4]) {
    const [x, z] = F.g(u, 0.95);
    green.push(SHRUB, x + O.x, z + O.z, 0.5);
  }
  // the board on its pole, by the avenue
  for (const [u, v] of [[-19, 21], [-19, 18], [-22, 16], [-24, 12], [20, 21], [22, 15]] as const) {
    const [x, z] = F.g(u, v);
    if ([[0, 0], [2.4, 0], [-2.4, 0]].some(([dx, dz]) => blocked(x + O.x + dx, z + O.z + dz, 0.9))) continue;
    const S = F.at(u, v, Math.PI / 2);
    plain.post(x, z, 0.34, 0, 7.2, 0xe9ebed, 14);
    box(plain, S, -2.75, 2.75, 6.7, 10.9, -0.3, 0.3, 0xe9ebed);
    const face = k.art.cell(420, 320, board);
    for (const T of [S, S.turn(0, 0, 2)]) hangCell(k.art, face, T, 0, 6.78, 5.34, 4.04, 0.315);
    b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 10.9, true);
    break;
  }
  const row = [-24, -21, -18, -15, -12, 16, 19, 22].map((u) => [u, 7.4] as const);
  yield* onShow(b, plain, F, O, row, [-1.2, 7.6, 0.55], blocked);
  yield* plant(b, green, O, blocked);
  yield 'tesla west yard';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* house(w);
  yield* yard(w, blocked);
  yield* w.lay({ up: { glow: 0xf2f0ff, night: 0.4, y: 0, reach: 6 }, night: 0.2 });
  solid(b, F, -U, U, -P.deep, 0.02, 0, 5.55);
  solid(b, F, B.u0, B.u1, 0, B.out, 0, H.block);
  solid(b, F, E.u0, E.u1, 0, E.out, 0, H.dark);
  solid(b, F, B.u0, B.u1, -7, 0, 5.55, H.block);
  solid(b, F, E.u0, E.u1, -7, 0, 5.55, H.dark);
  const [x, z] = F.g(0, -P.deep / 2);
  b.building(x, z, U * 2, P.deep, '#dfe1e3', 'Tesla');
  const [dx, dz] = F.g(P.door, E.out + 1);
  shop(b, O, dx + O.x, dz + O.z, 'Tesla', 'the new Roadster: buy one, or pay by the month', 'dealer');
  handOver(b, F, O, 8, 8.4);
  yield 'tesla west solids';
  yield* w.k.finish();
}

const SITE = { x0: -6705, x1: -6644, z0: -3216, z1: -3144 } as const;
export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.4);
  return { id: 'valley-tesla-west', zone: 'Tesla', origin: O, site: SITE, seenFrom: 500, paving: null, estimate: { vertices: 26000, geometryMB: 2, canvasMB: 6 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
