// Tacos El Gordo on the Boulevard: the white house on Convention Center Drive's corner with its two chefs and the gift shop's neon next to it, and the plaza with
// red gables and red tiles down the block; a line at the door, as always. After photographs; numbers in tacoCornerPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/convFrontCatalogs.ts';
import '../world/frontageCatalogs.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { BLOCK_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, plate, sheetOf, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { rack } from './shopGoods.ts';
import type { Goods } from './shopGoods.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { CORNER, PLAZA, TACOS } from './tacoCornerPlan.ts';
import type { P } from './tacoCornerPlan.ts';
import { clockwise } from './towerGlass.ts';

const O = TACOS.origin;
const [WHITE, TAN, RED, ROOF] = [0xeef0ee, 0xd6b98a, 0xa81a22, 0x96684c];
/** A front from its left end to its right end as one stands before it: `u` along it, `v` toward the reader. */
function front([l, r]: readonly [P, P]): [Frame, number] {
  return [new Frame((l[0] + r[0]) / 2 - O.x, (l[1] + r[1]) / 2 - O.z, Math.atan2(l[1] - r[1], r[0] - l[0])), Math.hypot(r[0] - l[0], r[1] - l[1])];
}

/** The chef with his two knives, `h` high, his feet at (x, y). */
function chef(g: CanvasRenderingContext2D, x: number, y: number, h: number, flip = 1): void {
  const p = (u: number, v: number): [number, number] => [x + u * h * flip, y - v * h];
  const line = Math.max(1.5, h * 0.022);
  const shape = (pts: readonly (readonly [number, number])[], c: string): void => {
    g.beginPath();
    for (const [u, v] of pts) g.lineTo(...p(u, v));
    g.closePath();
    g.fillStyle = c; g.fill();
    g.strokeStyle = '#14110f'; g.lineWidth = line; g.lineJoin = 'round'; g.stroke();
  };
  const blob = (u: number, v: number, a: number, q: number, c: string): void => { g.beginPath(); g.ellipse(...p(u, v), a * h, q * h, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.strokeStyle = '#14110f'; g.lineWidth = line; g.stroke(); };
  // trousers and shoes, the coat, the arm, the kerchief
  shape([[-0.09, 0.02], [0.02, 0.05], [0.03, 0.36], [0.12, 0.36], [0.1, 0.05], [0.16, 0.02], [0.02, 0], [-0.1, 0]], '#14110f');
  shape([[-0.15, 0.34], [0.17, 0.34], [0.19, 0.52], [0.12, 0.66], [-0.08, 0.66], [-0.18, 0.5]], '#ffffff');
  shape([[0.02, 0.6], [-0.2, 0.62], [-0.22, 0.55], [0.02, 0.5]], '#ffffff');
  shape([[0.1, 0.66], [0.27, 0.7], [0.22, 0.62], [0.28, 0.56], [0.1, 0.62]], '#ffffff');
  // the head, dark hair behind, a big nose, the tall hat
  blob(0.02, 0.74, 0.11, 0.1, '#ffffff');
  shape([[0.05, 0.83], [0.14, 0.8], [0.14, 0.68], [0.07, 0.68], [0.06, 0.76]], '#14110f');
  shape([[-0.07, 0.77], [-0.14, 0.73], [-0.07, 0.71]], '#ffffff');
  shape([[-0.09, 0.8], [0.13, 0.84], [0.15, 0.9], [-0.1, 0.88]], '#ffffff');
  blob(0.03, 0.94, 0.17, 0.07, '#ffffff');
  // the knives
  shape([[-0.2, 0.6], [-0.17, 0.61], [-0.12, 0.94], [-0.2, 0.86]], '#f4f6f6');
  shape([[-0.25, 0.58], [-0.21, 0.6], [-0.25, 0.92], [-0.31, 0.82]], '#f4f6f6');
}
/** What stands on the white corner: the name in red between two chefs. */
const corner: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#d8cbb8' : '#f3f4f2', 0, 0, w, h);
  chef(g, w * 0.13, h * 0.96, h * 0.86, 1);
  chef(g, w * 0.87, h * 0.96, h * 0.86, -1);
  for (const [t, y] of [['TACOS', 0.2], ['EL', 0.49], ['GORDO', 0.78]] as const) for (const [d, c] of [[4, '#7a0c10'], [0, '#d8181e']] as const) type(g, t, w / 2 + d, h * y + d, w * (t === 'EL' ? 0.17 : 0.48), h * 0.24, { font: HEAVY, color: c });
};
/** What hangs in a gable: the chef on tan, the name, where it all began. */
const gableFace: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#c89a58' : '#d6b67c', 0, 0, w, h);
  for (let i = 1; i < 4; i++) fill(g, '#a0181e', (w * i) / 4 - 2, 0, 4, h * 0.7);
  for (let i = 1; i < 5; i++) fill(g, '#a0181e', 0, (h * 0.7 * i) / 5, w, 4);
  chef(g, w * 0.5, h * 0.71, h * 0.62);
  for (const [d, c] of [[3, '#ffffff'], [0, '#d8181e']] as const) type(g, 'TACOS EL GORDO', w / 2 + d, h * 0.81 + d, w * 0.94, h * 0.1, { font: HEAVY, color: c });
  fill(g, '#ffffff', w * 0.08, h * 0.88, w * 0.84, h * 0.07);
  type(g, 'DE TIJUANA B.C. NOW IN LAS VEGAS', w / 2, h * 0.917, w * 0.78, h * 0.045, { font: '700 #px Arial', color: '#1a1a1a' });
};
/** A shop's glass between bright bars: `doors` at these shares of its width, boards with the menu over a counter with spits of red meat. */
const taqueria = (doors: readonly number[]): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#f6d9a2' : '#6c6a60', 0, 0, w, h);
  fill(g, dark ? '#fff2d0' : '#8f8c80', 0, h * 0.08, w, h * 0.12);
  for (let i = 0; i < 7; i++) { fill(g, '#a8141a', w * (0.03 + i * 0.14), h * 0.23, w * 0.11, h * 0.15); for (let q = 0; q < 4; q++) fill(g, '#ffe9b0', w * (0.04 + i * 0.14), h * (0.25 + q * 0.03), w * 0.07, 3); }
  for (let i = 0; i < 4; i++) { const x = w * (0.14 + i * 0.24); g.fillStyle = dark ? '#d8501c' : '#9a3a18'; g.beginPath(); g.ellipse(x, h * 0.52, w * 0.022, h * 0.1, 0, 0, Math.PI * 2); g.fill(); disc(g, '#f2c230', x, h * 0.41, w * 0.012); }
  fill(g, dark ? '#b8bcc0' : '#6f7478', 0, h * 0.64, w, h * 0.14);
  fill(g, dark ? '#8a3a28' : '#4a2a22', 0, h * 0.78, w, h * 0.22);
  for (let i = 0; i < 9; i++) { const x = w * (0.06 + i * 0.107); disc(g, dark ? '#8a5a3a' : '#3c2c22', x, h * 0.47, h * 0.035); fill(g, ['#2a2a30', '#7a1c20', '#2c4a6a'][i % 3], x - h * 0.05, h * 0.51, h * 0.1, h * 0.2); }
  const n = Math.max(4, Math.round(w / 62));
  for (let i = 0; i <= n; i++) fill(g, '#b9bfc2', (w * i) / n - 3, 0, 6, h);
  for (const y of [0, 0.22, 0.975]) fill(g, '#b9bfc2', 0, h * y, w, 7);
  for (const at of doors) {
    const [x, d] = [w * at, h * 0.62];
    fill(g, dark ? '#e8c890' : '#54564f', x - d / 2, h * 0.24, d, h * 0.76);
    for (const s of [-1, 0, 1]) fill(g, '#d4d9db', x + (s * d) / 2 - 5, h * 0.22, 10, h * 0.78);
    for (const s of [-1, 1]) { fill(g, '#c8141e', x + s * d * 0.25 - d * 0.17, h * 0.4, d * 0.34, h * 0.06); type(g, 'OPEN', x + s * d * 0.25, h * 0.432, d * 0.28, h * 0.045, { font: HEAVY, color: '#ffffff' }); }
  }
};
/** A shop's windows full of its goods: shirts, hats, dice clocks, everything at once. */
const full = (kinds: readonly Goods[]): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#fff0cc' : '#8c8470', 0, 0, w, h);
  const C = ['#d8202a', '#f2c230', '#2a66cc', '#1e8c5a', '#ff7ab8', '#f4f0e6', '#2a2a2e', '#e87a1a'];
  rack(g, kinds, C, w * 0.005, h * 0.23, w * 0.995, h * 0.98, dark);
  for (let i = 0; i <= 9; i++) fill(g, '#c3c8ca', (w * i) / 9 - 3, 0, 6, h);
  fill(g, '#c3c8ca', 0, h * 0.2, w, 7);
  for (const at of [0.28, 0.72]) { fill(g, dark ? '#ffe2a8' : '#3a362e', w * at - h * 0.3, h * 0.22, h * 0.6, h * 0.78); for (const s of [-1, 1]) fill(g, C[(at * 10) | 0], w * at + s * h * 0.36 - h * 0.05, h * 0.3, h * 0.1, h * 0.7); }
};
const neon: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a4c50' : '#eef0ee', 0, 0, w, h);
  const [cx, cy] = [w * 0.3, h * 0.42];
  g.beginPath();
  for (const [u, v] of [[-0.22, -0.1], [0, -0.3], [0.22, -0.1], [0.12, 0.2], [0, 0.36], [-0.12, 0.2]] as const) g.lineTo(cx + u * w, cy + v * h);
  g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#f2b21a'; g.lineWidth = 9; g.stroke();
  for (let i = 0; i < 7; i++) { disc(g, dark ? '#fff6d0' : '#e8e4d8', cx + (i - 3) * w * 0.047, h * 0.13, h * 0.055); type(g, 'WELCOME'[i], cx + (i - 3) * w * 0.047, h * 0.135, h * 0.09, h * 0.08, { font: HEAVY, color: '#d8181e' }); }
  type(g, 'to Fabulous', cx, h * 0.29, w * 0.17, h * 0.09, { font: 'italic 700 #px Georgia', color: '#2a4ab8' });
  type(g, 'LAS VEGAS', cx, h * 0.42, w * 0.29, h * 0.15, { font: HEAVY, color: '#d8181e' });
  type(g, 'NEVADA', cx, h * 0.57, w * 0.15, h * 0.08, { font: HEAVY, color: '#2a4ab8' });
  for (const [t, x, y, c, s] of [['Indian Jewelry', 0.72, 0.2, '#e8202a', 0.42], ['Gifts', 0.68, 0.46, '#18a848', 0.24], ['Moccasins', 0.74, 0.72, '#f07a1a', 0.36], ['Souvenirs', 0.28, 0.9, '#c81e8a', 0.3]] as const) type(g, t, w * x, h * y, w * s, h * 0.2, { font: 'italic 900 #px Georgia', color: c });
  for (const [x, y, c] of [[0.52, 0.12, '#e8202a'], [0.93, 0.14, '#2a8ae8'], [0.53, 0.62, '#2a8ae8'], [0.9, 0.5, '#f2b21a'], [0.06, 0.7, '#18a848']] as const) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; const r = h * 0.07; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(w * x - Math.cos(a) * r, h * y - Math.sin(a) * r); g.lineTo(w * x + Math.cos(a) * r, h * y + Math.sin(a) * r); g.stroke(); }
};
const tiles: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#5a0e12' : '#8a1016', 0, 0, w, h);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 18; j++) fill(g, ['#c41c22', '#b8161c', '#d0262a'][(i * 5 + j * 3) % 3], (i * w) / 6 + 1.5, (j * h) / 18 + 1.5, w / 6 - 3, h / 18 - 3);
};

