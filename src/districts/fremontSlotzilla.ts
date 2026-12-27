// SlotZilla at the east end of the Fremont Street Experience, after photographs: the slot machine eleven floors up on its blue foot, showgirls at its sides, the
// steel tower with its stars behind it, the wires down the mall to their two landings, and the ride. In the tower's own frame: u to the right of somebody who
// looks up at its face, v out of the face and down the street (west).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Rideable } from '../rides.ts';
import { BLOCK_FONT, HAND_FONT, words } from './boneyardKit.ts';
import { rail, raised, snug, steps } from './civicKit.ts';
import type { MallFrame } from './fremontCanopy.ts';
import { MALL } from './fremontPlan.ts';
import * as A from './fremontZipArt.ts';
import { Frame, Kit, box, hangCell, plate, sheetOf, solid } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { shop } from './placeKit.ts';
import type { Cell } from './placeKit.ts';

/** The tower along the mall and across it (way/1093169256), and how high its foot, its two launch floors and its top are. */
export const TOWER = { s0: 487.5, s1: 505, half: 5.95, foot: 15.4, low: 21.3, high: 32.2, top: 37.6 } as const;
/** The two landings [the edge people walk up to, west end], how high they stand, and their wires. The street's own columns stand between them and the walls. */
export const LANDINGS = {
  low: { s0: 240.5, s1: 247.5, y: 6.6, from: 24.1, bend: 1.7 },
  high: { s0: 17, s1: 24, y: 7.4, from: 34.1, bend: 3.2 },
} as const;
export type Level = keyof typeof LANDINGS;
/** Across the street, the wires of one level. */
export const WIRES = [-3.6, -1.2, 1.2, 3.6] as const;
const [HANG, HALF, OVER] = [1.05, 7.1, 2.75];
/** Flat out under it: a wire at `x` of its way (0 the tower, 1 the landing), as [along the mall, height]. */
export function wire(level: Level, x: number): [number, number] {
  const l = LANDINGS[level];
  const end = l.y + OVER;
  return [486.6 + (l.s0 + 1.4 - 486.6) * x, end + (l.from - end) * (1 - x) ** l.bend];
}

const BLUE = 0x1d2a78;
const SILVER = 0xc3c9d0;
const STEEL = 0x8b939c;
/** The machine's outline from the side: [height, how far out]. */
const FACE: readonly (readonly [number, number])[] = [
  [15.4, 0.9], [16, 1.75], [17, 2.2], [18.1, 2.2], [19, 1.75], [19.6, 1.35], [21.3, 0.95], [24, 0.95], [24.6, 1.15], [28.3, 0.7], [28.7, 0.7], [31, 1.25], [31.1, 1.25], [32.2, 0.95], [34, 0.8], [34.2, 1.5], [37.6, 0.6],
];
const out = (y: number): number => {
  const i = Math.max(1, FACE.findIndex(([h]) => h >= y));
  const [[y0, v0], [y1, v1]] = [FACE[i - 1], FACE[i]];
  return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
};

