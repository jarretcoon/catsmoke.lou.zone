import * as THREE from 'three';
import { askewPassageWest, doorLineX } from './askewPassage';
import type { WorldBuilder } from './builder';
import { LOOP, coach, evening, loco, loopAt, pine, range } from './boulderStationArt.ts';
import { buildCasinoFloor } from './casinos';
import { Kit, glowMat, vcMat } from './interiorKit';
import { idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet } from './newFloorKit';
import { mat } from './props';
import { sofaSeats } from './seats';
import { lazyInterior, uvTo, type Px } from './themedKit';
import { log, pick } from './timberRooms';
import { ringLamps, store, vestibule, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf, type SignSheet } from './walkinKit';
import { CASINO, CASINO_TO_RAILHEAD, DOOR, DOOR2, HALL, HALL_TO_CASINO, PASSAGE2, RAILHEAD } from '../realMap/boulderStationFacts.ts';
import './boulderStationCatalogs';

/*
 * Boulder Station: behind the glass doors a waiting room under an evening sky, iron arches like a train shed, oak benches round a clock, a board of departures, the desk like a row
 * of ticket windows, a café under a white pergola, and on a shelf high up along the walls a small train that never gets anywhere. Then the floor: a long barrel vault of cherry wood,
 * cream boards and pressed tin over the tables, stained glass at both its ends, a dining car for a bar. The room where the bands play: boulderStationRailhead.ts.
 */
export const NAME = 'Boulder Station';
export const SLAB = "'Rockwell Extra Bold', Rockwell, Georgia, serif";
export const [CHERRY, WALNUT, BRASS, CREAM, GREEN, MAROON, IRON, BRICK] = [0x6a2a1a, 0x32180f, 0xc89a44, 0xe6d8b8, 0x1f4a3c, 0x5e1a18, 0x1d2522, 0x8a4a38];
const WAY = 4.2;
type Ctx = CanvasRenderingContext2D;

// ---- floors

/** Clay bricks laid in a basket, no two of a shade. */
const pavers = (): THREE.MeshStandardMaterial => carpet('bou-pavers', '#5a3a2c', (g, S) => {
  const q = S / 8;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (let n = 0; n < 2; n++) {
    const v = pick(i * 2 + n, j, 5) * 34;
    g.fillStyle = `rgb(${150 + v},${86 + v * 0.7},${62 + v * 0.55})`;
    if ((i + j) % 2) g.fillRect(i * q + 1.5, j * q + (n * q) / 2 + 1.5, q - 3, q / 2 - 3); else g.fillRect(i * q + (n * q) / 2 + 1.5, j * q + 1.5, q / 2 - 3, q - 3);
    for (let r = 0; r < 5; r++) { g.fillStyle = r % 2 ? 'rgba(60,30,20,0.18)' : 'rgba(240,200,160,0.12)'; g.fillRect(i * q + 4 + pick(r, i, j) * (q - 12), j * q + 4 + pick(i, r, j) * (q - 10), 7, 2); }
  }
}, 0.5);
/** Black ground; long swirls of red with gold along them, like smoke behind an engine. */
export const smoke = (): THREE.MeshStandardMaterial => carpet('bou-smoke', '#150c0d', (g, S, wrap) => {
  const swirl = (x: number, y: number, r: number, a: number, c: string, w: number): void => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const e = r * (1 - t * 0.86); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a + t * 8.4) * e, y + Math.sin(a + t * 8.4) * e); } g.stroke(); };
  for (let i = 0; i < 9; i++) wrap(((i * 5) % 9) * (S / 9) + 20, (i * S) / 9 + 30, 96, (x, y) => { swirl(x, y, 74, i * 1.9, '#6e1518', 24); swirl(x, y, 74, i * 1.9, '#a8242a', 13); swirl(x + 2, y + 2, 82, i * 1.9 + 0.16, '#d89a3a', 3.4); swirl(x, y, 56, i * 1.9 + 0.5, '#e8b85a', 2); });
  for (let i = 0; i < 22; i++) wrap(pick(i, 1, 9) * S, pick(i, 2, 9) * S, 12, (x, y) => { g.fillStyle = i % 3 ? '#d89a3a' : '#2c6a58'; g.beginPath(); for (let p = 0; p < 8; p++) { const [a, r] = [(p * Math.PI) / 4, p % 2 ? 3 : 9]; g[p ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); });
});

// ---- pictures

