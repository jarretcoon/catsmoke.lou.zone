// Silver City Plaza: Denny's behind its red ribs, 7-Eleven under its stripes with a gift shop and a tour desk beside it, Ross, Walgreens, and the tall sign with
// all their names. After photographs by day and night; numbers in silverCityPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/frontageCatalogs.ts';
import '../world/realShopCatalogs.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { BLOCK_FONT, HAND_FONT, SANS_FONT, words } from './boneyardKit.ts';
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
import { SILVER } from './silverCityPlan.ts';
import type { P } from './silverCityPlan.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { clockwise } from './towerGlass.ts';

const O = SILVER.origin;
const [TAUPE, FOOT, RIB, ORANGE, CORNICE, AWNING] = [0xb9ab9c, 0x5c4a42, 0xa3202e, 0xe39a26, 0x7e7264, 0x5a3022];
const [CLAY, MAUVE, SAGE, BRICK, CREAM] = [0xb0653f, 0x8e6c60, 0x7f8576, 0x9c6b5a, 0xd8c7a4];
const HEX: readonly P2[] = [[-1, -0.62], [0, -1], [1, -0.62], [1, 0.62], [0, 1], [-1, 0.62]];

function front([l, r]: readonly [P, P]): [Frame, number] {
  return [new Frame((l[0] + r[0]) / 2 - O.x, (l[1] + r[1]) / 2 - O.z, Math.atan2(l[1] - r[1], r[0] - l[0])), Math.hypot(r[0] - l[0], r[1] - l[1])];
}

