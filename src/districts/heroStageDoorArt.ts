// What is painted on the Stage Door Casino: the windows with the machines behind them, the black wall full of stickers, the letter boards, the sign on its
// pole. (g, w, h, dark): pixels, day or night.
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, SANS, SCRIPT, SLAB, fill, type } from './placeKit.ts';
import { run } from './roadsideKit.ts';

/** Machines in a dark room behind a window with red posts, `metres` wide and 2.9 high. */
export const machines = (metres: number, seed: number) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / metres;
  const r = run(seed);
  const back = g.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, dark ? '#3a1a18' : '#2a2c32');
  back.addColorStop(1, dark ? '#150a0c' : '#16171b');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  for (let x = 0.35; x < metres - 0.6; x += 0.78) {
    const c = ['#e8352c', '#2f7de0', '#f0b62c', '#a040d0', '#2fb060'][Math.floor(r() * 5)];
    fill(g, '#0c0c10', x * m, h - 1.7 * m, 0.62 * m, 1.7 * m);
    g.globalAlpha = dark ? 1 : 0.7;
    fill(g, c, (x + 0.05) * m, h - 1.66 * m, 0.52 * m, 0.24 * m);
    fill(g, dark ? '#fff2c8' : '#c8d2da', (x + 0.07) * m, h - 1.36 * m, 0.48 * m, 0.36 * m);
    for (let q = 0; q < 3; q++) fill(g, ['#e8352c', '#2fb060', '#2f5ae0'][(q + Math.floor(r() * 3)) % 3], (x + 0.1 + q * 0.15) * m, h - 1.28 * m, 0.11 * m, 0.2 * m);
    fill(g, c, (x + 0.07) * m, h - 0.94 * m, 0.48 * m, 0.05 * m);
    g.globalAlpha = 1;
  }
  if (!dark) {
    g.fillStyle = 'rgba(200,220,232,0.2)';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(w * 0.3, 0);
    g.lineTo(w * 0.55, 0);
    g.lineTo(w * 0.25, h);
    g.fill();
  }
  const red = dark ? '#a01a16' : '#c0221c';
  const n = Math.max(1, Math.round(metres / 1.9));
  for (let i = 0; i <= n; i++) fill(g, red, Math.min(w - 0.12 * m, (i * w) / n), 0, 0.12 * m, h);
  fill(g, red, 0, 0, w, 0.12 * m);
  fill(g, red, 0, h - 0.42 * m, w, 0.42 * m);
};

/** The black wall beside the door, `metres` by 2.9: stickers of every bar and band that ever passed. */
export const stickers = (metres: number, seed: number) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / metres;
  const r = run(seed);
  fill(g, dark ? '#0c0c0e' : '#17181b', 0, 0, w, h);
  const paints = ['#f2f0ea', '#e8352c', '#f0c02c', '#2f7de0', '#2fb060', '#f07aa8', '#ff8a2c', '#8a50d0', '#101010', '#ffffff'];
  for (let i = 0; i < metres * 46; i++) {
    const [x, y, s] = [r() * w, h * 0.1 + r() ** 1.2 * h * 0.8, (0.07 + r() * 0.13) * m];
    g.save();
    g.translate(x, y);
    g.rotate((r() - 0.5) * 0.9);
    g.globalAlpha = dark ? 0.72 : 1;
    g.fillStyle = paints[Math.floor(r() * paints.length)];
    g.beginPath();
    if (r() < 0.45) g.ellipse(0, 0, s, s * (0.6 + r() * 0.4), 0, 0, Math.PI * 2);
    else g.rect(-s, -s * 0.55, s * 2, s * 1.1);
    g.fill();
    g.fillStyle = paints[Math.floor(r() * paints.length)];
    g.fillRect(-s * 0.6, -s * 0.12, s * 1.2, s * 0.24);
    g.restore();
  }
};

