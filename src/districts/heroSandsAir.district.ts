// Sands Aviation's hangar (`?district=heroSandsAir`), after photographs: silver ribbed walls, the teal, blue, tan and navy bands that run round them and fan out before the
// doors, the offices' long window under them. Where: sandsAirPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { YARD_TILE_M, paintGroundPictures, yardTexture } from '../world/stripGround.ts';
import './heroSandsAirMenu.ts';
import { chance } from './airportPlan.ts';
import { shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, sheetOf, solid, wall } from './heroChapelKit.ts';
import { boulder } from './heroNorthKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { LEAF, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import * as S from './sandsAirPlan.ts';

const ME = S.SANDS_AIR;
const O = ME.origin;
const W = new Frame(-O.x, -O.z, 0);
const SILVER = 0xb9c0c6;
const SEAM = 0x8d949b;
const PALE = 0xdfe3e6;

/** The four walls of a block as somebody outside sees them: south, east, north, west; each from its left end. */
const sides = (b: S.Block): readonly (readonly [Frame, number, 'S' | 'E' | 'N' | 'W'])[] => [
  [new Frame(b.x0 - O.x, b.z1 - O.z, 0), b.x1 - b.x0, 'S'],
  [new Frame(b.x1 - O.x, b.z1 - O.z, Math.PI / 2), b.z1 - b.z0, 'E'],
  [new Frame(b.x1 - O.x, b.z0 - O.z, Math.PI), b.x1 - b.x0, 'N'],
  [new Frame(b.x0 - O.x, b.z0 - O.z, -Math.PI / 2), b.z1 - b.z0, 'W'],
];
/** A ribbed wall: broad lying ribs, each with its shaded underside, and a seam every few metres. */
function ribbed(k: Kit, F: Frame, u0: number, u1: number, y0: number, y1: number): void {
  for (let y = y0; y < y1 - 0.01; y += 0.62) {
    const top = Math.min(y1, y + 0.62);
    wall(k.plain, F, u0, 0, u1, 0, y, Math.min(top, y + 0.4), SILVER);
    if (top > y + 0.4) wall(k.plain, F, u0, 0, u1, 0, y + 0.4, top, shade(SILVER, 0.84));
  }
  for (let u = u0 + 6.1; u < u1 - 2; u += 6.1) box(k.plain, F, u - 0.07, u + 0.07, y0, y1, 0, 0.05, SEAM, false);
}
const glass = (cols: number, rows: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w * 0.3, h);
  for (const [t, c] of (dark ? [[0, '#fbe3b4'], [0.6, '#c99a58'], [1, '#7d5a30']] : [[0, '#63788a'], [0.5, '#26343f'], [1, '#141c23']]) as [number, string][]) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#8f979d';
  for (let i = 0; i <= cols; i++) g.fillRect((w * i) / cols - 1.5, 0, 3, h);
  for (let i = 0; i <= rows; i++) g.fillRect(0, (h * i) / rows - 1.5, w, 3);
};
const doors: Paint = (g, w, h, dark) => {
  glass(4, 1)(g, w, h, dark);
  fill(g, '#dfe3e6', w * 0.47, h * 0.45, w * 0.012, h * 0.2);
  fill(g, '#dfe3e6', w * 0.52, h * 0.45, w * 0.012, h * 0.2);
};

function* walls(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  // how high the block next door already hides each wall
  const from: Record<string, number> = { 'CORNER N': S.OFFICE.h, 'CORNER E': S.HANGAR.h, 'OFFICE S': S.CORNER.h, 'OFFICE E': S.BEHIND.h, 'BEHIND W': S.OFFICE.h, 'BEHIND S': S.CORNER.h, 'BEHIND E': S.HANGAR.h, 'HANGAR W': S.BEHIND.h, 'HANGAR E': S.DOORS.h };
  for (const [name, at] of [['OFFICE', S.OFFICE], ['CORNER', S.CORNER], ['BEHIND', S.BEHIND], ['HANGAR', S.HANGAR], ['DOORS', S.DOORS]] as const) {
    for (const [F, len, way] of sides(at)) {
      const y = from[`${name} ${way}`] ?? 0;
      if (y < at.h && !(name === 'DOORS' && way === 'E')) ribbed(k, F, 0, len, y, at.h);
    }
    k.plain.flat([[at.x0, at.z0], [at.x0, at.z1], [at.x1, at.z1], [at.x1, at.z0]].map(([x, z]): readonly [number, number] => [x - O.x, z - O.z]), at.h - 0.4, true, 0xd4d6d6);
    for (const [F, len] of sides(at)) box(k.plain, F, 0, len, at.h - 0.4, at.h + 0.12, -0.25, 0.06, SEAM, false);
    solid(b, W, at.x0, at.x1, at.z0, at.z1, 0, at.h);
    yield 'sands walls';
  }
  for (const [x, z, y] of [[477, 2790, S.HANGAR.h], [488, 2822, S.HANGAR.h], [480, 2856, S.HANGAR.h], [461, 2782, S.BEHIND.h], [458, 2850, S.CORNER.h], [446, 2772, S.OFFICE.h], [446, 2800, S.OFFICE.h]]) {
    box(k.plain, W, x - 1.6, x + 1.6, y - 0.4, y + 1.1, z - 1.1, z + 1.1, 0xc3c7ca, false);
    box(k.metal, W, x - 0.8, x + 0.8, y + 1.1, y + 1.25, z - 0.7, z + 0.7, 0x5c6166, false);
  }
  yield 'sands roof';
}