function* foot(b: DistrictBuilder, k: Kit, T: Frame): Generator<string> {
  const W = TOWER.half;
  const [GATE, HIGH] = [2.75, 5.4];
  // the blue wall with the way through, and the two rooms behind it on either side of the way
  box(k.plain, T, -W, -GATE, 0, TOWER.foot, -4.6, 0, BLUE);
  box(k.plain, T, GATE, W, 0, TOWER.foot, -4.6, 0, BLUE);
  box(k.plain, T, -GATE, GATE, HIGH, TOWER.foot, -4.6, 0, BLUE);
  box(k.plain, T, -W - 0.15, W + 0.15, TOWER.foot - 0.35, TOWER.foot, -4.75, 0.2, SILVER);
  box(k.lamp, T, -GATE + 0.2, GATE - 0.2, HIGH - 0.09, HIGH - 0.02, -4.2, -0.4, 0xffe2a8);
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-W, -3.12] : [3.12, W];
    box(k.plain, T, u0, u1, 0, 4.4, -17.45, -4.6, 0x232b5c);
    solid(b, T, s < 0 ? -W : GATE, s < 0 ? -GATE : W, -4.6, 0, 0, HIGH);
    solid(b, T, u0, u1, -17.45, -4.6, 0, 4.4);
    // yellow edges, as at a loading door
    box(k.plain, T, s * GATE - 0.09, s * GATE + 0.09, 0, 1.3, 0, 0.05, 0xf0c21c);
  }
  yield 'slotzilla foot';
  solid(b, T, -W, W, -4.6, 1, HIGH, TOWER.top);
  solid(b, T, -W, W, -17.45, -4.6, HIGH, TOWER.top);
  // inside the way: the lift on one side, the desk and the shirts on the other
  const [R, L] = [T.at(GATE, -2.3, -Math.PI / 2), T.at(-GATE, -2.3, Math.PI / 2)];
  hangCell(k.art, k.art.cell(170, 150, A.lift), L, 0, 0.03, 3.9, 3.5, 0.05);
  hangCell(k.art, k.art.cell(190, 150, A.store('TICKETS')), R, 0, 0.03, 4.2, 3.5, 0.05);
  const shirts = k.art.cell(230, 140, A.store('SLOTZILLA STORE'));
  for (const [u, turn] of [[3.12, -Math.PI / 2], [-3.12, Math.PI / 2]] as const) for (const v of [-7.8, -13.6]) hangCell(k.art, shirts, T.at(u, v, turn), 0, 0.03, 5.2, 3.4, 0.05);
  yield 'slotzilla way';
  // the screen, and FREMONT STREET in its tubes on a rack of bars
  box(k.metal, T, -3.3, 3.3, 11, 14.7, 0, 0.22, 0x15171c);
  hangCell(k.art, k.art.cell(330, 178, A.screen), T, 0, 11.15, 6.3, 3.4, 0.26);
  for (const [y, u0, u1] of [[7.1, -3.6, 4.2], [6.8, -3.9, 4.8], [7.7, -3.3, 5.4]] as const) k.metal.bar(T.p(u0, y, 0.32), T.p(u1, y, 0.32), 0.07, 0x9fb0cc);
  raised(k, T, words('Fremont Street', HAND_FONT, 7.2, 2), 0.1, 8.6, 0.46, 0.14, 0xff7a3a, 0xa8381c);
  raised(k, T, words('EXPERIENCE', BLOCK_FONT, 4.4, 0.66), 0.2, 6.75, 0.48, 0.12, 0xffe03a, 0x8a6a10);
  hangCell(k.art, k.art.cell(214, 440, A.palm), T, -4.95, 0.05, 4.7, 9.7, 0.6);
  hangCell(k.art, k.art.cell(186, 262, A.flamingo), T, 4.75, 0.05, 4.1, 5.8, 0.6);
  // the rings of blue tubes at the corner, on their legs
  for (const [i, [y, r]] of ([[10, 0.8], [10.8, 1.15], [11.6, 1.5], [12.4, 1.85], [13.2, 2.2]] as const).entries()) {
    const n = 22;
    const at = (j: number): P3 => T.p(5.9 + Math.cos((j / n) * 6.283) * r, y + Math.sin((j / n) * 6.283) * 0.3, 0.9 + Math.sin((j / n) * 6.283) * r * 0.55);
    for (let j = 0; j < n; j++) k.lamp.bar(at(j), at(j + 1), 0.11, i % 2 ? 0x3aa8ff : 0x2a62ff);
  }
  for (const u of [5.5, 6.3]) k.metal.bar(T.p(u, 5.9, 0.7), T.p(u + (u > 6 ? 0.9 : -0.6), 13.2, 0.9), 0.09, 0x9fb0cc);
  yield 'slotzilla neon';
}

