// What is painted on the Double Down Saloon: the grey block wall, the wooden shingles, the two boards with their bulbs, the banner over the porch, the
// skeleton on his stool on the door. (g, w, h, dark): pixels, day or night.
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, NARROW, SANS, fill, type } from './placeKit.ts';
import { run } from './roadsideKit.ts';

/** Painted slump block, 6.4 metres by 6.4: courses of a hand, no two blocks quite as flat as each other. */
export const blocks = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const r = run(41);
  const [bw, bh] = [w / 16, h / 32];
  fill(g, dark ? '#0b0c0e' : '#6a6c6e', 0, 0, w, h);
  for (let j = 0; j < 32; j++) for (let i = -1; i < 16; i++) {
    const l = r();
    const c = dark ? 14 + l * 7 : 124 + l * 26;
    const x = i * bw + (j % 2) * bw * 0.5;
    fill(g, `rgb(${c | 0},${(c * 0.99) | 0},${(c * 0.96) | 0})`, x + 1, j * bh + 1, bw - 2, bh - 2.4);
    fill(g, 'rgba(255,255,255,0.07)', x + 1, j * bh + 1, bw - 2, 2);
    fill(g, 'rgba(0,0,0,0.14)', x + 1, (j + 1) * bh - 4, bw - 2, 2.4);
  }
};

/** Cedar shakes gone black: rows of a foot, every board its own width. Three metres by three. */
export const shakes = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const r = run(19);
  fill(g, dark ? '#050404' : '#17110e', 0, 0, w, h);
  const rows = 9;
  for (let j = 0; j < rows; j++) for (let x = -r() * 14; x < w;) {
    const bw = w * (0.04 + r() * 0.045);
    const c = dark ? 9 + r() * 7 : 44 + r() * 30;
    fill(g, `rgb(${c | 0},${(c * 0.82) | 0},${(c * 0.72) | 0})`, x + 0.8, (j * h) / rows, bw - 1.6, h / rows - 2 - r() * 4);
    x += bw;
  }
};

/** The black banner on the porch's board, the letters brushed by hand. */
export const happiest = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#08080a' : '#131316', 0, 0, w, h);
  const say = 'THE HAPPIEST PLACE ON EARTH';
  const r = run(5);
  const step = (w * 0.95) / say.length;
  for (let i = 0; i < say.length; i++) if (say[i] !== ' ') type(g, say[i], w * 0.025 + step * (i + 0.5), h * (0.51 + (r() - 0.5) * 0.08), step * 0.98, h * 0.72, { font: NARROW, color: dark ? '#9a9aa2' : '#e9e7e2', turn: (r() - 0.5) * 0.1 });
};

const bulbed = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#a8400e' : '#c0521a', 0, 0, w, h);
  fill(g, dark ? '#e8f4fa' : '#eef1f0', h * 0.15, h * 0.15, w - h * 0.3, h * 0.7);
};
/** The name: red letters that will not stand still, black behind them. */
export const name = (g: Ctx, w: number, h: number, dark: boolean): void => {
  bulbed(g, w, h, dark);
  const say = 'DOUBLE DOWN SALOON';
  const r = run(9);
  const step = (w * 0.9) / say.length;
  for (const [dx, dy, c] of [[3, 3, '#1a0a0a'], [0, 0, '#a81c2c']] as const) {
    const q = run(9);
    for (let i = 0; i < say.length; i++) {
      const [turn, up, big] = [(q() - 0.5) * 0.3, (q() - 0.5) * 0.1, 0.62 + q() * 0.12];
      if (say[i] !== ' ') type(g, say[i], w * 0.05 + step * (i + 0.5) + dx, h * (0.51 + up) + dy, step * 1.12, h * big, { font: HEAVY, color: c, turn });
    }
  }
  r();
};
/** Tonight's bands, in the black letters of a cinema. */
export const tonight = (g: Ctx, w: number, h: number, dark: boolean): void => {
  bulbed(g, w, h, dark);
  type(g, 'SAT', w * 0.13, h * 0.38, w * 0.14, h * 0.2, { font: NARROW, color: '#c4201c' });
  type(g, 'SUN', w * 0.13, h * 0.64, w * 0.14, h * 0.2, { font: NARROW, color: '#c4201c' });
  type(g, 'THE ALLEY TOMS', w * 0.58, h * 0.38, w * 0.68, h * 0.22, { font: NARROW, color: '#16161a' });
  type(g, 'NINE LIVES  •  NO COVER', w * 0.58, h * 0.64, w * 0.68, h * 0.22, { font: NARROW, color: '#16161a' });
};

