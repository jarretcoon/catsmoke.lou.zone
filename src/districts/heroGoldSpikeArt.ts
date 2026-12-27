// What is painted on the Gold Spike: the white and rust bands of the rooms, stone and glass on the ground floor, the letter board, the scripts in bulbs, the
// games on the concrete, the wall behind the yard. (g, w, h, dark): pixels, day or night.
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, disc, fill, type } from './placeKit.ts';
import { run } from './roadsideKit.ts';

/** Ogden's side of the rooms, 6.5 metres by two floors of 3: a white blank, then a rust-red band with two windows a floor. */
export const front = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / 6.5;
  fill(g, dark ? '#4a4c52' : '#dfe0de', 0, 0, w, h);
  fill(g, dark ? '#3c1a12' : '#8c3a22', 2.1 * m, 0, 4.4 * m, h);
  const r = run(19);
  for (let i = 0; i < 160; i++) fill(g, 'rgba(0,0,0,0.05)', r() * w, r() * h, 8, 3);
  for (let j = 0; j < 2; j++) for (const x of [2.5, 4.5]) {
    const [px, py] = [x * m, (j * h) / 2 + 0.75 * m];
    const lit = r() < 0.55;
    fill(g, dark ? '#201210' : '#e8e6e0', px - 0.07 * m, py - 0.07 * m, 1.74 * m, 1.64 * m);
    fill(g, dark ? (lit ? '#ffd698' : '#1a2028') : '#44545e', px, py, 1.6 * m, 1.5 * m);
    if (!dark) fill(g, 'rgba(206,226,236,0.35)', px, py, 0.7 * m, 1.5 * m);
    fill(g, dark ? '#201210' : '#e8e6e0', px + 0.78 * m, py, 0.05 * m, 1.5 * m);
    fill(g, dark ? '#0f0c0c' : '#5c6064', px + 0.2 * m, py + 1.54 * m, 1.2 * m, 0.3 * m);
  }
  fill(g, dark ? 'rgba(0,0,0,0.4)' : 'rgba(80,80,78,0.4)', 0, 0, 0.05 * m, h);
  fill(g, dark ? 'rgba(0,0,0,0.4)' : 'rgba(80,80,78,0.4)', 2.05 * m, 0, 0.05 * m, h);
};

/** The yard's side: white, a pair of windows in every other bay. */
export const back = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / 6.5;
  fill(g, dark ? '#54565c' : '#e6e7e5', 0, 0, w, h);
  const r = run(41);
  for (let j = 0; j < 2; j++) for (const x of [1, 2.7]) {
    const [px, py] = [x * m, (j * h) / 2 + 0.9 * m];
    fill(g, dark ? (r() < 0.4 ? '#ffd698' : '#1a2028') : '#4a5a64', px, py, 1.1 * m, 1.35 * m);
    fill(g, dark ? '#2a2a2e' : '#ffffff', px + 0.52 * m, py, 0.05 * m, 1.35 * m);
  }
  fill(g, 'rgba(60,60,60,0.25)', 0, 0, w, 2);
  fill(g, 'rgba(60,60,60,0.25)', 0, h / 2, w, 2);
};