/** A poster of a town a train could take him to, if it left. */
export const poster = (town: string, line: string, i: number) => (g: Ctx, w: number, h: number): void => {
  g.fillStyle = '#efe2c2'; g.fillRect(0, 0, w, h);
  g.save(); g.translate(7, 7); g.beginPath(); g.rect(0, 0, w - 14, h * 0.7); g.clip();
  evening(g, w - 14, h * 0.7, i * 3 + 2, 0.8);
  if (i % 4 === 0) { g.fillStyle = '#fff4d0'; for (let q = 0; q < 26; q++) g.fillRect(pick(q, 1, i) * w, pick(q, 2, i) * h * 0.34, 1.6, 1.6); }
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(w * (0.24 + (i % 3) * 0.2), h * 0.4, w * 0.1, 0, 7); g.fill();
  range(g, 0, w, h * 0.56, h * 0.22, ['#6a3a5a', '#4a2a4c', '#7a4458'], i + 3, i % 2 ? '#f4e8e4' : '');
  range(g, 0, w, h * 0.62, h * 0.1, ['#a8583c', '#8a4030'], i + 9);
  g.fillStyle = '#c88a4a'; g.fillRect(0, h * 0.6, w, h * 0.12); g.fillStyle = '#5a3424'; g.fillRect(0, h * 0.655, w, 3);
  loco(g, w * 0.62, h * 0.655, 0.44, ['#1c3a5a', '#1f4a3c', '#5a1a1c', '#2a2430'][i % 4], '#e0b050'); coach(g, w * 0.16, h * 0.655, 0.44, ['#c8602a', '#8a2a24', '#2c5a4a', '#b88a3a'][i % 4], '#ffe0a0');
  for (let q = 0; q < 5; q++) { g.fillStyle = `rgba(255,240,225,${0.5 - q * 0.08})`; g.beginPath(); g.arc(w * 0.66 - q * 15, h * 0.47 - q * 6, 7 + q * 3.4, 0, 7); g.fill(); }
  g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ['#8a2a24', '#1f4a3c', '#1c3a5a', '#7a4a1a'][i % 4]; g.font = `bold ${h * 0.115}px ${SLAB}`; g.fillText(town, w / 2, h * 0.815, w - 20);
  g.fillStyle = '#4a3424'; g.font = `bold ${h * 0.052}px Georgia, serif`; const [a, c] = line.split('|'); g.fillText(a, w / 2, h * 0.9, w - 20); if (c) g.fillText(c, w / 2, h * 0.955, w - 20);
};
export const TOWNS = [['TONOPAH', 'THE STARS ARE FREE.|THE COFFEE IS NOT'], ['LAUGHLIN', 'THE SAME AS HERE,|WITH A RIVER'], ['GOLDFIELD', 'THE GOLD IS GONE.|LOVELY FIELD'], ['BOULDER CITY', 'NO GAMBLING.|WHY WOULD YOU LEAVE?']] as const;
/** What leaves when: letters on flaps. */
const departures = (g: Ctx, w: number, h: number): void => {
  g.fillStyle = '#12100e'; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  const cols = [[16, 'TIME'], [128, 'TO'], [420, 'TRACK'], [540, 'REMARKS']] as const;
  g.fillStyle = '#d8b060'; g.font = 'bold 17px Arial, sans-serif'; g.textAlign = 'left'; for (const [x, t] of cols) g.fillText(t, x, 15);
  const rows = [['9:00', 'BLACKJACK', '21', 'NOW BOARDING'], ['9:07', 'CRAPS', '7', 'DERAILED'], ['9:36', 'ROULETTE', '36', 'GOING IN CIRCLES'], ['10:00', 'THE RAILHEAD', '4', 'LOUD'], ['11:59', 'BREAKFAST', '3', 'ANY MINUTE'], ['0:00', 'YOUR MONEY', '', 'DEPARTED']];
  const p = (h - 30) / rows.length;
  for (const [j, r] of rows.entries()) for (const [i, [x]] of cols.entries()) {
    const n = [5, 14, 3, 17][i];
    for (let q = 0; q < n; q++) { const u = x + q * 20.4; g.fillStyle = '#26221e'; g.fillRect(u, 29 + j * p, 18.4, p - 4); g.fillStyle = '#0a0908'; g.fillRect(u, 29 + j * p + (p - 4) / 2 - 0.5, 18.4, 1.4); const c = r[i][q]; if (c) { g.fillStyle = i === 3 && j > 4 ? '#ff7a4a' : i ? '#fff2cc' : '#ffd070'; g.font = 'bold 20px Consolas, monospace'; g.textAlign = 'center'; g.fillText(c, u + 9.2, 29 + j * p + (p - 4) / 2 + 1); } }
  }
};
const dial = (g: Ctx, w: number): void => {
  const r = w / 2; g.fillStyle = '#f8f0d8'; g.beginPath(); g.arc(r, r, r, 0, 7); g.fill(); g.strokeStyle = '#2a1c14'; g.lineWidth = 5; g.beginPath(); g.arc(r, r, r - 3, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(r + Math.sin(a) * r * 0.72, r - Math.cos(a) * r * 0.72); g.lineTo(r + Math.sin(a) * r * 0.88, r - Math.cos(a) * r * 0.88); g.stroke(); }
  // a minute to nine, always
  for (const [a, l, t] of [[(8.98 * Math.PI) / 6, 0.46, 6], [(59 * Math.PI) / 30, 0.7, 4]] as const) { g.lineWidth = t; g.beginPath(); g.moveTo(r, r); g.lineTo(r + Math.sin(a) * r * l, r - Math.cos(a) * r * l); g.stroke(); }
  g.fillStyle = '#a8242a'; g.beginPath(); g.arc(r, r, 5, 0, 7); g.fill();
};
/** Colored glass between bars of lead: the locomotive under the mountains, its coaches behind it, the name on a ribbon. Cut to an arch by who hangs it. */
const stained = (name: string, back: boolean) => (g: Ctx, w: number, h: number): void => {
  const s = g.createLinearGradient(0, 0, 0, h); for (const [t, c] of (back ? [[0, '#5a3a8a'], [0.4, '#c8485a'], [0.8, '#f0a050'], [1, '#ffe0a0']] : [[0, '#0f1c4a'], [0.45, '#23408a'], [0.8, '#5a86c0'], [1, '#c8d8d8']]) as [number, string][]) s.addColorStop(t, c); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const [mx, my] = [w / 2, h * 0.92];
  g.strokeStyle = back ? 'rgba(255,220,150,0.5)' : 'rgba(180,210,255,0.24)'; g.lineWidth = 2; for (let i = 1; i < 26; i++) { const a = Math.PI + (i * Math.PI) / 26; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a) * w, my + Math.sin(a) * w * 0.6); g.stroke(); }
  if (back) { g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(mx, h * 0.7, h * 0.2, 0, 7); g.fill(); g.strokeStyle = '#3a2418'; g.lineWidth = 3; g.stroke(); }
  else for (let i = 0; i < 40; i++) { const [x, y, r] = [pick(i, 1, 2) * w, pick(i, 2, 2) * h * 0.5, 2 + pick(i, 3, 2) * 4]; g.fillStyle = i % 3 ? '#fff4c8' : '#ffd070'; g.beginPath(); for (let p = 0; p < 8; p++) { const [a, e] = [(p * Math.PI) / 4, p % 2 ? r * 0.36 : r]; g[p ? 'lineTo' : 'moveTo'](x + Math.cos(a) * e, y + Math.sin(a) * e); } g.fill(); }
  range(g, -30, w + 30, h * 0.72, h * 0.46, back ? ['#8a3a5a', '#6a2a4c', '#a04a5c'] : ['#6a86b4', '#4a649a', '#8aa2c4'], back ? 4 : 1, back ? '' : '#f6fafc');
  range(g, -30, w + 30, h * 0.76, h * 0.2, back ? ['#b05a3a', '#8a4030'] : ['#2c5a5a', '#1f4a4c'], back ? 12 : 8);
  g.fillStyle = back ? '#c88848' : '#3a6a4a'; g.fillRect(0, h * 0.74, w, h * 0.26);
  for (let i = 0; i < 26; i++) { const x = pick(i, 5, back ? 2 : 1) * w; if (Math.abs(x - w / 2) < w * 0.29) continue; if (back) { g.fillStyle = '#4a6a3a'; const q = h * (0.1 + pick(i, 6, 1) * 0.08); g.fillRect(x, h * 0.86 - q, 7, q); g.fillRect(x - 10, h * 0.86 - q * 0.72, 5, q * 0.4); g.fillRect(x - 10, h * 0.86 - q * 0.4, 12, 5); g.fillRect(x + 12, h * 0.86 - q * 0.86, 5, q * 0.4); g.fillRect(x + 5, h * 0.86 - q * 0.52, 12, 5); } else pine(g, x, h * (0.8 + pick(i, 7, 1) * 0.06), h * (0.24 + pick(i, 8, 1) * 0.16)); }
  g.fillStyle = '#4a3426'; g.fillRect(0, h * 0.795, w, 4);
  const k = h / 172;
  if (!back) {
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#e8eef4' : '#cbd8e8'; g.beginPath(); g.ellipse(w * 0.56 - i * 46 * k, h * (0.26 - i * 0.012), (20 + i * 5) * k, (13 + i * 2.4) * k, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,40,70,0.7)'; g.lineWidth = 2; g.stroke(); }
    for (const i of [2, 1, 0]) coach(g, w * 0.5 - (190 + i * 158) * k, h * 0.795, k, '#d8642a', '#ffd070', '#fff0b0', i === 1 ? 3 : -1);
    loco(g, w * 0.5 - 4 * k, h * 0.795, 1.08 * k, '#1c4a8a', '#ffd070');
    g.fillStyle = 'rgba(255,240,170,0.5)'; g.beginPath(); g.moveTo(w * 0.5 + 40 * k, h * 0.46); g.lineTo(w * 0.86, h * 0.3); g.lineTo(w * 0.86, h * 0.72); g.fill();
  }
  g.fillStyle = '#6a1a1c'; g.strokeStyle = '#ffd070'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.24, h * 0.845); g.lineTo(w * 0.76, h * 0.845); g.lineTo(w * 0.79, h * 0.915); g.lineTo(w * 0.76, h * 0.985); g.lineTo(w * 0.24, h * 0.985); g.lineTo(w * 0.21, h * 0.915); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#ffe6a4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * 0.115}px ${SLAB}`; g.fillText(name, w / 2, h * 0.92, w * 0.5);
  // the lead
  g.strokeStyle = 'rgba(26,18,20,0.8)'; g.lineWidth = 2.4; for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo((i * w) / 14, 0); g.lineTo((i * w) / 14 + (i % 2 ? 14 : -14), h * 0.78); g.stroke(); } for (const t of [0.22, 0.5]) { g.beginPath(); for (let i = 0; i <= 20; i++) g[i ? 'lineTo' : 'moveTo']((i * w) / 20, h * t + Math.sin(i * 1.3) * 5); g.stroke(); }
};
/** Pressed tin: a flower in a square of beads. */
const tin = (g: Ctx, w: number): void => {
  g.fillStyle = '#c4b896'; g.fillRect(0, 0, w, w);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const [x, y, q] = [(i + 0.5) * (w / 2), (j + 0.5) * (w / 2), w / 4];
    for (const [d, a, c] of [[0.92, '#8e8264', '#f4ecd0'], [0.74, '#a89c7a', '#e6dcbc']] as const) { g.strokeStyle = a; g.lineWidth = 3; g.strokeRect(x - q * d + 1.5, y - q * d + 1.5, q * d * 2, q * d * 2); g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(x - q * d, y - q * d, q * d * 2, q * d * 2); }
    for (let p = 0; p < 8; p++) { const a = (p * Math.PI) / 4; g.fillStyle = '#978b6c'; g.beginPath(); g.ellipse(x + Math.cos(a) * q * 0.36 + 1.5, y + Math.sin(a) * q * 0.36 + 1.5, q * 0.24, q * 0.1, a, 0, 7); g.fill(); g.fillStyle = '#efe6c8'; g.beginPath(); g.ellipse(x + Math.cos(a) * q * 0.36, y + Math.sin(a) * q * 0.36, q * 0.22, q * 0.09, a, 0, 7); g.fill(); }
    g.fillStyle = '#8e8264'; g.beginPath(); g.arc(x, y, q * 0.13, 0, 7); g.fill();
  }
};

// ---- pieces

/** A picture in a frame of wood with a brass lamp over it: `rot` the way it looks. */
export function framed(k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, rot: number, w: number, h: number): void {
  k.at(x, y, z, rot, () => {
    k.box(vcMat(0.5), CHERRY, 0, 0, 0.02, w + 0.2, h + 0.2, 0.05); k.box(vcMat(0.35, 0.6), BRASS, 0, 0, 0.045, w + 0.05, h + 0.05, 0.02); sheet.quad(k, px, 0, 0, 0.062, w, h, 0, 0xffffff, true);
    k.cyl(vcMat(0.3, 0.7), BRASS, 0, h / 2 + 0.26, 0.2, 0.05, 0.05, w * 0.5, 8, 0, 0, Math.PI / 2); k.box(vcMat(0.3, 0.7), BRASS, 0, h / 2 + 0.2, 0.1, 0.03, 0.03, 0.2); k.box(glowMat(), 0xffe6b0, 0, h / 2 + 0.215, 0.2, w * 0.46, 0.015, 0.05);
  });
}
/** A bench of a waiting room: oak slats, a high back, scrolls of iron at its ends; seats for whoever is not on it yet. */
export function oakBench(f: Fitout, x: number, z: number, rot: number, w: number, taken: number[] = []): void {
  const alongX = Math.abs(Math.sin(rot)) < 0.5;
  const [a, c] = alongX ? [w / 2, 0.3] : [0.3, w / 2];
  f.b.collider(x - a, x + a, z - c, z + c, 0, 0.45, true);
  sofaSeats(f.b, x, z, rot, w, 0.47, taken);
  f.draw((k, ppl) => {
    k.at(x, 0, z, rot, () => {
      for (let i = 0; i < 5; i++) k.box(vcMat(0.45), i % 2 ? 0x8a5a30 : 0x7a4c28, 0, 0.45, -0.18 + i * 0.105, w - 0.1, 0.04, 0.09);
      for (let i = 0; i < 5; i++) k.box(vcMat(0.45), i % 2 ? 0x8a5a30 : 0x7a4c28, 0, 0.62 + i * 0.13, -0.27 - i * 0.012, w - 0.1, 0.1, 0.035);
      k.box(vcMat(0.45), 0x5e3a1e, 0, 1.24, -0.32, w, 0.08, 0.08);
      for (const u of [-w / 2 + 0.04, 0, w / 2 - 0.04]) { k.box(vcMat(0.4, 0.5), IRON, u, 0.22, -0.2, 0.06, 0.44, 0.06); k.box(vcMat(0.4, 0.5), IRON, u, 0.22, 0.22, 0.06, 0.44, 0.06); k.box(vcMat(0.4, 0.5), IRON, u, 0.72, -0.31, 0.06, 1, 0.05); if (u) { k.box(vcMat(0.4, 0.5), IRON, u, 0.68, 0, 0.06, 0.05, 0.5); k.add(new THREE.TorusGeometry(0.09, 0.022, 5, 12).rotateY(Math.PI / 2), vcMat(0.4, 0.5), IRON, u, 0.58, 0.2); } }
    });
    for (const u of taken) ppl.seated.push({ x: x + Math.cos(rot) * u, y: 0.02, z: z - Math.sin(rot) * u, rot, shirt: [0x2a5ad8, 0xe8a02a, 0x8a3ad8, 0x2a9a5a][Math.abs(Math.round(x + u * 9)) % 4] });
  });
}
/** Two rails let into the floor with sleepers of dark wood between them: along x or z. */
export function inlay(k: Kit, alongX: boolean, at: number, a: number, c: number): void {
  const put = (color: number, metal: boolean, p: number, q: number, l: number, w: number, y: number): void => { const m = metal ? vcMat(0.25, 0.85) : vcMat(0.6); if (alongX) k.box(m, color, p, y, at + q, l, 0.012, w); else k.box(m, color, at + q, y, p, w, 0.012, l); };
  for (let i = 0, n = Math.round((c - a) / 0.62); i < n; i++) put(i % 3 ? 0x3a2418 : 0x452c1c, false, a + ((i + 0.5) * (c - a)) / n, 0, 0.24, 2.1, 0.032);
  for (const s of [-0.72, 0.72]) put(0xb8bcc2, true, (a + c) / 2, s, c - a, 0.075, 0.037);
}
const TRUNKS = [[-0.7, 0.05, 1.1, 0.62, 0.7, 0x7a4a2a], [0.62, 0, 1.2, 0.56, 0.78, 0x3a4a3a], [-0.55, 0.62, 0.8, 0.46, 0.56, 0x8a2f26], [0.5, 0.56, 0.9, 0.5, 0.6, 0xb08a4a], [0.1, 1.08, 0.66, 0.3, 0.44, 0x4a2a3a]] as const;
/** Somebody's trunks in a heap. */
export function trunks(k: Kit, x: number, z: number, ry: number): void {
  k.at(x, 0, z, ry, () => { for (const [u, y, w, h, d, c] of TRUNKS) { k.box(vcMat(0.6), c, u, y + h / 2, 0, w, h, d); for (const s of [-0.34, 0.34]) k.box(vcMat(0.5), 0x3a2418, u + s * w, y + h / 2, 0, 0.05, h + 0.02, d + 0.02); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.35, 0.7), BRASS, u + (s * w) / 2, y + h / 2 + (t * h) / 2, 0, 0.07, 0.07, d + 0.03); k.box(vcMat(0.35, 0.7), BRASS, u, y + h * 0.7, d / 2 + 0.01, 0.1, 0.12, 0.03); } });
}
/** A ball of milk glass on a post of green iron. */
function globe(k: Kit, x: number, z: number, h: number): void {
  k.cyl(vcMat(0.4, 0.5), GREEN, x, 0.2, z, 0.1, 0.22, 0.4, 10); k.cyl(vcMat(0.4, 0.5), GREEN, x, h / 2, z, 0.045, 0.06, h, 8); k.cyl(vcMat(0.4, 0.5), GREEN, x, h - 0.12, z, 0.12, 0.05, 0.12, 10);
  k.add(new THREE.SphereGeometry(0.18, 12, 9), glowMat(), 0xffecc4, x, h + 0.08, z);
}

