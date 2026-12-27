// The Chapel of the Flowers, 1717 S Las Vegas Boulevard, after photographs: the white wing along the street under its tiled roof, arched windows between
// tan columns, the white steeple, the scrolled shields on its gables, the cream sign on its post; behind it the court with its lawn, its arcade and the way in.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import * as A from './heroChapelArt.ts';
import { Garden } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, box, fence, hangCell, house, local, solid, solidRing, spire, urn } from './heroChapelKit.ts';
import * as C from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import { lit, picture } from './heroParisKit.ts';
import { CYPRESS, FAN, HEDGE, LEAF, PINE, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { PANSIES } from './posies.ts';
import { standers } from './standers.ts';

const ME = C.CHAPELS.flowers;
const WHITE = 0xf4f2ec;
const TAN = 0xd6bd96;
const TILE = 0xb08a76;
const CREAM = 0xeadfc4;

export function* flowers(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = Frame.of(C.FLOWERS, ME.origin);
  const [G, Q] = [C.FLOWERS_WING, C.FLOWERS_ARCADE];
  const long = C.FLOWERS.w;
  const round = k.art.cell(170, 300, A.arched());

  // ---- the wing along the street, its ridge along it, a gable at each end
  const S = F.turn(long / 2, -G.depth / 2, 1); // the end by the drive
  const N = F.turn(-long / 2, -G.depth / 2, 3);
  house(k, S, { w: G.depth, d: long, eaves: G.eaves, rise: G.rise, over: 0.55, overFront: 0.12, overBack: 0.12, wall: k.plain, c: WHITE, roof: TILE, trim: WHITE });
  solid(b, F, -long / 2, long / 2, -G.depth, 0, 0, G.eaves + 1.6);
  const bay = (long - 0.6) / G.bays;
  for (let i = 0; i <= G.bays; i++) {
    const u = -long / 2 + 0.3 + i * bay;
    box(k.plain, F, u - 0.17, u + 0.17, 0, 0.24, 0, 0.36, TAN);
    k.plain.post(...F.g(u, 0.18), 0.12, 0.24, G.eaves - 0.36, TAN, 10, 0.105);
    box(k.plain, F, u - 0.17, u + 0.17, G.eaves - 0.36, G.eaves - 0.16, 0, 0.36, TAN);
    if (i < G.bays) hangCell(k.art, round, F, u + bay / 2, 0.55, 1.12, 1.98, 0.03);
  }
  box(k.plain, F, -long / 2, long / 2, G.eaves - 0.2, G.eaves - 0.02, 0, 0.4, WHITE);
  // the gables: shields, windows and lanterns by the court, photographs over the neighbour's lot
  const shield = k.art.cell(360, 230, A.shield(false));
  hangCell(k.art, shield, S, 0, 3.35, 1.9, 1.2, 0.04);
  hangCell(k.art, shield, N, 0, 3.35, 2.1, 1.35, 0.04);
  for (const s of [-1, 1]) {
    hangCell(k.art, round, S, s * 1.75, 0.6, 1.0, 1.9, 0.03);
    box(k.plain, S, s * 0.95 - 0.07, s * 0.95 + 0.07, 1.9, 2.3, 0, 0.16, 0x2a2521);
    box(k.lamp, S, s * 0.95 - 0.05, s * 0.95 + 0.05, 1.95, 2.24, 0.08, 0.2, 0xffd890);
  }
  // the white niche between them, a basin at its foot
  box(k.plain, S, -0.6, 0.6, 0, 2.1, 0, 0.28, 0xfbfaf6);
  box(k.plain, S, -0.72, 0.72, 2.1, 2.24, 0, 0.36, 0xfbfaf6);
  box(k.plain, S, -0.4, 0.4, 0.95, 1.85, 0.28, 0.3, 0xcfd6d8);
  box(k.plain, S, -0.5, 0.5, 0, 0.62, 0.28, 0.78, 0xfbfaf6);
  box(k.plain, S, -0.4, 0.4, 0.6, 0.64, 0.33, 0.72, 0x7fa9b8);
  for (const i of [0, 1, 2]) hangCell(k.art, k.art.cell(130, 200, A.wedding(i)), N, -1.75 + i * 1.75, 0.55, 1.05, 1.62, 0.04);
  hangCell(k.art, k.art.cell(420, 60, A.threeWords), N, 0, 2.45, 3.4, 0.46, 0.03);
  // the steeple in the middle of the ridge
  const [half, ridge] = [0.52, G.eaves + G.rise];
  box(k.plain, F, -half, half, ridge - 0.9, ridge + 1.75, -G.depth / 2 - half, -G.depth / 2 + half, WHITE);
  const slats = k.art.cell(80, 120, A.louvres);
  for (let q = 0; q < 4; q++) hangCell(k.art, slats, F.at(0, -G.depth / 2, (q * Math.PI) / 2), 0, ridge + 0.62, 0.5, 0.78, half + 0.02);
  box(k.plain, F, -half - 0.12, half + 0.12, ridge + 1.75, ridge + 1.9, -G.depth / 2 - half - 0.12, -G.depth / 2 + half + 0.12, WHITE);
  spire(k.plain, F, 0, -G.depth / 2, half - 0.04, ridge + 1.9, ridge + 2.9, WHITE, 0.27);
  spire(k.plain, F, 0, -G.depth / 2, 0.27, ridge + 2.9, ridge + 5.4, 0xffffff);
  // the piece behind its north half
  const back = F.at(-3.55, -G.depth);
  box(k.plain, back, -3.6, 3.75, 0, 3.6, -7.15, 0, WHITE, false);
  box(k.plain, back, -3.7, 3.85, 3.4, 3.6, -7.25, 0.05, WHITE);
  solid(b, back, -3.6, 3.75, -7.15, 0, 0, 3.6);
  yield 'flowers wing';

  // ---- the arcade: a long tiled roof back from the court, columns along its lawn, the porch with the doors at its end
  const E = F.at(Q.u, Q.v);
  const run = Q.v - Q.end;
  house(k, E, { w: Q.w, d: run, eaves: Q.eaves, rise: Q.rise, over: 0.3, overFront: 0.3, overBack: 0, wall: k.plain, c: WHITE, roof: TILE, trim: CREAM });
  solid(b, F, Q.u - Q.w / 2, Q.u + Q.w / 2, Q.end, Q.v, 0, Q.eaves + 0.8);
  const L = F.turn(Q.u + Q.w / 2, Q.v - 21.6, 1); // its side to the lawn
  for (let i = 0; i <= 12; i++) {
    const u = -21 + i * 3.5;
    box(k.plain, L, u - 0.16, u + 0.16, 0, 0.3, 1.5, 1.82, TAN);
    k.plain.post(...L.g(u, 1.66), 0.13, 0.3, 2.75, TAN, 10, 0.115);
    box(k.plain, L, u - 0.18, u + 0.18, 2.75, 2.95, 1.48, 1.84, TAN);
    solid(b, L, u - 0.16, u + 0.16, 1.5, 1.82, 0, 3);
    if (i < 12) hangCell(k.art, round, L, u + 1.75, 0.5, 1.2, 2.1, 0.03);
  }
  box(k.plain, L, -21.3, 21.3, 2.95, 3.2, 1.5, 1.82, CREAM);
  k.roof.quad(L.p(-21.4, 3.16, 2.1), L.p(21.4, 3.16, 2.1), L.p(21.4, 3.62, -0.1), L.p(-21.4, 3.62, -0.1), TILE, 0, 42.8, 0, 2.2);
  k.plain.quad(L.p(21.4, 3.14, 2.1), L.p(-21.4, 3.14, 2.1), L.p(-21.4, 3.3, 0), L.p(21.4, 3.3, 0), 0xe9e2d2, 0, 0, 0, 0);
  // the porch
  const P = E.at(0, Q.porch);
  house(k, P, { w: 4, d: Q.porch, eaves: 3, rise: 1.9, over: 0.35, overFront: 0.35, overBack: 1, wall: k.plain, c: WHITE, roof: TILE, trim: WHITE, sides: false, back: false, gableOnly: true });
  for (const s of [-1, 1]) {
    for (const v of [-0.2, -Q.porch + 0.2]) {
      box(k.plain, P, s * 1.7 - 0.2, s * 1.7 + 0.2, 0, 0.4, v - 0.2, v + 0.2, TAN);
      k.plain.post(...P.g(s * 1.7, v), 0.15, 0.4, 2.7, TAN, 12, 0.13);
      box(k.plain, P, s * 1.7 - 0.2, s * 1.7 + 0.2, 2.7, 2.9, v - 0.2, v + 0.2, TAN);
      solid(b, P, s * 1.7 - 0.2, s * 1.7 + 0.2, v - 0.2, v + 0.2, 0, 3);
    }
    box(k.plain, P, s * 1.7 - 0.12, s * 1.7 + 0.12, 2.9, 3.05, -Q.porch, 0, WHITE);
    box(k.lamp, E, s * 1.25 - 0.06, s * 1.25 + 0.06, 1.9, 2.25, 0, 0.14, 0xffd890);
    const at = P.g(s * 1.7, 0.65);
    urn(k.plain, ...at, 0.8, 0xf6f3ea);
    b.collider(at[0] - 0.3, at[0] + 0.3, at[1] - 0.3, at[1] + 0.3, 0, 0.8, false);
  }
  box(k.plain, P, -1.85, 1.85, 2.9, 3.05, -0.32, 0, WHITE);
  hangCell(k.art, shield, P, 0, 3.12, 1.55, 1.0, 0.04);
  hangCell(k.art, k.art.cell(300, 360, A.courtDoor), E, 0, 0.02, 2.2, 2.7, 0.03);
  yield 'flowers arcade';

  // ---- the wing across the end of the lawn, and the big white hall behind it all
  const leg = [[0.4, -76.6], [24, -76.4], [24.4, -89.5], [0.4, -88.2]].map(([u, v]) => F.g(u, v));
  const T = F.turn(24.2, -83, 1);
  house(k, T, { w: 12.6, d: 24, eaves: 3.4, rise: 3, over: 0.4, overFront: 0.4, overBack: 0, wall: k.plain, c: WHITE, roof: TILE, trim: CREAM });
  solidRing(b, leg, 0, 4.5);
  const M = F.at(12, -76.7);
  for (const u of [-9, -5.4, -1.8, 1.8, 5.4, 9]) {
    hangCell(k.art, round, M, u, 0.5, 1.2, 2.1, 0.05);
    k.plain.post(...M.g(u + 1.8, 0.5), 0.13, 0, 3.0, TAN, 10);
  }
  const hall = local([[1848.45, -3975.58], [1877.77, -3959.78], [1896.01, -3950.36], [1887.23, -3934.69], [1840.09, -3959.65]], ME.origin);
  k.plain.prism(hall, 0, 5.4, WHITE, false, 0xdcdad4);
  solidRing(b, hall, 0, 5.4);
  const H = F.at(-15.6, -34.95);
  box(k.plain, H, -8.6, 8.9, 4.9, 5.55, -0.3, 0.16, WHITE);
  box(k.plain, H, -8.6, 8.9, 4.55, 4.7, -0.1, 0.1, TAN);
  for (let i = 0; i < 5; i++) {
    const u = -6.7 + i * 3.35;
    hangCell(k.art, round, H, u, 0.8, 1.5, 2.9, 0.04);
    for (const s of [-1, 1]) box(k.plain, H, u + s * 1.1 - 0.13, u + s * 1.1 + 0.13, 0, 4.55, 0, 0.18, TAN);
  }
  const side = Frame.of(C.front([1877.77, -3959.78], [1848.45, -3975.58]), ME.origin);
  for (const u of [-13, -8, -3, 2, 7, 12]) hangCell(k.art, round, side, u, 0.8, 1.4, 2.6, 0.03);
  yield 'flowers hall';

  // ---- the sign on its post by the drive, and the small white shield in the bed at the corner
  const B = F.turn(C.FLOWERS_SIGN.u, C.FLOWERS_SIGN.v, 1);
  box(k.plain, B, -0.62, 0.62, 0, 0.5, -0.42, 0.42, 0xd9cdb2);
  for (const s of [-1, 1]) box(k.plain, B, s * 0.36 - 0.16, s * 0.36 + 0.16, 0.5, 4.0, -0.22, 0.22, CREAM);
  box(k.plain, B, -0.2, 0.2, 0.7, 3.7, -0.12, 0.12, 0xc3a466);
  solid(b, B, -0.62, 0.62, -0.42, 0.42, 0, 4);
  for (const [y0, y1, w] of [[4.0, 4.16, 1.7], [4.75, 4.9, 1.7]]) box(k.plain, B, -w, w, y0, y1, -0.34, 0.34, 0xc3a466);
  box(k.plain, B, -1.55, 1.55, 4.16, 4.75, -0.27, 0.27, CREAM);
  k.plain.prism([[-1.5, 0.3], [1.5, 0.3], [1.5, -0.3], [-1.5, -0.3]].map(([u, v]) => B.g(u, v)), 4.9, 6.55, CREAM);
  for (const v of [0.3, -0.3]) k.plain.fan((v > 0 ? [-1.7, 1.7, 0] : [1.7, -1.7, 0]).map((u, i) => B.p(u, i < 2 ? 6.5 : 7.5, v)), [[0, 0], [0, 0], [0, 0]], CREAM);
  for (const s of [-1, 1]) k.plain.bar(B.p(s * 1.72, 6.48, 0), B.p(0, 7.56, 0), 0.62, 0xb79a5c);
  const [board, words, digits] = [k.art.cell(430, 330, A.flowersBoard), k.art.cell(420, 60, A.threeWords), k.art.cell(120, 60, A.number('1717', '#eadfc4', '#4a3f2c'))];
  const card = k.art.cell(250, 190, A.shield(true));
  const D = F.turn(long / 2 + 2.55, 0.35, 1);
  k.plain.post(D.x, D.z, 0.06, 0, 0.8, 0xf6f3ea, 8);
  b.collider(D.x - 0.1, D.x + 0.1, D.z - 0.1, D.z + 0.1, 0, 1.5, true);
  for (const X of [B, B.turn(0, 0, 2)]) {
    hangCell(k.art, board, X, 0, 4.9, 3.5, 2.66, 0.36);
    hangCell(k.art, words, X, 0, 4.18, 3.0, 0.55, 0.285);
    hangCell(k.art, digits, X, 0, 3.4, 0.9, 0.42, 0.23);
  }
  for (const X of [D, D.turn(0, 0, 2)]) hangCell(k.art, card, X, 0, 0.72, 1.15, 0.88, 0.02);
  yield 'flowers sign';

  // ---- low iron along the walk and round the bed
  const iron = { h: 0.95, gap: 0.14, bar: 0.02, c: 0x2a2521, span: 2.05, wave: 0.1 } as const;
  fence(b, k.metal, [F.g(-long / 2, 0.85), F.g(long / 2 + 0.1, 0.85), F.g(long / 2 + 3, 0.7), F.g(long / 2 + 3, -G.depth)], iron);
  yield* k.finish();
}

export function* flowersCourt(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const F = Frame.of(C.FLOWERS, ME.origin);
  const [G, Q] = [C.FLOWERS_WING, C.FLOWERS_ARCADE];
  const long = C.FLOWERS.w;
  // brick pavers over the whole court
  plazaFloor(b, ([[-7.4, 1.2], [10.4, 1.6], [10.9, -14], [11.6, -75.6], [-7.6, -75.6], [-7.6, -13]] as const).map(([u, v]) => C.on(C.FLOWERS, u, v)), { base: '#a78d7c', joint: '#7c6658', along: [Math.cos(C.FLOWERS.yaw), -Math.sin(C.FLOWERS.yaw)], slabs: 16, metres: 3.6, pattern: 'running' }, FLOOR_Y);
  yield 'flowers pavers';
  const ground = new Faces();
  const lawns = [
    [[2.2, -8], [9.6, -8], [9.8, -20], [4.6, -20], [2.2, -16]], // behind the wing
    [[2.6, -37], [9.8, -37], [10.4, -72], [2.6, -72]], // before the arcade
    [[-6.9, -14.4], [-0.6, -14.4], [-0.6, -19], [-6.9, -19]],
  ] as const;
  const k = Kit.of(b, 'block');
  for (const l of lawns) {
    const ring = l.map(([u, v]) => F.g(u, v));
    ground.flat(ring, 0.07, true, 0x5c9a42, 1);
    for (let i = 0; i < ring.length; i++) k.plain.bar([ring[i][0], 0.04, ring[i][1]], [ring[(i + 1) % ring.length][0], 0.04, ring[(i + 1) % ring.length][1]], 0.12, 0xd9d2c2);
  }
  // the island between the two drives, where the tall sign stands
  const island = local(C.FLOWERS_ISLAND, ME.origin);
  ground.flat(island, 0.05, true, 0x5c9a42, 1);
  for (let i = 0; i < island.length; i++) k.plain.bar([island[i][0], 0.03, island[i][1]], [island[(i + 1) % island.length][0], 0.03, island[(i + 1) % island.length][1]], 0.12, 0xd9d2c2);
  const bed = [[long / 2 + 0.05, 0.75], [long / 2 + 2.95, 0.62], [long / 2 + 2.95, -G.depth], [long / 2 + 0.05, -G.depth]].map(([u, v]) => F.g(u, v));
  ground.flat(bed, 0.06, true, 0x6b5340, 1);
  ground.flat([[-long / 2, 0.78], [long / 2, 0.78], [long / 2, 0.02], [-long / 2, 0.02]].map(([u, v]) => F.g(u, v)), 0.06, true, 0x6b5340, 1);
  ground.mesh(b, lit(b, { map: picture(b, 128, 128, (g) => {
    g.fillStyle = '#cfcfcf';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = ['#ffffff', '#b4b4b4', '#e2e2e2', '#9c9c9c'][i % 4];
      g.fillRect(b.rand() * 128, b.rand() * 128, 1.4, 2.8);
    }
  }), vertexColors: true, roughness: 1, emissive: 0x24421c }, 0, 0.12), false);

  const g = new Garden();
  for (let i = 0; i < 14; i++) g.heap(...F.g(-6.7 + i * 1.03, 0.55), 0.3, 11 + i, 10, i % 2 ? PANSIES : [0xffffff, 0xe85a8a], 0.02, 0.8);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) if (Math.abs(i - 3) > 0.5 || j) g.heap(...F.g(long / 2 + 1.15 + j * 0.72, 0.1 - i * 0.92), 0.42, 30 + i * 3 + j, 14, j === 2 ? [0xd8274a, 0xf06a8a] : PANSIES, 0.03, 0.8);
  for (const [u, v] of [[6, -14], [6.4, -46], [6.4, -58]]) for (let i = 0; i < 8; i++) g.heap(...F.g(u + Math.cos(i * 0.785) * 1.05, v + Math.sin(i * 0.785) * 1.05), 0.42, 60 + i, 14, PANSIES, 0.05, 0.8);
  for (let i = 0; i < 11; i++) g.heap(...F.g(C.FLOWERS_SIGN.u + Math.cos(i * 0.571) * 1.45, C.FLOWERS_SIGN.v + Math.sin(i * 0.571) * 1.15), 0.36, 140 + i, 12, i % 3 ? PANSIES : [0xd8274a, 0xf06a8a], 0.04, 0.8);
  for (const s of [-1, 1]) g.heap(...F.g(Q.u + s * 1.7, Q.v + Q.porch + 0.65), 0.28, 9 + s, 13, [0xffffff, 0xf7a6c0], 0.75, 1, 0.7);
  g.plant(b);
  yield 'flowers beds';

  const at = (kind: number, u: number, v: number, s: number): number[] => [kind, ...C.on(C.FLOWERS, u, v), s];
  const plan: number[] = [];
  // a small cypress before every other column, the pines and the olive behind the wing, trees down the lawn
  for (let i = 0; i < 4; i++) plan.push(...at(CYPRESS, -5.15 + i * 3.96, 0.5, 2.3));
  plan.push(...at(PINE, 6, -14, 11), ...at(LEAF, 3.4, -9.6, 5.8), ...at(PINE, -4, -16.6, 9), ...at(LEAF, 6.4, -46, 5.5), ...at(LEAF, 6.4, -58, 6), ...at(LEAF, 6.4, -68, 5.4));
  for (let v = -39; v > -71; v -= 4.1) plan.push(...at(HEDGE, 9.7, v, C.FLOWERS.yaw));
  for (const v of [-41, -51, -63]) plan.push(...at(SHRUB, 3.5, v, 0.55));
  plan.push(...at(FAN, C.FLOWERS_SIGN.u + 3.4, -3.4, 11), ...at(LEAF, C.FLOWERS_SIGN.u + 0.4, -8.2, 5.2), ...at(SHRUB, C.FLOWERS_SIGN.u + 2.7, -1.2, 0.6), ...at(SHRUB, C.FLOWERS_SIGN.u + 2.4, -6.5, 0.55));
  yield* plant(b, plan, ME.origin, blocked);

  const { id, hint } = sideCatalog('chapel', ME.name);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(ME.door[0] - ME.origin.x, 0, ME.door[1] - ME.origin.z), radius: 2.4, label: ME.name, hint, catalog: id });
  const [x, z] = F.g(Q.u, Q.v + 1.4);
  b.light(0xffdca4, 4, 13, x, 2.7, z, 0.1);
  const [sx, sz] = F.g(long / 2 + 3.6, -3);
  b.light(0xffdca4, 3, 13, sx, 2.6, sz, 0);
  const stand = (u: number, v: number, yaw: number, pose: 'photo' | 'talk' | 'phone' | 'gawk') => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose });
  standers(b, 'wedding', [stand(-2.7, -29, 1.4, 'talk'), stand(-1.8, -28.8, -1.6, 'talk'), stand(1.2, -26, 2.8, 'photo'), stand(8, -28, 0.4, 'phone')]);
}