/** The ground floor to the street, 6.5 metres by 3.5: a stone pier and lit glass. */
export const base = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / 6.5;
  const lit = g.createLinearGradient(0, 0, 0, h);
  lit.addColorStop(0, dark ? '#ffcf86' : '#5a676e');
  lit.addColorStop(1, dark ? '#a8642c' : '#262c30');
  g.fillStyle = lit;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = dark ? 0.8 : 0.5;
  for (const [x, c] of [[2.6, '#3a1a40'], [3.6, '#1a3a5a'], [4.9, '#5a1a2a'], [5.7, '#2a2a30']] as const) fill(g, c, x * m, h - 1.7 * m, 0.7 * m, 1.6 * m);
  g.globalAlpha = 1;
  for (const x of [1.9, 3.4, 4.95, 6.42]) fill(g, '#1c1a1a', x * m, 0, 0.09 * m, h);
  fill(g, '#1c1a1a', 0, h - 0.16 * m, w, 0.16 * m);
  fill(g, '#1c1a1a', 0, h - 2.8 * m, w, 0.09 * m);
  const r = run(7);
  fill(g, dark ? '#4a3a2c' : '#a08a70', 0, 0, 1.9 * m, h);
  for (let y = 0; y < h; y += 0.2 * m) for (let x = 0; x < 1.9 * m;) {
    const s = (0.24 + r() * 0.5) * m;
    fill(g, ['#8c7860', '#a8927a', '#b8a48c', '#7a6852'][Math.floor(r() * 4)], x, y, Math.min(s, 1.9 * m - x) - 2, 0.2 * m - 2);
    if (dark) fill(g, `rgba(20,10,4,${(0.62 - (y / h) * 0.3).toFixed(2)})`, x, y, Math.min(s, 1.9 * m - x) - 2, 0.2 * m - 2);
    x += s;
  }
};

/** The letter board: black letters on a lit white ground between red lines. */
export const letters = (text: string, red = '') => (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#bcb196' : '#f2f0e8', 0, 0, w, h);
  fill(g, dark ? '#ff3a28' : '#c42a1e', 0, 0, w, h * 0.09);
  fill(g, dark ? '#ff3a28' : '#c42a1e', 0, h * 0.91, w, h * 0.09);
  fill(g, dark ? '#9c9278' : '#d0ccc0', 0, h * 0.49, w, 2);
  type(g, text, w / 2, h * (red ? 0.3 : 0.5), w * 0.95, h * (red ? 0.34 : 0.56), { font: SANS, color: '#16161a' });
  if (red) type(g, red, w / 2, h * 0.7, w * 0.95, h * 0.34, { font: SANS, color: '#b0241a' });
};

/** A word in gold bulbs: a dark back of its own shape, gold letters, a bulb every so often. */
export const bulbs = (text: string) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  g.clearRect(0, 0, w, h);
  type(g, text, w / 2, h / 2, w * 0.92, h * 0.86, { font: SCRIPT, color: dark ? '#ffc84a' : '#d8a236', edge: dark ? '#7a4a10' : '#6a4416', edgeW: 0.12 });
  g.globalCompositeOperation = 'source-atop';
  for (let y = 5; y < h; y += 11) for (let x = 5 + (y % 2) * 5; x < w; x += 11) disc(g, dark ? '#fffbe0' : '#f6e2a0', x, y, 2);
  g.globalCompositeOperation = 'source-over';
};

/** The red and white fins at the corner and the ends of the board. */
export const fins = (g: Ctx, w: number, h: number, dark: boolean): void => {
  for (let i = 0; i < 5; i++) fill(g, i % 2 ? (dark ? '#fff4e0' : '#f4f0e8') : dark ? '#ff2e1e' : '#c42a1e', (i * w) / 5, 0, w / 5 + 1, h);
};

/** The sign over the rail: black, the name in gold. */
export const sign = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, '#141416', 0, 0, w, h);
  g.strokeStyle = dark ? '#ffcf5a' : '#c8983a';
  g.lineWidth = 5;
  g.strokeRect(8, 8, w - 16, h - 16);
  type(g, 'GOLD', w / 2, h * 0.34, w * 0.74, h * 0.3, { font: HEAVY, color: dark ? '#ffd06a' : '#d8a848' });
  type(g, 'SPIKE', w / 2, h * 0.67, w * 0.74, h * 0.3, { font: HEAVY, color: dark ? '#fff2cc' : '#f0e0b0' });
};

