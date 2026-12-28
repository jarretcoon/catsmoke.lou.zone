// What is painted for Silver Sevens (heroSilverSevens.district.ts): the ledger stone round its foot, the lattice of its red windows, the big arched window over
// the doors, the doors, the letters full of bulbs, and the boards of the sign on the corner.
import { sevensLogo } from '../world/silverSevensLogo.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { pair, run } from './casinoKit.ts';
import { once } from './hallKit.ts';
import { lit } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, NARROW, SANS, SERIF, SLAB, fill, type } from './placeKit.ts';

const [RED, COAL, BONE] = ['#c01c24', '#2b2725', '#f2ede2'];

/** Thin brown and golden stones laid flat: four metres a picture. */
export const ledger = (b: DistrictBuilder) => once(b, 'sevens stone', () => lit(b, { ...pair(b, 512, 256, (g, dark) => {
  fill(g, dark ? '#1c120c' : '#4a3a2c', 0, 0, 512, 256);
  const r = run(404);
  for (let y = 0; y < 256; y += 11) for (let x = -20; x < 512;) {
    const w = 16 + r() * 44;
    const [c, n] = [[[166, 128, 86], [142, 104, 68], [186, 152, 108], [120, 88, 62], [158, 132, 100]][Math.floor(r() * 5)], dark ? 0.42 : 1];
    fill(g, `rgb(${c.map((v) => Math.round(v * n)).join(',')})`, x, y + 1, w - 2, 9);
    fill(g, 'rgba(255,240,210,0.16)', x, y + 1, w - 2, 2);
    x += w;
  }
}), roughness: 0.95 }, 0, 0.8));

/** Four leaves of small panes in dark wood, the lights of the floor behind them. */
export const doorLeaves = (b: DistrictBuilder) => once(b, 'sevens doors', () => lit(b, { ...pair(b, 512, 350, (g, dark) => {
  const wash = g.createLinearGradient(0, 0, 0, 350);
  wash.addColorStop(0, dark ? '#ffc880' : '#6a5038');
  wash.addColorStop(1, dark ? '#8a3a1c' : '#33201a');
  g.fillStyle = wash;
  g.fillRect(0, 0, 512, 350);
  const r = run(99);
  for (let i = 0; i < 26; i++) fill(g, dark ? ['#ff8a3a', '#7ac8ff', '#ffe08a', '#ff5a6a'][i % 4] : ['#8a5030', '#4a6a7a', '#9a8450', '#7a3a40'][i % 4], r() * 500, 130 + r() * 130, 14 + r() * 14, 20 + r() * 22);
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    for (const [px, w] of [[0, 11], [117, 11], [60, 5]]) fill(g, COAL, x + px, 0, w, 350);
    for (const y of [0, 74, 128, 182, 236]) fill(g, COAL, x, y, 128, y ? 5 : 12);
    fill(g, COAL, x, 290, 128, 60);
    fill(g, '#c8ccd0', x + (i % 2 ? 14 : 106), 196, 7, 46);
    if (dark) continue;
    g.fillStyle = 'rgba(200,222,236,0.2)';
    g.beginPath();
    g.moveTo(x + 11, 240);
    g.lineTo(x + 117, 90);
    g.lineTo(x + 117, 40);
    g.lineTo(x + 11, 180);
    g.fill();
  }
}, false), roughness: 0.3 }, 0.1, 0.8));

