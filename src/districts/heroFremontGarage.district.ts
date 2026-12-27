// The Fremont Street Experience's garage (`?district=heroFremontGarage`), after photographs: a white concrete frame with red rails, Walgreens on the corner of the
// Boulevard, the tavern under its eighty-foot pint at 4th Street, two bars between them, and the ground floor, which Lou can walk into and drive out of. Where:
// fremontGaragePlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { HEADROOM } from '../world/laneBoxes.ts';
import '../world/frontageCatalogs.ts';
import './heroFremontGarageMenu.ts';
import { BLOCK_FONT, HAND_FONT, SLAB_FONT, words } from './boneyardKit.ts';
import { raised, snug } from './civicKit.ts';
import { curved, outward } from './curvedKit.ts';
import * as S from './fremontGaragePlan.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, plate, solidRing, wall } from './heroChapelKit.ts';
import type { P2 } from './heroFaces.ts';
import * as A from './heroFremontGarageArt.ts';
import { parking } from './heroNeonopolisArt.ts';
import { clearing, lanes } from './laneClear.ts';
import { NEONOPOLIS } from './neonopolisPlan.ts';
import type { Cell, Paint } from './placeKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';

const ME = S.GARAGE;
const M = new Frame(NEONOPOLIS.origin.x - ME.origin.x, NEONOPOLIS.origin.z - ME.origin.z, ME.yaw);
const WHITE = 0xe6e3dc;
const RED = 0xa82a30;
const TILE = 0x8e1f26;
const at = (ring: readonly (readonly [number, number])[]): P2[] => ring.map(([u, v]) => M.g(u, v));
/** Wall i of the outline, its left end to its right as somebody before it sees it, and its length. */
function side(ring: readonly (readonly [number, number])[], i: number): [Frame, number] {
  const [a, c] = [ring[(i + 1) % ring.length], ring[i]];
  const [du, dv] = [c[0] - a[0], c[1] - a[1]];
  return [M.at(a[0], a[1], Math.atan2(-dv, du)), Math.hypot(du, dv)];
}
const [FREMONT, BOULEVARD, STAIR_S, STAIR_W, FOURTH] = [0, 1, 4, 5, 6];
const bays = (len: number): number => Math.max(1, Math.round(len / 8.7));
/** Where pier j of a front stands, from its left end. */
const pier = (i: number, j: number, w: number): number => (i === FOURTH && j === S.DRIVE.bay ? S.DRIVE.pier - S.RING[0][1] : j * w);
/** Whose bays the shops are, by front: how many from its left end and from its right. */
const TAKEN: Readonly<Record<number, readonly [number, number]>> = { [FREMONT]: [3, 3], [BOULEVARD]: [0, 4], [FOURTH]: [2, 0] };