const heads = (g: CanvasRenderingContext2D, w: number, h: number, dark: boolean, n: number, y: number, k: number): void => {
  for (let i = 0; i < n; i++) { const x = w * ((i + 0.5) / n + 0.03 * Math.sin(i * 7.1)); disc(g, dark ? ['#8a5a3c', '#5c3826', '#c08a64'][i % 3] : '#33291f', x, h * y, h * k); fill(g, dark ? ['#2f4f8c', '#a8303a', '#3c6a4a', '#d8d2c0'][i % 4] : '#2c2f34', x - h * k * 1.5, h * (y + k * 0.9), h * k * 3, h * k * 3.4); }
};
/** Denny's glass: booths along the window, lamps over them, a door at either end. */
const diner: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ffdd9c' : '#5f6a6a', 0, 0, w, h);
  fill(g, dark ? '#e8b468' : '#4c5654', 0, h * 0.5, w, h * 0.24);
  for (let i = 0; i < 9; i++) { const x = w * (0.14 + i * 0.09); disc(g, dark ? '#fff8dc' : '#8a928c', x, h * 0.26, h * 0.028); fill(g, dark ? '#a02a2c' : '#4a2a2a', x - w * 0.022, h * 0.6, w * 0.044, h * 0.16); }
  heads(g, w, h, dark, 12, 0.5, 0.032);
  fill(g, '#5c4a42', 0, h * 0.76, w, h * 0.24);
  for (let i = 0; i <= 10; i++) fill(g, '#e6e4de', w * (0.09 + i * 0.082) - 3, h * 0.02, 6, h * 0.74);
  for (const y of [0.02, 0.2, 0.745]) fill(g, '#e6e4de', w * 0.09, h * y, w * 0.82, 6);
  fill(g, '#b9ab9c', w * 0.42, 0, w * 0.035, h * 0.76);
  for (const x of [0.012, 0.915]) { fill(g, '#e6e4de', w * x, h * 0.02, w * 0.075, h * 0.98); for (const q of [0, 0.036]) fill(g, dark ? '#ffd488' : '#454c4a', w * (x + 0.004 + q), h * 0.24, w * 0.031, h * 0.7); fill(g, dark ? '#ffd488' : '#454c4a', w * (x + 0.004), h * 0.05, w * 0.067, h * 0.15); }
  fill(g, '#c81e28', w * 0.955, h * 0.34, w * 0.022, h * 0.05);
};
/** A small shop's window full of things, its door in the middle. */
const stuffed = (kinds: readonly Goods[], colors: readonly string[], light: string, over: string, band: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? light : '#6a6a64', 0, 0, w, h);
  rack(g, kinds, colors, w * 0.01, h * 0.22, w * 0.99, h * 0.98, dark, [w * 0.38, w * 0.61]);
  fill(g, band, 0, 0, w, h * 0.2);
  type(g, over, w / 2, h * 0.105, w * 0.9, h * 0.13, { font: '900 #px Arial', color: '#ffffff' });
  fill(g, dark ? shadeOf(light) : '#3a3a38', w * 0.39, h * 0.24, w * 0.21, h * 0.76);
  for (const x of [0, 0.2, 0.39, 0.495, 0.6, 0.8, 1]) fill(g, '#cfd2d0', w * x - 4, h * 0.2, 8, h * 0.8);
  type(g, 'OPEN', w * 0.44, h * 0.42, w * 0.08, h * 0.08, { font: HEAVY, color: dark ? '#ff4a3a' : '#e8e0d0' });
};
const shadeOf = (c: string): string => `#${shade(parseInt(c.slice(1), 16), 0.86).toString(16).padStart(6, '0')}`;
const seven: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ffffff' : '#f2f0ea', 0, 0, w, h);
  for (const [y, c] of [[0.08, '#f07a1c'], [0.4, '#e01a22'], [0.72, '#0f7a46']] as const) fill(g, c, 0, h * y, w, h * 0.2);
  fill(g, dark ? '#ffffff' : '#f2f0ea', w * 0.34, 0, w * 0.32, h);
  type(g, '7', w * 0.5, h * 0.5, w * 0.19, h * 0.98, { font: HEAVY, color: '#f07a1c' });
  fill(g, dark ? '#ffffff' : '#f2f0ea', w * 0.35, h * 0.42, w * 0.3, h * 0.26);
  type(g, 'ELEVEn', w * 0.5, h * 0.55, w * 0.28, h * 0.22, { font: HEAVY, color: '#0f7a46' });
};
/** A boiled lobster from above, its claws up: `r` half its height. */
function lobster(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const [RED, DEEP] = ['#e8432a', '#a82418'];
  const oval = (c: string, u: number, v: number, a: number, b: number, turn = 0): void => { g.beginPath(); g.ellipse(x + u * r, y + v * r, a * r, b * r, turn, 0, Math.PI * 2); g.fillStyle = c; g.fill(); };
  const limb = (c: string, wide: number, ...p: readonly (readonly [number, number])[]): void => { g.beginPath(); for (const [u, v] of p) g.lineTo(x + u * r, y + v * r); g.strokeStyle = c; g.lineWidth = wide * r; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  for (const s of [-1, 1]) {
    limb(DEEP, 0.03, [s * 0.07, -0.42], [s * 0.2, -0.75], [s * 0.12, -1.05]);
    for (const [v, q] of [[-0.12, -0.3], [0, 0], [0.12, 0.28]] as const) limb(DEEP, 0.055, [s * 0.12, v], [s * 0.42, v + q * 0.35], [s * 0.5, v + q * 0.35 + 0.18]);
    limb(RED, 0.11, [s * 0.14, -0.26], [s * 0.42, -0.34], [s * 0.45, -0.6]);
    oval(RED, s * 0.42, -0.72, 0.15, 0.25, s * 0.2); oval(RED, s * 0.27, -0.8, 0.06, 0.18, s * -0.25);
    limb(DEEP, 0.025, [s * 0.33, -0.62], [s * 0.34, -0.92]);
  }
  oval(RED, 0, -0.16, 0.17, 0.33);
  for (let i = 0; i < 5; i++) { oval(i % 2 ? RED : DEEP, 0, 0.2 + i * 0.13, 0.15 - i * 0.012, 0.09); oval(RED, 0, 0.18 + i * 0.13, 0.145 - i * 0.012, 0.07); }
  for (const q of [-0.9, -0.45, 0, 0.45, 0.9]) oval(q ? RED : DEEP, Math.sin(q) * 0.17, 0.82 + Math.cos(q) * 0.1, 0.06, 0.13, -q);
  for (const s of [-1, 1]) oval('#1a1a1a', s * 0.08, -0.45, 0.035, 0.035);
}
/** The tour desk's sign: the Welcome sign's shape with the world on it. */
const tours: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#565c50' : '#7f8576', 0, 0, w, h);
  g.beginPath(); for (const [x, y] of [[0.02, 0.36], [0.5, 0.12], [0.98, 0.36], [0.74, 0.78], [0.5, 0.98], [0.26, 0.78]] as const) g.lineTo(x * w, y * h); g.closePath();
  g.fillStyle = dark ? '#fffaf0' : '#f2f0ea'; g.fill(); g.strokeStyle = '#d8303a'; g.lineWidth = h * 0.035; g.stroke();
  for (let i = 0; i < 8; i++) { disc(g, dark ? '#fff2c0' : '#fbfbf6', w * (0.22 + i * 0.08), h * 0.13, h * 0.06); type(g, 'LAS VEGAS'.replace(' ', '')[i], w * (0.22 + i * 0.08), h * 0.135, h * 0.1, h * 0.085, { font: HEAVY, color: '#d8303a' }); }
  disc(g, '#2a7ac0', w * 0.27, h * 0.45, h * 0.15); disc(g, '#58b06a', w * 0.25, h * 0.42, h * 0.07);
  type(g, 'DISCOUNT', w * 0.62, h * 0.39, w * 0.42, h * 0.14, { font: HEAVY, color: '#1a4a8a' });
  type(g, 'TOURS', w * 0.6, h * 0.56, w * 0.32, h * 0.16, { font: HEAVY, color: '#1a4a8a' });
  type(g, 'SHOWS • CANYON • LIMOS', w * 0.5, h * 0.73, w * 0.42, h * 0.07, { font: '700 #px Arial', color: '#d8303a' });
};
const rossDoors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#fff4dc' : '#667074', 0, 0, w, h);
  rack(g, ['shirt', 'shirt'], ['#c8384a', '#2f5fa0', '#e0b840', '#3f8a60', '#d8d8d8', '#6a3a7a'], 0, h * 0.32, w, h * 0.92, dark);
  for (let i = 0; i <= 8; i++) fill(g, '#c9cdcf', (w * i) / 8 - 4, 0, 8, h);
  fill(g, '#c9cdcf', 0, h * 0.26, w, 8);
  for (const x of [0.25, 0.625]) fill(g, dark ? '#ffe6b4' : '#4b5356', w * x + 6, h * 0.29, w * 0.125 - 12, h * 0.71);
};
/** Walgreens' windows: photo prints, vitamins, sunscreen, a stack of water. */
const drugstore: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#fdfdf4' : '#707a7c', 0, 0, w, h);
  for (let i = 0; i < 6; i++) { const x = w * (0.02 + i * 0.163); fill(g, ['#d8202c', '#f4f2ee', '#2f6ab0', '#f4f2ee', '#3f9a5a', '#d8202c'][i], x, h * 0.3, w * 0.145, h * 0.48); type(g, ['PHOTO', 'PHARMACY', 'SUNSCREEN', 'OPEN 24 HOURS', 'COLD DRINKS', 'LIQUOR'][i], x + w * 0.0725, h * 0.54, w * 0.128, h * 0.13, { font: HEAVY, color: i === 1 || i === 3 ? '#d8202c' : '#ffffff' }); }
  for (let i = 0; i <= 6; i++) fill(g, '#d4d6d4', w * (0.01 + i * 0.163) - 4, 0, 8, h);
  for (const y of [0, 0.24, 0.97]) fill(g, '#d4d6d4', 0, h * y, w, 8);
};
const autoDoors: Paint = (g, w, h, dark) => { fill(g, dark ? '#fffbe8' : '#59625f', 0, 0, w, h); for (const x of [0, 0.25, 0.5, 0.75, 1]) fill(g, '#d4d6d4', w * x - 5, 0, 10, h); fill(g, '#d4d6d4', 0, h * 0.18, w, 9); type(g, 'Welcome', w / 2, h * 0.09, w * 0.6, h * 0.11, { font: '700 #px Arial', color: '#d8202c' }); };
/** One face of the tall sign. */
const rossFace: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#1a3ae0' : '#26388e', 0, 0, w, h);
  g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = h * 0.085;
  const [y0, y1] = [h * 0.2, h * 0.56]; const m = (y0 + y1) / 2;
  const at = (i: number): number => w * (0.13 + i * 0.205);
  const cw = w * 0.15;
  g.beginPath(); g.moveTo(at(0), y0 + h * 0.12); g.lineTo(at(0), y1); g.moveTo(at(0), y0); g.lineTo(at(0) + cw * 0.75, y0); g.quadraticCurveTo(at(0) + cw * 1.1, (y0 + m) / 2, at(0) + cw * 0.4, m); g.lineTo(at(0) + cw * 0.95, y1); g.stroke();
  g.beginPath(); g.ellipse(at(1) + cw / 2, m, cw * 0.56, (y1 - y0) / 2, 0, -2.4, 3.6); g.stroke();
  for (const i of [2, 3]) { const x = at(i); g.beginPath(); g.moveTo(x + cw, y0); g.lineTo(x + cw * 0.3, y0); g.quadraticCurveTo(x - cw * 0.1, (y0 + m) / 2, x + cw * 0.3, m - h * 0.02); g.lineTo(x + cw * 0.75, m + h * 0.03); g.quadraticCurveTo(x + cw * 1.15, (y1 + m) / 2, x + cw * 0.7, y1); g.lineTo(x, y1); g.stroke(); }
  type(g, 'DRESS FOR LESS', w * 0.5, h * 0.78, w * 0.8, h * 0.15, { font: HEAVY, color: '#ffffff' });
};
const plaza: Paint = (g, w, h, dark) => { fill(g, dark ? '#fff27a' : '#f1ead8', 0, 0, w, h); g.strokeStyle = '#6a2a2c'; g.lineWidth = h * 0.09; g.strokeRect(0, 0, w, h); for (let i = 0; i < 30; i++) for (const y of [0.045, 0.955]) disc(g, dark ? '#fff8c8' : '#c8a890', (w * (i + 0.5)) / 30, h * y, h * 0.03); type(g, 'Silver City Plaza', w / 2, h * 0.52, w * 0.84, h * 0.62, { font: '400 #px Garamond, Georgia, serif', color: '#7a1c24' }); };
const dennysFace: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e0101c' : '#a3242c', 0, 0, w, h);
  g.beginPath(); for (const [x, y] of HEX) g.lineTo(w * (0.5 + x * 0.38), h * (0.4 + y * 0.32)); g.closePath(); g.fillStyle = dark ? '#ffdc2a' : '#f0c02c'; g.fill();
  type(g, 'Denny’s', w * 0.5, h * 0.42, w * 0.66, h * 0.36, { font: '900 #px Cooper Black, Georgia, serif', color: '#c8141e' });
  type(g, 'ALWAYS OPEN', w * 0.5, h * 0.86, w * 0.7, h * 0.13, { font: '700 #px Arial', color: '#ffffff' });
};

