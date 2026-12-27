// What is painted at the Rio's front: the doors, the notice beside them, the playbills on the wall, the ceiling over the drive, the mosaic of its columns.
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, SANS, SERIF, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const bars = (g: Ctx, c: string, x: number, y: number, w: number, h: number, t: number): void => {
  g.strokeStyle = c;
  g.lineWidth = t;
  g.strokeRect(x + t / 2, y + t / 2, w - t, h - t);
};

/** A revolving door that is not turning, between two fixed panes: its blinds are down, and a plate on it says which doors to use. */
export const doors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a1d22' : '#20222a', 0, 0, w, h);
  const glass = g.createLinearGradient(0, 0, w, h);
  glass.addColorStop(0, dark ? '#4a2c20' : '#46525e');
  glass.addColorStop(0.5, dark ? '#2c1a18' : '#262c36');
  glass.addColorStop(1, dark ? '#573422' : '#525e68');
  g.fillStyle = glass;
  g.fillRect(0, 0, w, h);
  // blinds behind the panes too
  for (const [x, ww] of [[0.03, 0.2], [0.77, 0.2]]) {
    fill(g, dark ? '#7a5a3a' : '#a08c6e', w * x, h * 0.24, w * ww, h * 0.73);
    for (let i = 1; i < 22; i++) fill(g, 'rgba(60,40,20,0.3)', w * x, h * (0.24 + i * 0.033), w * ww, 2);
  }
  // the drum
  fill(g, dark ? '#2a1712' : '#1a1d24', w * 0.27, h * 0.2, w * 0.46, h * 0.8);
  for (const x of [0.29, 0.4, 0.5, 0.6, 0.71]) fill(g, dark ? '#b88a44' : '#d0a65a', w * x - 3, h * 0.22, 6, h * 0.76);
  for (const [x, ww] of [[0.3, 0.09], [0.41, 0.08], [0.51, 0.08], [0.61, 0.09]]) fill(g, dark ? '#74563a' : '#9c8a6c', w * x + 3, h * 0.24, w * ww - 4, h * 0.72);
  fill(g, dark ? '#c0924a' : '#d6ad62', w * 0.26, h * 0.17, w * 0.48, h * 0.045);
  for (const x of [0.36, 0.64]) fill(g, dark ? '#e0b060' : '#ecca84', w * x - 4, h * 0.52, 8, h * 0.16);
  fill(g, '#7a1420', w * 0.3, h * 0.42, w * 0.4, h * 0.2);
  bars(g, dark ? '#e0b060' : '#ecca84', w * 0.3, h * 0.42, w * 0.4, h * 0.2, 4);
  type(g, 'PLEASE USE THE', w / 2, h * 0.475, w * 0.34, h * 0.05, { font: SANS, color: '#ffe8c0' });
  type(g, 'MIDDLE DOORS', w / 2, h * 0.555, w * 0.35, h * 0.075, { font: HEAVY, color: '#ffffff' });
  // the light over the doors
  fill(g, dark ? '#ffb46a' : '#5a4434', w * 0.02, h * 0.03, w * 0.96, h * 0.1);
  bars(g, dark ? '#a8803e' : '#c79d52', 0, 0, w, h, 9);
  for (const x of [0.245, 0.745]) fill(g, dark ? '#a8803e' : '#c79d52', w * x, 0, 7, h);
  fill(g, dark ? '#a8803e' : '#c79d52', 0, h * 0.14, w, 7);
};