/** A tall window behind a red lattice of flowers and squares, round-headed or not, in a dark frame. */
export const lattice = (round: boolean) => (g: Ctx, w: number, h: number, night: boolean): void => {
  g.clearRect(0, 0, w, h);
  const shape = (d: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    if (round) {
      g.moveTo(d, h - d);
      g.lineTo(d, w / 2);
      g.arc(w / 2, w / 2, w / 2 - d, Math.PI, 0);
      g.lineTo(w - d, h - d);
    } else g.rect(d, d, w - d * 2, h - d * 2);
    g.fill();
  };
  shape(0, night ? '#0e0c0c' : COAL);
  shape(w * 0.09, night ? '#f0d9a8' : '#5a6a74');
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const n = Math.round((h / w) * 2);
  for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) {
    const q = w * 0.41;
    const [x, y] = [w * 0.09 + i * q, w * 0.09 + (j * (h - w * 0.18)) / n];
    const v = (h - w * 0.18) / n;
    g.strokeStyle = night ? '#5a1216' : '#8a1e24';
    g.lineWidth = w * 0.035;
    g.strokeRect(x + 1, y + 1, q - 2, v - 2);
    g.lineWidth = w * 0.022;
    g.beginPath();
    g.arc(x + q / 2, y + v / 2, Math.min(q, v) * 0.32, 0, Math.PI * 2);
    g.moveTo(x, y);
    g.lineTo(x + q, y + v);
    g.moveTo(x + q, y);
    g.lineTo(x, y + v);
    g.stroke();
  }
  g.restore();
};

/** The window over the doors: an arch of thin bars, dark glass by day, the room alight at night. */
export const bigWindow = (g: Ctx, w: number, h: number, night: boolean): void => {
  g.clearRect(0, 0, w, h);
  const path = (d: number): void => {
    g.beginPath();
    g.moveTo(d, h);
    g.lineTo(d, w / 2);
    g.arc(w / 2, w / 2, w / 2 - d, Math.PI, 0);
    g.lineTo(w - d, h);
    g.closePath();
  };
  const glass = g.createLinearGradient(0, 0, w, h);
  glass.addColorStop(0, night ? '#ffc27a' : '#6a8494');
  glass.addColorStop(1, night ? '#c8662c' : '#26343c');
  path(0);
  g.fillStyle = glass;
  g.fill();
  g.save();
  path(0);
  g.clip();
  if (!night) {
    g.fillStyle = 'rgba(220,236,244,0.25)';
    g.beginPath();
    g.moveTo(0, h * 0.7);
    g.lineTo(w, h * 0.2);
    g.lineTo(w, 0);
    g.lineTo(0, h * 0.4);
    g.fill();
  }
  for (let i = 0; i <= 6; i++) fill(g, COAL, (i * w) / 6 - 1.5, 0, 3, h);
  for (let y = h; y > 0; y -= w / 5) fill(g, COAL, 0, y - 1.5, w, 3);
  g.restore();
};