// ---------------------------------------------------------------- the train on its shelf

function littleTrain(b: WorldBuilder, gate: Parameters<typeof lazyInterior>[2]): void {
  lazyInterior(b, 'interior:bou-train', gate, (group) => {
    const car = (fn: (k: Kit) => void): THREE.Group => { const g = new THREE.Group(); const k = new Kit(); fn(k); k.flush(g); group.add(g); return g; };
    const m = vcMat(0.35, 0.2);
    const wheels = (k: Kit, us: readonly number[], r: number): void => { for (const u of us) for (const s of [-1, 1]) { k.cyl(m, 0x1a1a1c, u, r, s * 0.115, r, r, 0.025, 12, 0, Math.PI / 2); k.cyl(m, BRASS, u, r, s * 0.13, r * 0.62, r * 0.62, 0.012, 10, 0, Math.PI / 2); } };
    const engine = car((k) => {
      wheels(k, [-0.3, -0.14], 0.075); wheels(k, [0.1, 0.24], 0.045);
      k.box(m, 0x15233f, -0.04, 0.115, 0, 0.8, 0.05, 0.2);
      k.cyl(m, 0x1c4a8a, 0.1, 0.235, 0, 0.095, 0.095, 0.5, 14, 0, 0, Math.PI / 2); for (const u of [-0.08, 0.08, 0.24]) k.cyl(m, BRASS, u, 0.235, 0, 0.099, 0.099, 0.02, 14, 0, 0, Math.PI / 2); k.cyl(m, 0x101418, 0.36, 0.235, 0, 0.09, 0.09, 0.03, 14, 0, 0, Math.PI / 2);
      k.cyl(m, 0x101418, 0.27, 0.385, 0, 0.055, 0.03, 0.15, 10); for (const u of [0, 0.13]) k.add(new THREE.SphereGeometry(0.04, 9, 7), m, BRASS, u, 0.34, 0);
      k.box(m, 0xa82a24, -0.29, 0.27, 0, 0.24, 0.27, 0.21); k.box(m, 0x15161a, -0.3, 0.415, 0, 0.32, 0.025, 0.27); for (const s of [-1, 1]) k.box(glowMat(), 0xffd890, -0.29, 0.31, s * 0.107, 0.12, 0.1, 0.004);
      for (let i = 0; i < 5; i++) k.box(m, 0xa82a24, 0.41 + 0.012 * i, 0.09 - i * 0.012, 0, 0.018, 0.02 + i * 0.012, 0.2 - i * 0.03);
      k.cyl(glowMat(), 0xfff4c8, 0.385, 0.33, 0, 0.03, 0.03, 0.03, 10, 0, 0, Math.PI / 2);
    });
    const cars = [0xd8642a, 0xd8642a, 0xc85424, 0x2c5a4a].map((c, i) => car((k) => {
      wheels(k, [-0.28, -0.18, 0.18, 0.28], 0.04);
      k.box(m, 0x15161a, 0, 0.085, 0, 0.8, 0.03, 0.18); k.box(m, c, 0, 0.215, 0, 0.78, 0.23, 0.21); k.box(m, BRASS, 0, 0.15, 0, 0.785, 0.012, 0.216);
      k.add(new THREE.CylinderGeometry(0.115, 0.115, 0.82, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.5, 1.08), m, 0x2a2428, 0, 0.33, 0);
      for (const s of [-1, 1]) for (let q = 0; q < 7; q++) k.box(glowMat(), 0xffdf9a, -0.32 + q * 0.107, 0.255, s * 0.107, 0.066, 0.075, 0.004);
      if (i === 3) for (const u of [-0.4]) k.cyl(glowMat(), 0xff4030, u, 0.25, 0, 0.02, 0.02, 0.012, 8, 0, 0, Math.PI / 2);
    }));
    const put = (g: THREE.Group, s: number): void => { const [x, z, ry] = loopAt(s); g.position.set(x, LOOP.y, z); g.rotation.y = ry; };
    return [(t) => { const s = t * 1.15; put(engine, s); for (const [i, g] of cars.entries()) put(g, s - 0.9 - i * 0.87); }];
  });
}

// ---------------------------------------------------------------- the waiting room