function* frame(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const pictures = [0, 1, 2, 3].map((n) => k.art.cell(236, 78, A.cars(n + 1)));
  // (the corner of the upper floors is left out where the big glass stands)
  const [NOTCH, SILL] = [4.65, 7.82];
  const open = (i: number, l: number, len: number): [number, number] => [i === FOURTH && l > 1 ? NOTCH : 0, i === FREMONT && l > 1 ? len - NOTCH : len];
  const [first] = S.RING;
  const above = [[first[0], first[1] + NOTCH], [first[0] + NOTCH, first[1]], ...S.RING.slice(1)] as const;
  for (let i = 0; i < S.RING.length; i++) {
    const [F, len] = side(S.RING, i);
    const n = bays(len);
    const w = len / n;
    const [left, right] = TAKEN[i] ?? [0, 0];
    const stair = i === STAIR_S || i === STAIR_W;
    const corner = (j: number): boolean => (i === FOURTH && j === 0) || (i === FREMONT && j === n);
    for (let j = 0; j <= n; j++) box(k.plain, F, pier(i, j, w) - 0.4, pier(i, j, w) + 0.4, 0, corner(j) ? SILL : S.TOP, -0.8, 0.32, WHITE);
    for (const [l, y] of S.DECKS.entries()) {
      const [u0, u1] = open(i, l, len);
      const edge = (a: number, z: number, low: number, high: number): void => box(k.plain, F, a, z, low, high, -0.45, 0.06, l === 3 ? WHITE : 0xd6d3cb);
      if (l === 0 && i === FOURTH) {
        // over the drive it stops higher, as a header for its two signs: what hangs under a truck's height there is cut away (laneClear.ts)
        const [d0, d1] = [pier(i, S.DRIVE.bay, w), pier(i, S.DRIVE.bay + 1, w)];
        edge(u0, d0, y - 0.62, y + 0.22);
        edge(d1, u1, y - 0.62, y + 0.22);
        edge(d0, d1, HEADROOM + 0.04, y + 1.45);
        k.plain.flat([F.g(d0, 0), F.g(d1, 0), F.g(d1, -9), F.g(d0, -9)], HEADROOM + 0.05, false, 0x7d7b75);
      } else edge(u0, u1, y - 0.62, l === 3 ? S.TOP : y + 0.22);
      if (l === 3) continue;
      // the red rail, where there is no shop's wall before this floor
      const [a, z] = l ? [0, n] : [left, n - right];
      if (z <= a) continue;
      const [r0, r1] = open(i, l + 1, len);
      for (const h of [0.55, 0.85, 1.2]) k.metal.bar(F.p(Math.max(r0, a * w), y + h, -0.1), F.p(Math.min(r1, z * w), y + h, -0.1), h > 1 ? 0.1 : 0.05, RED);
      for (let j = a * 4; j <= z * 4; j++) if ((j * w) / 4 >= r0 && (j * w) / 4 <= r1 + 0.01) k.metal.bar(F.p((j * w) / 4, y + 0.2, -0.1), F.p((j * w) / 4, y + 1.2, -0.1), 0.07, RED);
    }
    if (stair) continue;
    // a shop's wall goes on up to the second floor's sill
    for (const [a, z] of [[0, left], [n - right, n]] as const) if (z > a) wall(k.plain, F, a * w, 0.1, z * w, 0.1, 0, 7.4, WHITE);
    yield 'garage front';
  }
  // the floors, and what is parked on them, seven metres in
  const inner = [[-46.2, 83.7], [27.9, 83.8], [27.1, 190.5], [-40, 190.1], [-46, 183.8]] as const;
  for (const [l, y] of S.DECKS.entries()) {
    const deck = at(l > 1 ? above : S.RING);
    k.plain.flat(deck, y - 0.6, false, 0x7d7b75);
    k.plain.flat(deck, y, true, l === 3 ? 0xb4b0a6 : 0x6f6d68);
    if (l === 3) continue;
    for (let i = 0; i < inner.length; i++) {
      const [F, len] = side(inner, i);
      const n = bays(len);
      for (let j = 0; j < n; j++) {
        hangCell(k.art, pictures[(j * 3 + l * 2 + i) % 4], F, ((j + 0.5) * len) / n, y, len / n, 2.4, 0);
        if (j % 2 === l % 2) box(k.lamp, F, ((j + 0.5) * len) / n - 0.7, ((j + 0.5) * len) / n + 0.7, y + 2.28, y + 2.38, 3.2, 3.4, 0xfff0c8);
      }
    }
    yield 'garage floors';
  }
  solidRing(b, at(S.RING), S.DECKS[0] - 0.62, SILL);
  solidRing(b, at(above), SILL, S.DECKS[3]);
  solidRing(b, at(S.CORE), 0, S.DECKS[0] - 0.62);
  for (let i = 0; i < S.RING.length; i++) {
    const [F, len] = side(S.RING, i);
    snug(b, F, ...open(i, 3, len), -0.45, 0.06, S.DECKS[3], S.TOP, 0.4);
  }
  yield 'garage solid';
}