function* machine(k: Kit, T: Frame): Generator<string> {
  const [W, IN, BACK] = [5.35, 5.05, -4.4];
  // its silver sides, with a rim that follows the face, and bulbs along the rim
  for (let i = 1; i < FACE.length; i++) {
    const [[y0, v0], [y1, v1]] = [FACE[i - 1], FACE[i]];
    for (const s of [-1, 1]) {
      const [near, far] = [s * W, s * IN];
      const quad = (u: number, flip: boolean): void => {
        const p: [P3, P3, P3, P3] = [[u, y0, v0 + 0.12], [u, y0, BACK], [u, y1, BACK], [u, y1, v1 + 0.12]];
        if (flip) sheetOf(k.metal, T, p[1], p[0], p[3], p[2], SILVER);
        else sheetOf(k.metal, T, ...p, SILVER);
      };
      quad(near, s < 0);
      quad(far, s > 0);
      const [l, r] = s < 0 ? [near, far] : [far, near];
      sheetOf(k.metal, T, [l, y0, v0 + 0.12], [r, y0, v0 + 0.12], [r, y1, v1 + 0.12], [l, y1, v1 + 0.12], 0xe2e6ea);
    }
  }
  for (const s of [-1, 1]) for (let y = 15.7; y < TOWER.top; y += 0.55) k.lamp.box(...T.p(s * (IN + W) * 0.5, y, out(y) + 0.17), 0.15, 0.15, 0.15, T.yaw, 0xfff0c0);
  yield 'slotzilla sides';
  const band = (y0: number, y1: number, c: number, f = k.metal): void => sheetOf(f, T, [-IN, y0, out(y0)], [IN, y0, out(y0)], [IN, y1, out(y1)], [-IN, y1, out(y1)], c);
  const glass = (cell: Cell, y0: number, y1: number, u = IN): void => {
    k.art.quad(cell, T.p(-u, y1, out(y1) + 0.03), T.p(u, y1, out(y1) + 0.03), T.p(u, y0, out(y0) + 0.03), T.p(-u, y0, out(y0) + 0.03));
    // (and its steel back, for whoever stands on the launch floor behind it: the picture would read the wrong way round there)
    sheetOf(k.metal, T, [u, y0, out(y0) - 0.02], [-u, y0, out(y0) - 0.02], [-u, y1, out(y1) - 0.02], [u, y1, out(y1) - 0.02], 0x8d959e);
  };
  // the tray it pays into, silver and round, the red behind the coins
  for (const [y0, y1, c] of [[15.4, 16, 0x8d959e], [16, 17, 0xa9b0b8], [17, 18.1, 0xced3d9], [18.1, 19, 0xe6e9ec], [19, 19.6, 0xd8dce0]] as const) band(y0, y1, c);
  const hide = k.art.cell(300, 106, A.scales);
  k.art.quad(hide, T.p(-IN, 21.3, 0.42), T.p(IN, 21.3, 0.42), T.p(IN, 18.9, 1.1), T.p(-IN, 18.9, 1.1));
  sheetOf(k.metal, T, [-IN, 19.6, 1.35], [IN, 19.6, 1.35], [IN, 18.9, 1.1], [-IN, 18.9, 1.1], 0xaab1b8);
  // the word, the reels, what they pay, and the red over the upper launch
  band(24, 24.6, 0xdde1e5);
  glass(k.art.cell(500, 178, A.name), 24.6, 28.3);
  band(28.3, 28.7, 0xf2f3f4);
  glass(k.art.cell(480, 110, A.reels), 28.7, 31);
  glass(k.art.cell(430, 54, A.pays), 31.1, 32.2, 4.6);
  band(34, 34.2, 0xe2e6ea);
  glass(hide, 34.2, 37.6);
  sheetOf(k.metal, T, [-W, TOWER.top, 0.72], [W, TOWER.top, 0.72], [W, TOWER.top, BACK], [-W, TOWER.top, BACK], SILVER);
  sheetOf(k.metal, T, [W, 16, BACK], [-W, 16, BACK], [-W, 20.9, BACK], [W, 20.9, BACK], 0x9aa2ab);
  for (const [y0, y1] of [[24.4, 31.9], [34.3, TOWER.top]]) sheetOf(k.metal, T, [W, y0, BACK], [-W, y0, BACK], [-W, y1, BACK], [W, y1, BACK], 0x9aa2ab);
  yield 'slotzilla glass';
  // the two launch floors, lit, the ceilings over them, the rail each wire starts from
  for (const [y, h] of [[TOWER.low, 24], [TOWER.high, 34]] as const) {
    box(k.metal, T, -IN, IN, y - 0.22, y, BACK, 0.42, 0x4a4f57);
    box(k.metal, T, -IN, IN, h, h + 0.2, BACK, 0.7, 0x5a6068);
    box(k.lamp, T, -4.4, 4.4, h - 0.08, h, -2.6, -2.2, 0xfff0cc);
    for (const u of [-IN + 0.1, -2.4, 0, 2.4, IN - 0.1]) k.metal.bar(T.p(u, y, 0.35), T.p(u, y + 1, 0.35), 0.05, 0xe8d24a);
  }
  for (const u of WIRES) {
    k.metal.bar(T.p(u, 24.12, -2), T.p(u, 24.12, 1.1), 0.12, 0xe0e3e6);
    k.metal.bar(T.p(u, 34.9, -1), T.p(u, 34.1, 2.6), 0.15, 0xe0e3e6);
  }
  // the coins
  const paw = k.art.cell(120, 120, A.coin);
  for (const [i, [u, y, v, r]] of ([[-3.9, 19.4, 1.9, 0.72], [-2.6, 18.5, 2.42, 0.95], [-1.2, 19.5, 1.75, 0.66], [0.1, 18.9, 2.3, 0.72], [1.5, 18.7, 2.42, 0.98], [3, 19.3, 1.95, 0.72], [4.1, 18.3, 2.4, 0.74], [-2.9, 20.2, 1.35, 0.55], [2.4, 20.2, 1.35, 0.55], [0.4, 20.4, 1.2, 0.52]] as const).entries()) {
    const C = T.at(u, v, (i % 3 - 1) * 0.22);
    const ring = Array.from({ length: 18 }, (_, j): P2 => [Math.cos((j / 18) * 6.283) * r, y + Math.sin((j / 18) * 6.283) * r]);
    plate(k.metal, C, ring, 0, 0xd8a020, 0.24, 0xc48c18);
    hangCell(k.art, paw, C, 0, y - r, r * 2, r * 2, 0.02);
  }
  yield 'slotzilla coins';
  // the arm, the light on top, the girls
  const arm: readonly P3[] = [[5.6, 23.4, -0.6], [6.1, 24.6, 0], [6.15, 31.6, 0.2], [6.9, 34.3, 0.5]];
  for (let i = 1; i < arm.length; i++) k.plain.bar(T.p(...arm[i - 1]), T.p(...arm[i]), 0.3, 0xf2f3f4);
  box(k.plain, T, 5.35, 6.2, 22.6, 24.2, -1.2, 0.1, 0xc22030);
  const knob = T.p(6.95, 34.9, 0.52);
  for (let i = 0; i < 6; i++) {
    const [a, c] = [(i / 6) * Math.PI - Math.PI / 2, ((i + 1) / 6) * Math.PI - Math.PI / 2];
    for (let j = 0; j < 12; j++) {
      const at = (q: number, n: number): P3 => [knob[0] + Math.cos(q) * Math.cos((n / 12) * 6.283) * 0.78, knob[1] + Math.sin(q) * 0.78, knob[2] + Math.cos(q) * Math.sin((n / 12) * 6.283) * 0.78];
      k.plain.quad(at(a, j + 1), at(a, j), at(c, j), at(c, j + 1), i > 3 ? 0x4a9cff : 0x1f6fe0, 0, 0, 0, 0);
    }
  }
  const [bx, bz] = T.g(0, -1.2);
  k.plain.post(bx, bz, 0.95, TOWER.top, TOWER.top + 0.5, 0xf2f3f4, 16);
  k.glow.post(bx, bz, 0.62, TOWER.top + 0.5, TOWER.top + 1.7, 0xff2a2a, 16);
  k.plain.post(bx, bz, 0.7, TOWER.top + 1.7, TOWER.top + 1.9, 0xf2f3f4, 16);
  const girl = k.art.cell(204, 500, A.showgirl);
  hangCell(k.art, girl, T, -6.5, 14.6, 4, 9.8, 0.55);
  hangCell(k.art, { ...girl, u0: girl.u1, u1: girl.u0 }, T, 6.5, 14.6, 4, 9.8, 0.55);
  for (const s of [-1, 1]) for (const y of [17, 21.5]) k.metal.bar(T.p(s * 6.3, y, 0.5), T.p(s * 5.3, y, -0.2), 0.12, STEEL);
  yield 'slotzilla girls';
}

