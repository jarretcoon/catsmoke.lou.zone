// Silver Sevens Hotel & Casino, 4100 Paradise Road (`?district=heroSilverSevens`): two fronts of cream stucco and near-black cornices that meet on a corner, each
// with a tiled gable over a big arched window, a balcony on arches with CASINO on it in bulbs, brown stone round the foot; the red sign with the tall 7s where
// Flamingo Road meets Paradise; the car park house with its banner, a drive right through under it; the white slab of rooms and the three-storey motel round
// the pool. The doors under both gables open (insideSilverSevens.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, WEST_DOOR } from '../realMap/silverSevensFacts.ts';
import { Faces, PAVED_Y, dress, forecourt, once, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { parked } from './heroEllisIslandArt.ts';
import { banner, bigWindow, bulbs, crown, doorLeaves, lattice, ledger, nameLine, neon, page, reader } from './heroSilverSevensArt.ts';
import { BALCONY, BEDS, BOOK, CASINO, DATES, DRIVE, FANS, GABLE, GAMES, GARAGE, GARAGE_GROUND, NORTH_FRONT, ORIGIN, POOL, PORTE, SHRUBS, SIGN, TOP, TOWER, WALK, WEST_FRONT, WINGS, cutWings } from './heroSilverSevensPlan.ts';
import { arcade, beam, beds, boards, clay, cornice, facing, finishBoards, flat, flatRoof, hipOn, ledPart, machines, mass, on, pediment, plate, rail, returns, right, roomWall, stand, stucco, upright } from './casinoKit.ts';
import type { Front } from './casinoKit.ts';
import { picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { fill } from './placeKit.ts';
import { DATE, FAN, SHRUB, plant } from './plantingKit.ts';
import { clearSolid, raiseDistrict, roofFloor } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import { driftWater, waterMaterial } from '../world/poolWater.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const COAL = 0x34302e;
const TALL = 16;

const cream = (b: DistrictBuilder) => stucco(b, 'sevens', { day: '#e8dcc0', night: '#6a4c34', cap: '#e8dcc0', foot: '#e8dcc0', wash: '255,150,84', power: 0.62 });
const tiles = (b: DistrictBuilder) => clay(b, 'sevens', ['#9a4a34', '#a85640', '#8a4030', '#b0624a']);

/** What both fronts are made of. */
interface Stuff { skin: Faces; stone: Faces; roof: Faces; top: Faces; trim: Faces; dark: Pile; iron: Pile; lamp: Pile; pale: Pile }
const stuff = (): Stuff => ({ skin: new Faces(O), stone: new Faces(O), roof: new Faces(O), top: new Faces(O), trim: new Faces(O), dark: new Pile(), iron: new Pile(), lamp: new Pile(), pale: new Pile() });

/** Half a ring of dark moulding round the head of an arch. */
function hood(pile: Pile, f: Front, s: number, t: number, y: number, r: number, tube = 0.13): void {
  const [x, z] = on(f, s, t);
  const g = new THREE.TorusGeometry(r, tube, 6, 20, Math.PI);
  pile.add(g, X(x), y, Z(z), 0, -Math.atan2(f.u[1], f.u[0]), 0);
}

/** One front: the wall at the ground with its door, the bays over the balcony, the gable. */
function* front(b: DistrictBuilder, q: Stuff, f: Front, length: number, games: { s0: number; s1: number; y: number }, door: { half: number; h: number }): Generator<string> {
  const { skin, stone, roof, top, trim, dark, iron, pale } = q;
  const D = (GABLE.s0 + GABLE.s1) / 2;
  const G = GABLE;
  // the ground floor, a hole where the door is, stone round its foot
  for (const [a, c, y0, y1] of [[0, D - door.half, 0, 5.2], [D + door.half, length, 0, 5.2], [D - door.half, D + door.half, door.h, 5.2]] as const) upright(skin, f, a, c, 0, y0, y1, TALL);
  for (const [a, c] of [[8.2, D - door.half - 0.7], [D + door.half + 0.7, length]] as const) {
    upright(stone, f, a, c, 0.12, 0, 1.75, 4);
    flat(stone, f, a, c, 0, 0.12, 1.75, 4);
    returns(stone, f, a, 0, 0.12, 0, 1.75, 4, -1);
    returns(stone, f, c, 0, 0.12, 0, 1.75, 4, 1);
  }
  for (const s of [-1, 1]) beam(dark, O, f, D + s * (door.half + 0.17) - 0.17, D + s * (door.half + 0.17) + 0.17, 0, door.h + 0.3, -0.05, 0.1);
  beam(dark, O, f, D - door.half - 0.4, D + door.half + 0.4, door.h, door.h + 0.34, -0.05, 0.14);
  // the bays: the book's, the games', and the gable between them that stands out a little
  mass(skin, top, f, BOOK.s0, BOOK.s1, -3, 0, 5.2, BOOK.y, TALL);
  cornice(dark, O, f, BOOK.s0, BOOK.s1, -3, 0, BOOK.y, 0.6);
  mass(skin, top, f, games.s0, games.s1, -3, 0, 5.2, games.y, TALL);
  cornice(dark, O, f, games.s0, games.s1, -3, 0, games.y, 0.6);
  yield 'bays';
  mass(skin, null, f, G.s0, G.s1, -4, G.t, 5.2, G.y, TALL);
  flat(skin, f, G.s0, G.s1, 0, G.t, 5.2, 4, true);
  pediment(skin, roof, trim, f, G.s0, G.s1, -4, G.t, G.y, G.rise, TALL, 0.8);
  // two shoulders before it, lower, with a cornice of their own
  for (const s of [G.s0 - 0.6, G.s1 - 1.9]) {
    mass(skin, top, f, s, s + 2.5, 0, G.t + 0.7, 5.2, 9.4, TALL);
    cornice(dark, O, f, s, s + 2.5, 0, G.t + 0.7, 9.4, 0.4);
  }
  yield 'gable';
  // the big window: its picture, dark moulding round its head, a column on each side, and a tall light beyond each column
  const s = boards(b);
  const [big, tall, square] = pictures(b);
  plate(s, O, big, f, D, G.t + 0.05, 5.4, 4.6, 5.1);
  hood(dark, f, D, G.t + 0.08, 8.2, 2.42, 0.17);
  for (const k of [-1, 1]) {
    const [x, z] = on(f, D + k * 2.75, G.t + 0.35);
    pale.add(new THREE.CylinderGeometry(0.24, 0.28, 2.7, 14), X(x), 6.7, Z(z));
    beam(dark, O, f, D + k * 2.75 - 0.36, D + k * 2.75 + 0.36, 8.02, 8.3, G.t, G.t + 0.7);
    beam(dark, O, f, D + k * 4.15 - 1.1, D + k * 4.15 + 1.1, 8.02, 8.24, G.t, G.t + 0.4);
    plate(s, O, square, f, D + k * 4.1, G.t + 0.04, 5.5, 1.5, 2.4);
  }
  plate(s, O, names(b).line, f, D, G.t + 0.1, 11.05, 11.4, 1.95);
  plate(s, O, names(b).book, f, (BOOK.s0 + BOOK.s1) / 2 - 0.2, 0.08, 8.35, 7.6, 1.75);
  plate(s, O, names(b).games, f, (games.s0 + games.s1) / 2 + 0.5, 0.08, 8.3, 5, 0.86);
  for (const x of [BOOK.s0 + 2, BOOK.s0 + 5, BOOK.s0 + 8]) {
    plate(s, O, tall, f, x, 0.05, 5.3, 1.3, 2.7);
    hood(dark, f, x, 0.06, 7.35, 0.72, 0.09);
  }
  for (const x of [games.s0 + 2.8, games.s0 + 5.4]) {
    plate(s, O, tall, f, x, 0.05, 5.2, 1.15, 2.4);
    hood(dark, f, x, 0.06, 7.02, 0.64, 0.09);
  }
  // little square panels under the cornices
  for (const x of [BOOK.s0 + 1.4, BOOK.s0 + 5, BOOK.s0 + 8.6]) beam(pale, O, f, x - 0.35, x + 0.35, BOOK.y - 1.55, BOOK.y - 0.95, 0, 0.06);
  yield 'windows';
  // solid: the wall at the ground, what stands out over it
  stand(b, O, f, BOOK.s0, BOOK.s1, -3, 0, 7, BOOK.y);
  stand(b, O, f, games.s0, games.s1, -3, 0, 7, games.y);
  stand(b, O, f, G.s0, G.s1, -4, G.t, 5.2, G.y);
  stand(b, O, f, G.s0 + 4, G.s1 - 4, -4, G.t, G.y, G.y + G.rise * 0.6);
  // the narrow walk before the book's windows
  flat(top, f, BOOK.s0, G.s0, 0, 1.3, 5.2, 4);
  flat(skin, f, BOOK.s0, G.s0, 0, 1.3, 4.6, 4, true);
  upright(skin, f, BOOK.s0, G.s0, 1.3, 4.6, 5.2, TALL);
  beam(dark, O, f, BOOK.s0, G.s0, 4.86, 5.24, 1.2, 1.5);
  rail(iron, O, f, BOOK.s0 + 0.1, G.s0 - 0.7, 1.32, 5.24);
  stand(b, O, f, BOOK.s0, G.s0, 0, 1.4, 4.6, 5.24);
  yield 'solid front';
}

type Cell = ReturnType<ReturnType<typeof boards>['cell']>;
const made = new WeakMap<DistrictBuilder, { windows: [Cell, Cell, Cell]; names: { line: Cell; book: Cell; games: Cell; casino: Cell; hotel: Cell } }>();
function cells(b: DistrictBuilder) {
  let m = made.get(b);
  if (!m) {
    const s = boards(b);
    made.set(b, (m = {
      windows: [s.cell(230, 255, bigWindow), s.cell(78, 160, lattice(true)), s.cell(90, 150, lattice(false))],
      names: { line: s.cell(560, 96, nameLine), book: s.cell(340, 80, neon(['RACE & SPORTS', 'BOOK'])), games: s.cell(230, 40, neon(['LIVE GAMES'])), casino: s.cell(470, 124, bulbs('CASINO')), hotel: s.cell(230, 60, neon(['HOTEL'])) },
    }));
  }
  return m;
}
const pictures = (b: DistrictBuilder) => cells(b).windows;
const names = (b: DistrictBuilder) => cells(b).names;

// ---------------------------------------------------------------- the casino

function* casino(b: DistrictBuilder, glow: Glow): Generator<string> {
  const q = stuff();
  const { skin, stone, roof, top, trim, dark, iron, lamp, pale } = q;
  const [N, W] = [NORTH_FRONT, WEST_FRONT];
  // its other sides, plain; the two fronts are made below
  dress(CASINO, 0, TOP.casino, TALL, (_x, _z, nx, nz) => (nx * N.n[0] + nz * N.n[1] > 0.99 || nx * W.n[0] + nz * W.n[1] > 0.99 ? null : skin));
  top.deck(CASINO, TOP.casino - 0.1, 8);
  yield 'body';
  yield* front(b, q, N, 50.49, GAMES.north, DOOR);
  yield* front(b, q, W, 55.95, GAMES.west, WEST_DOOR);

  // the corner block both fronts end in, hipped, with a window and a blind arch on each side
  mass(skin, null, N, -0.7, 8.2, -8.4, 0.9, 0, 10, TALL);
  hipOn(roof, trim, N, -0.7, 8.2, -8.4, 0.9, 10, 2.2, 0.8);
  stand(b, O, N, -0.7, 8.2, -8.4, 0.9, 0, 11);
  const s = boards(b);
  const [, , square] = pictures(b);
  const [closed, sash] = [new Pile(), new Pile()];
  // how each of the smaller blocks is finished: stone to the waist, a lattice window over a stone sill with a little rail, a blind arch below it
  const finish = (f: Front, s0: number, s1: number, t: number, y: number, r: number): void => {
    const m = (s0 + s1) / 2;
    upright(stone, f, s0 - 0.1, s1 + 0.1, t + 0.12, 0, 1.75, 4);
    flat(stone, f, s0 - 0.1, s1 + 0.1, t, t + 0.12, 1.75, 4);
    for (const [e, k] of [[s0 - 0.1, -1], [s1 + 0.1, 1]] as const) returns(stone, f, e, 0, t + 0.12, 0, 1.75, 4, k);
    const [x, z] = on(f, m, t + 0.13);
    const g = new THREE.CircleGeometry(r, 20, 0, Math.PI);
    const turn = Math.atan2(f.n[0], f.n[1]);
    closed.add(g, X(x), 2, Z(z), 0, turn, 0);
    beam(closed, O, f, m - r, m + r, 0, 2, t, t + 0.14);
    hood(dark, f, m, t + 0.12, 2, r + 0.14, 0.17);
    for (const k of [-1, 1]) beam(dark, O, f, m + k * (r + 0.14) - 0.16, m + k * (r + 0.14) + 0.16, 1.8, 2.05, t, t + 0.26);
    plate(s, O, square, f, m, t + 0.05, y, 1.5, 2.5);
    beam(sash, O, f, m - 1.15, m + 1.15, y - 0.3, y - 0.02, t, t + 0.55);
    beam(dark, O, f, m - 1, m + 1, y + 2.5, y + 2.78, t, t + 0.22);
    rail(iron, O, f, m - 1.05, m + 1.05, t + 0.5, y - 0.02, 0.85, 0.2);
    for (const k of [-1, 1]) {
      const [px, pz] = on(f, m + k * (r + 0.75), t + 0.25);
      lamp.add(new THREE.BoxGeometry(0.2, 0.42, 0.2), X(px), 2.1, Z(pz), 0, turn);
    }
  };
  finish(N, -0.7, 8.2, 0.9, 5.7, 1.7);
  // the same block's west side, as a front of its own
  const corner: Front = { a: on(N, -0.7, 0.9), u: [-N.n[0], -N.n[1]], n: [-N.u[0], -N.u[1]] };
  finish(corner, 0, 9.3, 0, 5.7, 1.7);
  yield 'corner';
  // the far end of the front on Flamingo Road
  mass(skin, null, N, 43.4, 50.4, -5, 0.9, 0, 8.4, TALL);
  pediment(skin, roof, trim, N, 43.4, 50.4, -5, 0.9, 8.4, 1.4, TALL, 0.6);
  stand(b, O, N, 43.4, 50.4, -5, 0.9, 0, 9);
  // (the balcony runs into this block: its blind arch stands behind the last pier)
  plate(s, O, square, N, 48.2, 0.95, 5.3, 1.4, 2.4);
  beam(sash, O, N, 47.1, 49.3, 5, 5.28, 0.9, 1.45);
  rail(iron, O, N, 47.2, 49.2, 1.4, 5.28, 0.85, 0.2);
  // the south end of the front on the car park: a hipped block, a stretch of plain wall, the block that says HOTEL
  mass(skin, null, W, 42, 46.8, -5, 0.7, 0, 8.8, TALL);
  hipOn(roof, trim, W, 42, 46.8, -5, 0.7, 8.8, 1.3, 0.6);
  stand(b, O, W, 42, 46.8, -5, 0.7, 0, 9.4);
  finish(W, 42, 46.8, 0.7, 5.2, 1.3);
  upright(skin, W, 46.8, 49.4, 0, 5.2, TOP.casino, TALL);
  beam(dark, O, W, 46.8, 49.4, TOP.casino - 0.4, TOP.casino + 0.06, -0.3, 0.4);
  mass(skin, null, W, 49.4, 55.9, -6, 0.9, 0, 10.4, TALL);
  pediment(skin, roof, trim, W, 49.4, 55.9, -6, 0.9, 10.4, 1.7, TALL, 0.7);
  stand(b, O, W, 49.4, 55.9, -6, 0.9, 0, 11);
  finish(W, 49.4, 55.9, 0.9, 5.6, 1.7);
  plate(s, O, names(b).hotel, W, 52.65, 1.02, 9.1, 4.6, 1.2);
  yield 'south end';

  // the balcony on arches along Flamingo Road, the stone up its piers, CASINO on its edge
  const A = BALCONY;
  arcade(skin, N, A.s0, A.s1, A.t0, A.t1, A.y, TALL, A.arches);
  for (const e of [A.s0, A.s1]) {
    beam(pale, O, N, e - 0.3, e + 0.3, A.under, A.y, 0, A.t0);
    returns(skin, N, e, A.t0, A.t1, 0, A.y, TALL, e === A.s0 ? -1 : 1);
  }
  flat(top, N, A.s0, A.s1, 0, A.t1, A.y, 4);
  flat(skin, N, A.s0, A.s1, 0, A.t0, A.under, 6, true);
  const piers = (f: Front, a0: number, a1: number, t0: number, t1: number, arches: readonly (readonly [number, number, number])[], high: number, y0: number, y1: number): void => {
    let from = a0;
    for (const [c, r] of [...arches, [a1 + 0, 0, 0] as const]) {
      mass(stone, stone, f, from - 0.07, c - r + 0.07, t0 - 0.07, t1 + 0.12, 0, high, 4);
      stand(b, O, f, from - 0.07, c - r + 0.07, t0 - 0.07, t1 + 0.12, 0, y1);
      from = c + r;
    }
    for (const [c, r, spring] of arches) hood(dark, f, c, t1 + 0.02, spring, r + 0.12, 0.15);
    stand(b, O, f, a0, a1, t0, t1, y0, y1);
  };
  piers(N, A.s0, A.s1, A.t0, A.t1, A.arches, 1.75, 4.1, A.y);
  stand(b, O, N, A.s0, A.s1, 0, A.t0, A.under, A.y);
  beam(dark, O, N, A.s0 - 0.2, A.s1 + 0.2, A.y - 0.42, A.y + 0.06, A.t1 - 0.1, A.t1 + 0.34);
  beam(dark, O, N, A.s0 - 0.2, A.s1 + 0.2, A.y - 0.7, A.y - 0.42, A.t1 - 0.1, A.t1 + 0.16);
  rail(iron, O, N, A.s0 + 0.1, A.s1 - 0.1, A.t1 + 0.1, A.y + 0.06);
  for (const e of [A.s0 + 0.1, A.s1 - 0.1]) {
    const [p, r] = [on(N, e, 1), on(N, e, A.t1)];
    for (const h of [0.16, 1.01]) iron.bar(new THREE.Vector3(X(p[0]), A.y + h, Z(p[1])), new THREE.Vector3(X(r[0]), A.y + h, Z(r[1])), 0.025, 5);
  }
  plate(s, O, names(b).casino, N, 34.6, A.t1 + 0.42, A.y + 0.1, 9, 2.35);
  for (const at of [23.4, 30.5, 37.5, 44]) lampAt(lamp, glow, N, at, 1.7, A.under);
  yield 'balcony';

  // the roof over the drive before the car park's doors: an arched wall beyond the drive, two square towers, a deck across
  const R = PORTE;
  arcade(skin, W, R.s0, R.s1, R.t0, R.t1, R.y, TALL, R.arches);
  flat(top, W, R.s0, R.s1, 0, R.t1, R.y, 4);
  flat(trim, W, R.s0, R.s1, 0, R.t0, R.under + 0.12, 4, true);
  for (let k = 0; k < 4; k++) beam(pale, O, W, R.s0 + 1.4 + k * 5.3, R.s0 + 4.6 + k * 5.3, R.under + 0.02, R.under + 0.12, 0.6, R.t0 - 0.4);
  for (const e of [R.s0, R.s1]) {
    upright(skin, { a: on(W, e, 0), u: W.n, n: e === R.s0 ? [-W.u[0], -W.u[1]] : W.u }, 0, R.t0, 0, R.under, R.y, TALL);
    beam(dark, O, W, e - 0.22, e + 0.22, R.y - 0.42, R.y + 0.06, 0, R.t1);
  }
  piers(W, R.s0, R.s1, R.t0, R.t1, R.arches, 1.75, 4.5, R.y);
  stand(b, O, W, R.s0, R.s1, 0, R.t0, R.under, R.y);
  for (const e of [R.s0 - 0.5, R.s1 - 1.7]) {
    mass(skin, top, W, e, e + 2.2, R.t0 - 0.2, R.t1 + 0.6, 0, 7.6, TALL);
    mass(stone, stone, W, e - 0.1, e + 2.3, R.t0 - 0.3, R.t1 + 0.72, 0, 1.75, 4);
    cornice(dark, O, W, e, e + 2.2, R.t0 - 0.2, R.t1 + 0.6, 7.6, 0.45);
    stand(b, O, W, e - 0.1, e + 2.3, R.t0 - 0.3, R.t1 + 0.72, 0, 7.6);
  }
  beam(dark, O, W, R.s0, R.s1, R.y - 0.42, R.y + 0.06, R.t1 - 0.1, R.t1 + 0.34);
  rail(iron, O, W, R.s0 + 1.8, R.s1 - 1.8, R.t1 + 0.1, R.y + 0.06);
  plate(s, O, names(b).casino, W, 33, R.t1 + 0.42, R.y + 0.1, 9, 2.35);
  for (const at of [23, 28, 33, 38]) for (const t of [3, 6.5, 10]) lampAt(lamp, glow, W, at, t, R.under);
  yield 'porte cochere';

  // both doors' shut leaves: pictures inside the rooms' boxes, gone when the rooms are there (src/gameplay/openings.ts)
  const leaves = new Faces(O);
  for (const [f, d] of [[N, DOOR], [W, WEST_DOOR]] as const) upright(leaves, f, 27 - d.half, 27 + d.half, -0.15, 0, d.h, d.h);
  leafPicture(b, leaves);
  skin.mesh(b, cream(b));
  yield 'skin';
  stone.mesh(b, ledger(b));
  roof.mesh(b, tiles(b));
  top.mesh(b, flatRoof(b, 'sevens', '#d2cdc2'));
  yield 'roofs';
  tint(b, trim, COAL);
  tint(b, dark, COAL);
  tint(b, iron, 0x1b1a1a);
  yield 'trim';
  tint(b, pale, 0xddd0b2);
  tint(b, closed, 0xd9caa6);
  tint(b, sash, 0xb8a886);
  tint(b, lamp, 'urn');
  machines(b, O, [[1784, 1806, 96, 134, TOP.casino - 0.1], [1792, 1800, 140, 156, TOP.casino - 0.1], [1810, 1820, 90, 126, TOP.casino - 0.1]], 0x9a9a96);
  yield 'machines';
  clearSolid(b, CASINO, O, 0, TOP.casino - 0.1, [], 1.5);
  yield 'solid casino';
  roofFloor(b, CASINO, O, TOP.casino - 0.1);
  yield 'solid roof';
}
const lampAt = (lamp: Pile, glow: Glow, f: Front, s: number, t: number, y: number): void => {
  const [x, z] = on(f, s, t);
  lamp.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), X(x), y - 0.02, Z(z));
  glow.point(X(x), y - 0.3, Z(z), new THREE.Color(0xffc080));
};
/** The four leaves fill their hole once, whatever the wall's own measure. */
function leafPicture(b: DistrictBuilder, f: Faces): void {
  const m = f.mesh(b, doorLeaves(b), false);
  const uv = m!.geometry.attributes.uv as THREE.BufferAttribute;
  const u = 27 / 12;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) > u ? 1 : 0);
}