/** The steel door the bands load in through. */
export const loading = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#08090a' : '#1a1b1e', 0, 0, w, h);
  g.strokeStyle = dark ? '#1a1b1e' : '#34363a';
  g.lineWidth = 4;
  g.strokeRect(5, 5, w - 10, h - 10);
  fill(g, dark ? '#5a5a54' : '#d8d4c8', w * 0.2, h * 0.2, w * 0.6, h * 0.13);
  type(g, 'BANDS ONLY', w * 0.5, h * 0.24, w * 0.54, h * 0.05, { color: '#1a1a1e' });
  type(g, 'the bar is that way ›', w * 0.5, h * 0.295, w * 0.54, h * 0.035, { color: '#8a1a1c' });
  fill(g, '#8a8f94', w * 0.86, h * 0.5, w * 0.05, h * 0.06);
};

/** Stickers over whatever lies there; `n` of them. */
export const stick = (g: Ctx, w: number, h: number, n: number, seed: number, size: number, dim = 1): void => {
  const r = run(seed);
  const paints = ['#f2f0ea', '#d8322c', '#f0c02c', '#2f7de0', '#2fb060', '#f07aa8', '#ff8a2c', '#8a50d0', '#101012', '#ffffff'];
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate(r() * w, r() * h);
    g.rotate((r() - 0.5) * 0.9);
    g.globalAlpha = dim;
    const s = size * (0.5 + r());
    g.fillStyle = paints[Math.floor(r() * paints.length)];
    g.beginPath();
    if (r() < 0.4) g.ellipse(0, 0, s, s * (0.7 + r() * 0.3), 0, 0, Math.PI * 2);
    else g.rect(-s, -s * 0.55, s * 2, s * 1.1);
    g.fill();
    g.fillStyle = paints[Math.floor(r() * paints.length)];
    g.fillRect(-s * 0.62, -s * 0.2, s * 1.24, s * 0.14);
    g.fillRect(-s * 0.5, s * 0.06, s, s * 0.14);
    g.restore();
  }
};

type Bone = readonly (readonly [number, number])[];
/** Bones as thick lines with knuckles; (0..1, 0..1) of the picture. */
export const bones = (g: Ctx, w: number, h: number, lines: readonly Bone[], color: string, thick: number): void => {
  g.strokeStyle = g.fillStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = thick;
  for (const l of lines) {
    g.beginPath();
    l.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
    g.stroke();
    for (const [x, y] of l) {
      g.beginPath();
      g.arc(x * w, y * h, thick * 0.78, 0, Math.PI * 2);
      g.fill();
    }
  }
};
/** A skull about (x, y), `s` across. */
export const skull = (g: Ctx, x: number, y: number, s: number, color: string, eyes: string): void => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, s * 0.5, 0, Math.PI * 2);
  g.fill();
  g.fillRect(x - s * 0.3, y + s * 0.24, s * 0.6, s * 0.44);
  g.fillStyle = eyes;
  for (const q of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + q * s * 0.2, y + s * 0.03, s * 0.13, s * 0.16, q * 0.3, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.moveTo(x, y + s * 0.18);
  g.lineTo(x - s * 0.06, y + s * 0.3);
  g.lineTo(x + s * 0.06, y + s * 0.3);
  g.fill();
  for (let i = -2; i <= 2; i++) g.fillRect(x + i * s * 0.11 - s * 0.012, y + s * 0.42, s * 0.026, s * 0.24);
};