function* bands(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  // the bands: along the south wall of the corner and the hangar, round the corner, up the street side
  const south = new Frame(S.CORNER.x0 - O.x, S.CORNER.z1 - O.z, 0);
  const west = new Frame(S.CORNER.x0 - O.x, S.CORNER.z0 - O.z, -Math.PI / 2);
  const street = new Frame(S.OFFICE.x0 - O.x, S.OFFICE.z0 - O.z, -Math.PI / 2);
  const end = S.HANGAR.x1 - S.CORNER.x0;
  const bend = S.FAN.x - S.CORNER.x0;
  for (const [i, [y0, y1, c]] of S.BANDS.entries()) {
    const fan = i < 3 ? S.FAN.ends[i] : null;
    box(k.plain, south, 0, fan ? bend : end, y0, y1, 0, 0.07, c, false);
    if (fan) sheetOf(k.plain, south, [bend, y0, 0.07], [end, fan[0], 0.07], [end, fan[1], 0.07], [bend, y1, 0.07], c);
    box(k.plain, west, 0, S.CORNER.z1 - S.CORNER.z0, y0, y1, 0, 0.07, c, false);
    // (the broad one is the window's there)
    if (i < 4) box(k.plain, street, 0, S.OFFICE.z1 - S.OFFICE.z0, y0, y1, 0, 0.09, c, false);
  }
  // the offices' long window, the brow under the bands, small windows below, the way in
  const long = S.OFFICE.z1 - S.OFFICE.z0;
  const pane = k.art.cell(512, 90, glass(12, 2));
  for (let i = 0; i < 4; i++) hangCell(k.art, pane, street, 1.2 + ((long - 2.4) * (i + 0.5)) / 4, 3.7, (long - 2.4) / 4, 2.6, 0.03);
  box(k.plain, street, 0, long, 3.35, 3.65, 0, 0.5, PALE);
  const u = S.WAY_IN.z - S.OFFICE.z0;
  const small = k.art.cell(90, 90, glass(2, 1));
  for (let at = 4; at < u - 4; at += 5.2) hangCell(k.art, small, street, at, 1.1, 1.7, 1.5, 0.03);
  hangCell(k.art, k.art.cell(240, 130, doors), street, u, 0.02, S.WAY_IN.wide, 2.8, 0.04);
  box(k.plain, street, u - 3, u + 3, 3, 3.35, 0, 2.2, PALE);
  for (const s of [-2.7, 2.7]) {
    const [x, z] = street.g(u + s, 2);
    k.plain.post(x, z, 0.09, 0, 3, PALE, 10);
    solid(b, street, u + s - 0.09, u + s + 0.09, 1.91, 2.09, 0, 3);
  }
  box(k.lamp, street, u - 2, u + 2, 2.94, 2.99, 0.9, 1.2, 0xfff0cf);
  // gray steel doors in the corner's walls
  for (const [F, at] of [[west, 7], [south, 13]] as const) {
    box(k.plain, F, at - 1.6, at + 1.6, 0, 3.6, 0, 0.09, 0x7a838b);
    box(k.plain, F, at - 0.03, at + 0.03, 0, 3.5, 0.09, 0.11, 0x4e565d, false);
  }
  yield 'sands bands';
  // the hangar's doors to the airfield: six tall leaves on two rails under their beam
  const E = new Frame(S.DOORS.x1 - O.x, S.DOORS.z1 - O.z, Math.PI / 2);
  const wide = S.DOORS.z1 - S.DOORS.z0;
  box(k.plain, E, 0, wide, 16.6, S.DOORS.h, -0.4, 0, SILVER, false);
  wall(k.plain, E, 0, -0.35, wide, -0.35, 0, 16.6, 0x6f777e);
  for (let i = 0; i < 6; i++) {
    const [a, z] = [(wide * i) / 6 + 0.12, (wide * (i + 1)) / 6 - 0.12];
    const v = i % 2 ? -0.12 : -0.3;
    wall(k.plain, E, a, v, z, v, 0.12, 16.5, i % 2 ? 0xaeb5bb : 0xa4abb2);
    for (let q = a + 1.7; q < z - 0.5; q += 1.7) box(k.plain, E, q - 0.05, q + 0.05, 0.12, 16.5, v, v + 0.06, 0x8b939a, false);
    for (const y of [0.12, 8.2, 16.2]) box(k.plain, E, a, z, y, y + 0.3, v, v + 0.08, 0x8b939a, false);
    hangCell(k.art, small, E, (a + z) / 2, 1.4, 1.6, 1.4, v + 0.09);
  }
  for (const y of [0, 0.02]) box(k.metal, E, 0, wide, 0, 0.1 + y, 0, 0.08, 0x3b4046, false);
  for (let at = 10; at < wide; at += 20.5) box(k.lamp, E, at - 0.5, at + 0.5, 17.1, 17.5, 0, 0.3, 0xf6f8ff);
  for (const at of [6, 24]) box(k.lamp, south, at - 0.35, at + 0.35, 10.2, 10.5, 0, 0.3, 0xfff1d2);
  for (const at of [12, 32, 52]) box(k.lamp, west, at - 0.35, at + 0.35, 10.2, 10.5, 0, 0.3, 0xfff1d2);
  yield 'sands doors';
}