function* frame(b: DistrictBuilder, k: Kit, T: Frame): Generator<string> {
  const [U, V] = [5.65, [-4.9, -11, -17.1]] as const;
  const floors = [4.6, 10.4, 15.9, 21.2, 26.6, 32.1, 37.4];
  const bar = (a: P3, c: P3, w: number, tone = STEEL): void => k.metal.bar(T.p(...a), T.p(...c), w, tone);
  for (const s of [-1, 1]) for (const v of V) bar([s * U, 4.4, v], [s * U, 38.6, v], 0.42);
  for (const [i, y] of floors.entries()) {
    for (const s of [-1, 1]) bar([s * U, y, V[0]], [s * U, y, V[2]], 0.3);
    for (const v of V) bar([-U, y, v], [U, y, v], 0.3);
    if (i && i < floors.length) {
      // a grating at each floor, and a rail round it
      box(k.metal, T, -U, U, y + 0.12, y + 0.2, V[2], V[0], 0x5d646c);
      for (const h of [0.6, 1.1]) {
        bar([-U, y + 0.2 + h, V[2]], [U, y + 0.2 + h, V[2]], 0.06, 0xb8bec5);
        for (const s of [-1, 1]) bar([s * U, y + 0.2 + h, V[0]], [s * U, y + 0.2 + h, V[2]], 0.06, 0xb8bec5);
      }
    }
    if (!i) continue;
    const under = floors[i - 1];
    for (const s of [-1, 1]) {
      bar([s * U, under, V[i % 2 ? 0 : 1]], [s * U, y, V[i % 2 ? 1 : 0]], 0.16);
      bar([s * U, under, V[i % 2 ? 2 : 1]], [s * U, y, V[i % 2 ? 1 : 2]], 0.16);
    }
    bar([-U, under, V[2]], [0, y, V[2]], 0.16);
    bar([U, under, V[2]], [0, y, V[2]], 0.16);
    // a flight of stairs from floor to floor
    const [near, far] = i % 2 ? [V[0] - 1.2, V[2] + 1.6] : [V[2] + 1.6, V[0] - 1.2];
    for (const u of [-4.9, -3.7]) bar([u, under + 0.2, near], [u, y + 0.2, far], 0.2, 0x767e87);
    for (let j = 1; j < 14; j++) {
      const t = j / 14;
      const [y1, v1] = [under + 0.2 + (y - under) * t, near + (far - near) * t];
      sheetOf(k.metal, T, [-4.9, y1, v1 + 0.2], [-3.7, y1, v1 + 0.2], [-3.7, y1, v1 - 0.2], [-4.9, y1, v1 - 0.2], 0x8a929b);
    }
    if (i % 2 === 0) yield 'slotzilla steel';
  }
  // the lift's shaft, red and white
  for (let y = 4.4, i = 0; y < 37; y += 2.75, i++) box(k.plain, T, 3.1, 5.3, y, Math.min(37.2, y + 2.75), -8.4, -6, i % 2 ? 0xe9e6de : 0xb02a34);
  yield 'slotzilla lift';
  // the back, to the Boulevard: a star to every floor, the diamond over the way, the street's name on top
  const B = T.at(0, V[2] - 0.35, Math.PI);
  for (const [i, tone] of [0xb45aff, 0x3aa0ff, 0x36e08a, 0xff4a5a, 0xffc83a].entries()) {
    const y = (floors[i + 1] + floors[i + 2]) / 2 + 0.2;
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2;
      const r = j % 2 ? 1 : 1.75;
      const tip: P2 = [Math.cos(a) * r, y + Math.sin(a) * r];
      const [l, m] = [a + 0.3, a - 0.3].map((q): P2 => [Math.cos(q) * 0.42, y + Math.sin(q) * 0.42]);
      plate(k.lamp, B, [[0, y], m, tip, l], 0.16, tone, 0.12, 0x6a7078);
    }
  }
  hangCell(k.art, k.art.cell(330, 210, A.welcome), B, 0, 5, 6.6, 4.2, 0.3);
  raised(k, B, words('Fremont Street', HAND_FONT, 7, 1.9), 0, 39.6, 0.2, 0.14, 0xff6a3a, 0xa8381c);
  raised(k, B, words('EXPERIENCE', BLOCK_FONT, 4.2, 0.62), 0, 38.3, 0.2, 0.12, 0xffe03a, 0x8a6a10);
  for (const u of [-3.4, 0, 3.4]) bar([u, 37.5, V[2] - 0.1], [u, 40.3, V[2] - 0.1], 0.12);
  yield 'slotzilla stars';
}