function* ground(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  // the walls behind the parked cars, a yellow line along their foot
  for (let i = 2; i < S.CORE.length - 1; i++) {
    const [F, len] = side(S.CORE, i);
    wall(k.plain, F, 0, 0, len, 0, 0, 4, 0xa9a59b);
    box(k.plain, F, 0, len, 0.9, 1.05, 0, 0.02, 0xe0b32a);
    const n = Math.round(len / 9);
    for (let j = 0; j < n; j++) box(k.lamp, F, ((j + 0.5) * len) / n - 0.8, ((j + 0.5) * len) / n + 0.8, 3.86, 3.96, 6, 6.2, 0xfff0c8);
  }
  yield 'garage aisle';
  const wire = k.art.cell(250, 110, A.fence);
  for (const i of [BOULEVARD, 2, 3, FOURTH]) {
    const [F, len] = side(S.RING, i);
    const n = bays(len);
    const w = len / n;
    const [left, right] = TAKEN[i] ?? [0, 0];
    for (let j = 0; j <= n; j++) snug(b, F, Math.max(0, pier(i, j, w) - 0.4), Math.min(len, pier(i, j, w) + 0.4), -0.8, 0.32, 0, 4, 0.4, true);
    for (let j = left; j < n - right; j++) {
      const [u0, u1] = [pier(i, j, w), pier(i, j + 1, w)];
      if (i !== FOURTH || j !== S.DRIVE.bay) {
        hangCell(k.art, wire, F, (u0 + u1) / 2, 0.05, u1 - u0 - 0.8, 3.7, -0.2);
        snug(b, F, u0 + 0.4, u1 - 0.4, -0.35, -0.05, 0, 3.9, 0.3, true);
        continue;
      }
      // in on the one side, out on the other: a board over each, a yellow curb between them with the ticket box, both arms up
      const u = S.DRIVE.island - S.RING[0][1];
      for (const [word, tone, m] of [['EXIT', '#ff6a4a', (u0 + u) / 2], ['ENTER', '#7dff8a', (u + u1) / 2]] as const) {
        hangCell(k.art, k.art.cell(170, 34, A.lane(word, tone)), F, m, 5, 4.2, 0.84, 0.2);
        box(k.plain, F, m - 2.1, m + 2.1, 5, 5.84, 0.02, 0.19, 0x22252a);
      }
      box(k.plain, F, u - 0.45, u + 0.45, 0, 0.18, -5.4, -1.2, 0xe8b820);
      box(k.plain, F, u - 0.22, u + 0.22, 0.18, 1.35, -3, -2.6, 0xd8dade);
      box(k.lamp, F, u - 0.15, u + 0.15, 1, 1.25, -2.6, -2.57, 0x7dff8a);
      box(k.plain, F, u - 0.18, u + 0.18, 0.18, 1.1, -4.4, -4.05, 0xe8b820);
      for (const s of [-1, 1]) for (let q = 0; q < 5; q++) k.plain.bar(F.p(u + s * (0.1 + q * 0.06), 1 + q * 0.55, -4.2), F.p(u + s * (0.16 + q * 0.06), 1.55 + q * 0.55, -4.2), 0.1, q % 2 ? 0xc8262c : 0xf4f2ee);
      snug(b, F, u - 0.45, u + 0.45, -5.4, -1.2, 0, 0.18, 0.4);
      snug(b, F, u - 0.24, u + 0.24, -4.4, -2.6, 0.18, 1.35, 0.3);
    }
    yield 'garage ground';
  }
  const [W] = side(S.RING, FOURTH);
  hangCell(k.art, k.art.cell(250, 100, A.rates), W, 52.6, 5.05, 7.4, 2.4, 0.4);
  const arrow = k.art.cell(100, 330, parking);
  const P = W.at(110.6, 0.4);
  box(k.plain, P, -0.12, 0.12, 6.3, 13, 0, 1.75, 0x1f6f7c);
  for (const s of [-1, 1]) hangCell(k.art, arrow, P.at(s * 0.14, 0.95, (s * Math.PI) / 2), 0, 5.8, 1.9, 7, 0.01);
  // the red stair in its corner, shut at the foot
  const Q = M.at(-50.1, 194);
  for (const [u, v] of [[-2.7, -2.7], [2.7, -2.7], [2.7, 2.6], [-2.7, 2.6]] as const) box(k.plain, Q, u - 0.12, u + 0.12, 0, S.TOP + 1.2, v - 0.12, v + 0.12, RED);
  const half = S.DECKS[3] / 9;
  for (let i = 0; i < 9; i++) {
    const [u, s, y] = [i % 2 ? 1.25 : -1.25, i % 2 ? 1 : -1, i * half];
    for (const e of [-1.05, 1.05]) {
      k.plain.bar(Q.p(u + e, y + 0.05, -s * 1.5), Q.p(u + e, y + half, s * 1.5), 0.2, RED);
      k.plain.bar(Q.p(u + e, y + 1.05, -s * 1.5), Q.p(u + e, y + half + 1, s * 1.5), 0.07, RED);
    }
    for (let j = 1; j < 8; j++) box(k.plain, Q, u - 1, u + 1, y + (half * j) / 8 - 0.04, y + (half * j) / 8, -s * 1.5 + (s * 3 * j) / 8 - 0.16, -s * 1.5 + (s * 3 * j) / 8 + 0.16, 0x8c2228);
    box(k.plain, Q, -2.6, 2.6, y + half - 0.1, y + half, s > 0 ? 1.5 : -2.6, s > 0 ? 2.6 : -1.5, 0x8c2228);
  }
  yield 'garage stair';
  for (const turn of [0, -Math.PI / 2]) hangCell(k.art, wire, Q.at(0, 0, turn), 0, 0.02, 5.3, 2.4, 2.68);
  const F = Q.at(0, 0, 0);
  snug(b, F, -2.8, 2.8, -2.8, 2.75, 0, S.TOP, 0.4, true);
}