const sell = (b: DistrictBuilder, F: Frame, u: number, v: number, catalog: string, hint: string, label: string): void => {
  const [x, z] = F.g(u, v);
  b.shopSpots.push({ kind: 'store', catalog, hint, position: b.toWorld(x, 0, z), radius: 2.4, label });
};
const people = (F: Frame, list: readonly (readonly [u: number, v: number, turn: number, pose: Stander['pose']])[]): Stander[] => list.map(([u, v, turn, pose]) => { const [x, z] = F.g(u, v); return { x, y: 0, z, yaw: F.yaw + turn, pose }; });
/** A block of a front from `u0` to `u1`, `h` high, with its cornice. */
const mass = (f: Faces, F: Frame, u0: number, u1: number, y0: number, h: number, v: number, c: number, deep = 1.6): void => {
  box(f, F, u0, u1, y0, h, v - deep, v, c);
  box(f, F, u0 - 0.12, u1 + 0.12, h - 0.02, h + 0.2, v - deep, v + 0.16, CORNICE);
  box(f, F, u0 - 0.24, u1 + 0.24, h + 0.2, h + 0.46, v - deep, v + 0.32, shade(CORNICE, 1.14));
};
const awning = (f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: number): void => {
  sheetOf(f, F, [u0, y0, v1], [u1, y0, v1], [u1, y1, v0], [u0, y1, v0], c);
  sheetOf(f, F, [u1, y0 - 0.01, v1], [u0, y0 - 0.01, v1], [u0, y1 - 0.01, v0], [u1, y1 - 0.01, v0], shade(c, 0.7));
  f.tri(F.p(u0, y0, v0), F.p(u0, y0, v1), F.p(u0, y1, v0), c);
  f.tri(F.p(u1, y0, v1), F.p(u1, y0, v0), F.p(u1, y1, v0), c);
};
function house(b: DistrictBuilder, f: Faces, ring: readonly P[], h: number, c: number): readonly P2[] {
  const r = clockwise(local(ring, O));
  f.prism(r, 0, h, c, false, 0xb5b0a6);
  footprintColliders(b, r, 0, h);
  return r;
}

