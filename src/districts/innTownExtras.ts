// What only the houses of innsTownPlan.ts have, after photographs: the Cabana Suites' white frame round its balconies, its pink tubes and the wall painted with scales;
// the Venue's banded stone, its loggia and its little tower; the black board of 11th Street Records; the Grand Desert's arcade; the Desert Blue's blue fin.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Frame, arc, box, hangCell, plate, sheetOf, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import { BH, CB, CBW, DBF, DRUM, EA, EL, ES, FIELD, GD, RC, ROOF, VN, VS } from './innsTownPlan.ts';
import type { Front } from './motelTownPlan.ts';
import { HEAVY, SANS, SCRIPT, SERIF, disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

const framed = (q: Front, m: Inn): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };

// ---------------------------------------------------------------- the El Cortez Cabana Suites

/** Scales, a red wave and a gold moon, up the whole of the stair's wall. Our own picture: the one that is there is somebody's. */
const scales: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#1c5a64' : '#3fa7b0', 0, 0, w, h);
  const s = w / 5;
  for (let j = -1; j < h / (s * 0.62); j++) for (let i = -1; i < 7; i++) {
    const [x, y] = [(i + (j % 2 ? 0.5 : 0)) * s, h * 0.3 + j * s * 0.62];
    if (y < h * 0.34) continue;
    disc(g, ['#1f7f78', '#2c9a8a', '#17606e', '#3cb49a'][(i * 3 + j * 5 + 40) % 4], x, y, s * 0.56);
    g.strokeStyle = dark ? '#9fe8d8' : '#c8f2e6';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, s * 0.55, 0.15, Math.PI - 0.15);
    g.stroke();
  }
  disc(g, dark ? '#ffd87a' : '#f0c65a', w * 0.62, h * 0.12, w * 0.24);
  for (const [k, c] of [[0, '#b8322e'], [1, '#e0694a'], [2, '#f3ddb8']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h * (0.27 + k * 0.03));
    g.bezierCurveTo(w * 0.3, h * (0.16 + k * 0.03), w * 0.55, h * (0.38 + k * 0.03), w, h * (0.24 + k * 0.03));
    g.lineTo(w, h * (0.29 + k * 0.03));
    g.bezierCurveTo(w * 0.55, h * (0.43 + k * 0.03), w * 0.3, h * (0.21 + k * 0.03), 0, h * (0.32 + k * 0.03));
    g.fill();
  }
};
const cortez: Paint = (g, w, h, dark) => { g.clearRect(0, 0, w, h); type(g, 'El Cortez', w * 0.52, h / 2, h * 0.95, w * 0.62, { font: SCRIPT, color: dark ? '#4a4c58' : '#6a6e7a', turn: -Math.PI / 2 }); };
const cabana: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const c = dark ? '#ffffff' : '#ece8de';
  type(g, 'El Cortez', w * 0.42, h * 0.3, w * 0.62, h * 0.4, { font: SCRIPT, color: c });
  type(g, 'CABANA SUITES', w / 2, h * 0.76, w * 0.94, h * 0.3, { font: SANS, color: c });
};
function cabanas(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [F, W] = [framed(CB, m), framed(CBW, m)];
  const [u0, u1, deep] = FIELD;
  const [WHITE, PINK] = [0xe2dccd, 0xff5a86];
  // the white frame goes on over the field of balconies, a cornice on it
  box(k.plain, F, u0 - 0.3, u1 + 0.3, 14, 15.62, -deep, 0.3, WHITE);
  box(k.plain, F, u0 - 0.36, u1 + 0.36, 14.7, 15.65, 0.3, 0.36, WHITE);
  for (const u of [u0, u1]) box(k.plain, F, u - 0.14, u + 0.14, 0, 14, -deep, 0.31, WHITE);
  box(k.lamp, F, u0 + 0.1, u1 - 0.1, 13.9, 14, 0.32, 0.4, PINK);
  box(k.lamp, F, u1 - 0.12, u1 - 0.02, 3.2, 13.9, 0.32, 0.4, PINK);
  box(k.lamp, F, 0.1, u0, 3.08, 3.17, 0.4, 0.48, 0xff4a4a);
  box(k.lamp, W, 7.05, 7.15, 3.6, 13.8, 0.36, 0.44, PINK);
  hangCell(k.art, k.art.cell(150, 620, cortez), W, 11.7, 3.7, 2.6, 10.7, 0.38);
  hangCell(k.art, k.art.cell(330, 160, cabana), F, 4.7, 0.95, 3.5, 1.7, 0.42);
  hangCell(k.art, k.art.cell(170, 600, scales), W, 2.32, 0.4, 4.4, 15.9, 0.42);
  // plants in the two brown boxes by the door
  for (const u of [6.6, 9.6]) { box(k.plain, W, u - 0.45, u + 0.45, 0, 0.8, 0.45, 1.25, 0x5a4234); solid(b, W, u - 0.45, u + 0.45, 0.4, 1.25, 0, 0.8); }
  b.light(0xff7a9a, 5, 16, ...F.p(20, 9, 2.4), 0);
  b.light(0xffe0b0, 1.6, 9, ...W.p(8, 2.6, 2.2), 0);
}

// ---------------------------------------------------------------- The Venue