function* shops(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [N, n] = side(S.RING, FREMONT);
  const [E, e] = side(S.RING, BOULEVARD);
  const [W] = side(S.RING, FOURTH);
  const [wn, we] = [n / bays(n), e / bays(e)];
  // ---- Walgreens round the corner: windows between red tiles, tin awnings, the name in tubes on the white
  const [glass, tin] = [k.art.cell(260, 104, A.windows), k.art.cell(150, 46, A.awning)];
  const hood = (F: Frame, u0: number, u1: number): void => {
    k.art.quad(tin, F.p(u0, 4.2, 0.2), F.p(u1, 4.2, 0.2), F.p(u1, 3.05, 1.75), F.p(u0, 3.05, 1.75));
    for (const u of [u0, u1]) k.metal.tri(F.p(u, 4.2, 0.2), F.p(u, 3.05, 1.75), F.p(u, 3.05, 0.2), TILE), k.metal.tri(F.p(u, 4.2, 0.2), F.p(u, 3.05, 0.2), F.p(u, 3.05, 1.75), TILE);
  };
  const post = (F: Frame, u: number): void => {
    box(k.plain, F, u - 0.55, u + 0.55, 0, 3.4, 0, 0.42, TILE);
    box(k.plain, F, u - 0.56, u + 0.56, 1, 1.12, 0, 0.44, 0xb9b4aa);
  };
  const dark = (F: Frame, u0: number, u1: number): void => box(k.metal, F, u0, u1, 4.55, 5.35, 0.1, 0.16, 0x23272c);
  for (let j = 0; j < 3; j++) {
    hangCell(k.art, glass, N, (j + 0.5) * wn, 0.02, wn - 0.9, 3.3, 0.16);
    hood(N, j * wn + 0.5, (j + 1) * wn - 0.5);
    dark(N, j * wn + 0.5, (j + 1) * wn - 0.5);
    post(N, (j + 1) * wn);
  }
  const first = bays(e) - 4;
  for (let j = first; j < first + 3; j++) {
    hangCell(k.art, glass, E, (j + 0.5) * we, 0.02, we - 0.9, 3.3, 0.16);
    hood(E, j * we + 0.5, (j + 1) * we - 0.5);
    dark(E, j * we + 0.5, (j + 1) * we - 0.5);
    post(E, j * we);
  }
  yield 'walgreens windows';
  const d = (first + 3.5) * we;
  hangCell(k.art, k.art.cell(220, 150, A.doors), E, d - 0.2, 0.02, 5.4, 3.5, 0.18);
  post(E, d - 3.6);
  post(E, d + 3.3);
  dark(E, d - 3.8, d + 3.8);
  const bow = Array.from({ length: 13 }, (_, i): P2 => [d - 0.2 + Math.cos((i / 12) * Math.PI) * 3.6, 3.5 + Math.sin((i / 12) * Math.PI) * 1.15]);
  plate(k.metal, E, [...bow, [d - 3.4, 3.4], [d + 3, 3.4]], 1.9, RED, 1.75, 0x7c1a20);
  for (const [F, u] of [[E, d - 7.4], [N, wn * 1.55]] as const) {
    raised(k, F, words('Walgreens', HAND_FONT, 7.6, 2), u, 6.45, 0.3, 0.14, 0xff7a2a, 0xa83a10);
    for (const y of [5.6, 7.25]) k.lamp.bar(F.p(u - 9, y, 0.2), F.p(u + 8, y, 0.2), 0.07, 0x4a8aff);
  }
  raised(k, E, words('24-HR', BLOCK_FONT, 1.9, 0.5), d - 4.8, 4.25, 0.3, 0.1, 0xff5a3a, 0x8a1c10, k.lamp);
  const C = M.at(35.5, 76.3, Math.PI * 0.75);
  box(k.plain, C, -0.14, 0.14, 4.6, 8.6, -0.1, 2.3, 0xf4f2ee);
  const flag = k.art.cell(120, 206, A.flag);
  for (const s of [-1, 1]) hangCell(k.art, flag, C.at(s * 0.16, 1.1, (s * Math.PI) / 2), 0, 4.6, 2.3, 4, 0.01);
  yield 'walgreens doors';
  // ---- the bars between, and the tavern round the other corner
  const bar = (F: Frame, u: number, w: number, look: Paint, px = 300): void => {
    const cell: Cell = k.art.cell(px, (px * 4.3) / w, look);
    hangCell(k.art, cell, F, u, 0.02, w, 4.3, 0.34);
    for (const s of [-1, 1]) box(k.plain, F, u + s * (w / 2) - 0.12, u + s * (w / 2) + 0.12, 0, 4.4, 0, 0.42, 0x2a2622);
    box(k.plain, F, u - w / 2 - 0.12, u + w / 2 + 0.12, 4.3, 4.55, 0, 0.6, 0x2a2622);
  };
  const place = (u: number): number => 34.92 - u; // (Fremont's front runs from the Boulevard)
  bar(N, place(S.DOORS.brass.u), wn - 1, A.front({ name: 'BRASS LOUNGE', sub: 'COCKTAILS  •  NO SUNLIGHT', wood: '#17130f', board: '#231a10', ink: '#e2b85a', door: true }));
  bar(N, place(-4.5), wn - 1, A.front({ name: 'MICKIE FINNZ', sub: 'FISH HOUSE & BAR', wood: '#1c5a8a', board: '#f2c230', ink: '#123a62' }));
  bar(N, place(S.DOORS.mickie.u), wn - 1, A.front({ name: 'MICKIE FINNZ', sub: 'TACOS  •  BUCKETS  •  SAND', wood: '#1c5a8a', board: '#f2c230', ink: '#123a62', door: true }));
  bar(N, place(-22.3), wn - 1, A.front({ name: 'ALOHA, FREMONT', sub: 'THE PATIO IS ON THE OTHER SIDE OF THE GLASS', wood: '#7a4a22', board: '#1f7a5a', ink: '#ffe9a0' }));
  yield 'fremont bars';
  const green = { name: 'HENNESSEY’S TAVERN', sub: 'EST. BEFORE LUNCH', wood: '#123c26', board: '#0d2c1c', ink: '#e8c65a' };
  bar(N, place(-31.1), wn - 1, A.front(green));
  bar(N, place(S.DOORS.tavern.u) - 4.2, wn - 1, A.front({ ...green, sub: 'PINTS  •  PIES  •  THE GLASS', door: true }));
  const w4 = side(S.RING, FOURTH)[1] / bays(side(S.RING, FOURTH)[1]);
  for (const j of [0, 1]) bar(W, (j + 0.5) * w4, w4 - 1, A.front(green));
  yield 'tavern';
}