/** The door leaf: a skeleton in a jester's cap on a bar stool, two aces up, one finger in the air. */
export const jester = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dark ? '#2a2c30' : '#6d7074');
  sky.addColorStop(1, dark ? '#3c4044' : '#b9bdbf');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  stick(g, w, h * 0.7, 26, 31, w * 0.05, dark ? 0.5 : 1);
  const [bone, ink] = [dark ? '#a8a290' : '#efe9d8', dark ? '#0c0c10' : '#17171b'];
  // the stool
  bones(g, w, h, [[[0.4, 0.62], [0.3, 0.95]], [[0.62, 0.62], [0.74, 0.95]], [[0.51, 0.62], [0.52, 0.93]], [[0.35, 0.78], [0.67, 0.78]]], ink, w * 0.035);
  fill(g, ink, w * 0.32, h * 0.59, w * 0.38, h * 0.035);
  // blue trousers, black boots, a black vest
  bones(g, w, h, [[[0.46, 0.58], [0.2, 0.62], [0.26, 0.82]], [[0.56, 0.58], [0.82, 0.6], [0.78, 0.8]]], dark ? '#1c2c40' : '#2c4a6a', w * 0.1);
  bones(g, w, h, [[[0.26, 0.84], [0.18, 0.87]], [[0.78, 0.82], [0.88, 0.85]]], ink, w * 0.08);
  bones(g, w, h, [[[0.5, 0.36], [0.51, 0.56]], [[0.41, 0.42], [0.6, 0.42]], [[0.42, 0.46], [0.59, 0.46]], [[0.44, 0.5], [0.58, 0.5]]], bone, w * 0.03);
  bones(g, w, h, [[[0.38, 0.36], [0.64, 0.36]], [[0.38, 0.36], [0.41, 0.48]], [[0.64, 0.36], [0.61, 0.48]]], ink, w * 0.07);
  bones(g, w, h, [[[0.36, 0.36], [0.16, 0.3], [0.22, 0.14]], [[0.66, 0.36], [0.82, 0.38], [0.78, 0.24]]], bone, w * 0.032);
  for (const [i, c] of ['#f4f2ea', '#f4f2ea'].entries()) {
    g.save();
    g.translate(w * (0.74 + i * 0.07), h * 0.2);
    g.rotate(-0.25 + i * 0.3);
    fill(g, c, -w * 0.05, -h * 0.045, w * 0.1, h * 0.075);
    fill(g, i ? '#17171b' : '#c4201c', -w * 0.022, -h * 0.022, w * 0.044, h * 0.028);
    g.restore();
  }
  skull(g, w * 0.5, h * 0.245, w * 0.2, bone, ink);
  for (const [i, c] of ['#b8242c', '#2f5a9a', '#b8242c', '#2f5a9a'].entries()) {
    const a = -0.75 + i * 0.5;
    g.strokeStyle = c;
    g.lineWidth = w * 0.06;
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.215);
    g.quadraticCurveTo(w * (0.5 + a * 0.24), h * 0.12, w * (0.5 + a * 0.44), h * (0.1 + Math.abs(a) * 0.05));
    g.stroke();
  }
};

/** The black door itself: two leaves, stickers on them, a line of blue light where they meet. */
export const door = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#0a0a0c' : '#1b1b1f', 0, 0, w, h);
  stick(g, w, h * 0.86, 120, 71, w * 0.026, dark ? 0.6 : 1);
  for (const x of [0, w * 0.485, w * 0.965]) fill(g, '#0c0c0e', x, 0, w * 0.035, h);
  fill(g, '#0c0c0e', 0, 0, w, h * 0.03);
  if (dark) fill(g, '#4a5aff', w * 0.497, h * 0.03, w * 0.008, h * 0.97);
  for (const x of [w * 0.43, w * 0.54]) fill(g, '#c0c4c8', x, h * 0.48, w * 0.02, h * 0.14);
  fill(g, dark ? '#c8b070' : '#f0d890', w * 0.08, h * 0.12, w * 0.3, h * 0.07);
  type(g, 'OPEN 24 HOURS', w * 0.23, h * 0.155, w * 0.27, h * 0.05, { font: SANS, color: '#1a1a1e' });
};