function* dennys(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  house(b, f, SILVER.dennys.ring, SILVER.dennys.h, TAUPE);
  const [D, l] = front(SILVER.dennys.west);
  const [a, z] = [-l / 2 + 0.05, l / 2 - 0.05];
  const [p, q] = [a + 1.5, z - 1.8];
  const V = 0.9;
  for (const [u0, u1] of [[a, p], [q, z]] as const) { box(f, D, u0, u1, 0, 4.9, 0, V, TAUPE); box(f, D, u0 - 0.05, u1 + 0.05, 0, 1.25, 0, V + 0.06, FOOT); solid(b, D, u0 - 0.05, u1 + 0.05, 0, V + 0.06, 0, 5); }
  box(f, D, p, q, 3.8, 4.9, 0, V, TAUPE);
  box(f, D, p, q, 3.25, 3.82, 0.02, V - 0.1, ORANGE);
  hangCell(k.art, k.art.cell(860, 210, diner), D, (p + q) / 2, 0.03, q - p, 3.24, 0.03);
  const n = 8;
  for (let i = 0; i < n; i++) { const w = (q - p - 1.6) / n; const u = p + 1.5 + i * w + (i >= n / 2 ? 0.1 : -0.1); awning(f, D, u, u + w - 0.12, 2.5, 3.2, 0.06, 0.75, AWNING); box(f, D, u, u + w - 0.12, 2.62, 2.72, 0.66, 0.7, ORANGE); }
  for (let i = 0; i < 4; i++) box(k.lamp, D, p + 1.6 + i * 3.2, p + 1.8 + i * 3.2, 3.22, 3.26, 0.3, 0.5, 0xfff0cc);
  // the red ribs, in three steps, and what caps them
  const steps = [[a, a + 3.5, 6.7], [a + 3.5, z - 4, 8.1], [z - 4, z, 7]] as const;
  for (const [u0, u1, y] of steps) {
    mass(f, D, u0, u1, 4.9, y, V, shade(RIB, 0.62));
    for (let r = 4.98; r < y - 0.1; r += 0.24) box(f, D, u0, u1, r, r + 0.13, V, V + 0.07, RIB);
  }
  plate(f, D, [[-1.55, 8], [-1.05, 8], [-0.9, 8.95], [-1.7, 8.95]], V + 0.42, shade(CORNICE, 1.2), 0.5);
  plate(f, D, HEX.map(([x, y]) => [-0.9 + x * 2.75, 6.75 + y * 1.12] as const), V + 0.4, 0x8a5a14, 0.34);
  plate(k.lamp, D, HEX.map(([x, y]) => [-0.9 + x * 2.65, 6.75 + y * 1.04] as const), V + 0.41, 0xf4bc24);
  raised(k, D, words('Denny’s', "900 #px 'Cooper Black', Georgia, serif", 4.1, 1.2), -0.9, 6.2, V + 0.42, 0.1, 0xe02a1c, 0x8a1418);
  raised(k, D, words('AMERICA’S DINER', SANS_FONT, 5.8, 0.5), -0.9, 5.08, V + 0.08, 0.08, 0xffffff, 0x5a5a5a);
  for (const u of [a + 0.75, z - 0.9]) { box(k.metal, D, u - 0.24, u + 0.24, 2.3, 2.75, V, V + 0.16, 0xa8b2b8); box(k.lamp, D, u - 0.2, u + 0.2, 2.26, 2.29, V + 0.02, V + 0.14, 0xfff0cc); }
  yield 'dennys';
  // the billboard on its roof, edge on to the Boulevard
  const B = D.turn(z - 2.6, -5, 1);
  for (const s of [-3.2, 3.2]) box(k.metal, B, s - 0.09, s + 0.09, SILVER.dennys.h, 11.6, -0.4, -0.2, 0xa8542a);
  box(f, B, -4.6, 4.6, 8.8, 12.6, -0.16, 0.16, 0x2c2e30);
  const board: Paint = (g, w, h, dark) => {
    fill(g, dark ? '#2a0a4a' : '#3a1c5a', 0, 0, w, h);
    for (let i = 0; i < 40; i++) disc(g, '#ffe9a0', w * ((i * 0.377) % 1), h * ((i * 0.613) % 1), h * 0.008);
    type(g, 'ALL YOU CAN EAT', w * 0.38, h * 0.24, w * 0.66, h * 0.2, { font: HEAVY, color: '#ffffff' });
    type(g, 'LOBSTER NIGHTS', w * 0.38, h * 0.53, w * 0.66, h * 0.24, { font: HEAVY, color: '#ffd23a' });
    type(g, 'FRIDAY & SATURDAY', w * 0.38, h * 0.81, w * 0.5, h * 0.13, { font: HEAVY, color: '#ffffff' });
    lobster(g, w * 0.86, h * 0.52, h * 0.44);
  };
  const cell = k.art.cell(560, 230, board);
  hangCell(k.art, cell, B, 0, 8.95, 8.9, 3.5, 0.17);
  hangCell(k.art, cell, B.turn(0, 0, 2), 0, 8.95, 8.9, 3.5, 0.17);
  sell(b, D, p + 0.6, 1.7, 'showcase-dennys', 'pancakes and coffee, all night', 'Denny’s');
  standers(b, 'silver-dennys', people(D, [[p + 2.2, 2.2, 0.5, 'phone'], [2.4, 3.2, 1.4, 'talk'], [3.3, 3.3, -1.7, 'talk']]));
  yield 'dennys roof';
}