/** Metres on a painted wall: y runs up. */
const metres = (g: Ctx, w: number, h: number, W: number, H: number): void => { g.scale(w / W, -h / H); g.translate(0, -H); };
const bands = (g: Ctx, W: number, H: number, dark: boolean, x0 = 0): void => {
  for (let y = 0, i = 0; y < H; y += 0.5, i++) fill(g, i % 2 ? (dark ? '#8f7c5e' : '#d6c3a2') : dark ? '#b3a284' : '#f0e8d8', x0, y, W, 0.5);
};
/** Rough stone laid in blocks. */
const rough = (g: Ctx, x0: number, y0: number, W: number, H: number, dark: boolean): void => {
  const hues = dark ? ['#857253', '#7a6749', '#8f7c5c'] : ['#d8c39c', '#ccb58c', '#e2d0ae'];
  for (let y = y0, j = 0; y < y0 + H - 0.01; y += 0.42, j++) for (let x = x0 - (j % 2) * 0.45, i = 0; x < x0 + W; x += 0.9, i++) {
    const a = Math.max(x, x0);
    fill(g, hues[(i * 7 + j * 3) % 3], a, y, Math.min(x + 0.88, x0 + W) - a, Math.min(0.4, y0 + H - y));
  }
};
const bow = (g: Ctx, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, y + h - w / 2); g.arc(x, y + h - w / 2, w / 2, 0, Math.PI); g.fill(); };
/** A window or a way in under a round arch, a ring of pale stones round it. */
const arched = (g: Ctx, x: number, y: number, w: number, h: number, dark: boolean, lit = true, bars = 2): void => {
  bow(g, dark ? '#cbb893' : '#f4ecdc', x, y, w + 0.7, h + 0.35);
  bow(g, '#23211f', x, y, w, h);
  bow(g, dark && lit ? '#f0b862' : '#39434b', x, y + 0.1, w - 0.24, h - 0.24);
  for (let i = 1; i <= bars; i++) fill(g, '#23211f', x - w / 2 + (w * i) / (bars + 1) - 0.05, y, 0.1, h - w * 0.16);
  fill(g, '#23211f', x - w / 2, y + h - w / 2 - 0.05, w, 0.1);
};
const sconce = (g: Ctx, x: number, y: number, dark: boolean): void => {
  if (dark) { const s = g.createRadialGradient(x, y, 0, x, y, 1.3); s.addColorStop(0, 'rgba(255,206,120,0.85)'); s.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = s; g.fillRect(x - 1.3, y - 1.3, 2.6, 2.6); }
  fill(g, dark ? '#ffe9b8' : '#2a2724', x - 0.09, y - 0.25, 0.18, 0.5);
};
const TALL = 10.2;
const left: Paint = (g, w, h, dark) => {
  metres(g, w, h, 17.4, TALL);
  bands(g, 17.4, TALL, dark);
  rough(g, 0, 0, 17.4, 1.1, dark);
  rough(g, 0, 4.9, 17.4, TALL - 4.9, dark);
  for (const x of [3.4, 9]) { bow(g, dark ? '#cbb893' : '#f4ecdc', x, 0, 3.5, 3.9); g.save(); bow(g, dark ? '#7a6749' : '#cfb98f', x, 0, 2.9, 3.6); g.restore(); }
  arched(g, 14.6, 0, 1.7, 3.1, dark, false, 1);
  for (const x of [2.7, 6.9, 11.1, 15.3]) arched(g, x, 5.1, 2.4, 3.2, dark);
  for (const x of [1, 6.2, 11.8, 16.6]) sconce(g, x, 2.6, dark);
};
const right: Paint = (g, w, h, dark) => {
  metres(g, w, h, 12.7, TALL);
  bands(g, 12.7, TALL, dark);
  rough(g, 0, 0, 12.7, 1.1, dark);
  arched(g, 4, 5.1, 3.4, 4.2, dark, true, 3);
  arched(g, 10, 5.1, 2.1, 3, dark);
  for (const x of [8.6, 11]) arched(g, x, 0, 1.8, 3, dark, false, 0);
  fill(g, dark ? '#cbb893' : '#f4ecdc', 9.62, 0, 0.36, 2.2);
  for (const x of [1.2, 5.6, 7.2]) sconce(g, x, 2.6, dark);
};
const side: Paint = (g, w, h, dark) => {
  metres(g, w, h, 21.4, TALL);
  bands(g, 21.4, TALL, dark);
  rough(g, 0, 0, 21.4, 1.1, dark);
  rough(g, 0, 4.9, 21.4, TALL - 4.9, dark);
  for (const x of [2.8, 8, 13.4, 18.6]) arched(g, x, 5.1, 2.3, 3.1, dark);
  for (const x of [5.4, 16]) { bow(g, dark ? '#cbb893' : '#f4ecdc', x, 0, 3.4, 3.8); bow(g, dark ? '#7a6749' : '#cfb98f', x, 0, 2.8, 3.5); }
  for (const x of [2.4, 10.7, 19]) sconce(g, x, 2.6, dark);
};
const middle: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.save();
  metres(g, w, h, 8.8, 14.2);
  const stone = dark ? '#a99a7e' : '#ebe3d2';
  fill(g, stone, 0, 4.9, 8.8, 7);
  bands(g, 8.8, 4.9, dark);
  rough(g, 0, 0, 8.8, 1.1, dark);
  // the wide arch of the way in
  g.fillStyle = dark ? '#cbb893' : '#dcc9a2';
  g.beginPath(); g.moveTo(1.1, 0); g.lineTo(7.7, 0); g.lineTo(7.7, 2.7); g.quadraticCurveTo(4.4, 5.6, 1.1, 2.7); g.fill();
  g.fillStyle = dark ? '#8a5c26' : '#2f2a25';
  g.beginPath(); g.moveTo(1.6, 0); g.lineTo(7.2, 0); g.lineTo(7.2, 2.5); g.quadraticCurveTo(4.4, 4.9, 1.6, 2.5); g.fill();
  // three arches of the loggia
  for (const [x, a, t] of [[2.1, 1.5, 2.5], [4.4, 2.3, 3.1], [6.7, 1.5, 2.5]] as const) { bow(g, dark ? '#cbb893' : '#ffffff', x, 5.3, a + 0.36, t + 0.18); bow(g, dark ? '#e8a850' : '#4a4038', x, 5.3, a, t); }
  for (const x of [3.05, 5.75]) fill(g, dark ? '#d8c8a8' : '#f7f2e8', x - 0.16, 5.3, 0.32, 1.9);
  // the V and the name
  const gold = dark ? '#ffcf6a' : '#a8843a';
  for (const [s, c] of [[-1, gold], [1, dark ? '#d8a040' : '#7c5e26']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(4.4, 10.5); g.lineTo(4.4 + s * 0.98, 12.5); g.lineTo(4.4 + s * 0.42, 12.5); g.lineTo(4.4, 11.6); g.fill(); }
  g.restore();
  type(g, 'THE VENUE', w / 2, h * (1 - 9.75 / 14.2), w * 0.62, h * 0.05, { font: HEAVY, color: dark ? '#fff2d2' : '#2f2a25' });
};
const lantern: Paint = (g, w, h, dark) => { metres(g, w, h, 4.2, 3.8); bands(g, 4.2, 3.8, dark); arched(g, 2.1, 0.5, 1.5, 2.4, dark, true, 0); };
/** Paws in all colours along the alley. */
const paws: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  ['#e0483c', '#f0a02c', '#3aa86a', '#2f86c8', '#8a4ab8', '#e06aa0'].forEach((c, i) => {
    const [x, y] = [((i + 0.5) * w) / 6, h * (i % 2 ? 0.62 : 0.46)];
    g.globalAlpha = dark ? 0.8 : 1;
    disc(g, c, x, y + h * 0.1, h * 0.2);
    for (const a of [-0.95, -0.32, 0.32, 0.95]) disc(g, c, x + Math.sin(a) * h * 0.3, y - Math.cos(a) * h * 0.24 + h * 0.04, h * 0.085);
  });
  g.globalAlpha = 1;
};
function venue(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [F, S] = [framed(VN, m), framed(VS, m)];
  const [CREAM, SAND, IRON] = [0xf0e6d0, 0xd6c3a2, 0x2a2826];
  hangCell(k.art, k.art.cell(835, 490, left), F, 8.7, 0, 17.4, TALL, 0.04);
  hangCell(k.art, k.art.cell(610, 490, right), F, 32.55, 0, 12.7, TALL, 0.04);
  const s = k.art.cell(770, 367, side);
  for (const u of [10.75, 32.15]) hangCell(k.art, s, S, u, 0, 21.4, TALL, 0.04);
  hangCell(k.art, k.art.cell(620, 130, paws), F.turn(0, 0, 3), -9, 0.5, 11.4, 2.4, 0.04);
  // the belt between the floors, blocks under it, piers and iron rails before the windows
  const walk = (T: Frame, from: number, to: number, windows: readonly number[], half: number): void => {
    box(k.plain, T, from, to, 4.5, 4.95, 0, 0.62, CREAM);
    for (let u = from + 0.4; u < to; u += 1.1) box(k.plain, T, u - 0.14, u + 0.14, 4.2, 4.5, 0, 0.42, CREAM, false);
    solid(b, T, from, to, 0, 0.62, 4.2, 4.95);
    for (const w of windows) {
      for (const e of [-1, 1]) box(k.plain, T, w + e * (half + 0.3) - 0.3, w + e * (half + 0.3) + 0.3, 4.95, 6.05, 0.05, 0.62, SAND);
      for (const y of [5.15, 5.95]) box(k.plain, T, w - half, w + half, y, y + 0.05, 0.5, 0.55, IRON, false);
      for (let i = 1; i < half * 6; i++) box(k.plain, T, w - half + i / 3 - 0.015, w - half + i / 3 + 0.015, 5.2, 5.95, 0.51, 0.54, IRON, false);
    }
  };
  walk(F, 0, 17.4, [2.7, 6.9, 11.1, 15.3], 1.4);
  walk(F, 26.2, 38.9, [30.2, 36.2], 1.6);
  walk(S, 0, 42.9, [2.85, 8.05, 13.45, 18.65, 24.25, 29.45, 34.85, 40.05], 1.4);
  // the middle: forward of the wall, a round gable over its shoulders
  const M = F.at(21.8, 0);
  const rim: P2[] = [[4.4, 11.7], [2.75, 12], ...arc(0, 12.05, 2.4, 2.1, 0, Math.PI, 14), [-2.75, 12], [-4.4, 11.7]];
  plate(k.plain, M, [[-4.4, 0], [4.4, 0], ...rim], 1.05, 0xebe3d2, 2.4, CREAM);
  hangCell(k.art, k.art.cell(422, 682, middle), M, 0, 0, 8.8, 14.2, 1.08);
  solid(b, M, -4.4, 4.4, 0, 1.05, 0, 12);
  for (let i = 0; i + 1 < rim.length; i++) { const [p, q] = [rim[i], rim[i + 1]]; sheetOf(k.plain, M, [q[0], q[1] - 0.05, 1.3], [p[0], p[1] - 0.05, 1.3], [p[0], p[1] + 0.3, 1.3], [q[0], q[1] + 0.3, 1.3], CREAM); sheetOf(k.plain, M, [q[0], q[1] + 0.3, 1.3], [p[0], p[1] + 0.3, 1.3], [p[0], p[1] + 0.3, -1.4], [q[0], q[1] + 0.3, -1.4], CREAM); }
  box(k.plain, M, -4.4, 4.4, 4.75, 5.05, 1.05, 1.45, CREAM);
  for (let u = -2.9; u < 3; u += 0.36) if (Math.abs(Math.abs(u) - 1.35) > 0.3) box(k.plain, M, u - 0.07, u + 0.07, 5.05, 5.85, 1.18, 1.32, 0xf7f2e8, false);
  box(k.plain, M, -3.1, 3.1, 5.85, 5.98, 1.14, 1.4, 0xf7f2e8, false);
  // the little tower on the roof under a copper dome
  const T = F.at(13.3, -7.8);
  box(k.plain, T, -2.9, 2.9, TALL, 12.7, -2.9, 2.9, 0xcdb68e);
  box(k.plain, T, -3.1, 3.1, 12.7, 12.95, -3.1, 3.1, CREAM);
  const stone = k.art.cell(170, 154, lantern);
  for (let q = 0; q < 4; q++) {
    const E = T.turn(0, 0, q as 0 | 1 | 2 | 3);
    hangCell(k.art, stone, E, 0, 12.95, 4.2, 3.8, 2.12);
    for (let u = -2.9; u < 3; u += 0.42) box(k.plain, E, u - 0.07, u + 0.07, 12.95, 13.7, 2.84, 2.98, 0xf7f2e8, false);
    box(k.plain, E, -3, 3, 13.7, 13.84, 2.8, 3.02, 0xf7f2e8, false);
  }
  box(k.plain, T, -2.1, 2.1, 12.95, 16.75, -2.1, 2.1, SAND);
  box(k.plain, T, -2.3, 2.3, 16.75, 17, -2.3, 2.3, CREAM);
  const ring = (a: number, i: number): [number, number, number] => [Math.cos(a) * 1.95 * Math.cos((i * Math.PI) / 8), 17 + Math.sin((i * Math.PI) / 8) * 1.75, Math.sin(a) * 1.95 * Math.cos((i * Math.PI) / 8)];
  for (let j = 0; j < 14; j++) for (let i = 0; i < 4; i++) { const [a, c] = [(j / 14) * Math.PI * 2, ((j + 1) / 14) * Math.PI * 2]; sheetOf(k.metal, T, ring(c, i), ring(a, i), ring(a, i + 1), ring(c, i + 1), j % 2 ? 0x6e4838 : 0x7c5442); }
  box(k.metal, T, -0.06, 0.06, 18.7, 19.5, -0.06, 0.06, 0x6e4838, false);
  solid(b, T, -2.9, 2.9, -2.9, 2.9, TALL, 17);
  // bare black frames over the roof garden on the right
  for (const [u0, u1, y] of [[27.4, 32.4, 12.9], [33.6, 38.2, 12.2]] as const) {
    for (const u of [u0, u1]) for (const v of [-0.8, -4.6]) box(k.metal, F, u - 0.07, u + 0.07, TALL, y, v - 0.07, v + 0.07, IRON, false);
    for (const v of [-0.8, -4.6]) box(k.metal, F, u0, u1, y - 0.14, y, v - 0.06, v + 0.06, IRON, false);
    for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 4) box(k.metal, F, u - 0.05, u + 0.05, y, y + 0.12, -4.8, -0.6, IRON, false);
  }
  b.light(0xffc060, 6, 14, ...M.p(0, 3.2, 3.4), 0);
  b.light(0xffc878, 5, 14, ...F.p(7, 3, 2.4), 0);
  b.light(0xffc878, 5, 14, ...S.p(14, 3, 2.4), 0);
}