// ---------------------------------------------------------------- the car park house, the slab of rooms, the motel

function* behind(b: DistrictBuilder, glow: Glow): Generator<string> {
  const T = TOP;
  const height = T.drive + T.decks * T.deck;
  const [cars, wallF, top, soffit] = [new Faces(O), new Faces(O), new Faces(O), new Faces(O)];
  const ground = outward(GARAGE_GROUND);
  cars.band(ground, 0, T.drive - 0.3, 12, T.drive - 0.3, { closed: true, whole: 4 });
  const pts = outward(GARAGE);
  for (let k = 0; k < T.decks; k++) cars.band(pts, T.drive + k * T.deck + 1, T.drive + (k + 1) * T.deck - 0.4, 12, T.deck - 1.4, { closed: true, whole: 4 });
  cars.mesh(b, parked(b));
  yield 'decks';
  for (let i = 0; i < pts.length; i++) {
    const [a, c] = [pts[i], pts[(i + 1) % pts.length]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    for (let k = 0; k <= T.decks; k++) wallF.bar((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, ux, uz, l / 2 + 0.16, 0.16, T.drive + k * T.deck - (k ? 0.4 : 0), T.drive + k * T.deck + 1, 6);
    if (l > 6) for (let s = 0.4; s < l; s += Math.max(4, l / Math.round(l / 9))) wallF.bar(a[0] + ux * s, a[1] + uz * s, ux, uz, 0.32, 0.13, T.drive, height, 6);
    yield 'rails';
  }
  // the drive under it: posts along the street side, its ceiling
  const [d0, d1] = [DRIVE[0], DRIVE[1]];
  const l = Math.hypot(d1[0] - d0[0], d1[1] - d0[1]);
  const [ux, uz] = [(d1[0] - d0[0]) / l, (d1[1] - d0[1]) / l];
  for (let s = 0.5; s < l; s += 9) {
    const [x, z] = [d0[0] + ux * s - uz * 0.4, d0[1] + uz * s + ux * 0.4];
    wallF.bar(x, z, ux, uz, 0.42, 0.32, 0, T.drive, 6);
    b.collider(X(x) - 0.45, X(x) + 0.45, Z(z) - 0.4, Z(z) + 0.4, 0, T.drive, true);
    glow.point(X(x) - uz * 5, T.drive - 0.4, Z(z) + ux * 5, new THREE.Color(0xffe0b0));
  }
  soffit.deck(DRIVE, T.drive, 6, true);
  soffit.mesh(b, stucco(b, 'sevens deck', { day: '#cfc4a8', night: '#6a5a40', cap: '#cfc4a8', foot: '#cfc4a8' }));
  wallF.mesh(b, stucco(b, 'sevens house', { day: '#d8ccb0', night: '#4a4132', cap: '#d8ccb0', foot: '#c8baa0', wash: '255,214,150', power: 0.5 }));
  const roofDeck = new Faces(O);
  roofDeck.deck(GARAGE, height, 10.8);
  roofDeck.mesh(b, stalls(b));
  const [post, head] = [new Pile(), new Pile()];
  for (const [x, z] of [[1836, 76], [1862, 71], [1886, 67], [1842, 96], [1866, 92]] as const) {
    post.add(new THREE.CylinderGeometry(0.08, 0.1, 5, 8), X(x), height + 2.5, Z(z));
    head.add(new THREE.BoxGeometry(1.5, 0.12, 0.34), X(x), height + 5, Z(z));
    b.collider(X(x) - 0.12, X(x) + 0.12, Z(z) - 0.12, Z(z) + 0.12, height, height + 5, true);
    glow.point(X(x), height + 4.9, Z(z), new THREE.Color(0xfff0d0));
  }
  tint(b, post, 'steel');
  tint(b, head, 'lamp');
  yield 'drive';
  // the banner beside the casino, over the way in
  const s = boards(b);
  const north: Front = { a: DRIVE[0], u: [ux, uz], n: [uz, -ux] };
  plate(s, O, s.cell(430, 215, banner), north, 8.4, 0.36, T.drive + 0.6, 14, 7);
  const frame = new Pile();
  for (const [y0, y1] of [[T.drive + 0.35, T.drive + 0.6], [T.drive + 7.6, T.drive + 7.85]] as const) beam(frame, O, north, 1.2, 15.6, y0, y1, 0.1, 0.42);
  for (const e of [1.2, 15.35]) beam(frame, O, north, e, e + 0.25, T.drive + 0.35, T.drive + 7.85, 0.1, 0.42);
  tint(b, frame, COAL);
  yield 'banner';
  clearSolid(b, GARAGE_GROUND, O, 0, T.drive, [], 3);
  yield 'solid ground floor';
  clearSolid(b, GARAGE, O, T.drive, height + 0.9, [], 3);
  yield 'solid decks';

  // the slab: six floors, rooms on both long sides, a strip of red tiles round its head
  const white = { wall: '#efe9da', night: '#4c4336', trim: '#d9d0bc', band: '#e0d8c6', glass: '#3b4a52', ac: '#8f8a80', w: 0.36, h: 0.4, cols: 4 } as const;
  const slab = new Faces(O);
  const tall = 6 * T.floor;
  slab.band(outward(TOWER), 0, tall, 4 * 3.7, tall, { closed: true, whole: 4 });
  slab.mesh(b, roomWall(b, 'sevens tower', { ...white, floors: 6, seed: 777 }));
  const [red, edge] = [new Faces(O), new Faces(O)];
  red.band(outward(TOWER), tall, tall + 0.9, 3, 3, { closed: true });
  edge.band(outward(TOWER), tall + 0.9, tall + 1.25, 4, 4, { closed: true });
  top.deck(TOWER, tall + 1, 8);
  clearSolid(b, TOWER, O, 0, tall + 1.2, [], 2.5);
  yield 'tower';
  // the motel round the pool: three floors, the same strip of tiles
  const rooms = new Faces(O);
  const three = 3 * T.floor;
  // (a way through the west wing to the pool: no wall across it, plain plaster over its mouths)
  const W = WALK;
  const [low, lamps] = [new Faces(O), new Pile()];
  const between = (x: number, z: number): boolean => Math.abs(Math.abs((x - W.a[0]) * W.u[0] + (z - W.a[1]) * W.u[1]) - W.half) < 0.05 && (x - W.a[0]) * W.n[0] + (z - W.a[1]) * W.n[1] < -4;
  const pieces = cutWings(W.half);
  for (const ring of pieces) dress(ring, 0, three, 4 * 3.7, (x, z) => (between(x, z) ? low : rooms));
  const [n, m] = pieces;
  for (const [p, q, side] of [[n[1], m[0], 1], [n[2], m[m.length - 1], -1]] as const) facing(low, [p[0], W.h, p[1]], [q[0], W.h, q[1]], [q[0], three, q[1]], [p[0], three, p[1]], [W.n[0] * side, 0, W.n[1] * side], 0, 0.27, 0.2, 0.8);
  low.deck([n[1], m[0], m[m.length - 1], n[2]], W.h, 6, true);
  low.mesh(b, stucco(b, 'sevens walk', { day: '#e9dfc8', night: '#6a5a44', cap: '#e9dfc8', foot: '#e9dfc8', wash: '255,214,150', power: 0.5 }));
  for (const t of [2, 7, 12, 17]) lampAt(lamps, glow, W, 0, -t, W.h);
  tint(b, lamps, 'lamp');
  for (const f of [{ a: W.a, u: W.u, n: W.n }, { a: on(W, 0, -W.long), u: W.u, n: [-W.n[0], -W.n[1]] as P }]) plate(s, O, s.cell(120, 40, neon(['POOL'])), f, 0, 0.12, W.h + 0.3, 2.4, 0.8);
  yield 'rooms';
  rooms.mesh(b, roomWall(b, 'sevens rooms', { ...white, wall: '#e9dfc8', floors: 3, seed: 1977 }));
  red.band(outward(WINGS), three, three + 0.85, 3, 3, { closed: true });
  edge.band(outward(WINGS), three + 0.85, three + 1.15, 4, 4, { closed: true });
  top.deck(WINGS, three + 0.9, 8);
  red.mesh(b, tiles(b));
  tint(b, edge, 0xe9e2d2);
  top.mesh(b, flatRoof(b, 'sevens white', '#e2dfd8'));
  machines(b, O, [[1814, 1826, 150, 196, three + 0.9], [1884, 1896, 110, 176, three + 0.9], [1840, 1872, 112, 121, tall + 1]], 0x9a9a96);
  yield 'wings';
  // white fins between every fourth room, on the pool's side and the street's
  const fins = new Pile();
  for (const [ring, y] of [[WINGS, three + 1.15], [TOWER, tall + 1.25]] as const) {
    const w = outward(ring);
    for (let i = 0; i < w.length; i++) {
      const [a, c] = [w[i], w[(i + 1) % w.length]];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 12) continue;
      const n = Math.round(len / 14.8);
      for (let k = 0; k <= n; k++) fins.add(new THREE.BoxGeometry(0.34, y, 0.6), X(a[0] + ((c[0] - a[0]) * k) / n), y / 2, Z(a[1] + ((c[1] - a[1]) * k) / n), 0, -Math.atan2(c[1] - a[1], c[0] - a[0]));
    }
  }
  tint(b, fins, 0xe6dfce);
  for (const ring of cutWings(3.5)) clearSolid(b, ring, O, 0, W.h, [], 2.5);
  for (const k of [-1, 1]) stand(b, O, W, k > 0 ? W.half : -W.half - 2.4, k > 0 ? W.half + 2.4 : -W.half, -W.long + 0.1, 0, 0, W.h);
  yield 'solid ground';
  clearSolid(b, WINGS, O, W.h, three + 1, [], 2.5);
  yield 'solid wings';
}

// ---------------------------------------------------------------- the sign on the corner

function* corner(b: DistrictBuilder, glow: Glow): Generator<string> {
  const F: Front = SIGN;
  const back: Front = { a: F.a, u: F.u, n: [-F.n[0], -F.n[1]] };
  const [red, dark, roof, trim] = [new Pile(), new Pile(), new Faces(O), new Faces(O)];
  for (const s of [-2.5, 2.5]) beam(red, O, F, s - 0.45, s + 0.45, 0, 13, -0.45, 0.45);
  beam(dark, O, F, -3.6, 3.6, 8.9, 13, -0.6, 0.6); // the screen's box
  beam(red, O, F, -3.9, 3.9, 4.6, 8.5, -0.5, 0.5); // the reader board's
  // the crown: a red box with its lower corners cut in and a wider brow, tiles on it
  beam(red, O, F, -4.4, 4.4, 14.2, 18.4, -0.85, 0.85);
  beam(red, O, F, -3.8, 3.8, 13.4, 14.2, -0.85, 0.85);
  beam(red, O, F, -4.9, 4.9, 17.6, 18.4, -1, 1);
  hipOn(roof, trim, F, -4.1, 4.1, -0.7, 0.7, 18.7, 1.3, 0.5);
  tint(b, red, 0x9c1c22);
  tint(b, dark, 0x1c1c20);
  tint(b, trim, 0x7a1a1c);
  roof.mesh(b, tiles(b));
  yield 'posts';
  const s = boards(b);
  const [name, board] = [s.cell(400, 190, crown), s.cell(400, 200, reader)];
  const screen = led(b, { w: 6.8, h: 3.8, px: 64, hold: 7, pages: [
    { move: 'rays', change: 'wipe', paint: page('$2.77', 'PINTS, SHOTS & MARGARITAS', '#a01c24', '#ffe08a') },
    { move: 'sparkle', change: 'fade', paint: page('STEAK & EGGS', 'STERLING SPOON CAFÉ', '#7a4a14', '#fff0c8') },
    { move: 'bars', change: 'push', paint: page('BLACK SEVENS', 'LIVE GAMES ALL NIGHT', '#14283c', '#c8e4f4') },
    { move: 'still', change: 'blinds', paint: page('FREE PARKING', 'LOCALS PARK HERE', '#1c4a2c', '#ffffff') },
  ] });
  for (const f of [F, back]) {
    plate(s, O, name, f, 0, 0.9, 13.5, 8.4, 4);
    plate(s, O, board, f, 0, 0.55, 4.65, 7.7, 3.8);
    const k = right(f) * 3.4;
    const at = (d: number, y: number): [number, number, number] => { const [x, z] = on(f, d, 0.64); return [x, y, z]; };
    screen.on(ledPart(O, at(-k, 9.05), at(k, 9.05), at(k, 12.85), at(-k, 12.85), 0, 1, 0, 1));
    const [x, z] = on(f, 0, 2);
    glow.point(X(x), 16, Z(z), new THREE.Color(0xff5a4a));
  }
  for (const e of [-2.5, 2.5]) stand(b, O, F, e - 0.45, e + 0.45, -0.45, 0.45, 0, 13);
  stand(b, O, F, -4.9, 4.9, -0.9, 0.9, 4.6, 18.6);
  yield 'sign';

  // paving under both roofs and before them, red kerbs, planted ground
  const paved = new Faces(O);
  const strip = (f: Front, s0: number, s1: number, t0: number, t1: number): void => paved.deck([on(f, s0, t0), on(f, s1, t0), on(f, s1, t1), on(f, s0, t1)], PAVED_Y, 3);
  strip(NORTH_FRONT, -1, 50, 0, 7.4);
  strip(WEST_FRONT, 8.4, 56, 0, 5.4);
  strip(WEST_FRONT, 18, 43, 12.1, 14.9);
  strip(WALK, -WALK.half, WALK.half, -WALK.long - 2.6, 0.3);
  paved.mesh(b, forecourt(b, '#c0ab8e', '#a08a6c'), false);
  const kerb = new Pile();
  beam(kerb, O, NORTH_FRONT, -1, 50, 0, 0.13, 7.3, 7.5);
  beam(kerb, O, WEST_FRONT, 8.4, 56, 0, 0.13, 5.3, 5.48);
  tint(b, kerb, 0xa8281f);
  yield 'paving';
  yield* beds(b, O, BEDS, '#7a6248', [0xb8323a, 0xe8d8a0]);
  // tall pots with a clipped ball by both doors
  const [pot, ball] = [new Pile(), new Pile()];
  for (const [f, d] of [[NORTH_FRONT, 1.1], [WEST_FRONT, 1.1]] as const) for (const k of [-1, 1]) {
    const [x, z] = on(f, 27 + k * 3.5, d);
    pot.add(new THREE.CylinderGeometry(0.42, 0.28, 0.85, 14), X(x), 0.42, Z(z));
    ball.add(new THREE.IcosahedronGeometry(0.52, 2), X(x), 1.2, Z(z));
    b.collider(X(x) - 0.4, X(x) + 0.4, Z(z) - 0.4, Z(z) + 0.4, 0, 1.4, false);
  }
  tint(b, pot, 0xa8552e);
  tint(b, ball, 0x4c6a34);
  yield 'pots';
  // the pool court: grey deck, a round-cornered pool to wade in, white loungers' shades of blue canvas
  const court = new Faces(O);
  court.deck([[1832.4, 184], [1828.4, 166], [1822.4, 139], [1826.8, 131], [1879.4, 121.4], [1880.8, 172.4]], 0.035, 3);
  court.mesh(b, once(b, 'sevens court', () => std(b, { map: picture(b, 128, 128, (g) => {
    fill(g, '#96989a', 0, 0, 128, 128);
    for (let i = 0; i < 260; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(60,60,70,0.08)', (i * 37) % 128, (i * 53) % 128, 3, 2);
  }), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), false);
  const Q = POOL;
  const shape = (d: number): P[] => Array.from({ length: 40 }, (_, i): P => {
    const a = (i / 40) * Math.PI * 2;
    const p = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.45;
    return [Q.x + p(Math.cos(a)) * (Q.hx + d), Q.z + p(Math.sin(a)) * (Q.hz + d)];
  });
  const [rim, wet] = [new Faces(O), new Faces(O)];
  rim.band(outward(shape(0.45)), 0, 0.34, 4, 4, { closed: true });
  rim.band(outward(shape(0)), 0, 0.34, 4, 4, { closed: true, flip: true });
  const [inner, outer] = [shape(0), shape(0.45)];
  inner.forEach((p, i) => {
    const j = (i + 1) % inner.length;
    facing(rim, [p[0], 0.34, p[1]], [inner[j][0], 0.34, inner[j][1]], [outer[j][0], 0.34, outer[j][1]], [outer[i][0], 0.34, outer[i][1]], [0, 1, 0]);
  });
  tint(b, rim, 0xd9d4c8);
  wet.deck(shape(0.02), 0.24, 5);
  const water = b.res.material(waterMaterial(b.res, true, { color: 0x49c8dc }));
  water.emissive.setHex(0x2ab4c8);
  b.nightGlow(water, 0.04, 0.5);
  const surface = wet.mesh(b, water, false);
  if (surface) surface.onBeforeRender = driftWater;
  b.waterZones.push({ name: 'Silver Sevens pool', minX: Q.x - Q.hx + 0.3, maxX: Q.x + Q.hx - 0.3, minZ: Q.z - Q.hz + 0.3, maxZ: Q.z + Q.hz - 0.3, y: 0.24 }); // (world metres, unlike the rest)
  yield 'pool';
  // lamps on short posts round it
  const [stem, globe] = [new Pile(), new Pile()];
  for (const [x, z] of [[1834, 140], [1836.4, 160], [1856, 164.6], [1874.6, 150], [1872.6, 129.4], [1848, 134]] as const) {
    stem.add(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8), X(x), 1.3, Z(z));
    globe.add(new THREE.SphereGeometry(0.2, 12, 8), X(x), 2.75, Z(z));
    glow.point(X(x), 2.75, Z(z), new THREE.Color(0xffdca0));
    b.collider(X(x) - 0.12, X(x) + 0.12, Z(z) - 0.12, Z(z) + 0.12, 0, 2.9, true);
  }
  tint(b, stem, 'steel');
  tint(b, globe, 'lamp');
  // blue canvas shades by it, each over a lounger he can have
  const [shade, post, cloth] = [new Pile(), new Pile(), new Pile()];
  for (const [x, z] of [[1842, 143.4], [1870.4, 160], [1850, 162.4], [1860, 139.4]] as const) {
    shade.add(new THREE.ConeGeometry(1.9, 0.7, 4, 1), X(x), 2.6, Z(z), 0, Math.PI / 4);
    post.add(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), X(x), 1.15, Z(z));
    for (const k of [-1, 1]) {
      cloth.add(new THREE.BoxGeometry(0.66, 0.07, 1.3), X(x + k * 0.8), 0.3, Z(z + 0.2));
      cloth.add(new THREE.BoxGeometry(0.66, 0.07, 0.75), X(x + k * 0.8), 0.5, Z(z - 0.72), 0.65);
      for (const e of [-0.45, 0.75]) post.add(new THREE.BoxGeometry(0.6, 0.27, 0.05), X(x + k * 0.8), 0.135, Z(z + e));
      b.seat({ kind: 'lounger', x: X(x + k * 0.8), y: 0, z: Z(z + 0.2), h: 0.34, yaw: 0, furniture: true, reach: 1.4 });
    }
    b.collider(X(x) - 0.1, X(x) + 0.1, Z(z) - 0.1, Z(z) + 0.1, 0, 2.3, true);
  }
  tint(b, shade, 0x2a6ec0);
  tint(b, cloth, 0x3fa0b0);
  tint(b, post, 'steel');
  const spot = (f: Front, at: number, t: number, yaw: number, pose: 'phone' | 'talk' | 'free' | 'pockets') => { const [x, z] = on(f, at, t); return { x: X(x), y: 0, z: Z(z), yaw, pose }; };
  standers(b, 'sevens-doors', [spot(NORTH_FRONT, 23, 2, 2.6, 'phone'), spot(NORTH_FRONT, 31, 5.6, 0.6, 'talk'), spot(NORTH_FRONT, 32, 5.9, -2.2, 'free'), spot(WEST_FRONT, 31.6, 3.4, -1.2, 'pockets')]);
  yield 'grounds';
  yield* finishBoards(b);
  yield 'boards';
}

/** The top deck of the car park house: stalls either side of an aisle, ten metres and a bit a picture. */
const stalls = (b: DistrictBuilder) => once(b, 'sevens stalls', () => std(b, { map: picture(b, 256, 256, (g) => {
  fill(g, '#a8a49a', 0, 0, 256, 256);
  for (let i = 0; i < 700; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(40,36,30,0.08)', (i * 97) % 256, (i * 57) % 256, 4, 3);
  for (let i = 0; i < 4; i++) for (const y of [0, 168]) fill(g, '#ece8dc', i * 64, y, 3, 88);
  for (let i = 0; i < 5; i++) if (i !== 2) fill(g, 'rgba(30,26,22,0.22)', i * 51 + 22, 214, 22, 14);
}), roughness: 0.96 }));

function* green(b: DistrictBuilder, blocked: (x: number, z: number, radius: number) => boolean): Generator<string> {
  yield* plant(b, [...DATES.map(([x, z, h]) => [DATE, x, z, h]), ...FANS.map(([x, z, h]) => [FAN, x, z, h]), ...SHRUBS.map(([x, z, r]) => [SHRUB, x, z, r])].flat(), O, blocked);
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ways = await lanes();
  return raiseDistrict(await clearing(registry), {
    id: 'hero-silver-sevens',
    zone: 'Silver Sevens',
    origin: ORIGIN,
    site: { x0: 1704, x1: 1904, z0: 50, z1: 206 },
    seenFrom: 360,
    near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 90000, geometryMB: 5, canvasMB: 30 },
    pieces: [casino, behind, corner, (b) => green(b, (x, z, r) => ways.blocks(x, z, r))],
  });
}