export function buildBoulderHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  roomShell(b, { name: 'Boulder Station Casino Lobby', ...HALL, openings: [{ side: 'south', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }, { side: 'north', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2, h: WAY }], floor: pavers(), tile: 3.2, wall: 0x9c6852, base: GREEN, baseH: 1.2, trim: CREAM, ceiling: 0x4a3040, cans: 0, lamp: 0xffd8a8, power: 19 });
  // through the thick of the wall to the floor
  {
    const w = HALL_TO_CASINO; const [a, c] = [CASINO.z1, z0];
    for (const s of [-1, 1]) b.box(w.x + s * (w.half + 0.15), 0, (a + c) / 2, 0.3, WAY + 0.2, c - a, mat(CHERRY, 0.7), true);
    b.box(w.x, WAY, (a + c) / 2, w.half * 2, 0.2, c - a, mat(WALNUT, 0.8)); b.floor(w.x, (a + c) / 2, w.half * 2, c - a, mat(0x5a3626, 0.6), 0.027); b.zone('Boulder Station Casino Lobby', w.x - w.half, w.x + w.half, a, c);
  }
  const f = new Fitout(b, NAME, [1024, 1280]);
  const sky = f.sheet.add(640, 424, (g, w, hh) => evening(g, w, hh, 6));
  const bills = TOWNS.slice(0, 2).map(([a, c], i) => f.sheet.add(180, 252, poster(a, c, i)));
  const face = f.sheet.add(150, 150, dial);
  const board = f.sheet.add(900, 190, departures);
  const all = f.sheet.text(420, 66, 'ALL ABOARD FOR THE CASINO', '#ffe6a4', '#1f4a3c', SLAB);

  // ---- overhead: the evening, arches of green iron under it, teeth of gold along the edge
  f.draw((k, _p, sheet) => {
    const g = new THREE.PlaneGeometry(x1 - x0 - 0.8, z1 - z0 - 0.8).rotateX(Math.PI / 2); uvTo(g, sky, sheet.size); k.add(g, sheet.glow(), 0xb8a8a4, (x0 + x1) / 2, h - 0.05, (z0 + z1) / 2);
    const m = vcMat(0.45, 0.4);
    const [cx, half] = [(x0 + x1) / 2, (x1 - x0) / 2 - 0.4];
    const y = (u: number, r: number): number => 5.1 + r * (1 - (u / half) ** 2);
    for (const z of [z0 + 3.4, z0 + 7.5, z0 + 11.6, z0 + 15.7]) {
      const n = 22;
      for (let i = 0; i < n; i++) { const [p, q] = [-half + (i * half * 2) / n, -half + ((i + 1) * half * 2) / n]; log(k, [cx + p, y(p, 1.32), z], [cx + q, y(q, 1.32), z], 0.05, GREEN, 5); log(k, [cx + p, y(p, 0.94), z], [cx + q, y(q, 0.94), z], 0.035, GREEN, 5); if (i % 2) k.add(new THREE.TorusGeometry(Math.max(0.04, (y(q, 1.32) - y(q, 0.94)) / 2 - 0.04), 0.018, 4, 12), m, GREEN, cx + q, (y(q, 1.32) + y(q, 0.94)) / 2, z); }
      for (const u of [-9, -3, 3, 9]) { k.cyl(m, IRON, cx + u, y(u, 0.94) - 0.3, z, 0.012, 0.012, 0.6, 5); k.cyl(m, GREEN, cx + u, y(u, 0.94) - 0.62, z, 0.05, 0.22, 0.14, 12); k.add(new THREE.SphereGeometry(0.1, 10, 7), glowMat(), 0xfff0cc, cx + u, y(u, 0.94) - 0.72, z); }
      for (const s of [-1, 1]) { k.box(vcMat(0.6), CREAM, cx + s * (half - 0.05), 5, z, 0.3, 0.26, 0.4); }
    }
    for (const [alongX, at, a, c] of [[true, z0 + 0.5, x0, x1], [true, z1 - 0.5, x0, x1], [false, x0 + 0.5, z0, z1], [false, x1 - 0.5, z0, z1]] as const) {
      const n = Math.round((c - a) / 0.42);
      for (let i = 0; i < n; i++) { const u = a + ((i + 0.5) * (c - a)) / n; if (alongX) k.box(vcMat(0.4, 0.5), BRASS, u, h - 0.32, at, 0.2, 0.18, 0.2); else k.box(vcMat(0.4, 0.5), BRASS, at, h - 0.32, u, 0.2, 0.18, 0.2); }
      if (alongX) k.box(glowMat(), 0xffc890, (a + c) / 2, h - 0.12, at, c - a - 1, 0.03, 0.08); else k.box(glowMat(), 0xffc890, at, h - 0.12, (a + c) / 2, 0.08, 0.03, c - a - 1);
    }
  });
  // ---- the shelf of the little train: a board on brackets all the way round, two rails on it, a tunnel in each south corner
  f.draw((k) => {
    const { r, y } = LOOP;
    const len = 2 * (LOOP.x1 - LOOP.x0 + LOOP.z1 - LOOP.z0 - 4 * r) + 2 * Math.PI * r;
    const n = Math.round(len / 0.7);
    for (let i = 0; i < n; i++) {
      const [x, z, ry] = loopAt(((i + 0.5) * len) / n);
      const l = len / n + 0.03;
      k.at(x, 0, z, ry, () => {
        k.box(vcMat(0.6), 0x5e3a1e, 0, y - 0.05, 0, l + 0.02, 0.05, 0.46); k.box(vcMat(0.6), GREEN, 0, y - 0.05, 0.24, l + 0.02, 0.09, 0.03); k.box(vcMat(0.6), GREEN, 0, y - 0.05, -0.24, l + 0.02, 0.09, 0.03);
        for (const s of [-0.09, 0.09]) k.box(vcMat(0.25, 0.8), 0xb0b4ba, 0, y - 0.006, s, l, 0.018, 0.016);
        for (let q = 0; q < 5; q++) k.box(vcMat(0.8), 0x3a2418, -l / 2 + ((q + 0.5) * l) / 5, y - 0.019, 0, 0.05, 0.012, 0.28);
        if (i % 2) { log(k, [0, y - 0.08, -0.12], [0, y - 0.46, -0.52], 0.025, IRON, 5); }
      });
      if (i % 9 === 4) { k.at(x, 0, z, ry, () => { k.cyl(vcMat(0.5), 0x7a5a3a, 0.1, y + 0.16, -0.19, 0.008, 0.01, 0.34, 5); k.box(vcMat(0.5), 0x7a5a3a, 0.1, y + 0.29, -0.19, 0.015, 0.015, 0.1); }); }
    }
    for (const x of [LOOP.x0 + 0.42, LOOP.x1 - 0.42]) k.at(x, y - 0.02, LOOP.z1 - 0.42, x < 7900 ? -Math.PI / 4 : Math.PI / 4, () => {
      // a hill of plaster over the bend
      for (const [u, v, q, c] of [[0, 0.1, 0.56, 0x8a5a3c], [-0.42, 0.06, 0.36, 0x9a6a44], [0.42, 0.06, 0.36, 0x7e5236], [0, 0.34, 0.4, 0xa87850]] as const) { const g = new THREE.SphereGeometry(q, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); k.add(g, vcMat(0.95), c, u, v < 0.2 ? 0.3 : 0.5, 0); }
      for (const s of [-1, 1]) { k.box(vcMat(0.8), 0x8a8276, s * 0.62, 0.24, 0, 0.1, 0.56, 0.5); }
      for (const [u, v] of [[-0.3, 0.72], [0.24, 0.84], [0.44, 0.6]] as const) k.add(new THREE.ConeGeometry(0.07, 0.22, 6), vcMat(0.9), 0x2c5a3a, u, v, 0.1);
    });
  });

  // ---- the desk: a row of ticket windows of cherry wood and brass
  const D = { x: x1 - 2.2, z: -1992.2, w: 9.6 };
  f.desk(D.x, D.z, -Math.PI / 2, D.w, { body: CHERRY, top: WALNUT, line: 0xffc070, back: 0x3a1c12, shirt: 0xf4f0e4, vest: 0x1f4a3c }, { text: 'TICKETS & ROOMS', sub: 'KEYS  •  MAPS  •  SLEEPING BERTHS', fg: '#ffe6b4', bg: '#4a1614', family: SLAB });
  f.draw((k, _p, sheet) => k.at(D.x, 0, D.z, -Math.PI / 2, () => {
    const m = vcMat(0.45);
    for (let i = 0; i < 6; i++) { const u = -D.w / 2 + (i + 0.5) * (D.w / 6); k.box(m, 0x7e3622, u, 0.58, 0.42, D.w / 6 - 0.3, 0.8, 0.04); k.box(m, 0x4a1c10, u, 0.58, 0.445, D.w / 6 - 0.6, 0.5, 0.02); }
    for (let i = 0; i <= 3; i++) { const u = -D.w / 2 + (i * D.w) / 3; k.box(m, CHERRY, u, 2, 0.1, 0.2, 1.7, 0.24); k.box(vcMat(0.35, 0.6), BRASS, u, 1.24, 0.1, 0.28, 0.06, 0.32); }
    for (let i = 0; i < 3; i++) {
      const u = -D.w / 2 + (i + 0.5) * (D.w / 3); const w = D.w / 3 - 0.2;
      // the arch over a window, bars of brass, a slot to push the money through
      for (let q = 0; q < 9; q++) { const [a, c] = [(q * Math.PI) / 9, ((q + 1) * Math.PI) / 9]; log(k, [u - Math.cos(a) * w * 0.48, 2.3 + Math.sin(a) * 0.5, 0.1], [u - Math.cos(c) * w * 0.48, 2.3 + Math.sin(c) * 0.5, 0.1], 0.045, CHERRY, 5); }
      for (let q = -5; q <= 5; q++) { const v = q * w * 0.085; k.cyl(vcMat(0.25, 0.8), BRASS, u + v, 1.62 + (0.5 * Math.sqrt(Math.max(0, 1 - (v / (w * 0.48)) ** 2)) + 0.68) / 2, 0.1, 0.012, 0.012, 0.5 * Math.sqrt(Math.max(0, 1 - (v / (w * 0.48)) ** 2)) + 0.68, 5); }
      for (const y of [1.62, 2.3]) k.box(vcMat(0.25, 0.8), BRASS, u, y, 0.1, w, 0.035, 0.03);
      k.cyl(glowMat(), 0xffe0a0, u, 2.94, 0.3, 0.09, 0.13, 0.14, 10);
    }
    k.box(m, CHERRY, 0, 3.02, 0.12, D.w + 0.4, 0.3, 0.44); k.box(vcMat(0.35, 0.6), BRASS, 0, 3.2, 0.14, D.w + 0.6, 0.06, 0.56);
    void sheet;
  }));
  f.draw((k) => { for (const s of [-1, 1]) for (const [i, d] of [3.1, 1.5].entries()) { const [x, z] = [D.x - 2.4 - i * 1.5, D.z + s * (d > 2 ? 3.4 : 1.4)]; k.cyl(vcMat(0.3, 0.7), BRASS, x, 0.48, z, 0.028, 0.034, 0.96, 8); k.cyl(vcMat(0.3, 0.7), BRASS, x, 0.025, z, 0.15, 0.17, 0.05, 12); b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 1, true); } });

  // ---- the board of departures over the way in, the ways on
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z1, { wall: 0x9c6852, frame: BRASS, mat: 0x1f4a3c }, true);
    k.at(HALL_TO_CASINO.x, 5.36, z0 + 2.3, 0, () => {
      k.box(vcMat(0.5), IRON, 0, 0, -0.06, 7.7, 1.76, 0.24); for (const y of [-0.9, 0.9]) k.box(vcMat(0.35, 0.6), BRASS, 0, y, -0.02, 7.9, 0.07, 0.36); sheet.quad(k, board, 0, 0, 0.07, 7.45, 1.57);
      for (const u of [-3.2, 3.2]) k.cyl(vcMat(0.4, 0.5), IRON, u, 1.02, -0.06, 0.03, 0.03, 0.4, 6);
    });
    k.at(HALL_TO_CASINO.x, 0, z0 + 0.5, 0, () => {
      for (const s of [-1, 1]) { k.box(vcMat(0.5), CHERRY, s * (HALL_TO_CASINO.half + 0.24), 2.05, 0, 0.46, 4.1, 0.34); k.box(vcMat(0.5), 0x7e3622, s * (HALL_TO_CASINO.half + 0.24), 0.36, 0.05, 0.6, 0.72, 0.46); globe(k, s * (HALL_TO_CASINO.half + 0.9), 0.3, 2.6); }
      k.box(vcMat(0.5), CHERRY, 0, 3.9, 0.04, HALL_TO_CASINO.half * 2 + 0.9, 0.56, 0.3); sheet.quad(k, all, 0, 3.9, 0.2, 3.3, 0.5);
      for (let q = 0; q < 26; q++) if (Math.abs(q - 12.5) > 5) k.box(glowMat(), 0xffd890, -HALL_TO_CASINO.half - 0.2 + (q * (HALL_TO_CASINO.half * 2 + 0.4)) / 25, 3.9, 0.2, 0.08, 0.08, 0.06);
    });
    inlay(k, false, HALL_TO_CASINO.x, CASINO.z1 - 0.6, z1 - 1.2);
    // where the rails end: a buffer of two posts and a red board
    const bz = z1 - 1.1;
    for (const s of [-0.72, 0.72]) { k.box(vcMat(0.6), 0x3a2418, HALL_TO_CASINO.x + s, 0.5, bz, 0.22, 1, 0.26); k.cyl(vcMat(0.3, 0.7), 0x8a8e94, HALL_TO_CASINO.x + s, 0.72, bz - 0.24, 0.14, 0.14, 0.12, 12, 0, Math.PI / 2); }
    k.box(vcMat(0.6), 0xa8242a, HALL_TO_CASINO.x, 0.76, bz, 2, 0.34, 0.16); k.box(glowMat(), 0xff4030, HALL_TO_CASINO.x, 1.06, bz, 0.16, 0.2, 0.16);
    for (const [i, x] of [7908.4, 7911.4].entries()) framed(k, sheet, bills[i], x, 2.5, z0 + 0.46, 0, 1.36, 1.9);
  });
  b.collider(HALL_TO_CASINO.x - 1, HALL_TO_CASINO.x + 1, z1 - 1.36, z1 - 0.9, 0, 1, true);
  for (const s of [-1, 1]) b.collider(HALL_TO_CASINO.x + s * 4.9 - 0.16, HALL_TO_CASINO.x + s * 4.9 + 0.16, z0 + 0.6, z0 + 1, 0, 2.6, true);

  // ---- the middle of the room: the clock on its post, benches back to back
  const C = { x: 7908.4, z: -1992.4 };
  f.solid(C.x - 0.3, C.x + 0.3, C.z - 0.3, C.z + 0.3, 3.4, (k, _p, sheet) => {
    const m = vcMat(0.4, 0.5);
    k.box(vcMat(0.6), CREAM, C.x, 0.12, C.z, 0.7, 0.24, 0.7); k.cyl(m, GREEN, C.x, 0.42, C.z, 0.12, 0.26, 0.4, 12); k.cyl(m, GREEN, C.x, 1.6, C.z, 0.07, 0.09, 2.2, 10); for (const y of [0.9, 2.5]) k.cyl(m, BRASS, C.x, y, C.z, 0.11, 0.11, 0.07, 12);
    k.cyl(m, GREEN, C.x, 3.16, C.z, 0.6, 0.6, 0.3, 28, 0, Math.PI / 2); k.add(new THREE.TorusGeometry(0.58, 0.05, 6, 28), vcMat(0.3, 0.7), BRASS, C.x, 3.16, C.z + 0.15); k.add(new THREE.TorusGeometry(0.58, 0.05, 6, 28), vcMat(0.3, 0.7), BRASS, C.x, 3.16, C.z - 0.15);
    for (const s of [0, Math.PI]) k.at(C.x, 3.16, C.z, s, () => { const g = new THREE.CircleGeometry(0.54, 28); uvTo(g, face, sheet.size); k.add(g, sheet.glow(), 0xf0e6d0, 0, 0, 0.17); });
    k.cyl(m, GREEN, C.x, 3.86, C.z, 0.02, 0.16, 0.24, 10); k.add(new THREE.SphereGeometry(0.06, 8, 6), vcMat(0.3, 0.7), BRASS, C.x, 4, C.z);
    for (const s of [-1, 1]) { log(k, [C.x, 2.5, C.z], [C.x + s * 0.5, 2.62, C.z], 0.025, GREEN, 5); k.cyl(glowMat(), 0xffe4ac, C.x + s * 0.55, 2.52, C.z, 0.09, 0.06, 0.2, 10); }
  });
  for (const [z, w] of [[C.z - 3, 3.4], [C.z + 3, 3.4]] as const) for (const s of [-1, 1]) oakBench(f, C.x + s * 0.36, z, (s * Math.PI) / 2, w, z < C.z ? (s > 0 ? [0.9] : []) : s > 0 ? [] : [-0.8]);

  // ---- the café: its counter on the west wall, tables under a white pergola with bulbs and a vine
  const G = { x: x0 + 0.45, z: -1989, w: 8.2 };
  f.food(G.x, G.z, Math.PI / 2, G.w, 3.6, GREEN, { text: 'THE BRASS FORK', fg: '#ffe6b0', bg: '#1f4a3c', family: SLAB, sub: 'BREAKFAST AT ANY HOUR' }, 'bou-fork', 'The Brass Fork (Boulder Station)', 'steak and eggs, a stack of pancakes, coffee without a bottom', 0xffc070, [0xc8702c, 0xe8c890], { shirt: 0xf4f0e4, vest: 0xa8302a });
  for (const [i, z] of [-1997.1, -1993.6, -1990, -1986.4].entries()) patioTable(f, 7894.9, z, 0xb08a58, 0x8a5a30, 0xe8e4d8, [2, 1, 0, 2][i]);
  f.draw((k) => {
    floorRect(k, vcMat(0.7), x0 + 0.42, 7896.8, -1998.6, -1984.4, 0.033, 2, 0xb06a44); for (let i = 1; i < 12; i++) k.box(vcMat(0.8), 0x8a4c30, (x0 + 7897.2) / 2, 0.036, -1998.6 + i * 1.18, 6.3, 0.006, 0.03); for (let i = 1; i < 6; i++) k.box(vcMat(0.8), 0x8a4c30, x0 + 0.4 + i * 1.1, 0.036, -1991.5, 0.03, 0.006, 14.2);
    const m = vcMat(0.6);
    for (const x of [7893.2, 7896.7]) for (const z of [-1998.4, -1991.8, -1985.2]) {
      if (x < 7894 && z > -1998) continue;
      k.box(m, 0xf0ece0, x, 1.8, z, 0.16, 3.6, 0.16); k.box(m, 0xf0ece0, x, 0.2, z, 0.3, 0.4, 0.3); b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, 3.6, true);
      for (const s of [-1, 1]) log(k, [x, 3.1, z], [x, 3.6, z + s * 0.5], 0.04, 0xf0ece0, 5);
    }
    k.box(m, 0xf0ece0, 7896.7, 3.62, -1991.8, 0.12, 0.2, 14.4); k.box(m, 0xf0ece0, 7893.2, 3.62, -1991.8, 0.12, 0.2, 14.4);
    for (let i = 0; i < 17; i++) { const z = -1998.8 + i * 0.875; k.box(m, 0xf0ece0, 7894.8, 3.78, z, 4.9, 0.12, 0.07); }
    // a vine along the edge, bulbs under it
    for (let i = 0; i < 90; i++) { const z = -1998.8 + i * 0.157; const [a, c] = [pick(i, 1, 4), pick(i, 2, 4)]; k.add(new THREE.OctahedronGeometry(0.09 + a * 0.07).scale(1, 0.5, 0.8), vcMat(0.8), [0x3f6a34, 0x55803e, 0x2f5a30][i % 3], 7896.7 + (c - 0.5) * 0.4, 3.78 + a * 0.16 - (i % 5 === 0 ? 0.3 : 0), z, c * 3); if (i % 11 === 5) k.add(new THREE.IcosahedronGeometry(0.06, 0), vcMat(0.7), 0xc8486a, 7896.8, 3.72, z); }
    for (const x of [7893.6, 7895, 7896.4]) for (let i = 0; i < 16; i++) k.add(new THREE.SphereGeometry(0.045, 6, 4), glowMat(), 0xffdf9a, x, 3.62 - 0.12 * Math.sin((i % 4) * 1.05), -1998.4 + i * 0.88);
  });

  // ---- lost and found, a heap of trunks, whoever waits
  store(f, 7913.1, z1 - 0.44, Math.PI, 8.2, 3.7, { wood: CHERRY, back: 0x3f5a4c, top: WALNUT, trim: BRASS, glow: 0xffd49a, shirt: 0xf4f0e4, vest: 0x8a2a24, goods: [0x1c4a8a, 0xd8642a, 0xc89a44, 0x2c6a54, 0x8a2a24, 0xe8dcc0, 0x3a2a4a] }, { text: 'LOST & FOUND', sub: 'GIFTS AND SUNDRIES', fg: '#ffe6a4', bg: '#1f4a3c', family: SLAB }, { catalog: 'bou-gifts', label: 'Lost & Found (Boulder Station)', hint: 'a tin locomotive, a lantern, somebody’s umbrella' });
  f.solid(7914.6, 7917.4, -1999.8, -1998.6, 1.4, (k) => trunks(k, 7916, -1999.2, 0.05));
  idlers(f, [[7912.9, -1990.4, Math.PI / 2, 0x2a9a5a], [7912.2, -1993.8, Math.PI / 2, 0xe8a02a], [7911.4, -1993.6, 1.4, 0x5a6a3a], [7901.9, -1986.4, -2.7, 0xf2f2f2], [7901.2, -1987.4, 0.4, 0x8a3ad8], [7893.1, -1987.4, -Math.PI / 2, 0xd83a3a]]);
  b.light(0xffc488, 9, 12, D.x - 3, 3.4, D.z, 0.9); b.light(0xffd0a0, 6, 11, 7895, 2.1, -1990.6, 0.9);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: DOOR.half * 2 }, { side: 'north', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2 }]);
  gate.maxZ = DOOR.z + 1;
  f.finish('bou-hall', gate);
  littleTrain(b, gate);
}