const sell = (b: DistrictBuilder, F: Frame, u: number, catalog: string, hint: string, label: string): void => {
  const [x, z] = F.g(u, 1.3);
  b.shopSpots.push({ kind: 'store', catalog, hint, position: b.toWorld(x, 0, z), radius: 2.2, label });
};
const people = (F: Frame, list: readonly (readonly [u: number, v: number, turn: number, pose: Stander['pose']])[]): Stander[] => list.map(([u, v, turn, pose]) => { const [x, z] = F.g(u, v); return { x, y: 0, z, yaw: F.yaw + turn, pose }; });

function* white(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const ring = clockwise(local(CORNER.ring, O));
  f.prism(ring, 0, CORNER.h, WHITE, false, 0xbfc2c0);
  footprintColliders(b, ring, 0, CORNER.h);
  belt(f, ring, 0, 0.95, 0.03, 0xa9aeb0);
  for (let i = 0; i < 6; i++) belt(f, ring, 4.1 + i * 0.72, 4.14 + i * 0.72, 0.03, 0xc9cdca);
  belt(f, ring, CORNER.h - 0.2, CORNER.h + 0.35, 0.1, 0xf6f7f5);
  const [W, lw] = front(CORNER.west);
  const [N, ln] = front(CORNER.north);
  const [a, z] = [-lw / 2, lw / 2];
  hangCell(k.art, k.art.cell(760, 190, taqueria([0.16, 0.74])), W, a + 7.2, 0.06, 13.4, 3.25, 0.05);
  hangCell(k.art, k.art.cell(460, 190, taqueria([])), N, ln / 2 - 4.4, 0.06, 8, 3.25, 0.05);
  hangCell(k.art, k.art.cell(920, 190, full(['shirt', 'dice', 'cap'])), W, a + 24.6, 0.06, 19.6, 3.25, 0.05);
  // a tin roof on struts along both fronts, floodlights on its edge
  for (const [F, u0, u1] of [[W, a - 1.6, z], [N, -ln / 2 + 6, ln / 2 + 1.6]] as const) {
    box(f, F, u0, u1, 3.6, 3.68, 0.02, 1.9, 0x5c6264);
    box(f, F, u0, u1, 3.44, 3.62, 1.84, 1.94, 0x3b4042);
    for (let u = u0 + 2; u < u1 - 1; u += 4.4) {
      k.metal.bar(F.p(u, 3.62, 1.85), F.p(u, 6.1, 0.02), 0.04, 0x8d9294);
      box(f, F, u + 0.9, u + 1.5, 3.7, 4.12, 1.72, 1.96, 0x34383a);
      box(k.lamp, F, u + 0.96, u + 1.44, 3.75, 4.07, 1.96, 1.98, 0xfff8e6, false);
      box(k.lamp, F, u + 2.6, u + 2.9, 3.56, 3.6, 0.7, 1, 0xffeccc);
    }
  }
  // the name on both sides of the corner, what else there is, the number over the door, the tall sign that stands out
  const board = k.art.cell(560, 320, corner);
  for (const [F, u] of [[W, a + 3.3], [N, ln / 2 - 3.3]] as const) { box(f, F, u - 3.1, u + 3.1, 6.1, 9.7, 0, 0.3, 0xf4f5f3); hangCell(k.art, board, F, u, 6.15, 6.1, 3.5, 0.32); }
  box(f, N, ln / 2 - 6.6, ln / 2 - 0.2, 4.3, 5.95, 0, 0.3, 0x1c1e20);
  hangCell(k.art, k.art.cell(480, 120, (g, w, h, dark) => { fill(g, dark ? '#fff8ea' : '#eceeec', 0, 0, w, h); type(g, 'All You Can Eat', w / 2, h * 0.32, w * 0.9, h * 0.44, { font: 'italic 900 #px Georgia', color: '#d8181e' }); type(g, 'B.B.Q or SUSHI', w / 2, h * 0.76, w * 0.8, h * 0.34, { font: HEAVY, color: '#17181a' }); }), N, ln / 2 - 3.4, 4.4, 6.2, 1.45, 0.32);
  raised(k, W, words('3049', SANS_FONT, 1.5, 0.4), a + 2.2, 3.95, 0.05, 0.08, 0xff3a30, 0x7a1410);
  const tall = k.art.cell(130, 420, (g, w, h, dark) => { fill(g, dark ? '#fff6ea' : '#f3f4f2', 0, 0, w, h); type(g, 'TACOS', w / 2, h * 0.08, w * 0.9, h * 0.1, { font: HEAVY, color: '#17181a' }); chef(g, w * 0.5, h * 0.72, h * 0.52); type(g, 'EL', w / 2, h * 0.79, w * 0.4, h * 0.09, { font: HEAVY, color: '#17181a' }); type(g, 'GORDO', w / 2, h * 0.92, w * 0.9, h * 0.1, { font: HEAVY, color: '#17181a' }); });
  box(f, W, a + 14.2, a + 14.5, 4.4, 8.9, 0, 1.5, 0x2a2c2e);
  for (const s of [-1, 1]) hangCell(k.art, tall, W.turn(a + 14.35 + s * 0.16, 0.76, s), 0, 4.45, 1.4, 4.4, 0.01);
  hangCell(k.art, k.art.cell(700, 250, neon), W, a + 24.8, 4.15, 11.6, 4.1, 0.06);
  // bins, a rack of shirts at the gift shop's door
  for (const u of [a + 4.4, a + 8.6, a + 12.6]) { box(k.metal, W, u - 0.32, u + 0.32, 0, 1.2, 0.3, 0.94, 0xb4babc); solid(b, W, u - 0.34, u + 0.34, 0.2, 0.96, 0, 1.2); }
  for (const u of [a + 21.6, a + 27.8]) { box(f, W, u - 0.7, u + 0.7, 0, 1.55, 0.35, 0.85, 0x8a2f6a); for (let i = 0; i < 7; i++) box(f, W, u - 0.66 + i * 0.19, u - 0.52 + i * 0.19, 0.7, 1.6, 0.3, 0.9, [0xd8202a, 0xf2c230, 0x2a66cc, 0x1e8c5a, 0xf4f0e6][i % 5]); solid(b, W, u - 0.72, u + 0.72, 0.28, 0.92, 0, 1.6); }
  sell(b, W, a + 10.4, 'cv-tacos-el-gordo', 'adobada, asada, mulitas: the line moves', 'Tacos El Gordo');
  sell(b, W, a + 20.3, 'strip-gifts', 'turquoise, moccasins, a clock made of dice', 'Strip Gifts & Moccasins');
  standers(b, 'taco-line', people(W, [[a + 9.2, 2.3, 1.4, 'free'], [a + 8.2, 2.5, 1.7, 'phone'], [a + 7.3, 2.2, 1.3, 'talk'], [a + 6.4, 2.5, -1.6, 'talk'], [a + 5.3, 2.3, 1.6, 'pockets'], [a + 4.2, 2.6, 1.5, 'free'], [a + 3, 2.4, 1.7, 'phone'], [a + 1.6, 2.6, 1.4, 'sip'], [a + 24, 2.2, 2.9, 'gawk']]));
  yield 'taco corner white';
}