function* shops(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  house(b, f, SILVER.shops.ring, SILVER.shops.h - 0.6, MAUVE);
  const [S, l] = front(SILVER.shops.west);
  const w = l / 3;
  const u = (i: number): number => -l / 2 + (i + 0.5) * w;
  for (const [i, h, c, v] of [[0, 5.3, MAUVE, 0.1], [1, 5.9, CLAY, 0.45], [2, 5.4, SAGE, 0.1]] as const) {
    mass(f, S, u(i) - w / 2 + 0.03, u(i) + w / 2 - 0.03, 3.2, h, v, c);
    for (const s of [-1, 1]) { const e = u(i) + s * (w / 2 - 0.42); box(f, S, e - 0.38, e + 0.38, 0, 3.2, 0, v + 0.02, c); box(f, S, e - 0.42, e + 0.42, 0, 0.9, 0, v + 0.06, FOOT); solid(b, S, e - 0.42, e + 0.42, 0, v + 0.08, 0, 3.2); }
    awning(f, S, u(i) - w / 2 + 0.8, u(i) + w / 2 - 0.8, 2.55, 3.3, v, v + 1.15, AWNING);
  }
  const wide = w - 1.7;
  const [gifts, news, tour] = [['#ff5aa0', '#38b0d8', '#f2c230', '#f4f0e6', '#d8303a', '#1c1c1c'], ['#d8303a', '#2f8a4a', '#f2b01c', '#2a5ab0', '#f4f0e6', '#7a3a9a'], ['#2a7ac0', '#e8782a', '#f4f0e6', '#58a860', '#d8c04a', '#8a4a2a']];
  hangCell(k.art, k.art.cell(430, 190, stuffed(['shirt', 'cap', 'mug'], gifts, '#fff2d6', 'SOUVENIRS • T-SHIRTS • 3 FOR $10', '#1c1c22')), S, u(0), 0.04, wide, 3.1, 0.05);
  hangCell(k.art, k.art.cell(430, 190, stuffed(['bottle', 'bag', 'box'], news, '#fdfff0', 'COLD DRINKS • HOT DOGS • LOTTO TALK', '#0f7a46')), S, u(1), 0.04, wide, 3.1, 0.05);
  hangCell(k.art, k.art.cell(430, 190, stuffed(['frame', 'frame', 'bag'], tour, '#fff6de', 'SHOW TICKETS • GRAND CANYON • LIMOUSINES', '#1a4a8a')), S, u(2), 0.04, wide, 3.1, 0.05);
  raised(k, S, words('#HASHTAG VEGAS', BLOCK_FONT, 5.6, 0.6), u(0), 3.95, 0.12, 0.1, 0xff3a4a, 0x7a141c);
  box(f, S, u(1) - 3.1, u(1) + 3.1, 3.72, 4.72, 0.45, 0.6, 0xf2f0ea);
  hangCell(k.art, k.art.cell(520, 84, seven), S, u(1), 3.76, 6.1, 0.92, 0.62);
  raised(k, S, words('3001', SANS_FONT, 0.9, 0.36), u(1), 5.12, 0.46, 0.04, 0x4a2418, 0x4a2418, k.plain);
  hangCell(k.art, k.art.cell(330, 210, tours), S, u(2), 3.32, 3, 1.95, 0.13);
  for (let i = 0; i < 3; i++) box(k.lamp, S, u(i) - 1.4, u(i) + 1.4, 2.98, 3.02, 0.62, 0.72, 0xfff2d8);
  yield 'silver shops';
  // racks at the gift shop's door, a board on the sidewalk for the tours
  for (const s of [-1, 1]) { const c = u(0) + s * 2.4; box(f, S, c - 0.6, c + 0.6, 0.1, 1.5, 0.75, 1.15, 0x2c2c30); for (let i = 0; i < 6; i++) box(f, S, c - 0.56 + i * 0.19, c - 0.42 + i * 0.19, 0.7, 1.56, 0.7, 1.2, [0xff5aa0, 0x38b0d8, 0xf2c230, 0xf4f0e6, 0xd8303a, 0x58a860][i]); solid(b, S, c - 0.62, c + 0.62, 0.68, 1.22, 0, 1.56); }
  const A = S.at(u(2) + 2.9, 2.1, 0.5);
  sheetOf(f, A, [-0.35, 0, 0.3], [0.35, 0, 0.3], [0.35, 1.15, 0.02], [-0.35, 1.15, 0.02], 0xf4f2ea);
  sheetOf(f, A, [0.35, 0, -0.3], [-0.35, 0, -0.3], [-0.35, 1.15, -0.02], [0.35, 1.15, -0.02], 0xe84a2a);
  sheetOf(f, A, [-0.28, 0.35, 0.225], [0.28, 0.35, 0.225], [0.28, 0.95, 0.085], [-0.28, 0.95, 0.085], 0xe84a2a);
  solid(b, A, -0.36, 0.36, -0.3, 0.3, 0, 1.1);
  const g1 = sideCatalog('gifts', '#Hashtag Vegas');
  sell(b, S, u(0), 1.5, g1.id, g1.hint, '#Hashtag Vegas');
  sell(b, S, u(1), 1.8, 'street-seven', 'a cold cup the size of Lou', '7-Eleven');
  sell(b, S, u(2), 1.5, 'silver-tours', 'half-price tours, full-price limos', 'Las Vegas Discount Tours');
  standers(b, 'silver-shops', people(S, [[u(0) + 0.9, 2.6, 2.7, 'gawk'], [u(1) - 2.3, 1.6, 0.4, 'sip'], [u(1) + 2.6, 2.2, -0.6, 'pockets'], [u(2) - 0.8, 2.4, 3.1, 'photo']]));
}