/** A landing on its legs over the walk, and its stairs down along the north side. */
function* landing(b: DistrictBuilder, k: Kit, f: MallFrame, level: Level): Generator<string> {
  const { s0, s1, y } = LANDINGS[level];
  const [ox, , oz] = f.local(s1, 0);
  // (v to the tower, u to the north)
  const E = new Frame(ox, oz, Math.atan2(MALL.u[0], MALL.u[1]));
  const deep = s1 - s0;
  box(k.metal, E, -HALF, HALF, y - 0.34, y, -deep, 0, 0x6a727b);
  solid(b, E, -HALF, HALF, -deep, 0, y - 0.34, y, false);
  for (const s of [-1, 1]) for (const v of [-0.6, -deep + 0.6]) {
    const [x, z] = E.g(s * (HALF - 0.35), v);
    k.metal.post(x, z, 0.24, 0, y - 0.34, STEEL, 10);
    k.plain.post(x, z, 0.5, 0, 0.5, 0xb9b4aa, 12);
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, y - 0.34, true);
  }
  for (const s of [-1, 1]) for (const [v0, v1] of [[-0.6, -deep + 0.6], [-deep + 0.6, -0.6]]) k.metal.bar(E.p(s * (HALF - 0.35), 2.7, v0), E.p(s * (HALF - 0.35), y - 0.4, v1), 0.1, STEEL);
  yield 'landing legs';
  // rails: round the west end and the sides, and the front but for where the wires come in and the stairs go down
  const bars = (u0: number, v0: number, u1: number, v1: number): void => {
    for (const h of [0.4, 0.75, 1.1]) k.metal.bar(E.p(u0, y + h, v0), E.p(u1, y + h, v1), h > 1 ? 0.09 : 0.05, 0xd4d8dc);
    const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / 1.6));
    for (let i = 0; i <= n; i++) k.metal.bar(E.p(u0 + ((u1 - u0) * i) / n, y, v0 + ((v1 - v0) * i) / n), E.p(u0 + ((u1 - u0) * i) / n, y + 1.1, v0 + ((v1 - v0) * i) / n), 0.06, 0xd4d8dc);
    snug(b, E, Math.min(u0, u1) - 0.05, Math.max(u0, u1) + 0.05, Math.min(v0, v1) - 0.05, Math.max(v0, v1) + 0.05, y, y + 1.1, 0.25);
  };
  bars(-HALF + 0.1, -0.1, -HALF + 0.1, -deep + 0.1);
  bars(HALF - 0.1, -0.1, HALF - 0.1, -deep + 0.1);
  bars(-HALF + 0.1, -deep + 0.1, HALF - 0.1, -deep + 0.1);
  bars(-HALF + 0.1, -0.1, -4.7, -0.1);
  bars(4.7, -0.1, HALF - 1.5, -0.1);
  yield 'landing rails';
  // the gantry the wires end on, with a padded stop to each
  for (const s of [-1, 1]) {
    box(k.metal, E, s * 4.8 - 0.14, s * 4.8 + 0.14, y, y + 3.5, -deep + 1.2, -deep + 1.5, 0xe2e6ea);
    const [x, z] = E.g(s * 4.8, -deep + 1.35);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, y, y + 3.5, true);
    k.metal.bar(E.p(s * 4.8, y + 3.3, -deep + 1.35), E.p(s * 4.8, y + 0.2, -deep + 0.3), 0.12, 0xe2e6ea);
  }
  box(k.metal, E, -5, 5, y + 3.1, y + 3.5, -deep + 1.15, -deep + 1.55, 0xe2e6ea);
  for (const [i, u] of WIRES.entries()) {
    box(k.plain, E, u - 0.32, u + 0.32, y + 2.3, y + 3.1, -deep + 1.2, -deep + 1.6, [0xd8303a, 0x2f7ad0, 0xe8a820, 0x2fa052][i]);
    box(k.lamp, E, u - 0.07, u + 0.07, y + 0.01, y + 0.05, -deep + 1.8, -0.6, 0x8aff6a);
  }
  // the mats, the board at the front and the board at the back
  box(k.plain, E, -4.4, 4.4, y, y + 0.06, -deep + 1.7, -1.2, 0x2a2f7a);
  const board = k.art.cell(430, 62, A.landing);
  for (const v of [-0.02, -deep + 0.02]) box(k.metal, E, -4.55, 4.55, y - 1.06, y + 0.3, v - 0.04, v + 0.04, 0x22102e);
  hangCell(k.art, board, E, 0, y - 1.02, 9, 1.3, 0.07);
  hangCell(k.art, board, E.at(0, -deep, Math.PI), 0, y - 1.02, 9, 1.3, 0.07);
  // the way down
  const n = Math.round(y / 0.2);
  const flight = { u0: HALF - 1.45, u1: HALF - 0.1, v: 0, n, rise: y / n, run: 0.29, c: 0x7b838c };
  const end = steps(b, k.metal, E, flight);
  for (const u of [flight.u0 + 0.03, flight.u1 - 0.03]) {
    rail(k.metal, E, u, flight, 0xd4d8dc);
    k.metal.bar(E.p(u, y - 0.25, 0), E.p(u, 0.05, end), 0.26, STEEL);
  }
  yield 'landing stairs';
}