// ---------------------------------------------------------------- 11th Street Records

const shopfront: Paint = (g, w, h, dark) => {
  metres(g, w, h, 16.4, 3);
  fill(g, dark ? '#2a2b2e' : '#d9d9d6', 0, 0, 16.4, 3);
  fill(g, '#25272c', 0, 0, 16.4, 0.5);
  fill(g, dark ? '#101114' : '#33353a', 0, 2.72, 16.4, 0.28);
  const panes = [0.15, 1.85, 3.55, 5.25, 6.65, 9.55, 11.05, 12.75, 14.55];
  panes.forEach((x, i) => {
    const l = (i === 3 ? 6.55 : i === 4 ? 8.05 : i === 8 ? 16.25 : panes[i + 1] - 0.12) - x;
    fill(g, dark ? '#8a8c90' : '#eceae6', x, 0.55, l, 0.62);
    fill(g, dark ? '#ffd58e' : '#44525c', x, 1.24, l, 1.42);
    // racks of records, a poster or a black disc in the window
    for (let r = 0; r < 5; r++) fill(g, ['#7a2f2a', '#2c4a6a', '#c89a3a', '#3a5a44', '#54346a'][(r + i * 2) % 5], x + 0.12 + (r * (l - 0.24)) / 5, 1.3, (l - 0.3) / 6, 0.34);
    if (i % 3 === 0) { disc(g, '#141416', x + l * 0.5, 2.1, 0.36); disc(g, dark ? '#ff8a5a' : '#c8452c', x + l * 0.5, 2.1, 0.13); }
    if (i % 3 === 1) { fill(g, '#3aa6a0', x + l * 0.2, 1.75, 0.44, 0.62); fill(g, '#f2e2b0', x + l * 0.24, 1.98, 0.32, 0.18); }
  });
};
const recordDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8f8a80' : '#eceae6', 0, 0, w, h);
  fill(g, dark ? '#e0a95c' : '#3c4850', w * 0.12, h * 0.2, w * 0.76, h * 0.6);
  type(g, '1023', w / 2, h * 0.11, w * 0.7, h * 0.12, { font: HEAVY, color: '#3a3d44' });
  disc(g, '#f2f0ea', w / 2, h * 0.42, w * 0.2);
  type(g, '11TH ST', w / 2, h * 0.42, w * 0.3, h * 0.05, { font: HEAVY, color: '#26282d' });
  fill(g, dark ? '#e0483c' : '#c83c30', w * 0.24, h * 0.62, w * 0.52, h * 0.09);
  type(g, 'OPEN', w / 2, h * 0.666, w * 0.42, h * 0.06, { font: HEAVY, color: '#ffffff' });
  fill(g, '#9a9c9e', w * 0.8, h * 0.48, w * 0.05, h * 0.16);
};
const board: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const ink = dark ? '#ffffff' : '#ecebe6';
  type(g, 'PHONOGRAPH RECORDS •', w * 0.145, h * 0.32, w * 0.24, h * 0.27, { font: SANS, color: ink });
  type(g, 'RECORDING SERVICES •', w * 0.145, h * 0.7, w * 0.24, h * 0.27, { font: SANS, color: ink });
  type(g, '11', w * 0.302, h * 0.52, w * 0.03, h * 0.72, { font: SANS, color: ink });
  type(g, 'TH', w * 0.337, h * 0.34, w * 0.034, h * 0.34, { font: SANS, color: ink });
  type(g, 'STREET RECORDS', w * 0.565, h * 0.52, w * 0.41, h * 0.72, { font: SANS, color: ink });
  type(g, 'NEW • USED • LOUD', w * 0.89, h * 0.52, w * 0.18, h * 0.26, { font: SANS, color: ink });
};
const easel: Paint = (g, w, h) => {
  fill(g, '#5a2a24', 0, 0, w, h);
  fill(g, '#17181b', w * 0.09, h * 0.06, w * 0.82, h * 0.84);
  ['VINYL', 'CATS', 'WELCOME'].forEach((s, i) => type(g, s, w / 2, h * (0.24 + i * 0.22), w * 0.66, h * 0.15, { font: HEAVY, color: ['#f2e2b0', '#ff9a7a', '#f2e2b0'][i] }));
};
function records(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(ES, m);
  const L = ES.l;
  hangCell(k.art, k.art.cell(984, 180, shopfront), F, L / 2, 0, 16.4, 3, 0.06);
  hangCell(k.art, k.art.cell(130, 260, recordDoor), F, 8.9, 0, 1.3, 2.6, 0.1);
  // the black board stands out over the sidewalk, a roof of grey metal leans back from it
  const [BLACK, TIN] = [0x26282d, 0x9a9da0];
  box(k.plain, F, -0.3, L + 0.3, 3, 4.3, 0, 1.6, BLACK);
  solid(b, F, -0.3, L + 0.3, 0, 1.6, 3, 4.3);
  hangCell(k.art, k.art.cell(984, 76, board), F, L / 2, 3.13, 16, 1.02, 1.63);
  sheetOf(k.metal, F, [-0.4, 4.3, 1.75], [L + 0.4, 4.3, 1.75], [L + 0.4, 5.5, -1.8], [-0.4, 5.5, -1.8], TIN);
  sheetOf(k.metal, F, [L + 0.4, 4.3, -1.85], [-0.4, 4.3, -1.85], [-0.4, 5.5, -1.8], [L + 0.4, 5.5, -1.8], TIN);
  for (const [T, f] of [[F.turn(0, 0, 3), -1], [F.turn(L, 0, 1), 1]] as const) plate(k.plain, T, f < 0 ? [[-1.8, 4.3], [1.7, 4.3], [-1.8, 5.48]] : [[-1.7, 4.3], [1.8, 4.3], [1.8, 5.48]], 0.3, BLACK);
  for (let u = 0.2; u < L; u += 0.62) k.metal.bar(F.p(u, 4.34, 1.7), F.p(u, 5.52, -1.75), 0.05, 0x8a8d90);
  for (const u of [2.6, 6.2, 11.4, 15]) { box(k.lamp, F, u - 0.14, u + 0.14, 2.97, 3, 0.7, 0.98, 0xffe6b8, false); }
  const A = F.at(11.2, 2.2);
  for (const q of [0, 2] as const) { const T = A.turn(0, 0, q); const c = k.art.cell(90, 150, easel); k.art.quad(c, T.p(-0.32, 1.02, 0.05), T.p(0.32, 1.02, 0.05), T.p(0.32, 0, 0.3), T.p(-0.32, 0, 0.3)); }
  solid(b, A, -0.32, 0.32, -0.3, 0.3, 0, 1);
  b.light(0xffd8a0, 4, 12, ...F.p(6, 2.6, 2.4), 0);
}