/** The painted wall between the yard and the house, 24 by 3.4 metres: desert hills, a sun, the name. */
export const mural = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dark ? '#1c1450' : '#4a3aa0');
  sky.addColorStop(0.7, dark ? '#7a2a4a' : '#f08a5a');
  sky.addColorStop(1, dark ? '#4a2030' : '#f0c070');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  disc(g, dark ? '#d8a040' : '#ffd860', w * 0.24, h * 0.6, h * 0.26);
  for (const [c, y, a] of [['#7a3a6a', 0.62, 0.12], ['#4a2450', 0.76, 0.1], ['#2a1636', 0.88, 0.07]] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) g.lineTo(x, h * (y + Math.sin(x * 0.011 + y * 20) * a + Math.sin(x * 0.029) * a * 0.4));
    g.lineTo(w, h);
    g.fill();
  }
  type(g, 'GOLD SPIKE', w * 0.68, h * 0.4, w * 0.44, h * 0.42, { font: NARROW, color: dark ? '#ffe08a' : '#ffe9a8' });
};

/** CASINO, the old letters: white on rust, bulbs round them. */
export const oldSign = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#3a1a12' : '#7a3a26', 0, 0, w, h);
  type(g, 'CASINO', w / 2, h * 0.52, w * 0.82, h * 0.66, { font: SERIF, color: dark ? '#fff6dc' : '#f4f0e4' });
  for (let x = 8; x < w; x += 14) for (const y of [7, h - 7]) disc(g, dark ? '#ffe8a0' : '#e0d0a0', x, y, 3);
};

const PAINT = ['#d8342a', '#f0c02c', '#2a62b8', '#e8782a'];

/** The shuffleboard court: a lane with a painted triangle at both ends, 2.6 by 13.6 metres. */
export const court = (g: Ctx, w: number, h: number): void => {
  fill(g, '#e8e2d0', 0, 0, w, h);
  fill(g, '#c23a2a', 0, 0, 8, h);
  fill(g, '#c23a2a', w - 8, 0, 8, h);
  const end = (flip: boolean): void => {
    g.save();
    if (flip) {
      g.translate(w, h);
      g.rotate(Math.PI);
    }
    const [tall, x0] = [h * 0.36, w / 2];
    for (const [i, [a, c]] of [[0, 0.33], [0.33, 0.62], [0.62, 0.86]].entries()) for (const s of [-1, 1]) {
      g.fillStyle = PAINT[(i * 2 + (s > 0 ? 1 : 0)) % 4];
      g.beginPath();
      const half = (t: number): number => t * w * 0.52;
      g.moveTo(x0, h * 0.06 + a * tall);
      g.lineTo(x0 + s * half(a), h * 0.06 + a * tall);
      g.lineTo(x0 + s * half(c), h * 0.06 + c * tall);
      g.lineTo(x0, h * 0.06 + c * tall);
      g.fill();
    }
    fill(g, '#2a62b8', w * 0.05, h * 0.06 + tall * 0.88, w * 0.9, tall * 0.12);
    for (const [t, x, y] of [['10', 0.5, 0.2], ['8', 0.36, 0.48], ['8', 0.64, 0.48], ['7', 0.3, 0.74], ['7', 0.7, 0.74], ['10 OFF', 0.5, 0.94]] as const) type(g, t, w * x, h * 0.06 + tall * y, w * 0.4, t.length > 2 ? 16 : 24, { font: HEAVY, color: '#ffffff' });
    g.restore();
  };
  end(false);
  end(true);
};

/** A board for the big chessmen; four squares; rows of dots. */
export const chess = (g: Ctx, w: number, h: number): void => {
  for (let i = 0; i < 64; i++) fill(g, (i + (i >> 3)) % 2 ? '#2a2a2e' : '#ece8de', ((i % 8) * w) / 8, ((i >> 3) * h) / 8, w / 8 + 1, h / 8 + 1);
};
export const squares = (g: Ctx, w: number, h: number): void => {
  for (let i = 0; i < 4; i++) {
    const [x, y] = [((i % 2) * w) / 2, ((i >> 1) * h) / 2];
    fill(g, ['#d8342a', '#2f9a8a', '#f0c02c', '#2a62b8'][i], x, y, w / 2, h / 2);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w / 2, y);
    g.lineTo(x, y + h / 2);
    g.fill();
  }
};
export const dots = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) disc(g, ['#2f9a4a', '#f0c02c', '#2a62b8', '#d8342a'][j], ((i + 0.5) * w) / 6, ((j + 0.5) * h) / 4, w * 0.062);
};