/** CASINO in fat letters full of bulbs, a red edge round them. */
export const bulbs = (word: string) => (g: Ctx, w: number, h: number, night: boolean): void => {
  g.clearRect(0, 0, w, h);
  type(g, word, w / 2, h / 2, w * 0.95, h * 0.92, { font: SLAB, color: night ? '#fff0c0' : BONE, edge: night ? '#ff3a2a' : '#a01c22', edgeW: 0.1 });
  g.save();
  g.globalCompositeOperation = 'source-atop';
  for (let y = 5; y < h; y += 9) for (let x = (y % 2) * 4 + 4; x < w; x += 9) {
    g.fillStyle = night ? ((x + y) % 4 ? '#ffffff' : '#ffd070') : ((x + y) % 3 ? '#c9bfae' : '#ffffff');
    g.beginPath();
    g.arc(x, y, 2.1, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
};

/** The name in white on one line. */
export const nameLine = (g: Ctx, w: number, h: number, night: boolean): void => {
  g.clearRect(0, 0, w, h);
  sevensLogo(g, w / 2, h * 0.56, w * 0.97, h * 0.92, night ? '#f4faff' : '#fbfaf6', night ? '#a8d8ff' : '#8fa2ae', 1, night ? 'rgba(120,180,230,0.5)' : '#5a5654');
};

/** Letters that are dark by day and red neon at night. */
export const neon = (rows: readonly string[]) => (g: Ctx, w: number, h: number, night: boolean): void => {
  g.clearRect(0, 0, w, h);
  rows.forEach((t, i) => type(g, t, w / 2, (h * (i + 0.5)) / rows.length, w * 0.96, (h * 0.86) / rows.length, { font: SERIF, color: night ? '#ff5a3a' : '#7a2420', edge: night ? '#5a0c08' : '#3a2f2c', edgeW: 0.08 }));
};

/** The red board on the corner, its name in white with the silver sevens. */
export const crown = (g: Ctx, w: number, h: number, night: boolean): void => {
  fill(g, night ? '#a8141c' : '#b3212a', 0, 0, w, h);
  sevensLogo(g, w / 2, h * 0.44, w * 0.8, h * 0.74, night ? '#fff8ec' : '#f6f1e6', night ? '#b8e0ff' : '#a9c0ce', 2, night ? undefined : 'rgba(70,10,12,0.5)');
  type(g, 'HOTEL & CASINO', w / 2, h * 0.92, w * 0.5, h * 0.09, { font: SANS, color: BONE });
};

/** The white board with letters slid in by hand, in a red frame full of bulbs. */
export const reader = (g: Ctx, w: number, h: number, night: boolean): void => {
  fill(g, RED, 0, 0, w, h);
  const d = h * 0.075;
  fill(g, night ? '#e6dcc4' : '#efece4', d, d, w - d * 2, h - d * 2);
  for (let i = 1; i < 14; i++) fill(g, 'rgba(90,90,90,0.22)', d, d + (i * (h - d * 2)) / 14, w - d * 2, 1);
  type(g, '$2.77 HAPPY HOUR', w / 2, h * 0.28, w * 0.7, h * 0.22, { font: NARROW, color: RED });
  type(g, 'PINTS, SHOTS & MARGARITAS', w / 2, h * 0.54, w * 0.84, h * 0.19, { font: NARROW, color: '#1c1c20' });
  type(g, 'DAILY 3PM-5PM & 9PM-12AM', w / 2, h * 0.77, w * 0.72, h * 0.14, { font: NARROW, color: '#1c1c20' });
  for (let i = 0; i < 60; i++) {
    const p = (i / 60) * 2 * (w + h);
    const [x, y] = p < w ? [p, d / 2] : p < w + h ? [w - d / 2, p - w] : p < 2 * w + h ? [2 * w + h - p, h - d / 2] : [d / 2, 2 * (w + h) - p];
    g.fillStyle = night ? '#fff4c8' : '#ffe9c0';
    g.beginPath();
    g.arc(x, y, d * 0.24, 0, Math.PI * 2);
    g.fill();
  }
};

/** The banner on the car park house. */
export const banner = (g: Ctx, w: number, h: number, night: boolean): void => {
  const k = night ? 0.8 : 1;
  const white = `rgb(${Math.round(246 * k)},${Math.round(242 * k)},${Math.round(232 * k)})`;
  fill(g, white, 0, 0, w, h);
  fill(g, RED, 0, 0, w, h * 0.16);
  type(g, 'SILVER SEVENS HOTEL & CASINO', w / 2, h * 0.08, w * 0.6, h * 0.08, { font: SANS });
  type(g, 'HAPPY HOUR', w * 0.52, h * 0.31, w * 0.9, h * 0.24, { font: SANS, color: RED });
  g.fillStyle = RED;
  g.beginPath();
  g.arc(w * 0.18, h * 0.68, h * 0.24, 0, Math.PI * 2);
  g.fill();
  type(g, '$2.77', w * 0.18, h * 0.68, w * 0.2, h * 0.24, { font: HEAVY });
  type(g, 'EVERY DAY', w * 0.66, h * 0.52, w * 0.4, h * 0.13, { font: SANS, color: '#3a3636' });
  type(g, '3PM - 5PM', w * 0.66, h * 0.66, w * 0.34, h * 0.1, { font: SANS, color: '#3a3636' });
  type(g, 'PINTS, SHOTS & MARGARITAS', w * 0.66, h * 0.82, w * 0.6, h * 0.1, { font: SANS, color: '#3a3636' });
};

/** Pages of the screen on the corner. */
export const page = (title: string, sub: string, back: string, ink: string) => (g: Ctx, w: number, h: number): void => {
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, back);
  wash.addColorStop(1, '#120a0c');
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  type(g, title, w / 2, h * 0.38, w * 0.9, h * 0.36, { font: HEAVY, color: ink });
  type(g, sub, w / 2, h * 0.76, w * 0.88, h * 0.16, { font: SANS, color: '#ffffff' });
};