// ---------------------------------------------------------------- the Element and the AC Hotel

/** The great screen in the corner of the drive: red rocks under an evening sky. `from` and `to` are what part of the picture a wall carries. */
const rocks = (from: number, to: number): Paint => (g, w, h, dark) => {
  g.save();
  g.scale(w / (to - from), h);
  g.translate(-from, 0);
  const s = g.createLinearGradient(0, 0, 0, 1);
  for (const [k, c] of [[0, dark ? '#2c3f8c' : '#5f86b4'], [0.4, dark ? '#a04a8c' : '#b9a3b8'], [0.62, dark ? '#ff8a4a' : '#e8b494']] as const) s.addColorStop(k, c);
  g.fillStyle = s;
  g.fillRect(0, 0, 1, 1);
  const ridge = (c: string, base: number, tall: number, seed: number): void => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-0.01, 1);
    for (let i = 0; i <= 60; i++) { const x = i / 60; g.lineTo(x, base - tall * (0.5 + 0.3 * Math.sin(x * 9 + seed) + 0.14 * Math.sin(x * 27 + seed * 3) + 0.08 * Math.sin(x * 61 + seed * 7))); }
    g.lineTo(1.01, 1);
    g.fill();
  };
  ridge(dark ? '#6a3a78' : '#8f7f98', 0.66, 0.24, 1);
  ridge(dark ? '#c0402c' : '#b2553c', 0.86, 0.5, 4);
  ridge(dark ? '#e85a34' : '#c8664a', 1.02, 0.44, 7.4);
  ridge(dark ? '#8a2420' : '#8a3c2c', 1.16, 0.4, 2.2);
  g.restore();
};
const sky = (text: string, font: string, day: string, night: string): Paint => (g, w, h, dark) => { g.clearRect(0, 0, w, h); type(g, text, w / 2, h / 2, w * 0.97, h * 0.86, { font, color: dark ? night : day }); };
const leaf: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = dark ? '#ffffff' : '#eef0ee';
  g.lineWidth = w * 0.08;
  g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2); g.stroke();
  g.fillStyle = dark ? '#a8f04a' : '#8ac43c';
  g.beginPath(); g.moveTo(w * 0.24, h * 0.72); g.quadraticCurveTo(w * 0.2, h * 0.24, w * 0.76, h * 0.26); g.quadraticCurveTo(w * 0.78, h * 0.72, w * 0.24, h * 0.72); g.fill();
};
function element(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [F, A] = [framed(EL, m), framed(EA, m)];
  const [STEEL, SLAT, STONE] = [0x3a3634, 0x9a7a52, 0xb59a78];
  // the screen: over the end of the wing, round the corner, along half of the wall
  const [low, high, half] = [8.4, 18.9, 17.4];
  const share = 8.6 / (8.6 + half);
  box(k.plain, A, 0.5, EA.l, low - 0.15, high + 0.15, 0.3, 0.5, 0x1c1e22);
  box(k.plain, F, 0.3, half + 0.2, low - 0.15, high + 0.15, 0.3, 0.5, 0x1c1e22);
  hangCell(k.art, k.art.cell(430, 500, rocks(0, share)), A, EA.l - 4.3, low, 8.6, high - low, 0.52);
  hangCell(k.art, k.art.cell(840, 500, rocks(share, 1)), F, 0.5 + half / 2 - 0.1, low, half - 0.4, high - low, 0.52);
  // wooden slats over the rest of it, closer here and there
  for (let y = 6.6, i = 0; y < 19.4; y += 0.42, i++) box(k.plain, F, half + 0.5, EL.l - 1.6, y, y + 0.07, 0.62, 0.7, SLAT, false);
  for (const [u, y] of [[19.6, 14.4], [26.6, 17.2], [23, 11.4], [30.2, 14.6], [27, 8.6]] as const) for (let i = 0; i < 12; i++) box(k.plain, F, u - 0.9, u + 0.9, y + i * 0.21, y + i * 0.21 + 0.07, 0.55, 0.62, SLAT, false);
  for (let u = half + 1; u < EL.l - 1.4; u += 3.7) box(k.plain, F, u - 0.04, u + 0.04, 6.5, 19.5, 0.3, 0.62, STEEL, false);
  hangCell(k.art, k.art.cell(620, 60, sky('AC HOTEL SYMPHONY PARK', SANS, '#f2f2ee', '#ffffff')), F, 7, 6.3, 11, 0.95, 6.5);
  hangCell(k.art, k.art.cell(120, 120, leaf), F, 22.6, 6.2, 1.5, 1.5, 6.5);
  hangCell(k.art, k.art.cell(420, 110, sky('element', SANS, '#f4f4f0', '#ffffff')), F, 26.4, 6.2, 5.6, 1.45, 6.5);
  // the trellis over the way in: beams out of the wall, purlins, glass between them; it hangs, a truck passes under it
  const [y0, out] = [5.5, 8.6];
  for (let u = 1; u < EL.l; u += 3.2) box(k.metal, F, u - 0.1, u + 0.1, y0, y0 + 0.42, 0.2, out, STEEL);
  for (let v = 1; v <= out; v += 0.95) box(k.metal, F, 0.4, EL.l - 0.4, y0 + 0.42, y0 + 0.56, v - 0.06, v + 0.06, STEEL, false);
  sheetOf(k.plain, F, [0.5, y0 + 0.4, out], [EL.l - 0.5, y0 + 0.4, out], [EL.l - 0.5, y0 + 0.4, 0.3], [0.5, y0 + 0.4, 0.3], 0xb9cdd0);
  sheetOf(k.plain, F, [EL.l - 0.5, y0 + 0.38, out], [0.5, y0 + 0.38, out], [0.5, y0 + 0.38, 0.3], [EL.l - 0.5, y0 + 0.38, 0.3], 0xa9bcc0);
  solid(b, F, 0.4, EL.l - 0.4, 0.2, out, y0, y0 + 0.56);
  // piers of stone along the wall, lamps between them
  for (const u of [1.4, 7.4, 12.4, 18.4, 24.4, 30]) { box(k.stone, F, u - 0.55, u + 0.55, 0, 5.4, 0.1, 1.2, STONE); solid(b, F, u - 0.55, u + 0.55, 0.1, 1.2, 0, 5.4); box(k.lamp, F, u - 0.18, u + 0.18, 5.38, 5.44, 1.6, 1.9, 0xffd8a0, false); }
  // the four bent bars of steel on their round stone, on the island before the drive
  const I = F.at(13.2, 12.8);
  k.stone.post(...(I.g(0, 0) as [number, number]), 1.25, 0, 0.95, STONE, 18);
  solid(b, I, -1.05, 1.05, -1.05, 1.05, 0, 0.95);
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2 + 0.4;
    const bend = (y: number): P3 => { const r = 0.42 + 0.75 * ((y - 3.6) / 2.6) ** 2; return I.p(Math.cos(a + y * 0.09) * r, y, Math.sin(a + y * 0.09) * r); };
    for (let y = 0.95; y < 6.4; y += 0.68) k.metal.bar(bend(y), bend(y + 0.68), 0.2, 0xc4c8ca);
  }
  for (const [p, q] of [[[-0.8, 4.2, 0.2], [0.8, 4.7, -0.2]], [[-0.6, 5.2, -0.4], [0.7, 4.9, 0.5]]] as [P3, P3][]) k.metal.bar(I.p(...p), I.p(...q), 0.14, 0xc4c8ca);
  b.light(0xffc878, 9, 18, ...F.p(8, 4.4, 3), 0);
  b.light(0xffc878, 9, 18, ...F.p(24, 4.4, 3), 0);
  b.light(0xff8a5a, 7, 26, ...F.p(8, 12, 9), 0);
}