function* ross(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const { ring, h, west } = SILVER.ross;
  const r = house(b, f, ring, h - 0.9, BRICK);
  belt(f, r, 0, 0.7, 0.05, shade(BRICK, 0.62));
  const [R, l] = front(west);
  // two wings with blue bands, darker towers, the pale panel with the letters over the doors
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-l / 2 + 0.05, -6.6] : [6.6, l / 2 - 0.05];
    mass(f, R, u0, u1, 0, h - 0.9, 0.12, BRICK);
    for (const y of [0.9, 1.35, 1.8]) box(f, R, u0, u1, y, y + 0.22, 0.12, 0.16, 0x3f8fb0);
    solid(b, R, u0, u1, 0, 0.14, 0, h);
    const [t0, t1] = s < 0 ? [-6.6, -4.9] : [4.9, 6.6];
    mass(f, R, t0, t1, 0, h + 0.3, 0.8, shade(BRICK, 0.86), 2.4);
    solid(b, R, t0, t1, 0, 0.82, 0, h);
    box(k.lamp, R, (t0 + t1) / 2 - 0.16, (t0 + t1) / 2 + 0.16, 2.9, 3.3, 0.8, 0.94, 0xffe6b8);
  }
  mass(f, R, -4.9, 4.9, 4.9, h + 1.1, 0.5, 0xd9c2b4, 2.1);
  for (let i = 0; i < 4; i++) box(f, R, -4.9, 4.9, 3.5 + i * 0.36, 3.88 + i * 0.36, 0, 0.1 + i * 0.12, shade(0xd9c2b4, 0.94 - i * 0.05));
  for (const [y, c] of [[3.52, 0xffa838], [4.6, 0xff4a3a]] as const) box(k.lamp, R, -4.7, 4.7, y, y + 0.07, 0.12, 0.2, c);
  raised(k, R, words('ROSS', BLOCK_FONT, 5.4, 1.5), 0, 6.35, 0.52, 0.16, 0x2a50e8, 0xf0f2f8);
  raised(k, R, words('DRESS FOR LESS', BLOCK_FONT, 6.6, 0.62), 0, 5.35, 0.52, 0.12, 0x2a50e8, 0xf0f2f8);
  hangCell(k.art, k.art.cell(620, 210, rossDoors), R, 0, 0.04, 9.7, 3.45, 0.05);
  sell(b, R, -1.8, 1.6, 'showcase-ross', 'four racks deep, dig for it', 'Ross Dress for Less');
  standers(b, 'silver-ross', people(R, [[2.4, 2.6, 0.7, 'hold'], [-3.6, 2.1, -0.5, 'phone']]));
  yield 'silver ross';
}