/** The wires, other people on them, and the ride. */
function* flight(b: DistrictBuilder, k: Kit, f: MallFrame, T: Frame): Generator<string> {
  const N = 22;
  for (const level of ['low', 'high'] as const) {
    for (const t of WIRES) for (let i = 0; i < N; i++) {
      // (closer together where the wire bends most)
      const [a, c] = [(i / N) ** 1.4, ((i + 1) / N) ** 1.4].map((x): P3 => {
        const [s, y] = wire(level, x);
        return f.local(s, t, y);
      });
      k.metal.bar(a, c, 0.05, 0x3a3e45);
    }
    yield 'wires';
  }
  const shirts = [0xe0402f, 0x2a7ad0, 0x30a060, 0xe8a020, 0xc03ac0, 0xf2efe6];
  const seats: readonly (readonly [Level, number])[] = [['low', 0], ['high', 1], ['low', 3], ['high', 2], ['low', 1], ['high', 3]];
  const part = (list: readonly (readonly [number, number, number, number, number, number])[]): THREE.BufferGeometry => {
    const pos: number[] = [];
    const nor: number[] = [];
    for (const [w, h, d, x, y, z] of list) {
      const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
      g.translate(x, y, z);
      pos.push(...(g.getAttribute('position').array as Float32Array));
      nor.push(...(g.getAttribute('normal').array as Float32Array));
      g.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return b.res.geometry(g);
  };
  // flat out, head first (+z): a shirt and its sleeves; then trousers, straps, a helmet; then skin
  const cloth = new THREE.InstancedMesh(part([[0.44, 0.28, 0.68, 0, 0, 0.1], [0.13, 0.13, 0.34, -0.29, 0.03, 0.52], [0.13, 0.13, 0.34, 0.29, 0.03, 0.52]]), b.res.material(new THREE.MeshStandardMaterial({ roughness: 0.8 })), seats.length);
  const dark = new THREE.InstancedMesh(part([[0.17, 0.19, 0.95, -0.11, -0.01, -0.68], [0.17, 0.19, 0.95, 0.11, -0.01, -0.68], [0.26, 0.17, 0.3, 0, 0.17, 0.62], [0.04, 0.95, 0.04, 0, 0.55, 0.32], [0.04, 0.95, 0.04, 0, 0.55, -0.25], [0.5, 0.06, 0.12, 0, 0.12, 0.3], [0.5, 0.06, 0.12, 0, 0.12, -0.22]]), b.res.material(new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.7 })), seats.length);
  const skin = new THREE.InstancedMesh(part([[0.21, 0.2, 0.24, 0, 0.05, 0.62], [0.09, 0.09, 0.36, -0.29, 0.03, 0.86], [0.09, 0.09, 0.36, 0.29, 0.03, 0.86], [0.11, 0.1, 0.22, -0.11, -0.02, -1.24], [0.11, 0.1, 0.22, 0.11, -0.02, -1.24]]), b.res.material(new THREE.MeshStandardMaterial({ color: 0xd8a080, roughness: 0.8 })), seats.length);
  const people = [cloth, dark, skin];
  const tone = new THREE.Color();
  for (const [i] of seats.entries()) cloth.setColorAt(i, tone.setHex(shirts[i]));
  const m = new THREE.Matrix4();
  const spin = new THREE.Matrix4().makeRotationY(T.yaw);
  const move = (time: number): void => {
    for (const [i, [level, w]] of seats.entries()) {
      const secs = level === 'low' ? 15 : 26;
      const x = (time / secs + i * 0.31) % 1.35; // on the wire, then a wait up there
      if (x < 1) {
        const [s, y] = wire(level, x);
        m.copy(spin).setPosition(...f.local(s, WIRES[w], y - HANG));
      } else m.makeScale(0, 0, 0);
      for (const p of people) p.setMatrixAt(i, m);
    }
    for (const p of people) p.instanceMatrix.needsUpdate = true;
  };
  move(0);
  for (const p of people) {
    p.userData.dynamic = true;
    p.frustumCulled = false;
    b.root.add(p);
  }
  b.every((_dt, t) => move(t));
  ride(b, f, T);
  yield 'riders';
}

