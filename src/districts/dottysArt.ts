// What is painted on a Dotty's: the red script, the windows with the plants and the machines behind them, painted brick, quilts. (g, w, h, dark): pixels, day
// or night.
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, SANS, SCRIPT, disc, fill, type } from './placeKit.ts';
import { run } from './roadsideKit.ts';

/** The name in red letters with a dark edge, and what it is under it. */
export const script = (g: Ctx, w: number, h: number, dark: boolean): void => {
  g.clearRect(0, 0, w, h);
  type(g, 'Dotty’s', w / 2, h * 0.36, w * 0.8, h * 0.66, { font: SCRIPT, color: dark ? '#ff4a3c' : '#c8281e', edge: dark ? '#6a120c' : '#7a1a12', edgeW: 0.08 });
  type(g, 'Gaming & Spirits 24 Hours', w / 2, h * 0.86, w * 0.96, h * 0.2, { font: HEAVY, color: dark ? '#ff4a3c' : '#c8281e', edge: dark ? '#6a120c' : '#7a1a12', edgeW: 0.06 });
};

/** A black-framed window, `metres` wide and 2.6 high: a yellow room, plants, the lit tops of machines, a neon word in one pane. */
export const pane = (metres: number, neon: string, seed: number) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / metres;
  const r = run(seed);
  const room = g.createLinearGradient(0, 0, 0, h);
  room.addColorStop(0, dark ? '#ffd88a' : '#6a6450');
  room.addColorStop(1, dark ? '#a8742c' : '#2e2a22');
  g.fillStyle = room;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = dark ? 0.95 : 0.7;
  for (let x = 0.3; x < metres - 0.5; x += 0.9) {
    fill(g, '#16141a', x * m, h - 1.5 * m, 0.66 * m, 1.5 * m);
    fill(g, ['#c8281e', '#2a5ae0', '#d8a02c'][Math.floor(r() * 3)], (x + 0.05) * m, h - 1.46 * m, 0.56 * m, 0.22 * m);
    fill(g, dark ? '#e8f2ff' : '#a8b8c4', (x + 0.08) * m, h - 1.18 * m, 0.5 * m, 0.34 * m);
  }
  for (let x = 0.75; x < metres; x += 1.8) for (let i = 0; i < 26; i++) {
    g.fillStyle = i % 3 ? '#2f6a34' : '#4a8a44';
    g.beginPath();
    g.ellipse((x + (r() - 0.5) * 0.8) * m, h - (0.5 + r() * 1.1) * m, 0.13 * m, 0.05 * m, r() * 6, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  // half curtains, white with a hem
  for (let x = 0; x < metres; x += 0.18) fill(g, Math.round(x / 0.18) % 2 ? '#efe6d2' : '#ddd2ba', x * m, 0, 0.18 * m, 0.42 * m);
  fill(g, '#b8322a', 0, 0.42 * m, w, 0.05 * m);
  if (!dark) {
    g.fillStyle = 'rgba(206,224,234,0.22)';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(w * 0.35, 0);
    g.lineTo(w * 0.6, 0);
    g.lineTo(w * 0.3, h);
    g.fill();
  }
  const n = Math.max(1, Math.round(metres / 1.5));
  for (let i = 0; i <= n; i++) fill(g, '#18181a', Math.min(w - 0.08 * m, (i * w) / n), 0, 0.08 * m, h);
  fill(g, '#18181a', 0, 0, w, 0.08 * m);
  fill(g, '#18181a', 0, h - 0.1 * m, w, 0.1 * m);
  if (neon) {
    const [x, y, ww, hh] = [w * 0.12, h * 0.34, Math.min(w * 0.76, neon.length * 0.17 * m), 0.4 * m];
    fill(g, 'rgba(10,10,20,0.85)', x, y, ww, hh);
    g.strokeStyle = dark ? '#5aa0ff' : '#3a62a8';
    g.lineWidth = 0.035 * m;
    g.strokeRect(x + 3, y + 3, ww - 6, hh - 6);
    type(g, neon, x + ww / 2, y + hh / 2, ww * 0.84, hh * 0.56, { font: SANS, color: dark ? '#ff5a4a' : '#d83a2c' });
  }
};

/** Brick, 2 metres by 2: painted white or left red. */
export const brick = (tones: readonly string[], joint: string) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, joint, 0, 0, w, h);
  const r = run(13);
  const [bw, bh] = [w / 8, h / 16];
  for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) fill(g, tones[Math.floor(r() * tones.length)], i * bw + (j % 2 ? bw / 2 : 0) + 1.5, j * bh + 1.5, bw - 3, bh - 3);
  if (dark) fill(g, 'rgba(14,10,14,0.62)', 0, 0, w, h);
};

/** A quilt square over the door: an eight-pointed star in red, blue and cream. */
export const quilt = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, '#efe4cc', 0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#b8322a' : '#2f5a7a';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.17, -w * 0.07);
    g.lineTo(w * 0.42, 0);
    g.lineTo(w * 0.17, w * 0.07);
    g.fill();
    g.rotate(Math.PI / 4);
  }
  g.restore();
  for (const [x, y] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) disc(g, '#d8a02c', w * x, h * y, w * 0.06);
  g.strokeStyle = '#7a2a20';
  g.lineWidth = w * 0.04;
  g.strokeRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);
  if (dark) fill(g, 'rgba(20,14,10,0.35)', 0, 0, w, h);
};