// ---------------------------------------------------------------- the floor

/** The vault over the tables: its middle, half its width, where it springs, how far it rises. */
const V = { x: HALL_TO_CASINO.x, half: 9, y: 5.25, rise: 2.8 } as const;
const R = (V.half ** 2 + V.rise ** 2) / (2 * V.rise);
const A = Math.asin(V.half / R);
const onVault = (a: number, d: number): [number, number] => [V.x + (R - d) * Math.sin(a), V.y + V.rise - R + (R - d) * Math.cos(a)];
const ROWS = [-2017.6, -2024.6, -2031.6];
const BAR = { x: 7877.4, z: -2033, w: 13, d: 4.4 };
const BOOK = { x0: CASINO.x0, x1: 7885, z1: -2039.6 };
const COLS = [-2012.6, -2020.4, -2030, -2037.8, -2045.6];
const BANKS: readonly (readonly [x: number, z: number, count: number])[] = [-2014.2, -2018.8, -2023.4].flatMap((z) => [7869.8, 7877, 7884.2].map((x) => [x, z, 5] as const));

/** The barrel: cream boards to both sides, tin along its middle, beams of cherry wood along and across, a small lamp in every board of tin. */
function barrel(k: Kit, sheet: SignSheet, tinPx: Px): void {
  const { z0, z1 } = CASINO;
  const [a0, a1, bays, n] = [z0 + 0.62, z1 - 0.62, 8, 8];
  const [pos, col]: number[][] = [[], []];
  const c = new THREE.Color();
  const bay = (a1 - a0) / bays;
  for (let j = 0; j < bays; j++) for (let i = 0; i < n; i++) {
    const [p, q] = [-A + (i * 2 * A) / n, -A + ((i + 1) * 2 * A) / n];
    const [s, t] = [a0 + j * bay, a0 + (j + 1) * bay];
    const [[px, py], [qx, qy]] = [onVault(p, 0), onVault(q, 0)];
    if (i === 3 || i === 4) {
      for (let e = 0; e < 3; e++) { const [m0, m1] = [s + (e * bay) / 3, s + ((e + 1) * bay) / 3]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([px, py, m0, qx, qy, m0, qx, qy, m1, px, py, m1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); uvTo(g, tinPx, sheet.size); k.add(g, sheet.glow(), 0xa8946c); }
      const [lx, ly] = onVault((p + q) / 2, 0.03); k.box(glowMat(), 0xfff0d0, lx, ly, (s + t) / 2, 0.24, 0.05, 0.24);
      continue;
    }
    // (lighter near the ledge, where the lamps hide)
    const lamp = (a: number): number => 0.3 + 0.3 * (Math.abs(a) / A) ** 1.6;
    for (const [a, z] of [[p, s], [q, s], [q, t], [p, s], [q, t], [p, t]] as const) { const [x, y] = onVault(a, 0); pos.push(x, y, z); c.setHex(0xead8ae).multiplyScalar(lamp(a)); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.computeVertexNormals();
  k.painted(g, glowMat(), 0, 0, 0);
  const mz = (a0 + a1) / 2;
  for (let i = 1; i < n; i++) { const a = -A + (i * 2 * A) / n; const [x, y] = onVault(a, 0.08); k.box(vcMat(0.5), CHERRY, x, y, mz, 0.3, 0.2, a1 - a0, 0, 0, -a); k.box(vcMat(0.35, 0.6), BRASS, ...onVault(a, 0.19), mz, 0.08, 0.03, a1 - a0, 0, 0, -a); }
  for (let j = 0; j <= bays; j++) for (let i = 0; i < n; i++) { const a = -A + ((i + 0.5) * 2 * A) / n; const [x, y] = onVault(a, 0.12); k.box(vcMat(0.5), j % 2 ? 0x7a3420 : CHERRY, x, y, a0 + j * bay, (2 * A * R) / n + 0.06, 0.32, 0.4, 0, 0, -a); }
  // the ledges
  for (const s of [-1, 1]) {
    const x = V.x + s * V.half;
    k.box(vcMat(0.5), CHERRY, x, V.y - 0.12, mz, 0.62, 0.5, a1 - a0); k.box(vcMat(0.5), 0x7e3622, x - s * 0.22, V.y - 0.42, mz, 0.4, 0.16, a1 - a0); k.box(vcMat(0.35, 0.6), BRASS, x - s * 0.32, V.y + 0.08, mz, 0.04, 0.05, a1 - a0); k.box(glowMat(), 0xffd090, x - s * 0.1, V.y + 0.15, mz, 0.2, 0.03, a1 - a0);
    for (let i = 0, m = Math.round((a1 - a0) / 0.5); i < m; i++) k.box(vcMat(0.4, 0.5), BRASS, x - s * 0.34, V.y - 0.16, a0 + ((i + 0.5) * (a1 - a0)) / m, 0.06, 0.16, 0.2);
  }
}
/** The arch of colored glass at an end of the vault: `s` 1 looks south. */
function lunette(k: Kit, sheet: SignSheet, px: Px, z: number, s: number): void {
  const [n, low, top] = [28, V.y - 0.55, V.y + V.rise - 0.2];
  const y = (u: number): number => Math.max(low + 0.02, V.y - 0.25 + V.rise - R + Math.sqrt(R * R - u * u));
  const half = V.half - 0.35;
  const [pos, uv, ix]: number[][] = [[], [], []];
  for (let i = 0; i <= n; i++) { const u = -half + (i * half * 2) / n; pos.push(u, low, 0, u, y(u), 0); uv.push(i / n, 0, i / n, (y(u) - low) / (top - low)); if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); uvTo(g, px, sheet.size);
  k.at(V.x, 0, z, s > 0 ? 0 : Math.PI, () => {
    k.add(g, sheet.glow(), 0xd8cfc0, 0, 0, 0.06);
    for (let i = 0; i < n; i++) { const [p, q] = [-half + (i * half * 2) / n, -half + ((i + 1) * half * 2) / n]; log(k, [p, y(p), 0.1], [q, y(q), 0.1], 0.1, CHERRY, 6); }
    k.box(vcMat(0.5), CHERRY, 0, low - 0.1, 0.12, half * 2 + 0.4, 0.3, 0.3); k.box(vcMat(0.35, 0.6), BRASS, 0, low + 0.06, 0.16, half * 2 + 0.4, 0.05, 0.3); k.box(vcMat(0.35, 0.6), BRASS, 0, y(0) + 0.02, 0.14, 0.5, 0.4, 0.2);
  });
}
/** The dining car over the bar: posts, a board with the name on both sides, a roof with its row of small windows, the round sign at its end. */
function clubCar(k: Kit, sheet: SignSheet, name: Px, end: Px): void {
  const { x, z } = BAR;
  const [w, d] = [BAR.w - 1.4, BAR.d - 1];
  const m = vcMat(0.4, 0.1);
  for (const u of [-w / 2, -w / 6, w / 6, w / 2]) for (const s of [-1, 1]) { k.box(m, MAROON, x + u, 1.84, z + (s * d) / 2, 0.16, 1.44, 0.16); k.box(vcMat(0.35, 0.6), BRASS, x + u, 2.44, z + (s * d) / 2, 0.24, 0.07, 0.24); k.box(vcMat(0.35, 0.6), BRASS, x + u, 1.2, z + (s * d) / 2, 0.24, 0.07, 0.24); }
  k.box(m, MAROON, x, 2.78, z, w + 0.5, 0.6, d + 0.4);
  for (const y of [2.52, 3.04]) k.box(vcMat(0.35, 0.6), BRASS, x, y, z, w + 0.54, 0.035, d + 0.44);
  for (const s of [-1, 1]) k.at(x, 2.78, z + s * (d / 2 + 0.21), s > 0 ? 0 : Math.PI, () => { sheet.quad(k, name, 0, 0, 0.01, 3.8, 0.4); for (const q of [-1, 1]) for (let i = 0; i < 7; i++) k.box(glowMat(), 0xffd890, q * (2.4 + i * 0.42), 0, 0.02, 0.09, 0.09, 0.04); });
  // the roof: two round shoulders and the raised middle with its lights
  k.add(new THREE.CylinderGeometry(1, 1, w + 0.8, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.42, d / 2 + 0.36), m, 0x2a2226, x, 3.07, z);
  k.box(m, MAROON, x, 3.5, z, w - 0.6, 0.36, d * 0.42); k.box(m, 0x2a2226, x, 3.71, z, w - 0.3, 0.07, d * 0.42 + 0.34); k.box(m, 0x2a2226, x, 3.77, z, w - 0.7, 0.06, d * 0.3);
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) k.box(glowMat(), i % 4 === 1 ? 0xff9a50 : 0xffdf9a, x - w / 2 + 0.8 + (i * (w - 1.6)) / 15, 3.52, z + s * (d * 0.21 + 0.01), 0.46, 0.18, 0.02);
  // the round sign at the end that looks at the tables
  k.at(x + w / 2 + 0.44, 2.86, z, Math.PI / 2, () => { k.cyl(vcMat(0.3, 0.7), BRASS, 0, 0, 0, 0.5, 0.5, 0.1, 26, 0, Math.PI / 2); const g = new THREE.CircleGeometry(0.45, 26); uvTo(g, end, sheet.size); k.add(g, sheet.glow(), 0xf0e6d8, 0, 0, 0.06); for (const s of [-1, 1]) k.cyl(glowMat(), 0xff4030, s * 0.86, -0.02, 0.04, 0.08, 0.08, 0.08, 10, 0, Math.PI / 2); });
  for (let i = 0; i < 5; i++) { const u = x - w / 2 + 1.2 + (i * (w - 2.4)) / 4; k.cyl(vcMat(0.3, 0.7), BRASS, u, 2.42, z, 0.012, 0.012, 0.2, 5); k.cyl(glowMat(), 0xffc070, u, 2.26, z, 0.05, 0.14, 0.15, 12); }
}
/** A car two men pump along the rails, behind its rope: it stays where it is. */
function handcar(k: Kit, x: number, z: number): void {
  k.at(x, 0, z, 0, () => {
    const [m, iron] = [vcMat(0.6), vcMat(0.4, 0.6)];
    for (const s of [-0.72, 0.72]) { k.box(iron, 0xa8acb2, 0, 0.09, s, 4, 0.1, 0.07); for (const u of [-0.7, 0.7]) { k.add(new THREE.TorusGeometry(0.24, 0.035, 6, 20), iron, IRON, u, 0.4, s); for (let q = 0; q < 4; q++) k.box(iron, IRON, u, 0.4, s, 0.46, 0.03, 0.03, 0, 0, (q * Math.PI) / 4); } }
    for (let i = 0; i < 7; i++) k.box(m, 0x4a3020, -1.8 + i * 0.6, 0.05, 0, 0.2, 0.06, 2);
    for (let i = 0; i < 7; i++) k.box(m, i % 2 ? 0x8a5a30 : 0x7a4c28, 0, 0.68, -0.6 + i * 0.2, 2.1, 0.06, 0.18); for (const u of [-0.9, 0.9]) k.box(m, 0x5e3a1e, u, 0.6, 0, 0.12, 0.12, 1.4);
    for (const s of [-1, 1]) { log(k, [-0.34, 0.7, s * 0.2], [0, 1.4, s * 0.12], 0.045, MAROON, 6); log(k, [0.34, 0.7, s * 0.2], [0, 1.4, s * 0.12], 0.045, MAROON, 6); }
    log(k, [-0.95, 1.62, 0], [0.95, 1.22, 0], 0.045, IRON, 6); for (const [u, y] of [[-0.95, 1.62], [0.95, 1.22]] as const) log(k, [u, y, -0.45], [u, y, 0.45], 0.035, 0xb88a50, 7);
    k.cyl(glowMat(), 0xff5038, 1.02, 0.9, 0.5, 0.06, 0.06, 0.12, 8);
  });
}

export function buildBoulderCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1280]);
  const front = f.sheet.add(1020, 212, stained('BOULDER STATION', false));
  const behind = f.sheet.add(1020, 212, stained('ALL CHANGE', true));
  const px = screens(f, 5);
  const bills = TOWNS.map(([a, c], i) => f.sheet.add(150, 210, poster(a, c, i + 1)));
  const tinPx = f.sheet.add(128, 128, tin);
  const end = f.sheet.add(150, 150, (g, w) => { g.fillStyle = '#1c2a5a'; g.fillRect(0, 0, w, w); g.strokeStyle = '#ffd070'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, w / 2, w * 0.43, 0, 7); g.stroke(); g.fillStyle = '#fff0c0'; g.textAlign = 'center'; g.font = `bold 25px ${SLAB}`; g.fillText('THE', w / 2, 46, 100); g.fillText('SLOW', w / 2, 80, 110); g.fillText('MAIL', w / 2, 112, 110); });
  const club = f.sheet.text(420, 46, 'THE CLUB CAR', '#ffe0a0', '#5e1a18', SLAB);
  const book = f.sheet.text(440, 60, 'RACE & SPORTS BOOK', '#ffe6a4', '#120e10', SLAB);
  const tracks = [['1', 'SLOTS'], ['2', 'CLUB CAR'], ['3', 'SPORTS'], ['4', 'THE RAILHEAD']].map(([n, t]) => f.sheet.add(250, 60, (g, w, hh) => { g.fillStyle = '#1f4a3c'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#e8c070'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, hh - 8); g.fillStyle = '#ffe6a4'; g.beginPath(); g.arc(34, hh / 2, 21, 0, 7); g.fill(); g.fillStyle = '#1f4a3c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 30px ${SLAB}`; g.fillText(n, 34, hh / 2 + 2); g.fillStyle = '#ffe6a4'; g.font = `bold 25px ${SLAB}`; g.fillText(t, 150, hh / 2 + 2, 172); }));

  const HINT = 'a boilermaker, a martini off the Orient Express, cream in a saucer';
  f.bar(BAR.x, BAR.z, BAR.w, BAR.d, { top: WALNUT, front: MAROON, trim: BRASS, stool: 0x6a3a22, glow: 0xffa050, bartender: [0xf4f0e4, 0x1c2a5a] }, 'bou-club', 'The Club Car (Boulder Station)', HINT, 83);
  b.shopSpots.push({ kind: 'bar', catalog: 'bou-club', position: new THREE.Vector3(BAR.x - BAR.w / 2 + 1, 0, BAR.z - BAR.d / 2 - 1.2), end: new THREE.Vector3(BAR.x + BAR.w / 2 - 1, 0, BAR.z - BAR.d / 2 - 1.2), radius: 2, label: 'The Club Car (Boulder Station)', hint: HINT });
  windows(f, x0 + 0.62, -2044.6, Math.PI / 2, 7.2, { wood: 0x1c1416, top: 0x0e0b0c, trim: BRASS, glow: 0xffc070, shirt: 0xf4f0e4, vest: 0x5e1a18 }, { text: 'BETS & TICKETS', sub: 'HORSES RUN. TRAINS DO NOT', fg: '#ffe6a4', bg: '#120e10', family: SLAB }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.4);

  buildCasinoFloor(b, {
    id: 'boulderstation',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'south', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: (PASSAGE2.z0 + PASSAGE2.z1) / 2, width: PASSAGE2.z1 - PASSAGE2.z0, inner: true }, { side: 'east', at: CASINO_TO_RAILHEAD.z, width: CASINO_TO_RAILHEAD.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: BRASS, cove: 0xffc070, wainscot: CHERRY, upperWall: 0xc8a878, seat: 0x5a3422, slotThemes: [2, 5, 0, 7, 3, 1],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.6,
      wallFixtures: [{ kind: 'cage', side: 'north', u: V.x, w: 10 }, { kind: 'atm', side: 'south', u: 7910.4 }],
      paths: [[x0 + 0.6, 7896, -2010.6, -2005.6], [7894.6, 7903.4, -2014, z1 - 0.6], [7904, x1 - 0.6, -2028.2, -2021.8], [7890, 7908, -2046, -2035.6]],
      keepOut: [[7890.4, 7907.6, -2036, -2013.4], [BAR.x - 8, BAR.x + 8, BAR.z - 4.6, BAR.z + 4.8], [BOOK.x0, BOOK.x1 + 1, z0, BOOK.z1 + 0.6]],
    },
    carpet: ['#150c0d', '#a8242a', '#d89a3a'],
    carpetMap: { map: smoke().map!.clone(), metres: 5 },
    wall: 0xc8a878,
    ceiling: 0x1c110e,
    light: 0xffc890,
    lamp: 32,
    slots: { accent: '#ffb03a', topper: 0x5e1a18, rows: [
      ...BANKS.flatMap(([x, z, count]) => [-1, 1].map((s) => ({ x, z: z + s * 0.38, count, along: 'x' as const, facing: s > 0 ? 0 : Math.PI }))),
      { x: 7875.4, z: z1 - 1.2, count: 7, along: 'x' as const, facing: Math.PI },
      ...[-2011.6, -2017.8, -2032.4, -2038.8].map((z) => ({ x: x1 - 1.2, z, count: 5, along: 'z' as const, facing: -Math.PI / 2 })),
    ] },
    slotLabel: 'Boulder Station Slots',
    tables: ROWS.flatMap((z, i) => [
      { game: i === 1 ? 'craps' : 'blackjack', x: V.x + 3, z, rot: Math.PI / 2, label: i === 1 ? 'Boulder Station Craps' : 'Boulder Station Blackjack' },
      { game: i === 2 ? 'roulette' : 'blackjack', x: V.x - 3, z, rot: -Math.PI / 2, label: i === 2 ? 'Boulder Station Roulette' : 'Boulder Station Blackjack' },
    ] as const),
    felt: 0x1c5a44,
    guard: { kick: [DOOR.x + DOOR.out[0] * 2.2, DOOR.z + DOOR.out[1] * 2.2] },
    pickups: [{ x: 7887.4, y: 0.35, z: -2027.2, amount: 5, label: 'Club Car Pack' }],
    tourists: [
      { pts: [[V.x, z1 - 2], [V.x, -2011.6], [7892, -2013], [7892, -2036.6], [7892, -2013], [V.x, -2011.6]], prop: 'yard-drink' },
      { pts: [[7866, -2008.2], [7893, -2008.2], [7906.2, -2012], [7906.2, -2025], [7912, -2025], [7906.2, -2012], [7893, -2008.2]], prop: 'bag' },
    ],
  });

  // ---- overhead: the barrel over the middle, lower ceilings of boards and beams to both sides
  f.draw((k, _p, sheet) => barrel(k, sheet, tinPx));
  f.draw((k, _p, sheet) => { lunette(k, sheet, front, z0 + 0.66, 1); lunette(k, sheet, behind, z1 - 0.66, -1); });
  const low = 5;
  for (const [a, c] of [[x0 + 0.6, V.x - V.half], [V.x + V.half, x1 - 0.6]] as const) {
    b.collider(a, c, z0, z1, low + 0.1, low + 0.5);
    f.draw((k) => {
      k.box(vcMat(0.85), 0xdcc8a0, (a + c) / 2, low + 0.12, (z0 + z1) / 2, c - a, 0.1, z1 - z0 - 1.2);
      const [nx, nz] = [Math.max(1, Math.round((c - a) / 5)), 9];
      for (let i = 0; i <= nx; i++) k.box(vcMat(0.5), CHERRY, a + (i * (c - a)) / nx, low - 0.02, (z0 + z1) / 2, 0.34, 0.24, z1 - z0 - 1.2);
      for (let j = 0; j <= nz; j++) k.box(vcMat(0.5), CHERRY, (a + c) / 2, low - 0.02, z0 + 0.7 + (j * (z1 - z0 - 1.4)) / nz, c - a, 0.24, 0.34);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const [x, z] = [a + ((i + 0.5) * (c - a)) / nx, z0 + 0.7 + ((j + 0.5) * (z1 - z0 - 1.4)) / nz];
        k.box(vcMat(0.35, 0.6), BRASS, x, low + 0.05, z, 1.5, 0.05, 1.5); k.box(vcMat(0.8), 0xe8d8b4, x, low + 0.02, z, 1.36, 0.04, 1.36);
        k.cyl(vcMat(0.3, 0.7), BRASS, x, low - 0.06, z, 0.3, 0.36, 0.1, 16); k.add(new THREE.SphereGeometry(0.29, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.7, 1), glowMat(), 0xffdca4, x, low - 0.1, z);
      }
    });
  }
  // ---- the posts between: cherry wood with a panel of cream, a lamp to each side; the lamps over the tables
  for (const s of [-1, 1]) for (const z of COLS) f.solid(V.x + s * V.half - 0.36, V.x + s * V.half + 0.36, z - 0.36, z + 0.36, low, (k) => {
    const x = V.x + s * V.half;
    k.box(vcMat(0.5), CHERRY, x, low / 2, z, 0.64, low, 0.64); k.box(vcMat(0.5), WALNUT, x, 0.22, z, 0.8, 0.44, 0.8); for (const y of [0.48, 1.3, 3.9]) k.box(vcMat(0.35, 0.6), BRASS, x, y, z, 0.7, 0.05, 0.7); k.box(vcMat(0.6), 0xdcc8a0, x, 2.6, z, 0.67, 2.3, 0.4); k.box(vcMat(0.6), 0xdcc8a0, x, 2.6, z, 0.4, 2.3, 0.67); k.box(vcMat(0.5), 0x7e3622, x, 4.5, z, 0.9, 0.5, 0.9); k.box(vcMat(0.5), CHERRY, x, 4.16, z, 0.76, 0.2, 0.76);
    for (const t of [-1, 1]) { k.box(vcMat(0.3, 0.7), BRASS, x + t * 0.42, 2.9, z, 0.18, 0.04, 0.05); k.cyl(glowMat(), 0xffdc9c, x + t * 0.52, 3.02, z, 0.11, 0.07, 0.2, 10); }
  });
  f.draw((k) => { for (const z of [-2008.4, -2021.2, -2028.2, -2041]) ringLamps(k, V.x, 5.3, z, 1.15, 8, V.y + V.rise, BRASS, 0xffdc9c); });
  f.draw((k, _p, sheet) => {
    for (const [i, [s, z]] of ([[-1, -2016.6], [-1, -2033.6], [-1, -2042], [1, -2025]] as const).entries()) k.at(V.x + s * (V.half - 0.34), 4.36, z, (-s * Math.PI) / 2, () => { k.box(vcMat(0.5), IRON, 0, 0, 0, 2.9, 0.76, 0.08); sheet.quad(k, tracks[i], 0, 0, 0.05, 2.76, 0.66); for (const u of [-1.2, 1.2]) k.cyl(vcMat(0.4, 0.5), IRON, u, 0.5, 0, 0.02, 0.02, 0.3, 5); });
  });

  // ---- the dining car, the book, the car on its rails
  f.draw((k, _p, sheet) => clubCar(k, sheet, club, end));
  b.light(0xffa860, 8, 12, BAR.x, 2.6, BAR.z + 3.6, 0.9);
  const bx = (BOOK.x0 + BOOK.x1) / 2 + 0.8;
  f.draw((k, _p, sheet) => k.at(bx, 0, z0 + 0.7, 0, () => {
    k.box(vcMat(0.6), 0x0e0b0c, 0, 2.5, 0.02, 17.4, 5, 0.06); k.box(vcMat(0.5), CHERRY, 0, 0.5, 0.08, 17.4, 1, 0.14); k.box(vcMat(0.35, 0.6), BRASS, 0, 1.02, 0.1, 17.4, 0.05, 0.2);
    for (let i = 0; i < 3; i++) sheet.quad(k, px[i], -5.7 + i * 5.7, 2.96, 0.08, 5.2, 2.9);
    for (let i = 0; i < 4; i++) for (const y of [2.2, 3.7]) tv(k, sheet, px[(i + (y > 3 ? 2 : 0)) % 5], -8.6 + i * 5.72, y, 0.12, 0.0001 + 0.42, 0);
    k.box(vcMat(0.5), 0x120e10, 0, 4.68, 0.1, 6, 0.62, 0.1); sheet.quad(k, book, 0, 4.68, 0.16, 4.1, 0.56);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.box(glowMat(), 0xffc860, s * (3.3 + i * 0.44), 4.68, 0.1, 0.1, 0.1, 0.04);
  }));
  for (const [i, x] of [7870.6, 7874.6, 7878.6, 7882.6].entries()) for (const [j, z] of [-2046, -2042].entries()) patioTable(f, x, z, WALNUT, 0x5a2a1c, IRON, (i + j * 2) % 3);
  f.solid(V.x - 2.1, V.x + 2.1, -2041.1, -2038.9, 1.6, (k) => handcar(k, V.x, -2040));
  f.draw((k) => { const P = [[-2.7, -2041.6], [2.7, -2041.6], [2.7, -2038.4], [-2.7, -2038.4]]; for (const [i, [u, z]] of P.entries()) { k.cyl(vcMat(0.3, 0.7), BRASS, V.x + u, 0.48, z, 0.028, 0.034, 0.96, 8); k.cyl(vcMat(0.3, 0.7), BRASS, V.x + u, 0.025, z, 0.15, 0.17, 0.05, 12); b.collider(V.x + u - 0.1, V.x + u + 0.1, z - 0.1, z + 0.1, 0, 1, true); const [n, m] = P[(i + 1) % 4]; for (let q = 0; q < 6; q++) { const at = (t: number): [number, number, number] => [V.x + u + (n - u) * t, 0.9 - 0.2 * Math.sin(t * Math.PI), z + (m - z) * t]; log(k, at(q / 6), at((q + 1) / 6), 0.03, 0x7a1f22, 6, 0.03, 0.9); } } });

  // ---- the walls: posters, the frames of the ways on
  f.draw((k, _p, sheet) => {
    for (const [i, z] of [-2014.4, -2020, -2025.6].entries()) framed(k, sheet, bills[i], x0 + 0.64, 2.9, z, Math.PI / 2, 1.5, 2.1);
    for (const [i, z] of [-2045.4, -2015].entries()) framed(k, sheet, bills[3 - i], x1 - 0.64, 3.5, z, -Math.PI / 2, 1.3, 1.82);
    for (const [x, z, rot, half, y] of [[x1 - 0.7, CASINO_TO_RAILHEAD.z, -Math.PI / 2, CASINO_TO_RAILHEAD.half, WAY], [x0 + 0.7, (PASSAGE2.z0 + PASSAGE2.z1) / 2, Math.PI / 2, (PASSAGE2.z1 - PASSAGE2.z0) / 2, PASSAGE2.h]] as const) k.at(x, 0, z, rot, () => { for (const s of [-1, 1]) { k.box(vcMat(0.5), CHERRY, s * (half + 0.22), y / 2, 0, 0.42, y, 0.3); k.box(vcMat(0.5), 0x7e3622, s * (half + 0.22), 0.34, 0.05, 0.56, 0.68, 0.42); } k.box(vcMat(0.5), CHERRY, 0, y + 0.2, 0.02, half * 2 + 1.1, 0.44, 0.34); k.box(vcMat(0.35, 0.6), BRASS, 0, y - 0.03, 0.08, half * 2 + 1.1, 0.05, 0.4); for (let q = 0; q < 12; q++) k.box(glowMat(), 0xffd890, -half + (q * half * 2) / 11, y + 0.2, 0.2, 0.08, 0.08, 0.05); });
    inlay(k, false, V.x, -2014.6, z1 - 0.6);
  });
  // ---- the way from the west doors: pictures of where one could go, rails in its floor
  askewPassageWest(b, DOOR2, PASSAGE2, { wall: mat(0x9c6852, 0.75), floor: mat(0x5a3626, 0.55), ceiling: mat(0x3a2018, 0.8) });
  b.zone('Boulder Station Casino', DOOR2.x, x0, PASSAGE2.z0, PASSAGE2.z1);
  f.draw((k, _p, sheet) => {
    const mz = (PASSAGE2.z0 + PASSAGE2.z1) / 2;
    inlay(k, true, mz, doorLineX(DOOR2, PASSAGE2.z1) + 0.6, x0 + 0.6);
    for (const [z, rot, s] of [[PASSAGE2.z0 + 0.02, 0, 1], [PASSAGE2.z1 - 0.02, Math.PI, -1]] as const) {
      const from = doorLineX(DOOR2, z) + 0.5;
      k.box(vcMat(0.5), GREEN, (from + x0) / 2, 0.5, z + s * 0.03, x0 - from, 1, 0.05); k.box(vcMat(0.35, 0.6), BRASS, (from + x0) / 2, 1.02, z + s * 0.04, x0 - from, 0.05, 0.08); k.box(vcMat(0.5), CHERRY, (from + x0) / 2, PASSAGE2.h - 0.12, z + s * 0.06, x0 - from, 0.24, 0.14);
      for (let i = 0; i < 3; i++) framed(k, sheet, bills[(i + (s > 0 ? 0 : 2)) % 4], from + ((i + 0.5) * (x0 - from)) / 3, 2.05, z + s * 0.02, rot, 1.1, 1.54);
    }
    for (let i = 0; i < 4; i++) { const x = 7852.6 + i * 3.1; k.cyl(vcMat(0.3, 0.7), BRASS, x, PASSAGE2.h - 0.06, mz, 0.24, 0.3, 0.1, 14); k.add(new THREE.SphereGeometry(0.22, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glowMat(), 0xffdca4, x, PASSAGE2.h - 0.1, mz); }
  });
  b.light(0xffd0a0, 8, 10, 7857, 2.9, (PASSAGE2.z0 + PASSAGE2.z1) / 2, 0.9);
  // the thick of the wall between the floor and the Railhead
  {
    const [a, c, w] = [x1, RAILHEAD.x0, CASINO_TO_RAILHEAD];
    for (const s of [-1, 1]) b.box((a + c) / 2, 0, w.z + s * (w.half + 0.15), c - a, WAY + 0.2, 0.3, mat(CHERRY, 0.7), true);
    b.box((a + c) / 2, WAY, w.z, c - a, 0.2, w.half * 2, mat(WALNUT, 0.8)); b.floor((a + c) / 2, w.z, c - a, w.half * 2, mat(0x3a2418, 0.6), 0.027); b.zone('Boulder Station Casino', a, c, w.z - w.half, w.z + w.half);
  }
  idlers(f, [[7888.6, -2028.4, 0.4, 0x2a9a5a], [7889.2, -2027.2, -2.6, 0xe8a02a], [7904.8, -2012.8, 2.8, 0x2a5ad8], [7893.4, -2039.4, 1.2, 0xf2f2f2], [7886.6, -2043, -1.4, 0xd83a3a]]);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2 }, { side: 'east', at: CASINO_TO_RAILHEAD.z, width: CASINO_TO_RAILHEAD.half * 2 }, { side: 'west', at: (PASSAGE2.z0 + PASSAGE2.z1) / 2, width: PASSAGE2.z1 - PASSAGE2.z0 }]);
  gate.minX = DOOR2.x - 1.6;
  f.finish('boulderstation', gate);
}