// ---------------------------------------------------------------- the Renaissance and Blair House

/** The crown on the drum: thin ribs, a lit wall behind them, the name bent round it a slice at a time. */
const slice = (from: number, to: number): Paint => (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#6a3ad0' : '#6e737c');
  s.addColorStop(1, dark ? '#a86aff' : '#8d929a');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const full = w / (to - from);
  type(g, 'RENAISSANCE', full * (0.5 - from), h * 0.52, full * 0.9, h * 0.56, { font: SERIF, color: dark ? '#ffffff' : '#f4f3ee' });
};
function renaissance(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(RC, m);
  const [u0, u1, out, , top] = DRUM;
  const round = (t: number, s: number): P2 => { const a = Math.PI * (1 - t); return [(u0 + u1) / 2 + ((u1 - u0) / 2 + s) * Math.cos(a), (out + s) * Math.sin(a) + 0.02]; };
  const [N, y0, y1] = [10, top + 0.1, top + 3.9];
  for (let i = 0; i < N; i++) {
    const [p, q] = [round(i / N, 0.3), round((i + 1) / N, 0.3)];
    const lit = i > 0 && i < N - 1;
    if (lit) { const c = k.art.cell(130, 220, slice((i - 1) / (N - 2), i / (N - 2))); k.art.quad(c, F.p(p[0], y1, p[1]), F.p(q[0], y1, q[1]), F.p(q[0], y0, q[1]), F.p(p[0], y0, p[1])); }
    else sheetOf(k.plain, F, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], 0x8d929a);
    k.plain.tri(F.p(p[0], y1, p[1]), F.p(q[0], y1, q[1]), F.p((u0 + u1) / 2, y1, 0), 0x9a9ea6);
    for (const t of [0, 0.5]) { const r = round((i + t) / N, 0.62); box(k.metal, F, r[0] - 0.05, r[0] + 0.05, y0 - 0.4, y1 + 0.5, r[1] - 0.05, r[1] + 0.05, 0xc8ccd2, false); }
  }
  sheetOf(k.plain, F, [u1, y0, 0], [u0, y0, 0], [u0, y1, 0], [u1, y1, 0], 0x8d929a);
  // three flags on the corner
  for (const [i, c] of [[0, 0xb8323a], [1, 0x2c4a9a], [2, 0xf0efe9]] as const) {
    const G = F.at(7.6 + i * 2.2, 9.6);
    box(k.metal, G, -0.05, 0.05, 0, 10.5, -0.05, 0.05, 0xd8dade, false);
    solid(b, G, -0.12, 0.12, -0.12, 0.12, 0, 10);
    for (const s of [1, -1]) sheetOf(k.plain, s > 0 ? G : G.turn(0, 0, 2), s > 0 ? [0.06, 8.9, 0.01] : [-1.9, 8.7, 0.01], s > 0 ? [1.9, 8.7, 0.01] : [-0.06, 8.9, 0.01], s > 0 ? [1.9, 10, 0.01] : [-0.06, 10.2, 0.01], s > 0 ? [0.06, 10.2, 0.01] : [-1.9, 10, 0.01], c);
  }
  b.light(0x9a5aff, 9, 34, ...F.p(9.7, top + 3, 10), 0);
  b.light(0xffd08a, 8, 20, ...F.p(9.7, 4.6, 7), 0);
}
const blairName: Paint = (g, w, h, dark) => { fill(g, dark ? '#8a1c26' : '#b8242e', 0, 0, w, h); type(g, 'Blair House', w / 2, h * 0.52, w * 0.8, h * 0.8, { font: SCRIPT, color: '#fff6ea' }); };
function blairHouse(b: DistrictBuilder, k: Kit, m: Inn): void {
  // the red awning, round like a shell, on two thin posts
  const F = framed(BH, m).at(BH.l / 2, 0);
  const RED = 0xb8242e;
  const at = (a: number, t: number): P3 => F.p(Math.cos(a) * 2.5, 2.95 + Math.sin(a) * 1.25 * (1 - t * 0.55), 0.05 + t * 2.6);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
    const [a, c, t, s] = [(i * Math.PI) / 10, ((i + 1) * Math.PI) / 10, j / 3, (j + 1) / 3];
    k.plain.quad(at(a, s), at(a, t), at(c, t), at(c, s), i % 2 ? RED : 0xa61f29, 0, 0, 1, 0);
    k.plain.quad(at(c, s), at(c, t), at(a, t), at(a, s), 0x7a1820, 0, 0, 1, 0);
  }
  plate(k.plain, F, [[-2.5, 2.95], ...arc(0, 2.95, 2.5, 0.56, 0, Math.PI, 10).reverse(), [2.5, 2.95]].reverse() as P2[], 2.66, RED, 0.05);
  hangCell(k.art, k.art.cell(360, 60, blairName), F, 0, 2.62, 5, 0.5, 2.7);
  box(k.plain, F, -2.5, 2.5, 2.6, 2.97, 2.58, 2.68, RED);
  for (const u of [-2.4, 2.4]) { box(k.metal, F, u - 0.05, u + 0.05, 0, 2.7, 2.5, 2.6, 0xd8b45a, false); solid(b, F, u - 0.08, u + 0.08, 2.46, 2.64, 0, 2.7); }
  b.light(0xffd8a0, 2, 10, ...F.p(0, 2.3, 3.6), 0);
}