/** The two leaves of the middle doors, shut, the light of the floor behind the glass; a gold ring for a handle on each. */
export const leaves: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffcf8c' : '#8f6a48');
  s.addColorStop(0.6, dark ? '#c8783a' : '#4e3a32');
  s.addColorStop(1, dark ? '#7a2f1c' : '#2c2326');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) disc(g, dark ? 'rgba(255,240,200,0.8)' : 'rgba(255,226,170,0.35)', w * (0.07 + i * 0.108), h * (0.1 + (i % 3) * 0.05), w * 0.012);
  const gold = dark ? '#c0924a' : '#d6ad62';
  for (const x of [0, 0.5]) bars(g, gold, w * x, 0, w / 2, h, w * 0.022);
  for (const x of [0.25, 0.75]) fill(g, gold, w * x - 2, 0, 4, h);
  for (const x of [0.455, 0.545]) {
    g.strokeStyle = dark ? '#ffd890' : '#f2d596';
    g.lineWidth = w * 0.014;
    g.beginPath();
    g.arc(w * x, h * 0.58, w * 0.026, 0, 7);
    g.stroke();
  }
};
/** The glass beside and over them. */
export const pane: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, w, h);
  s.addColorStop(0, dark ? '#e8a860' : '#5a5458');
  s.addColorStop(1, dark ? '#8a4224' : '#2c2a32');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  bars(g, dark ? '#c0924a' : '#d6ad62', 0, 0, w, h, 6);
};
/** The notice on its stand. */
export const notice: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e8dcc4' : '#f6f1e6', 0, 0, w, h);
  fill(g, '#b3202e', 0, 0, w, h * 0.2);
  type(g, 'COME ON IN', w / 2, h * 0.1, w * 0.8, h * 0.12, { font: SANS });
  for (const [i, t] of ['NEW CARPET', 'NEW CEILING', 'FOOD HALL', 'SAME MONKEYS'].entries()) type(g, t, w / 2, h * (0.3 + i * 0.125), w * 0.86, h * 0.13, { font: HEAVY, color: '#2a1a30' });
  type(g, 'MIDDLE DOORS, ALL DAY, ALL NIGHT', w / 2, h * 0.88, w * 0.86, h * 0.07, { font: SANS, color: '#8a2a34' });
  bars(g, '#7d6a4c', 0, 0, w, h, 5);
};