/** The big glass: dark at the foot, purple where the light gets in, a head on it. */
function* pint(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { u, v, y0, y1, r0, r1 } = S.PINT;
  const N = 32;
  const layer = (f: typeof k.plain, a: number, z: number, ra: number, rz: number, tone: number): void => {
    for (let i = 0; i < N; i++) {
      const p = (n: number, r: number, y: number) => M.p(u + Math.cos((n / N) * 6.2832) * r, y, v + Math.sin((n / N) * 6.2832) * r);
      f.quad(p(i + 1, ra, a), p(i, ra, a), p(i, rz, z), p(i + 1, rz, z), tone, 0, 0, 0, 0);
    }
  };
  const wide = (y: number): number => r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  const foam = y1 - 4.2;
  const tones = [0x1a0d0c, 0x1d0f0f, 0x221114, 0x28131a, 0x301622, 0x3a1a2c, 0x4a2238];
  for (const [i, tone] of tones.entries()) {
    const [a, z] = [y0 + ((foam - y0) * i) / tones.length, y0 + ((foam - y0) * (i + 1)) / tones.length];
    layer(k.metal, a, z, wide(a), wide(z), tone);
    layer(k.metal, z - 0.07, z + 0.07, wide(z) + 0.05, wide(z) + 0.05, 0x7a6a72);
  }
  yield 'pint';
  layer(k.lamp, foam, foam + 1.1, wide(foam), wide(foam) + 0.25, 0xd8c49a);
  layer(k.lamp, foam + 1.1, y1 - 0.8, wide(foam) + 0.25, r1 + 0.32, 0xf2e8cc);
  layer(k.lamp, y1 - 0.8, y1, r1 + 0.32, r1 - 0.25, 0xfdf7e4);
  k.plain.flat(Array.from({ length: N }, (_, i): P2 => M.g(u + Math.cos((i / N) * 6.2832) * (r1 - 0.25), v + Math.sin((i / N) * 6.2832) * (r1 - 0.25))), y1, true, 0xfdf7e4);
  k.plain.flat(Array.from({ length: N }, (_, i): P2 => M.g(u + Math.cos((i / N) * 6.2832) * r0, v + Math.sin((i / N) * 6.2832) * r0)), y0, false, 0x1a0d0c);
  for (let i = 0; i < N; i++) for (const y of [y0 + 0.1, foam]) {
    const p = (n: number) => M.p(u + Math.cos((n / N) * 6.2832) * (wide(y) + 0.09), y, v + Math.sin((n / N) * 6.2832) * (wide(y) + 0.09));
    k.lamp.bar(p(i), p(i + 1), 0.09, y > 10 ? 0xffd27a : 0xff4a3a);
  }
  yield 'pint head';
  // read from the corner across 4th Street (north-west)
  const line = (y: number, spread: number) => ({ u, v, r: wide(y) + 0.1, mid: 225, spread });
  yield* curved(k, M, line(16.7, 68), 'HENNESSEY’S', SLAB_FONT, 17.6, 2, 0x2fae5a, 0x0d5a2a);
  yield* curved(k, M, line(14.6, 52), 'TAVERN', SLAB_FONT, 15, 2, 0x2fae5a, 0x0d5a2a);
  yield* curved(k, M, line(12.2, 56), 'FREMONT STREET', BLOCK_FONT, 12.1, 1.2, 0xff4a3a, 0x8a1418);
  yield* curved(k, M, line(10.4, 40), 'EXPERIENCE', BLOCK_FONT, 10.3, 1, 0xf4efe4, 0x8a8478);
  solidRing(b, Array.from({ length: 20 }, (_, i): P2 => M.g(u + Math.cos((i / 20) * 6.2832) * r1, v + Math.sin((i / 20) * 6.2832) * r1)), y0, y1);
}