function* yard(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const Y = S.YARD;
  const lay = collector();
  // (over the airfield's dirt, under its lines)
  const flat = roof([[Y.x0, Y.z0], [Y.x1, Y.z0], [Y.x1, Y.z1], [Y.x0, Y.z1]].map(([x, z]): Pt => [x - O.x, z - O.z]), -0.02);
  const uv = flat.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 8) / YARD_TILE_M, (uv.getY(i) * 8) / YARD_TILE_M);
  yield* paintGroundPictures(); // (a band at a time, if nobody has yet)
  const asphalt = b.res.material(lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: yardTexture(b.res), color: 0x9a9b9f, roughness: 1, ...SITE_PAVING }), { kind: 'asphalt', wear: 0.6 })));
  lay.put(flat, b.nightGlow(asphalt, 0, GROUND_NIGHT), false);
  lay.done(b);
  yield 'sands yard';
  const R = S.ROW;
  const n = Math.floor((R.z1 - R.z0) / R.wide);
  const cars: LotCar[] = [];
  const PAINT = [0x15171a, 0xe9eaec, 0x8b9096, 0x1d2a44, 0x2c3138, 0xb8bcc0];
  for (let i = 0; i <= n; i++) {
    const z = R.z0 + i * R.wide;
    sheetOf(k.plain, W, [R.x - R.deep, 0.004, z + 0.05], [R.x, 0.004, z + 0.05], [R.x, 0.004, z - 0.05], [R.x - R.deep, 0.004, z - 0.05], 0xe9e9e4);
    if (i < n && chance(i, 3, 71) < 0.6) cars.push({ x: R.x - 2.7 - O.x, z: z + R.wide / 2 - O.z, yaw: Math.PI / 2, kind: chance(i, 5, 72) < 0.4 ? 0 : 1, color: PAINT[Math.floor(chance(i, 7, 73) * PAINT.length)] });
  }
  plantLotCars(b, cars);
  // gravel under the walls, with rocks and small desert trees
  for (const [x0, x1, z0, z1] of [[436, 440, 2828.6, 2879.2], [440, 498.6, 2879.2, 2886.4]]) {
    box(k.plain, W, x0, x1, -0.02, 0.06, z0, z1, 0xb9a48c, false);
    k.plain.flat([[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]): readonly [number, number] => [x - O.x, z - O.z]), 0.06, true, 0xb9a48c);
  }
  for (const [i, [x, z]] of S.ROCKS.entries()) boulder(k.plain, x - O.x, z - O.z, 0.45 + (i % 3) * 0.16, i, 0xcbbfa9);
  yield* plant(b, S.TREES.flatMap(([x, z, h]) => [LEAF, x, z, h]), O);
  const street = new Frame(S.OFFICE.x0 - O.x, S.OFFICE.z0 - O.z, -Math.PI / 2);
  const [sx, sz] = street.g(S.WAY_IN.z - S.OFFICE.z0, 1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(sx, 0, sz), radius: 2.2, label: 'Sands Aviation front desk', hint: 'a mint, a blanket, a very small airplane', catalog: 'sands-air-desk' });
  b.crowd.tourists.push({ pts: [[435.4, 2816.4], [435, 2824]], prop: 'bag', y: 0 });
  b.light(0xffe0ae, 24, 18, ...street.p(S.WAY_IN.z - S.OFFICE.z0, 2.8, 2.6), 0);
  yield 'sands front';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, { id: ME.id, zone: ME.zone, origin: ME.origin, site: ME.site, seenFrom: 500, paving: null, estimate: { vertices: 26000, geometryMB: 2, canvasMB: 12 }, pieces: [walls, bands, yard] });
}