/** [G] at the lift: up the tower, down the upper wire under the whole canopy, and off on the landing by the Golden Gate. */
function ride(b: DistrictBuilder, f: MallFrame, T: Frame): void {
  const [UP, RUN, WIRE] = [7, 27, 2];
  const start = { u: -1.5, v: -2.3 };
  const { s0, s1, y: deck } = LANDINGS.high;
  let on = false;
  let clock = 0;
  const ease = (x: number): number => x * x * (3 - 2 * x);
  const seat = (to: THREE.Vector3): THREE.Vector3 => {
    let p: P3;
    if (clock < UP) {
      // up the shaft behind the machine, then out to the edge
      const lift = ease(Math.min(1, clock / 4.6));
      const walk = ease(Math.min(1, Math.max(0, (clock - 4.8) / 2)));
      const back = ease(Math.min(1, clock / 1.4));
      const u = start.u + (WIRES[WIRE] - start.u) * walk;
      p = T.p(u, 0.1 + (TOWER.high - 0.1) * lift + 0.72 * walk, start.v - 5 * back + (5.9 - start.v) * walk);
    } else {
      const x = Math.min(1, (clock - UP) / RUN);
      const [s, y] = wire('high', x * (1.12 - 0.12 * x));
      p = f.local(s, WIRES[WIRE], y - HANG - 0.1);
    }
    return b.toWorld(...p, to);
  };
  const r: Rideable = {
    id: 'slotzilla-real',
    kind: 'coaster',
    label: 'SlotZilla zipline',
    boardRadius: 2.6,
    boardPoint: (to) => b.toWorld(...T.p(start.u, 0, start.v), to),
    seat,
    yaw: () => T.yaw,
    exitPoint: (to) => (clock >= UP + RUN - 0.2 ? b.toWorld(...f.local((s0 + s1) / 2, WIRES[WIRE], deck + 0.08), to) : b.toWorld(...T.p(start.u, 0.05, start.v), to)),
    canBoard: () => ({ ok: true }),
    canExit: () => (clock > 1.2 ? { ok: false, reason: 'He is buckled in. It lets go at the landing.' } : { ok: true }),
    onBoard: () => {
      on = true;
      clock = 0;
    },
    onExit: () => {
      on = false;
    },
    wantsExit: () => clock >= UP + RUN + 0.5,
    exitMessage: () => (clock >= UP + RUN - 0.2 ? 'The whole of Fremont Street, flat on his belly. The stairs are at the side.' : undefined),
    boardPrompt: 'Press [G] to fly SlotZilla (up the tower, then the whole street on a wire)',
    ridingPrompt: 'Flat out over Fremont Street. He steps off by the Golden Gate.',
  };
  b.rideables.push(r);
  b.every((dt) => {
    if (on) clock += dt;
  });
}

export function* buildSlotzilla(b: DistrictBuilder, f: MallFrame): Generator<string> {
  const k = Kit.of(b, 'block');
  const [x, , z] = f.local(TOWER.s0, 0);
  const T = new Frame(x, z, Math.atan2(-MALL.u[0], -MALL.u[1]));
  yield* foot(b, k, T);
  yield* machine(k, T);
  yield* frame(b, k, T);
  yield* landing(b, k, f, 'low');
  yield* landing(b, k, f, 'high');
  yield* flight(b, k, f, T);
  const desk = b.toWorld(...T.p(1.7, 0, -2.3), new THREE.Vector3());
  shop(b, { x: b.frame.x, z: b.frame.z }, desk.x, desk.z, 'SlotZilla ticket desk', 'shirts, shades and a waiver', 'fse-souvenirs');
  b.light(0xffd08a, 26, 20, ...T.p(0, 7, 5), 0.05);
  b.light(0xff6a5a, 26, 24, ...T.p(0, 25, 7), 0.05);
  yield 'slotzilla lights';
  yield* k.finish();
}