/** Playbills in lit cases along the wall. */
const bill = (top: string, low: string, a: string, c: string, draw: (g: Ctx, w: number, h: number) => void): Paint => (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, a);
  s.addColorStop(1, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.save();
  draw(g, w, h);
  g.restore();
  type(g, top, w / 2, h * 0.68, w * 0.84, h * 0.13, { font: HEAVY, edge: 'rgba(20,0,30,0.7)' });
  type(g, low, w / 2, h * 0.83, w * 0.8, h * 0.075, { font: SANS, color: '#ffe2a0' });
  bars(g, dark ? '#d8a860' : '#8c6a38', 0, 0, w, h, 8);
};
export const bills: readonly Paint[] = [
  bill('CANTEEN', 'FOOD HALL', '#0f5a94', '#071c3c', (g, w, h) => {
    disc(g, '#f3ead8', w / 2, h * 0.36, w * 0.27);
    disc(g, '#c9542c', w / 2, h * 0.36, w * 0.2);
    for (let i = 0; i < 9; i++) disc(g, ['#f6d06a', '#6aa84a', '#e8e0c8'][i % 3], w * (0.5 + 0.13 * Math.cos(i * 0.7)), h * 0.36 + w * 0.13 * Math.sin(i * 0.7), w * 0.036);
  }),
  bill('MASQUERADE', 'SUITES WITH A VIEW', '#8a1f68', '#24062e', (g, w, h) => {
    g.fillStyle = '#e6b64c';
    g.beginPath();
    g.ellipse(w / 2, h * 0.36, w * 0.32, h * 0.12, 0, 0, Math.PI * 2);
    g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#24062e';
      g.beginPath();
      g.ellipse(w * (0.5 + s * 0.14), h * 0.36, w * 0.085, h * 0.04, s * 0.25, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 7; i++) {
      g.save();
      g.translate(w / 2, h * 0.27);
      g.rotate(((i - 3) * Math.PI) / 9);
      g.fillStyle = ['#2f8fd0', '#e2562f', '#8f3ab0'][i % 3];
      g.beginPath();
      g.ellipse(0, -h * 0.09, w * 0.035, h * 0.1, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }),
  bill('MAGIC', 'EVERY NIGHT AT 9', '#32186e', '#0b0420', (g, w, h) => {
    fill(g, '#14101c', w * 0.34, h * 0.2, w * 0.32, h * 0.25);
    fill(g, '#14101c', w * 0.25, h * 0.43, w * 0.5, h * 0.035);
    fill(g, '#b3202e', w * 0.34, h * 0.38, w * 0.32, h * 0.045);
    for (let i = 0; i < 16; i++) disc(g, '#ffe9a8', w * (0.12 + ((i * 0.37) % 0.76)), h * (0.07 + ((i * 0.23) % 0.5)), w * 0.012);
  }),
];

/** The ceiling over the drive, 9 m square: cream, a dark red dish in the middle, small lamps round it. */
export const ceiling = (g: Ctx, dark: boolean): void => {
  const s = g.canvas.width;
  fill(g, dark ? '#c9a274' : '#d9d0c0', 0, 0, s, s);
  for (const r of [0.33, 0.3]) disc(g, r > 0.31 ? (dark ? '#e0b98a' : '#efe7d8') : dark ? '#4a1016' : '#5e1a20', s / 2, s / 2, s * r);
  disc(g, dark ? '#75202a' : '#702229', s / 2, s / 2, s * 0.2);
  for (const [x, y] of [[0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92], [0.5, 0.06], [0.5, 0.94], [0.06, 0.5], [0.94, 0.5]]) {
    disc(g, dark ? 'rgba(255,240,200,0.55)' : 'rgba(255,255,255,0.3)', s * x, s * y, s * 0.032);
    disc(g, dark ? '#fff6dc' : '#f6f0e0', s * x, s * y, s * 0.016);
  }
};
/** Small tiles in waves of lilac, grey and blue. */
export const mosaic = (g: Ctx): void => {
  const s = g.canvas.width;
  const n = 32;
  let q = 7;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      q = (q * 16807) % 2147483647;
      const wave = Math.sin(((i + 5 * Math.sin((j / n) * Math.PI * 2)) / n) * Math.PI * 4);
      const v = (q % 26) - 13;
      fill(g, wave > 0.45 ? `rgb(${92 + v},${84 + v},${132 + v})` : wave > -0.3 ? `rgb(${168 + v},${158 + v},${178 + v})` : `rgb(${206 + v},${196 + v},${188 + v})`, (i * s) / n, (j * s) / n, s / n - 1, s / n - 1);
    }
  }
};
/** Stucco in wide fields, 4.5 by 3.7 m a picture, a shadow line between them. */
export const stucco = (g: Ctx): void => {
  const s = g.canvas.width;
  fill(g, '#f6f2ea', 0, 0, s, s);
  let q = 3;
  for (let i = 0; i < 900; i++) {
    q = (q * 16807) % 2147483647;
    fill(g, q % 2 ? 'rgba(150,130,100,0.06)' : 'rgba(255,255,255,0.25)', q % s, ((q / s) | 0) % s, 3, 2);
  }
  fill(g, 'rgba(110,96,76,0.42)', 0, 0, s, 1.6);
  fill(g, 'rgba(110,96,76,0.32)', 0, 0, 1.4, s);
};
/** The word over the doors. */
export const over: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8f1c22' : '#a8232b', 0, 0, w, h);
  type(g, 'HOTEL  AND  CASINO', w / 2, h * 0.54, w * 0.8, h * 0.62, { font: SERIF, color: dark ? '#ffe2a2' : '#f0cf8a' });
  bars(g, dark ? '#d8a860' : '#c79d52', 0, 0, w, h, 5);
};
/** Over the way in for deliveries. */
export const freight: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#2a1216' : '#3a1a20', 0, 0, w, h);
  type(g, 'DELIVERIES ONLY', w / 2, h * 0.54, w * 0.86, h * 0.64, { font: SANS, color: dark ? '#ffe2a2' : '#f0dcb0' });
  bars(g, dark ? '#d8a860' : '#c79d52', 0, 0, w, h, 4);
};