/** The liquor store's windows: bottles on lit shelves behind big posters, red frames. */
export const liquor = (metres: number, posters: readonly (readonly [string, string, string])[], seed: number) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / metres;
  const r = run(seed);
  fill(g, dark ? '#ffe4b0' : '#7c8a92', 0, 0, w, h);
  for (let y = 0.5; y < 2.5; y += 0.42) {
    for (let x = 0.1; x < metres; x += 0.13) {
      fill(g, ['#7a4a1c', '#2a5a30', '#c8a050', '#5a1a1c', '#d8dcd8', '#2a3a6a'][Math.floor(r() * 6)], x * m, h - (y + 0.3) * m, 0.09 * m, 0.3 * m);
      fill(g, '#efe6d0', x * m, h - (y + 0.17) * m, 0.09 * m, 0.08 * m);
    }
    fill(g, dark ? '#fff8e4' : '#aab4ba', 0, h - y * m, w, 0.04 * m);
  }
  posters.forEach(([a, c, ink], i) => {
    const [px, pw] = [((i + 0.5) * w) / posters.length - 0.62 * m, 1.24 * m];
    fill(g, c, px, h - 2.5 * m, pw, 1.75 * m);
    type(g, a, px + pw / 2, h - 2.05 * m, pw * 0.86, 0.3 * m, { font: HEAVY, color: ink });
    fill(g, ink, px + pw * 0.4, h - 1.7 * m, pw * 0.2, 0.7 * m);
    fill(g, ink, px + pw * 0.45, h - 1.85 * m, pw * 0.1, 0.2 * m);
  });
  const red = dark ? '#a01a16' : '#c0221c';
  const n = Math.max(1, Math.round(metres / 1.9));
  for (let i = 0; i <= n; i++) fill(g, red, Math.min(w - 0.12 * m, (i * w) / n), 0, 0.12 * m, h);
  fill(g, red, 0, 0, w, 0.12 * m);
  fill(g, red, 0, h - 0.5 * m, w, 0.5 * m);
};

/** A white letter board: black letters slid in by hand, now and then a red line; lit from behind at night. */
export const letters = (black: string, red?: string) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#fff8e6' : '#f1efe8', 0, 0, w, h);
  for (let i = 1; i < 3; i++) fill(g, dark ? '#e8dcc0' : '#d4d0c6', 0, (i * h) / 3, w, 2);
  fill(g, '#1a1a1c', 0, 0, w, h * 0.05);
  fill(g, '#1a1a1c', 0, h * 0.95, w, h * 0.05);
  const split = red ? 0.66 : 1;
  type(g, black, (w * split) / 2, h / 2, w * split * 0.94, h * 0.62, { font: SANS, color: '#141416' });
  if (red) type(g, red, w * 0.83, h / 2, w * 0.29, h * 0.42, { font: SANS, color: '#c81e1a' });
};

/** A painted board round the roof's edge. */
export const edge = (text: string, ground: string, ink = '#ffffff', small?: string) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, ground, 0, 0, w, h);
  if (dark) fill(g, 'rgba(0,0,0,0.25)', 0, 0, w, h);
  type(g, text, w * (small ? 0.36 : 0.5), h * 0.5, w * (small ? 0.66 : 0.94), h * 0.66, { font: HEAVY, color: ink });
  if (small) type(g, small, w * 0.85, h * 0.5, w * 0.27, h * 0.44, { font: SANS, color: ink });
};

/** The sign on the pole: PACKAGE LIQUOR in an arch, the name in yellow and red, a white board under it. 3.4 by 5.6 metres. */
export const mast = (g: Ctx, w: number, h: number, dark: boolean): void => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = dark ? '#d8261c' : '#c4211a';
  g.beginPath();
  g.roundRect(w * 0.08, 0, w * 0.84, h * 0.2, h * 0.07);
  g.fill();
  type(g, 'PACKAGE', w / 2, h * 0.065, w * 0.7, h * 0.075, { font: HEAVY, color: '#ffffff' });
  type(g, 'LIQUOR', w / 2, h * 0.148, w * 0.6, h * 0.075, { font: HEAVY, color: '#ffffff' });
  fill(g, dark ? '#ffd428' : '#f4c524', 0, h * 0.215, w, h * 0.47);
  g.lineWidth = h * 0.012;
  g.strokeStyle = '#c4211a';
  g.strokeRect(w * 0.03, h * 0.23, w * 0.94, h * 0.44);
  type(g, 'Stage Door', w / 2, h * 0.36, w * 0.88, h * 0.2, { font: SCRIPT, color: '#c4211a' });
  fill(g, '#c4211a', w * 0.08, h * 0.475, w * 0.84, h * 0.165);
  type(g, 'CASINO', w / 2, h * 0.558, w * 0.74, h * 0.13, { font: SLAB, color: '#fff2c0' });
  fill(g, dark ? '#fff8e6' : '#f1efe8', w * 0.04, h * 0.71, w * 0.92, h * 0.29);
  type(g, 'OPEN 24 HOURS', w / 2, h * 0.79, w * 0.8, h * 0.08, { font: SANS, color: '#141416' });
  type(g, '$2 BEER', w / 2, h * 0.91, w * 0.8, h * 0.12, { font: HEAVY, color: '#c4211a' });
};
