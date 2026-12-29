// The letters and the painted pictures of the Aztec Inn (heroAztecInn.district.ts), after photographs of 2016 to 2025. The letters are drawn stroke by stroke,
// so they are the sign's own and not those of whatever type a computer has.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { drawn } from './boneyardKit.ts';
import type { Cut } from './boneyardKit.ts';
import { path } from './boneyardPens.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, NARROW, SANS, SCRIPT, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { look, run } from './roadsideKit.ts';

// ---------------------------------------------------------------- the letters

/** Each letter: how wide it is for its height, and its strokes in a box of 100 by 100. */
const LETTERS: Readonly<Record<string, readonly [number, string]>> = {
  A: [0.84, 'M 8 104 L 50 -6 L 92 104 M 22 74 L 78 74'],
  Z: [0.76, 'M 2 10 L 84 10 L 16 90 L 98 90'],
  T: [0.72, 'M 0 10 L 100 10 M 50 10 L 50 100'],
  E: [0.6, 'M 96 10 L 15 10 L 15 90 L 96 90 M 15 47 L 82 47'],
  C: [0.8, 'M 96 26 C 80 2 46 4 26 24 C 4 48 8 82 38 92 C 62 98 84 90 97 72'],
  I: [0.24, 'M 50 0 L 50 100'],
  N: [0.8, 'M 12 100 L 12 0 M 12 4 L 88 96 M 88 100 L 88 0'],
  S: [0.62, 'M 90 20 C 74 4 24 4 20 30 C 18 54 82 44 82 70 C 80 98 26 96 8 78'],
  O: [0.94, 'M 50 10 C 96 10 104 90 50 90 C -4 90 4 10 50 10 Z'],
};
/** A letter `h` metres tall, cut from tin. */
export function letter(ch: string, h: number): { cut: Cut; w: number } {
  const [wide, d] = LETTERS[ch];
  const w = wide * h;
  return {
    w,
    cut: drawn(`aztec ${ch}`, w, h, (g, cw, chh) => {
      g.save();
      g.beginPath();
      g.rect(1, 1, cw - 2, chh - 2);
      g.clip();
      // (the strokes keep their width whichever way they run: only their places are stretched)
      g.lineWidth = chh * 0.2;
      g.lineCap = 'butt';
      g.lineJoin = 'miter';
      path(g, d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${((Number(x) * cw) / 100).toFixed(2)} ${((Number(y) * chh) / 100).toFixed(2)}`));
      g.stroke();
      g.restore();
    }, 220),
  };
}
/** Where the letters of a line go, from its middle: [letter, metres to the right]. */
export function spaced(text: string, h: number, gap = 0.17, space = 0.62): { at: readonly (readonly [string, number])[]; w: number } {
  let u = 0;
  const at: [string, number][] = [];
  for (const ch of text) {
    if (ch === ' ') {
      u += (space - gap) * h;
      continue;
    }
    const w = LETTERS[ch][0] * h;
    at.push([ch, u + w / 2]);
    u += w + gap * h;
  }
  const w = u - gap * h;
  return { at: at.map(([c, p]) => [c, p - w / 2] as const), w };
}

// ---------------------------------------------------------------- walls

/** Small teal tiles, a metre of them. */
export const tiles = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'aztec tiles', 128, 128, (g, w, h, dark) => {
  const r = run(19);
  fill(g, dark ? '#0b2f30' : '#1c6f72', 0, 0, w, h);
  const n = 16;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) fill(g, (dark ? ['#17595a', '#1b6667', '#124a4c'] : ['#35a7a8', '#2f9a9e', '#44b7b4', '#2a8f94'])[Math.floor(r() * (dark ? 3 : 4))], (i * w) / n + 1, (j * h) / n + 1, w / n - 2, h / n - 2);
}, { rough: 0.3, night: 0.9 });

/** One bay of the motel, 4.2 metres by its two floors: a window with its curtain and the cooler under it, a door, a lamp. Two bays to a picture. */
export const motelWall = (b: DistrictBuilder, floors: readonly number[], eaves: number): THREE.MeshStandardMaterial => look(b, 'aztec rooms', 512, Math.round((512 / 8.4) * eaves), (g, w, h, dark) => {
  const m = w / 8.4;
  const r = run(311);
  fill(g, dark ? '#43382f' : '#dcc9ac', 0, 0, w, h);
  floors.forEach((y0, f) => {
    const foot = h - y0 * m;
    fill(g, dark ? '#2a3a3a' : '#5f9a98', 0, foot - 0.16 * m, w, 0.16 * m);
    for (let i = 0; i < 2; i++) {
      const x = i * (w / 2);
      const on = r() < 0.42;
      fill(g, dark ? '#5a5348' : '#f1eadb', x + 0.4 * m, foot - 2.12 * m, 1.9 * m, 1.36 * m);
      fill(g, dark ? (on ? '#ffc878' : '#141a22') : '#586a72', x + 0.47 * m, foot - 2.05 * m, 1.76 * m, 1.22 * m);
      for (let q = 0; q < 9; q++) if (dark ? on : q < 3 + i || q > 6) fill(g, dark ? (q % 2 ? 'rgba(255,226,170,0.45)' : 'rgba(150,90,40,0.35)') : q % 2 ? '#c9b48e' : '#b79f78', x + (0.47 + q * 0.196) * m, foot - 2.05 * m, 0.19 * m, 1.22 * m);
      fill(g, dark ? '#33302a' : '#b9b2a2', x + 0.82 * m, foot - 0.72 * m, 1.05 * m, 0.5 * m);
      for (let q = 0; q < 6; q++) fill(g, 'rgba(0,0,0,0.28)', x + 0.87 * m, foot - (0.68 - q * 0.075) * m, 0.95 * m, 1.5);
      fill(g, dark ? '#4a443a' : '#f1eadb', x + 2.72 * m, foot - 2.16 * m, 1.02 * m, 2.16 * m);
      fill(g, dark ? '#10302f' : '#2b8482', x + 2.79 * m, foot - 2.09 * m, 0.88 * m, 2.09 * m);
      fill(g, '#caa64a', x + 3.52 * m, foot - 1.02 * m, 4, 8);
      type(g, `${f + 1}${String(1 + i * 2 + f * 4).padStart(2, '0')}`, x + 3.23 * m, foot - 1.7 * m, 0.42 * m, 0.17 * m, { font: SANS, color: '#f4e6bc' });
      const [lx, ly] = [x + 3.95 * m, foot - 1.95 * m];
      if (dark) {
        const halo = g.createRadialGradient(lx, ly, 2, lx, ly, 1.2 * m);
        halo.addColorStop(0, 'rgba(255,214,140,0.85)');
        halo.addColorStop(1, 'rgba(255,190,110,0)');
        g.fillStyle = halo;
        g.fillRect(lx - 1.2 * m, ly - 0.9 * m, 2.4 * m, 2.1 * m);
      }
      disc(g, dark ? '#fff2cc' : '#f4ecd0', lx, ly, 5);
    }
  });
}, { night: 0.8 });

/** Two bays of a plain iron rail, clear between its bars. */
export const railing = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  const iron = '#4a7f7e';
  for (const y of [0, 0.88]) fill(g, iron, 0, h * y, w, h * 0.09);
  for (let i = 0; i < 30; i++) fill(g, iron, ((i + 0.5) * w) / 30 - 2, 0, 4, h * 0.95);
};

// ---------------------------------------------------------------- the windows under the drum

const glassDark = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dark ? '#8a6a3c' : '#4d5f66');
  sky.addColorStop(1, dark ? '#4a3420' : '#1c2428');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
};
const stucco = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#5c4f46' : '#e2dad0', 0, 0, w, h);
  const r = run(7);
  for (let i = 0; i < 500; i++) fill(g, r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(80,66,56,0.09)', r() * w, r() * h, 4, 3);
};

/** The southern bay: a tour desk's posters, a canyon and a helicopter, and the side door somebody has written on. */
export const tours: Paint = (g, w, h, dark) => {
  stucco(g, w, h, dark);
  const [x0, y0, x1] = [w * 0.05, h * 0.3, w * 0.95];
  fill(g, '#17181a', x0, y0, x1 - x0, h - y0);
  const third = (x1 - x0) / 3;
  const board = (i: number, y: number, hh: number, top: string, low: string): readonly [number, number, number, number] => {
    const at = [x0 + i * third + 5, y + 5, third - 10, hh - 10] as const;
    const s = g.createLinearGradient(0, at[1], 0, at[1] + at[3]);
    s.addColorStop(0, dark ? '#6a6078' : top);
    s.addColorStop(1, dark ? '#4a2c24' : low);
    g.fillStyle = s;
    g.fillRect(...at);
    return at;
  };
  const tall = h - y0 - 6;
  const [ax, ay, aw, ah] = board(0, y0, tall, '#c4b6d8', '#c08a62');
  // the canyon: three rows of cliffs, the river far down
  for (let q = 0; q < 3; q++) {
    g.fillStyle = (dark ? ['#4a2a22', '#3a1e1a', '#2a1512'] : ['#b06a48', '#8f4a34', '#6a3226'])[q];
    g.beginPath();
    g.moveTo(ax, ay + ah);
    for (let i = 0; i <= 8; i++) g.lineTo(ax + (aw * i) / 8, ay + ah * (0.58 + q * 0.13 + ((i * 7 + q * 3) % 5) * 0.022));
    g.lineTo(ax + aw, ay + ah);
    g.fill();
  }
  type(g, 'GRAND', ax + aw / 2, ay + ah * 0.1, aw * 0.8, ah * 0.09, { font: SANS, color: '#2a3a5a' });
  type(g, 'CANYON', ax + aw / 2, ay + ah * 0.2, aw * 0.86, ah * 0.09, { font: SANS, color: '#2a3a5a' });
  type(g, 'TOURS', ax + aw / 2, ay + ah * 0.3, aw * 0.7, ah * 0.09, { font: SANS, color: '#2a3a5a' });
  const [bx, by, bw, bh] = board(1, y0, tall, '#e0c8c8', '#8a5a74');
  type(g, 'Helicopter', bx + bw / 2, by + bh * 0.13, bw * 0.9, bh * 0.14, { font: SCRIPT, color: dark ? '#ffd08a' : '#c8501c' });
  type(g, 'RIDES EVERY DAY', bx + bw / 2, by + bh * 0.25, bw * 0.84, bh * 0.05, { font: SANS, color: '#2a2230' });
  g.fillStyle = '#23242c';
  g.beginPath();
  g.ellipse(bx + bw * 0.38, by + bh * 0.52, bw * 0.26, bh * 0.08, 0, 0, Math.PI * 2);
  g.fill();
  fill(g, '#23242c', bx + bw * 0.55, by + bh * 0.495, bw * 0.36, bh * 0.022);
  fill(g, '#23242c', bx + bw * 0.08, by + bh * 0.42, bw * 0.72, bh * 0.012);
  fill(g, '#23242c', bx + bw * 0.86, by + bh * 0.45, bw * 0.03, bh * 0.08);
  fill(g, '#23242c', bx + bw * 0.18, by + bh * 0.62, bw * 0.42, bh * 0.01);
  g.fillStyle = 'rgba(190,220,236,0.85)';
  g.beginPath();
  g.ellipse(bx + bw * 0.27, by + bh * 0.5, bw * 0.11, bh * 0.045, 0, 0, Math.PI * 2);
  g.fill();
  const [cx, cy, cw, ch] = board(2, y0, tall * 0.26, '#c8d4e4', '#a8a0bc');
  type(g, 'ONCE IN A LIFETIME', cx + cw / 2, cy + ch * 0.36, cw * 0.86, ch * 0.24, { font: NARROW, color: '#2a2a3a' });
  type(g, 'EVERY TIME', cx + cw / 2, cy + ch * 0.68, cw * 0.6, ch * 0.24, { font: SANS, color: '#4a4a6a' });
  fill(g, dark ? '#1c1c20' : '#3a3b40', cx, y0 + tall * 0.28, cw, tall * 0.72);
  g.strokeStyle = 'rgba(230,230,236,0.75)';
  g.lineWidth = 2.5;
  path(g, `M ${cx + cw * 0.3} ${y0 + tall * 0.6} C ${cx + cw * 0.4} ${y0 + tall * 0.54} ${cx + cw * 0.34} ${y0 + tall * 0.66} ${cx + cw * 0.5} ${y0 + tall * 0.58} C ${cx + cw * 0.6} ${y0 + tall * 0.54} ${cx + cw * 0.56} ${y0 + tall * 0.66} ${cx + cw * 0.72} ${y0 + tall * 0.6}`);
  g.stroke();
  fill(g, '#9a9ca0', cx + cw * 0.84, y0 + tall * 0.62, 5, 12);
};

/** Food on a plate, seen from above, `r` big. */
const plate = (g: Ctx, x: number, y: number, r: number, what: readonly string[], seed: number): void => {
  disc(g, '#f4f1ea', x, y, r);
  disc(g, '#e2ddd0', x, y, r * 0.8);
  const q = run(seed);
  for (let i = 0; i < 26; i++) {
    const [a, d] = [q() * 6.28, q() * r * 0.6];
    disc(g, what[Math.floor(q() * what.length)], x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.1 + q() * 0.13));
  }
};
const FOODS: readonly (readonly string[])[] = [['#e8a02c', '#c8601c', '#7ab03a', '#f0d890'], ['#8a4a20', '#f4c83a', '#fff6e0', '#c8541c'], ['#d8602c', '#f0b050', '#3a8a3a', '#f4e6c0'], ['#a8301c', '#f0c040', '#5aa03a', '#f6efdc']];

/** The northern bay: breakfast in the window, pho in neon. */
export const breakfast: Paint = (g, w, h, dark) => {
  stucco(g, w, h, dark);
  const [x0, y0, x1] = [w * 0.05, h * 0.3, w * 0.95];
  fill(g, '#17181a', x0, y0, x1 - x0, h - y0);
  const third = (x1 - x0) / 3;
  for (let i = 0; i < 3; i++) {
    const [x, y, ww, hh] = [x0 + i * third + 5, y0 + 5, third - 10, h - y0 - 12];
    fill(g, dark ? ['#7a3a24', '#5a3a2a', '#6a4a2a'][i] : ['#b8482a', '#d88a4a', '#e0a860'][i], x, y, ww, hh);
    plate(g, x + ww / 2, y + hh * 0.24, ww * 0.38, FOODS[i], 31 + i * 17);
    if (i !== 1) plate(g, x + ww / 2, y + hh * 0.66, ww * 0.4, FOODS[(i + 2) % 4], 67 + i * 13);
  }
  // two neon signs on the glass
  const [px, py] = [x0 + third * 1.5, y0 + (h - y0) * 0.56];
  type(g, 'Pho', px, py, third * 0.7, h * 0.12, { font: SCRIPT, color: dark ? '#ff5a3a' : '#e8432c' });
  g.strokeStyle = dark ? '#6affea' : '#38b8ac';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(px, py + h * 0.09, third * 0.26, 0, Math.PI);
  g.closePath();
  g.stroke();
  fill(g, '#18181c', x0 + third * 0.12, y0 + (h - y0) * 0.44, third * 0.76, h * 0.13);
  type(g, 'OPEN', x0 + third * 0.5, y0 + (h - y0) * 0.52, third * 0.66, h * 0.09, { font: SANS, color: dark ? '#ff6ad0' : '#e04aa8' });
  type(g, 'BREAKFAST', x0 + third * 0.5, h * 0.93, third * 0.8, h * 0.05, { font: NARROW, color: '#fff2d0' });
  type(g, 'SPECIAL', x0 + third * 2.5, h * 0.93, third * 0.8, h * 0.05, { font: NARROW, color: '#fff2d0' });
};

/** The back of the porch beside the doors: the cafe's window behind a folding gate, pictures of dinner over it, a round-the-clock sign. */
export const porchWindow: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3c30' : '#cfc4b4', 0, 0, w, h);
  glassDark(g, w, h * 0.9, dark);
  for (let i = 0; i < 3; i++) plate(g, w * (0.2 + i * 0.3), h * 0.16, w * 0.12, FOODS[i], 5 + i);
  fill(g, '#f4f1ea', w * 0.74, h * 0.28, w * 0.18, h * 0.17);
  type(g, '24', w * 0.83, h * 0.35, w * 0.14, h * 0.1, { font: HEAVY, color: '#c8281c' });
  type(g, 'HOURS', w * 0.83, h * 0.42, w * 0.14, h * 0.035, { font: SANS, color: '#17181c' });
  g.strokeStyle = dark ? '#b8a890' : '#e4dfd2';
  g.lineWidth = 2.5;
  const n = 14;
  for (let i = -n; i < n * 2; i++) for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo((i * w) / n, h * 0.46);
    g.lineTo(((i + s * 4) * w) / n, h);
    g.stroke();
  }
  fill(g, dark ? '#a89880' : '#efeadd', 0, h * 0.45, w, 5);
  fill(g, '#e8d43a', w * 0.05, h * 0.66, w * 0.24, h * 0.13);
  type(g, 'THAI', w * 0.17, h * 0.725, w * 0.2, h * 0.08, { font: SANS, color: '#a02014' });
};

/** The stall's niche: a wall of sunglasses, row by row. */
export const shades: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3a28' : '#5a5248', 0, 0, w, h);
  const r = run(83);
  const c = ['#e8432c', '#f0c02c', '#2f8de0', '#141416', '#d83aa0', '#2fb060', '#f4f1ea', '#8a50d0', '#ff8a2c'];
  const [n, m] = [13, 11];
  for (let j = 0; j < m; j++) {
    fill(g, 'rgba(0,0,0,0.35)', 0, ((j + 0.86) * h * 0.86) / m, w, 2);
    for (let i = 0; i < n; i++) {
      const [x, y, s] = [((i + 0.5) * w) / n, ((j + 0.5) * h * 0.86) / m, w / n / 4.6];
      g.fillStyle = c[Math.floor(r() * c.length)];
      for (const k of [-1, 1]) {
        g.beginPath();
        g.ellipse(x + k * s * 1.1, y, s, s * 0.85, 0, 0, Math.PI * 2);
        g.fill();
      }
      fill(g, '#141416', x - s * 0.4, y - 1, s * 0.8, 2);
      fill(g, 'rgba(255,255,255,0.4)', x - s * 1.6, y - s * 0.5, s * 0.5, s * 0.25);
    }
  }
  fill(g, dark ? '#2a241c' : '#38332c', 0, h * 0.87, w, h * 0.13);
  fill(g, '#f4f1ea', w * 0.36, h * 0.88, w * 0.28, h * 0.1);
  type(g, '2 FOR $10', w * 0.5, h * 0.93, w * 0.26, h * 0.07, { font: SANS, color: '#b01c16' });
};