function* roof(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const y = S.DECKS[3];
  const cars: LotCar[] = [];
  const colors = [0xe8eaed, 0x48505c, 0x7b828c, 0xa8242c, 0x244e86, 0xc9b48a, 0x3b6e52, 0xe8eaed];
  const nose = (q: number): number => ME.yaw + Math.PI / 2 - (q * Math.PI) / 2;
  // six rows of stalls, back to back but for the outer two
  for (const [r, v0] of [86.5, 105, 110.4, 135, 140.4, 165, 170.4, 187.5].entries()) {
    const q = r % 2 ? 1 : 3;
    for (let i = 0; i <= 26; i++) {
      const u = -44.4 + i * 2.6;
      k.plain.quad(M.p(u - 0.06, y + 0.03, v0 + 2.6), M.p(u + 0.06, y + 0.03, v0 + 2.6), M.p(u + 0.06, y + 0.03, v0 - 2.6), M.p(u - 0.06, y + 0.03, v0 - 2.6), 0xf2efe4);
      const h = (i * 37 + r * 91) % 100;
      if (i === 26 || h > 52) continue;
      const [x, z] = M.g(u + 1.3, v0);
      cars.push({ x, z, yaw: nose(h % 3 ? q : q ^ 2), kind: h % 7 === 0 ? 3 : h % 4 === 0 ? 1 : 0, color: colors[(h * 3 + i) % 8], y: y + 0.03 });
    }
  }
  yield 'roof stalls';
  for (const [u, v] of [[-30, 95.7], [2, 95.7], [28, 95.7], [-30, 122.7], [2, 122.7], [28, 122.7], [-30, 152.7], [2, 152.7], [28, 152.7], [-30, 179], [2, 179], [28, 179]] as const) {
    const [x, z] = M.g(u, v);
    k.plain.post(x, z, 0.32, y, y + 0.8, 0xb9b4a8, 10);
    k.metal.post(x, z, 0.08, y + 0.8, y + 6, 0x4a4d52, 8);
    box(k.lamp, M.at(u, v), -1.2, 1.2, y + 5.95, y + 6.1, -0.18, 0.18, 0xfff2cc);
  }
  yield 'roof lamps';
  // and the ground floor's, which he can take
  for (const [i, [u, v, q, kind]] of S.PARKED.entries()) {
    const [x, z] = M.g(u, v);
    cars.push({ x, z, yaw: nose(q), kind, color: kind === 2 ? 0xe6e4de : colors[(i * 5 + 2) % 8] });
  }
  plantLotCars(b, cars);
  yield 'garage cars';
}