function* walgreens(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const { ring, h, west, south } = SILVER.walgreens;
  const r = house(b, f, ring, h - 0.4, CREAM);
  belt(f, r, 0, 0.95, 0.05, 0xa9826c);
  belt(f, r, h - 0.75, h - 0.3, 0.16, CORNICE);
  belt(f, r, h - 0.3, h, 0.32, shade(CORNICE, 1.14));
  const [W, l] = front(west);
  const [S, ls] = front(south);
  // the door's canopy next to Denny's on block pillars, the name over it
  const c = -l / 2 + 6.4;
  box(f, W, c - 4.6, c + 4.6, 3.3, 4, 0, 3, CREAM);
  box(f, W, c - 4.72, c + 4.72, 3.95, 4.16, 0, 3.12, CORNICE);
  for (const s of [-1, 1]) { const u = c + s * 4; box(k.stone, W, u - 0.42, u + 0.42, 0, 3.3, 2, 2.84, 0x8c867c); box(f, W, u - 0.52, u + 0.52, 3.1, 3.32, 1.9, 2.94, CORNICE); solid(b, W, u - 0.44, u + 0.44, 1.98, 2.86, 0, 3.3); }
  hangCell(k.art, k.art.cell(330, 200, autoDoors), W, c, 0.04, 5, 3, 0.06);
  for (const u of [c - 2.4, c + 2.4]) box(k.lamp, W, u - 0.35, u + 0.35, 3.26, 3.3, 1.2, 1.8, 0xfffbe8);
  raised(k, W, words('Walgreens', HAND_FONT, 7.2, 1.15), c, 4.3, 0.1, 0.14, 0xf02a34, 0x8a1218);
  raised(k, W, words('24-HRS', BLOCK_FONT, 2.3, 0.5), c - 2.9, 3.4, 3.02, 0.08, 0xff3a4a, 0x7a1420);
  const glass = k.art.cell(760, 150, drugstore);
  hangCell(k.art, glass, W, l / 2 - 7.4, 0.98, 12.6, 2.3, 0.07);
  for (const u of [-ls / 2 + 8, -ls / 2 + 23]) hangCell(k.art, glass, S, u, 0.98, 12.6, 2.3, 0.07);
  for (const F of [[W, l / 2 - 7.4], [S, -ls / 2 + 8], [S, -ls / 2 + 23]] as const) awning(f, F[0], F[1] - 6.5, F[1] + 6.5, 3.35, 3.95, 0.05, 1, 0x8a1f2a);
  raised(k, S, words('Walgreens', HAND_FONT, 7.2, 1.15), -ls / 2 + 15.5, 4.15, 0.1, 0.14, 0xf02a34, 0x8a1218);
  sell(b, W, c, 1.5, 'walgreens-polo', 'sunscreen, smokes and snacks', 'Walgreens');
  standers(b, 'silver-walgreens', people(W, [[c + 2.9, 1.4, 0.3, 'sip'], [c + 6.6, 2.2, 1.2, 'free']]));
  yield 'silver walgreens';
}