// ---------------------------------------------------------------- the two towers

const fan: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#2f6ae0' : '#2a5cb0', 0, 0, w, h);
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  g.lineWidth = w * 0.07;
  for (const s of [-1, 1]) for (const t of [0.1, 0.24, 0.38]) { g.beginPath(); g.moveTo(w / 2 + s * w * 0.03, h * 0.78); g.quadraticCurveTo(w / 2 + s * w * t * 0.5, h * 0.5, w / 2 + s * w * t, h * 0.26 + t * h * 0.36); g.stroke(); }
};
const wyndham: Paint = (g, w, h, dark) => { g.clearRect(0, 0, w, h); type(g, 'WYNDHAM', w / 2, h / 2, w * 0.96, h * 0.9, { font: SERIF, color: dark ? '#fff4d8' : '#24407c' }); };
const wyndhamWhite: Paint = (g, w, h, dark) => { fill(g, dark ? '#8a7f6c' : '#6b5f52', 0, 0, w, h); type(g, 'WYNDHAM', w / 2, h / 2, w * 0.9, h * 0.7, { font: SERIF, color: '#ffffff' }); };
function grandDesert(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(GD, m).at(20.6, 0);
  const [WALL, TRIM, FRONT] = [0xd9a058, 0xf6ecd6, 10.6];
  hangCell(k.art, k.art.cell(120, 120, fan), F, 0, 45.7, 2.4, 2.4, 0.76);
  // the arcade before the doors: three arches to the drive, one at each end, a terrace on it
  const arches = (at: readonly number[], rx: number, x0: number, x1: number): P2[] => [[x0, 0], ...at.flatMap((c): P2[] => [[c - rx, 0], ...arc(c, 2.5, rx, 2.9, Math.PI, 0, 12), [c + rx, 0]]), [x1, 0], [x1, 7], [x0, 7]];
  plate(k.plain, F, arches([-7.7, 0, 7.7], 3.1, -12, 12), FRONT, WALL, 1.1, TRIM);
  plate(k.plain, F.turn(-12, 0, 3), arches([5.2], 3.3, 0, FRONT - 1.1), 0, WALL, 0.9, TRIM);
  plate(k.plain, F.turn(12, 0, 1), arches([-5.2], 3.3, 1.1 - FRONT, 0), 0, WALL, 0.9, TRIM);
  for (const [u0, u1] of [[-12, -10.8], [-4.6, -3.1], [3.1, 4.6], [10.8, 12]]) solid(b, F, u0, u1, FRONT - 1.1, FRONT, 0, 7);
  for (const s of [-1, 1]) for (const [v0, v1] of [[0, 1.9], [8.5, FRONT]]) solid(b, F, s > 0 ? 11.1 : -12, s > 0 ? 12 : -11.1, v0, v1, 0, 7);
  box(k.plain, F, -11.9, 11.9, 6.6, 7, 0, FRONT - 0.1, TRIM);
  solid(b, F, -12, 12, 0, FRONT, 6.6, 7);
  box(k.plain, F, -12.25, 12.25, 6.95, 7.2, -0.1, FRONT + 0.25, TRIM);
  for (const u of [-11.5, -3.9, 3.9, 11.5]) { box(k.plain, F, u - 0.5, u + 0.5, 7.2, 8.5, FRONT - 0.95, FRONT + 0.05, WALL); box(k.plain, F, u - 0.62, u + 0.62, 8.5, 8.7, FRONT - 1.07, FRONT + 0.17, TRIM); box(k.plain, F, u - 0.3, u + 0.3, 8.7, 9.25, FRONT - 0.75, FRONT - 0.15, TRIM, false); }
  for (const [u0, u1] of [[-11, -4.4], [-3.4, 3.4], [4.4, 11]]) { box(k.plain, F, u0, u1, 8, 8.12, FRONT - 0.5, FRONT - 0.35, 0x8a4a34, false); for (let u = u0 + 0.2; u < u1; u += 0.4) box(k.plain, F, u - 0.03, u + 0.03, 7.2, 8, FRONT - 0.46, FRONT - 0.4, 0x8a4a34, false); }
  hangCell(k.art, k.art.cell(330, 60, wyndham), F, 0, 5.72, 5, 0.85, FRONT + 0.04);
  for (const u of [-7.7, 0, 7.7]) for (const v of [3, 7]) box(k.lamp, F, u - 0.3, u + 0.3, 6.54, 6.6, v - 0.3, v + 0.3, 0xffe4b0, false);
  b.light(0xffcf86, 11, 20, ...F.p(0, 5, 6), 0);
  b.light(0xffd890, 6, 24, ...F.p(0, 4, 16), 0);
}
function desertBlue(b: DistrictBuilder, k: Kit, m: Inn): void {
  // the wide flat roof over three lanes before the doors, on five round posts along its outer edge
  const F = framed(DBF, m);
  const ring = ROOF.map(([x, z]): P2 => [x - m.at.x, z - m.at.z]);
  const [LOW, HIGH] = [5, 6.8];
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    const w = Math.hypot(q[0] - p[0], q[1] - p[1]);
    box(k.plain, new Frame(p[0], p[1], Math.atan2(-(q[1] - p[1]) / w, (q[0] - p[0]) / w)), 0, w, LOW, HIGH, -0.3, 0, 0xe6dccb);
    if (i > 0 && i + 1 < ring.length) { k.plain.tri([ring[0][0], LOW + 0.05, ring[0][1]], [q[0], LOW + 0.05, q[1]], [p[0], LOW + 0.05, p[1]], 0xf2ebdc); k.plain.tri([ring[0][0], HIGH - 0.25, ring[0][1]], [p[0], HIGH - 0.25, p[1]], [q[0], HIGH - 0.25, q[1]], 0xdcd8ce); }
  }
  for (const u of [1.6, 7.5, 13.35, 19.2, 25.1]) { k.plain.post(...(F.g(u, -0.9) as [number, number]), 0.42, 0, LOW, 0xb8987a, 12); solid(b, F, u - 0.42, u + 0.42, -1.32, -0.48, 0, LOW); }
  for (const u of [4.5, 10.4, 16.3, 22.2]) for (const v of [-4, -9, -13]) box(k.lamp, F, u - 0.35, u + 0.35, LOW - 0.02, LOW + 0.04, v - 0.35, v + 0.35, 0xffe6b8, false);
  solid(b, F, 0.4, 26.3, -12, 0, LOW, HIGH);
  hangCell(k.art, k.art.cell(120, 120, fan), F, 8.6, 5.2, 1.3, 1.3, 0.03);
  hangCell(k.art, k.art.cell(330, 60, wyndhamWhite), F, 13.6, 5.3, 7, 1.1, 0.03);
  // the blue sign beside the name on top
  const [e, g] = [m.blocks[2].ring[2], m.blocks[2].ring[3]];
  hangCell(k.art, k.art.cell(120, 120, fan), new Frame(e[0] - m.at.x, e[1] - m.at.z, Math.atan2(-(g[1] - e[1]), g[0] - e[0])), 0.1, 60.35, 1.9, 1.9, 0.6);
  // lines of blue light down the fin, on at dusk
  const [a, c] = [m.blocks[1].ring[1], m.blocks[1].ring[2]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const E = new Frame(a[0] - m.at.x, a[1] - m.at.z, Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l));
  for (let y = 11; y < 62; y += 3.1) for (const u of [3.5, 5.5]) box(k.lamp, E, u - 0.7, u + 0.7, y, y + 0.22, 3.3, 3.42, 0x4a62ff, false);
  b.light(0x5a70ff, 8, 30, ...E.p(4.5, 24, 6), 0);
  b.light(0xffd8a0, 9, 18, ...F.p(13.3, 4.2, -7), 0);
}

export const TOWN_PLACE_EXTRA: Readonly<Record<string, InnExtra>> = { 'cabana-suites': cabanas, 'the-venue': venue, 'eleventh-street-records': records, 'element-symphony-park': element, renaissance, 'blair-house': blairHouse, 'grand-desert': grandDesert, 'desert-blue': desertBlue };