function* life(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const world = (u: number, v: number): [number, number] => {
    const [x, z] = M.g(u, v);
    return [ME.origin.x + x, ME.origin.z + z];
  };
  plazaFloors(b, [S.RING.map(([u, v]) => world(u, v))], { base: '#6c6b68', joint: '#5c5b58', along: [Math.cos(ME.yaw), -Math.sin(ME.yaw)], slabs: 2, metres: 9, pattern: 'grid' }, FLOOR_Y);
  // (the stalls' lines on it)
  for (const [u0, u1, v0, v1, step] of [[-46.4, -41, 97.2, 181.5, 2.8], [22.8, 28.2, 116.6, 184, 2.8]] as const) for (let v = v0; v <= v1; v += step) k.plain.quad(M.p(u0, 0.045, v + 0.05), M.p(u1, 0.045, v + 0.05), M.p(u1, 0.045, v - 0.05), M.p(u0, 0.045, v - 0.05), 0xe8d9a0);
  for (let u = -33.4; u < 22; u += 2.8) k.plain.quad(M.p(u - 0.05, 0.045, 190.4), M.p(u + 0.05, 0.045, 190.4), M.p(u + 0.05, 0.045, 185), M.p(u - 0.05, 0.045, 185), 0xe8d9a0);
  for (const d of Object.values(S.DOORS)) {
    const [x, z] = M.g(d.u, d.v);
    b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 2.4, label: d.label, hint: d.hint, catalog: d.catalog });
  }
  for (const [tone, power, reach, u, y, v] of [[0xfff0d0, 22, 18, 37.4, 3.6, 84], [0xffc070, 18, 15, -44, 3.6, 73.6], [0xffd8a0, 20, 22, -47, 3.4, 148]] as const) b.light(tone, power, reach, ...M.p(u, y, v), 0.05);
  const ways = [[[37.4, 79], [37.6, 92], [37.2, 106]], [[30, 74.6], [12, 74.2], [-6, 74.6], [-26, 74.2]], [[-40, 73.9], [-20, 74.8], [4, 74]]] as const;
  for (const [i, pts] of ways.entries()) b.crowd.tourists.push({ pts: pts.map(([u, v]) => world(u, v)), prop: (['bag', 'yard-drink', 'none'] as const)[i], y: FLOOR_Y });
  yield 'garage people';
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
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 4, canvasMB: 26 },
    pieces: [frame, ground, shops, pint, roof, life],
  });
}