function* tall(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const { x, z, yaw } = SILVER.pole;
  const T = new Frame(x - O.x, z - O.z, yaw);
  box(f, T, -0.55, 0.55, 0, 5.3, -0.55, 0.55, 0x3a3330);
  box(f, T, -0.8, 0.8, 0, 0.6, -0.8, 0.8, 0x8c867c);
  solid(b, T, -0.8, 0.8, -0.8, 0.8, 0, 5.3);
  box(f, T, -2.65, 2.65, 5.2, 8.75, -0.5, 0.5, 0xb8bcc0);
  box(f, T, -3.05, 3.05, 8.75, 10, -0.62, 0.62, 0x6a2a2c);
  box(f, T, -2.6, 2.6, 10, 13.3, -0.5, 0.5, 0xc4c8cc);
  box(f, T, -2.9, 2.9, 13.3, 13.6, -0.75, 0.75, 0xd0d3d6);
  box(f, T, -3.2, 3.2, 13.6, 13.95, -1, 1, 0xdcdee0);
  const [d, s, r] = [k.art.cell(420, 280, dennysFace), k.art.cell(480, 96, plaza), k.art.cell(420, 260, rossFace)];
  for (const F of [T, T.turn(0, 0, 2)]) {
    hangCell(k.art, d, F, 0, 5.3, 5.1, 3.4, 0.52);
    hangCell(k.art, s, F, 0, 8.8, 6, 1.15, 0.64);
    hangCell(k.art, r, F, 0, 10.08, 5, 3.15, 0.52);
    plate(f, F, [[-0.28, 13.25], [0.28, 13.25], [0.42, 14.1], [-0.42, 14.1]], 1.12, 0x6a1c22, 0.4);
  }
  const [[ax, az], [bx, bz]] = SILVER.posts;
  for (let i = 0; i < 6; i++) { const [px, pz] = [ax + ((bx - ax) * i) / 5 - O.x, az + ((bz - az) * i) / 5 - O.z]; f.post(px, pz, 0.14, 0, 1.05, 0x1f5a40, 10); f.post(px, pz, 0.15, 0.78, 0.9, 0xe8e4da, 10); f.post(px, pz, 0.1, 1.05, 1.12, 0x1f5a40, 10, 0.02); b.collider(px - 0.15, px + 0.15, pz - 0.15, pz + 0.15, 0, 1.1); }
  yield 'silver sign';
}

function* place(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const f = new Faces();
  yield* dennys(b, k, f);
  yield* shops(b, k, f);
  yield* ross(b, k, f);
  yield* walgreens(b, k, f);
  yield* tall(b, k, f);
  f.mesh(b, washed(b, { roughness: 0.86, vertexColors: true }, 0.2));
  for (const [w, u] of [[SILVER.dennys.west, 0], [SILVER.shops.west, 0], [SILVER.ross.west, 0], [SILVER.walgreens.west, -7]] as const) { const [F] = front(w); const [x, z] = F.g(u, 2.4); b.light(0xffe2b4, 11, 13, x, 3.1, z, 0.05); }
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  return raiseDistrict(tidy, { id: SILVER.id, zone: SILVER.zone, origin: O, site: SILVER.site, seenFrom: 420, paving: null, estimate: { vertices: 60000, geometryMB: 1, canvasMB: 24 }, pieces: [place] });
}