function* plaza(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const ring = clockwise(local(PLAZA.ring, O));
  f.prism(ring, 0, PLAZA.h, TAN, false, 0xa79c8c);
  footprintColliders(b, ring, 0, PLAZA.h);
  belt(f, ring, 0, 0.5, 0.04, 0x8d1a1e);
  belt(f, ring, PLAZA.h - 0.35, PLAZA.h + 0.3, 0.1, 0xb98f60);
  const [A, la] = front(PLAZA.first);
  const [B, lb] = front(PLAZA.second);
  const [L, ll] = front(PLAZA.lot);
  const red = k.art.cell(120, 360, tiles);
  const face = k.art.cell(330, 560, gableFace);
  const way = k.art.cell(300, 280, taqueria([0.5]));
  /** A gable over a door: two red legs in tiles, a red roof up to a point, the chef in it. */
  const gable = (F: Frame, u: number): void => {
    const G = F.turn(u, 0, 0);
    for (const s of [-1, 1]) {
      const [p, q] = [Math.min(s * 1.75, s * 2.9), Math.max(s * 1.75, s * 2.9)];
      box(f, G, p, q, 0, 6.3, -3, 0.9, RED, false);
      hangCell(k.art, red, G, (p + q) / 2, 0, q - p, 3.5, 0.92);
      box(f, G, p - 0.12, q + 0.12, 0, 0.7, 0.4, 1.12, 0xb41a20);
      box(f, G, p - 0.1, q + 0.1, 4.6, 5.3, 0.4, 1.05, shade(RED, 0.86));
      plate(f, G, ([[2.9, 6.3], [2.9, 8.1], [0, 11], [0, 9.2], [1.75, 7.45], [1.75, 6.3]] as P2[]).map(([x, y]) => [x * s, y] as const), 0.9, RED, 0.7, shade(RED, 0.8));
      const [e, r] = [[s * 2.95, 8.05], [0, 11.05]];
      const slope: [number, number][] = s < 0 ? [[e[0], e[1]], [r[0], r[1]]] : [[r[0], r[1]], [e[0], e[1]]];
      sheetOf(f, G, [slope[0][0], slope[0][1], 0.95], [slope[1][0], slope[1][1], 0.95], [slope[1][0], slope[1][1], -4], [slope[0][0], slope[0][1], -4], ROOF);
      box(f, G, p + 0.25, q - 0.25, 5.4, 5.75, 0.9, 1.2, 0x34383a);
      box(k.lamp, G, p + 0.3, q - 0.3, 5.44, 5.71, 1.2, 1.22, 0xfff8e6, false);
      solid(b, G, p - 0.12, q + 0.12, 0, 1.12, 0, 6);
    }
    plate(f, G, [[-2.9, 5.2], [2.9, 5.2], [2.9, 8.05], [0, 11], [-2.9, 8.05]], -3.9, TAN, 0.1, TAN);
    hangCell(k.art, face, G, 0, 3.45, 3.5, 5.8, 0.25);
    hangCell(k.art, way, G, 0, 0.05, 3.5, 3.4, 0.2);
  };
  /** The slope of ribbed metal over a front. */
  const slope = (F: Frame, u0: number, u1: number): void => {
    sheetOf(f, F, [u0, 5, 0.35], [u1, 5, 0.35], [u1, 7.3, -3.2], [u0, 7.3, -3.2], ROOF);
    sheetOf(f, F, [u1, 7.3, -3.2], [u1, 5, 0.35], [u1, 5, -3.2], [u1, 5, -3.2], ROOF);
    sheetOf(f, F, [u0, 5, -3.2], [u0, 5, 0.35], [u0, 7.3, -3.2], [u0, 7.3, -3.2], ROOF);
    sheetOf(f, F, [u1, 5, -3.2], [u0, 5, -3.2], [u0, 7.3, -3.2], [u1, 7.3, -3.2], shade(ROOF, 0.7));
    for (let u = u0 + 0.3; u < u1; u += 0.62) k.plain.bar(F.p(u, 5.04, 0.33), F.p(u, 7.33, -3.2), 0.05, shade(ROOF, 0.82));
    box(f, F, u0, u1, 4.86, 5.02, 0, 0.4, shade(ROOF, 0.6));
  };
  const awning = (F: Frame, u0: number, u1: number): void => {
    sheetOf(f, F, [u0, 2.95, 2], [u1, 2.95, 2], [u1, 3.75, 0.06], [u0, 3.75, 0.06], 0xe23a24);
    sheetOf(f, F, [u1, 2.94, 2], [u0, 2.94, 2], [u0, 3.74, 0.06], [u1, 3.74, 0.06], 0xa82a1c);
    sheetOf(f, F, [u0, 2.68, 2], [u1, 2.68, 2], [u1, 2.95, 2], [u0, 2.95, 2], 0xe23a24);
    sheetOf(f, F, [u1, 2.68, 1.99], [u0, 2.68, 1.99], [u0, 2.95, 1.99], [u1, 2.95, 1.99], 0xa82a1c);
  };
  const [a0, b0] = [-la / 2, -lb / 2];
  gable(A, a0 + 2.9);
  gable(B, b0 + 3.1);
  slope(A, a0 + 5.8, la / 2 + 0.4);
  slope(B, b0 + 6, lb / 2);
  slope(L, ll / 2 - 26, ll / 2 - 0.5);
  yield 'taco plaza gables';
  // the first length: windows onto the kitchen, red awnings, the name again
  hangCell(k.art, k.art.cell(700, 200, taqueria([0.18, 0.7])), A, a0 + 11, 0.05, la - 6.2, 3.25, 0.05);
  for (const u of [a0 + 6.3, a0 + 10.9, la / 2 - 0.4]) { box(f, A, u - 0.4, u + 0.4, 0, 3.4, 0, 0.3, 0xb41a20, false); hangCell(k.art, red, A, u, 0, 0.8, 3.4, 0.32); solid(b, A, u - 0.42, u + 0.42, 0, 0.34, 0, 3.4); }
  awning(A, a0 + 6, la / 2);
  raised(k, A, words('TACOS EL GORDO', BLOCK_FONT, 7.4, 0.85), a0 + 10.8, 4.28, 0.05, 0.14, 0xe0201e, 0xf4f0e8);
  // the second: a food mart, its loud corner sign, fruit and shirts by the door
  hangCell(k.art, k.art.cell(700, 200, full(['bottle', 'box', 'bag'])), B, b0 + 11.9, 0.05, lb - 6.4, 3.25, 0.05);
  awning(B, b0 + 6.4, lb / 2);
  raised(k, B, words('FOOD MART', BLOCK_FONT, 6, 0.8), b0 + 12.4, 4.3, 0.05, 0.14, 0xffffff, 0x2a2c30);
  const loud = k.art.cell(150, 420, (g, w, h, dark) => { fill(g, dark ? '#ffffff' : '#f1efe9', 0, 0, w, h); fill(g, '#3aa02a', 0, h * 0.9, w, h * 0.1); for (const [t, y, c] of [['FOOD', 0.12, '#e0287a'], ['DRUG', 0.31, '#e0287a'], ['BEER', 0.5, '#17181a'], ['WINE', 0.68, '#17181a'], ['FRUITS', 0.83, '#2a6a1a']] as const) type(g, t, w / 2, h * y, w * 0.88, h * 0.15, { font: HEAVY, color: c }); });
  box(f, B, b0 + 6.25, b0 + 6.5, 3.9, 7.6, 0.05, 1.45, 0x2a2c2e);
  for (const s of [-1, 1]) hangCell(k.art, loud, B.turn(b0 + 6.375 + s * 0.14, 0.75, s), 0, 3.95, 1.36, 3.6, 0.01);
  // the side along the lot: the kitchen's windows by the corner, a sign that says it once more, the doors of the bar and the other taqueria further back
  hangCell(k.art, k.art.cell(640, 200, taqueria([0.76])), L, ll / 2 - 9.4, 0.05, 12, 3.25, 0.05);
  awning(L, ll / 2 - 15.4, ll / 2 - 3.4);
  raised(k, L, words('TACOS EL GORDO', BLOCK_FONT, 9, 1), ll / 2 - 9.4, 4.22, 0.05, 0.14, 0xe0201e, 0xf4f0e8);
  for (let u = -ll / 2 + 4; u < ll / 2 - 18; u += 6.4) box(f, L, u - 0.35, u + 0.35, 0, PLAZA.h, 0, 0.22, shade(TAN, 0.88), false);
  yield 'taco plaza fronts';
  const shopDoor = (F: Frame, u: number, name: string, wall: string, ink: string, night: string, catalog: string, hint: string): void => {
    hangCell(k.art, k.art.cell(360, 210, (g, w, h, dark) => {
      fill(g, wall, 0, 0, w, h);
      fill(g, dark ? night : '#2f3a40', w * 0.06, h * 0.36, w * 0.88, h * 0.6);
      for (let i = 0; i <= 6; i++) fill(g, '#1a1c1e', w * (0.06 + (i * 0.88) / 6) - 3, h * 0.36, 6, h * 0.64);
      fill(g, dark ? '#ffe9b8' : '#46545a', w * 0.4, h * 0.42, w * 0.2, h * 0.58);
      fill(g, '#d4d9db', w * 0.5 - 2, h * 0.42, 4, h * 0.58);
      type(g, name, w / 2, h * 0.19, w * 0.88, h * 0.22, { font: HEAVY, color: ink });
    }), F, u, 0.05, 7.4, 4.3, 0.06);
    sell(b, F, u, catalog, hint, name);
  };
  shopDoor(L, -ll / 2 + 10.4, 'TACOS EL PASTOR', '#0f6a3a', '#fff0d0', '#ffd08a', 'cv-tacos-el-pastor', 'al pastor off the spit');
  const [M] = front([[815.5, -1884.6], [800.1, -1884.8]]);
  shopDoor(M, 0, 'LUNA LOUNGE', '#1d1440', '#c9a2ff', '#7a3ad8', 'cv-luna-lounge', 'cold beer and video poker');
  for (const s of b.shopSpots) if (s.label === 'TACOS EL PASTOR') s.label = 'Tacos el Pastor'; else if (s.label === 'LUNA LOUNGE') s.label = 'Luna Lounge';
  sell(b, A, a0 + 2.9, 'cv-tacos-el-gordo', 'adobada from the spit, at any hour', 'Tacos El Gordo Plaza');
  const mart = mallStore('supermarket', 'Strip Food Mart');
  const [mx, mz] = B.g(b0 + 9.6, 1.3);
  if (mart) b.shopSpots.push({ ...mart, hint: 'fruit, beer, a phone charger', position: b.toWorld(mx, 0, mz), radius: 2.2, label: 'Strip Food Mart' });
  for (const [F, u] of [[A, a0 + 8.4], [A, a0 + 12.8], [B, b0 + 6.9]] as const) { box(k.metal, F, u - 0.3, u + 0.3, 0, 1.15, 0.3, 0.9, 0xb4babc); solid(b, F, u - 0.32, u + 0.32, 0.2, 0.92, 0, 1.2); }
  standers(b, 'taco-plaza', [...people(A, [[a0 + 5.6, 2.8, -1.5, 'sip'], [a0 + 9.6, 2.6, 2.8, 'talk'], [a0 + 10.6, 2.8, -2.6, 'talk'], [a0 + 14.4, 2.4, 0.2, 'phone']]), ...people(B, [[b0 + 5.6, 2.8, 0.4, 'photo'], [b0 + 13.6, 2.3, -0.4, 'lean']])]);
}

function* place(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const f = new Faces();
  yield* white(b, k, f);
  yield* plaza(b, k, f);
  f.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.2));
  const [W, lw] = front(CORNER.west);
  const [A] = front(PLAZA.first);
  for (const [F, u] of [[W, -lw / 2 + 5], [W, -lw / 2 + 24], [A, 0]] as const) { const [x, z] = F.g(u, 2.6); b.light(0xffe2b4, 10, 13, x, 3.2, z, 0.05); }
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  return raiseDistrict(tidy, { id: TACOS.id, zone: TACOS.zone, origin: O, site: TACOS.site, seenFrom: 380, paving: null, estimate: { vertices: 14000, geometryMB: 1, canvasMB: 20 }, pieces: [place] });
}
