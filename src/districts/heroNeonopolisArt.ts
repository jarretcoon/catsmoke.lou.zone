// The painted things of Neonopolis (heroNeonopolis.district.ts): old neon signs on their tin, shopfronts, posters, tiles. Every picture is painted by day and by night.
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, disc, fill, stack, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

export const PURPLE = '#6a4a9c';
export const TEAL = '#2b8b92';
const ROUND = "italic 900 100px 'Arial Black', Arial, sans-serif";

/** Glass tubes along a line: pale and dead by day, a hot core in its own light by night. */
function tube(g: Ctx, dark: boolean, color: string, width: number, draw: (g: Ctx) => void): void {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  draw(g);
  if (dark) {
    g.strokeStyle = color;
    g.shadowColor = color;
    g.shadowBlur = width * 4;
    g.lineWidth = width * 1.5;
    g.stroke();
    g.stroke();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = width * 0.5;
    g.stroke();
  } else {
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = width;
    g.stroke();
    g.strokeStyle = color;
    g.globalAlpha = 0.65;
    g.lineWidth = width * 0.55;
    g.stroke();
  }
  g.restore();
}
const round = (g: Ctx, x: number, y: number, w: number, h: number, r: number): void => {
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};
/** A tin back in one colour (nothing round it), darker by night, with a tube round its edge. */
function tin(g: Ctx, w: number, h: number, dark: boolean, day: string, night: string, line: string, r = 10, m = 3): void {
  g.clearRect(0, 0, w, h);
  g.beginPath();
  round(g, m, m, w - m * 2, h - m * 2, r);
  g.fillStyle = dark ? night : day;
  g.fill();
  tube(g, dark, line, 2.4, (q) => round(q, m + 7, m + 7, w - m * 2 - 14, h - m * 2 - 14, Math.max(2, r - 5)));
}
const lit = (dark: boolean, night: string, day: string): string => (dark ? night : day);

// ---- the old signs on the tower

/** THE STRAND of a picture house: a crown of feathers over yellow bars, red letters down it. */
export const strand: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const top = h * 0.17;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.ellipse(w / 2 + i * w * 0.1, top * 0.62, w * 0.1, top * (0.6 - Math.abs(i) * 0.07), i * 0.22, 0, 7);
    g.fillStyle = lit(dark, i % 2 ? '#ffb52e' : '#ff7a1e', i % 2 ? '#e0a53a' : '#c8782a');
    g.fill();
  }
  fill(g, lit(dark, '#7a3c08', '#b98a2c'), w * 0.2, top, w * 0.6, h - top - 3);
  for (let y = top + 4, i = 0; y < h - 8; y += h * 0.05, i++) fill(g, lit(dark, i % 2 ? '#ffcc4a' : '#ffa028', i % 2 ? '#e6bc55' : '#cf9a36'), w * (i % 3 ? 0.1 : 0.03), y, w * (i % 3 ? 0.8 : 0.94), h * 0.022);
  stack(g, 'STRAND', w / 2, top + h * 0.02, h * 0.985, w * 0.52, { font: SLAB, color: lit(dark, '#ff3a20', '#9c2a1c'), edge: lit(dark, '#fff0c0', '#f3dfa4'), edgeW: 0.14 });
};
/** A bowling alley's pin and ball. */
export const bowl: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  disc(g, lit(dark, '#d0182a', '#7c2128'), w * 0.68, h * 0.62, h * 0.24);
  tube(g, dark, '#ff4a3a', 2.4, (q) => q.arc(w * 0.68, h * 0.62, h * 0.215, 0, 7));
  type(g, 'OPEN', w * 0.7, h * 0.56, w * 0.34, h * 0.1, { font: NARROW, color: lit(dark, '#fff3d0', '#e9cfc4') });
  type(g, 'LANES', w * 0.7, h * 0.68, w * 0.36, h * 0.1, { font: NARROW, color: lit(dark, '#fff3d0', '#e9cfc4') });
  g.beginPath();
  const [x, k] = [w * 0.25, h / 100];
  g.moveTo(x, 4 * k);
  g.bezierCurveTo(x + 15 * k, 4 * k, x + 13 * k, 20 * k, x + 9 * k, 32 * k);
  g.bezierCurveTo(x + 6 * k, 44 * k, x + 22 * k, 52 * k, x + 20 * k, 72 * k);
  g.bezierCurveTo(x + 19 * k, 84 * k, x + 13 * k, 95 * k, x + 11 * k, 97 * k);
  g.lineTo(x - 11 * k, 97 * k);
  g.bezierCurveTo(x - 13 * k, 95 * k, x - 19 * k, 84 * k, x - 20 * k, 72 * k);
  g.bezierCurveTo(x - 22 * k, 52 * k, x - 6 * k, 44 * k, x - 9 * k, 32 * k);
  g.bezierCurveTo(x - 13 * k, 20 * k, x - 15 * k, 4 * k, x, 4 * k);
  g.fillStyle = lit(dark, '#fff4d8', '#efe6cf');
  g.fill();
  g.strokeStyle = lit(dark, '#ffd070', '#b7a47c');
  g.lineWidth = 2;
  g.stroke();
  for (const y of [27, 32]) fill(g, lit(dark, '#ff3a4a', '#b23a3a'), x - 9 * k, y * k, 18 * k, 2.4 * k);
  stack(g, 'BOWL', x, 42 * k, 94 * k, 17 * k, { font: SLAB, color: lit(dark, '#e02a3a', '#8b5a2c') });
};
/** A motel with a horse running over its arrow. */
export const motel: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.beginPath();
  for (const [i, [x, y]] of [[0.04, 0.46], [0.86, 0.36], [0.97, 0.56], [0.84, 0.72], [0.84, 0.95], [0.12, 0.97], [0.12, 0.72], [0.02, 0.66]].entries()) i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h);
  g.closePath();
  g.fillStyle = lit(dark, '#20303a', '#38484e');
  g.fill();
  type(g, 'Palomino', w * 0.48, h * 0.56, w * 0.74, h * 0.2, { font: SERIF, color: lit(dark, '#bfe8ff', '#e9e4d6'), turn: -0.09 });
  fill(g, lit(dark, '#ffb24a', '#d8c08a'), w * 0.16, h * 0.74, w * 0.64, h * 0.19);
  type(g, 'MOTEL', w * 0.48, h * 0.835, w * 0.58, h * 0.17, { font: SLAB, color: lit(dark, '#5a1a08', '#5b3a22') });
  // the horse
  g.save();
  g.translate(w * 0.5, h * 0.22);
  const k = h / 100;
  g.fillStyle = lit(dark, '#ffcf6a', '#e2c48c');
  g.beginPath();
  g.ellipse(0, 0, 19 * k, 8 * k, -0.12, 0, 7);
  g.fill();
  for (const [a, b, c, d, t] of [[14, -3, 27, -15, 7], [27, -15, 36, -10, 5], [-14, 3, -31, 12, 4], [-10, 4, -20, 19, 3.6], [11, 4, 27, 10, 4], [9, 5, 20, 17, 3.4]]) {
    g.beginPath();
    g.moveTo(a * k, b * k);
    g.lineTo(c * k, d * k);
    g.lineWidth = t * k;
    g.lineCap = 'round';
    g.strokeStyle = g.fillStyle;
    g.stroke();
  }
  tube(g, dark, '#ffffff', 2, (q) => {
    q.moveTo(26 * k, -19 * k);
    q.quadraticCurveTo(12 * k, -17 * k, 6 * k, -6 * k);
    q.moveTo(-18 * k, -4 * k);
    q.quadraticCurveTo(-32 * k, -14 * k, -40 * k, -2 * k);
  });
  g.restore();
};
/** A cook who is a cat, with the day's pie. */
export const chef: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const white = lit(dark, '#ffffff', '#eee8da');
  const ink = lit(dark, '#ff4a6a', '#a8364a');
  for (const [x, y, r] of [[0.36, 0.13, 0.15], [0.5, 0.09, 0.16], [0.64, 0.13, 0.15]]) disc(g, white, w * x, h * y, w * r);
  fill(g, white, w * 0.31, h * 0.13, w * 0.38, h * 0.12);
  g.fillStyle = lit(dark, '#ffb45a', '#c9935c');
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(w * (0.5 + s * 0.24), h * 0.36);
    g.lineTo(w * (0.5 + s * 0.27), h * 0.2);
    g.lineTo(w * (0.5 + s * 0.08), h * 0.27);
    g.fill();
  }
  g.beginPath();
  g.ellipse(w / 2, h * 0.36, w * 0.23, h * 0.115, 0, 0, 7);
  g.fill();
  for (const s of [-1, 1]) disc(g, '#1c1410', w * (0.5 + s * 0.09), h * 0.345, w * 0.028);
  tube(g, dark, '#ff6a5a', 1.8, (q) => {
    q.moveTo(w * 0.42, h * 0.4);
    q.quadraticCurveTo(w * 0.5, h * 0.44, w * 0.58, h * 0.4);
  });
  g.fillStyle = white;
  g.beginPath();
  g.ellipse(w / 2, h * 0.68, w * 0.3, h * 0.22, 0, 0, 7);
  g.fill();
  for (const y of [0.56, 0.65, 0.74]) disc(g, ink, w * 0.5, h * y, w * 0.022);
  fill(g, white, w * 0.36, h * 0.85, w * 0.1, h * 0.13);
  fill(g, white, w * 0.54, h * 0.85, w * 0.1, h * 0.13);
  g.beginPath();
  g.ellipse(w * 0.72, h * 0.62, w * 0.24, h * 0.06, -0.1, 0, 7);
  g.fillStyle = lit(dark, '#ff9a2a', '#c0803a');
  g.fill();
  tube(g, dark, '#ffd24a', 2, (q) => q.ellipse(w * 0.72, h * 0.6, w * 0.2, h * 0.045, -0.1, 0, 7));
};
export const shoes: Paint = (g, w, h, dark) => {
  tin(g, w, h, dark, '#e8d86a', '#a08418', '#ffe25a', 12);
  type(g, 'Tom Cat', w * 0.5, h * 0.25, w * 0.7, h * 0.2, { font: SCRIPT, color: lit(dark, '#fff', '#a23a2a') });
  type(g, 'JUVENILE', w * 0.5, h * 0.5, w * 0.8, h * 0.2, { font: HEAVY, color: lit(dark, '#7a0f12', '#2f6a3a') });
  type(g, 'SHOES', w * 0.5, h * 0.74, w * 0.7, h * 0.26, { font: HEAVY, color: lit(dark, '#7a0f12', '#2f6a3a') });
};
export const supper: Paint = (g, w, h, dark) => {
  tin(g, w, h, dark, '#4a5a72', '#152238', '#5ad0ff', 26);
  type(g, 'Perry’s', w * 0.5, h * 0.38, w * 0.78, h * 0.5, { font: SCRIPT, color: lit(dark, '#bfeaff', '#e9eef2') });
  type(g, 'SUPPER CLUB', w * 0.5, h * 0.73, w * 0.66, h * 0.2, { font: SANS, color: lit(dark, '#ff8adf', '#d8b6cf') });
};
export const dance: Paint = (g, w, h, dark) => {
  tin(g, w, h, dark, '#3d3f86', '#12143c', '#7a86ff', 8);
  type(g, 'DANCE', w * 0.5, h * 0.1, w * 0.78, h * 0.12, { font: HEAVY, color: lit(dark, '#ffe04a', '#e9d48a') });
  // the dancer: a figure in one line
  tube(g, dark, '#ff5ab4', 3, (q) => {
    q.moveTo(w * 0.52, h * 0.31);
    q.bezierCurveTo(w * 0.36, h * 0.42, w * 0.7, h * 0.5, w * 0.5, h * 0.62);
    q.lineTo(w * 0.28, h * 0.9);
    q.moveTo(w * 0.5, h * 0.62);
    q.lineTo(w * 0.78, h * 0.74);
    q.lineTo(w * 0.7, h * 0.9);
    q.moveTo(w * 0.52, h * 0.37);
    q.lineTo(w * 0.22, h * 0.24);
    q.moveTo(w * 0.52, h * 0.37);
    q.lineTo(w * 0.8, h * 0.29);
  });
  disc(g, lit(dark, '#ffd9a0', '#e8c9a0'), w * 0.54, h * 0.25, w * 0.08);
};
export const liquor: Paint = (g, w, h, dark) => {
  tin(g, w, h, dark, '#7c2f2a', '#3a0d10', '#ff5a3a', 8);
  type(g, 'S.R.', w * 0.5, h * 0.23, w * 0.4, h * 0.22, { font: SLAB, color: lit(dark, '#7affc0', '#cfe4d0') });
  type(g, 'LIQUOR', w * 0.5, h * 0.52, w * 0.82, h * 0.34, { font: SLAB, color: lit(dark, '#ff4a4a', '#f2dcc8') });
  type(g, 'STORE', w * 0.5, h * 0.8, w * 0.44, h * 0.18, { font: SANS, color: lit(dark, '#7affc0', '#cfe4d0') });
};
/** A garage's red car on its way over the wall. */
export const car: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const red = lit(dark, '#e0182a', '#a2302c');
  g.fillStyle = red;
  g.beginPath();
  round(g, w * 0.02, h * 0.42, w * 0.96, h * 0.34, h * 0.15);
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.26, h * 0.46);
  g.quadraticCurveTo(w * 0.34, h * 0.1, w * 0.5, h * 0.1);
  g.quadraticCurveTo(w * 0.68, h * 0.1, w * 0.78, h * 0.46);
  g.fill();
  for (const [a, c] of [[0.34, 0.5], [0.53, 0.69]]) fill(g, lit(dark, '#ffe9a8', '#b8c4c8'), w * a, h * 0.2, w * (c - a), h * 0.2);
  type(g, 'HUNT’S', w * 0.5, h * 0.59, w * 0.46, h * 0.24, { font: SLAB, color: lit(dark, '#fff4c8', '#efe2c8') });
  for (const x of [0.2, 0.8]) {
    disc(g, '#17181c', w * x, h * 0.78, h * 0.19);
    tube(g, dark, '#ffffff', 2.4, (q) => q.arc(w * x, h * 0.78, h * 0.11, 0, 7));
  }
  tube(g, dark, '#ffb52e', 2, (q) => {
    q.moveTo(w * 0.05, h * 0.68);
    q.lineTo(w * 0.95, h * 0.68);
  });
};
/** A cocktail with an olive, the oldest sign in town. */
export const cocktail: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  tin(g, w, h, dark, '#243a3c', '#07191c', '#3affd0', 14);
  tube(g, dark, '#5affea', 3, (q) => {
    q.moveTo(w * 0.18, h * 0.16);
    q.lineTo(w * 0.82, h * 0.16);
    q.lineTo(w * 0.5, h * 0.48);
    q.closePath();
    q.moveTo(w * 0.5, h * 0.48);
    q.lineTo(w * 0.5, h * 0.72);
    q.moveTo(w * 0.3, h * 0.73);
    q.lineTo(w * 0.7, h * 0.73);
  });
  disc(g, lit(dark, '#8aff4a', '#8fae5a'), w * 0.5, h * 0.27, w * 0.08);
  disc(g, '#ff3a3a', w * 0.53, h * 0.265, w * 0.03);
  type(g, 'LOUNGE', w * 0.5, h * 0.86, w * 0.72, h * 0.12, { font: SCRIPT, color: lit(dark, '#ff9adf', '#e6c4d8') });
};

// ---- the building's own signs

/** The blade over the Boulevard. */
export const blade: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#241344', PURPLE), 0, 0, w, h);
  stack(g, 'NEONOPOLIS', w / 2, h * 0.02, h * 0.86, w * 0.62, { font: SANS, color: lit(dark, '#e6b8ff', '#f4ecff') });
  type(g, '450', w / 2, h * 0.9, w * 0.7, h * 0.045, { font: SANS });
  type(g, 'FREMONT', w / 2, h * 0.95, w * 0.8, h * 0.035, { font: SANS });
  tube(g, dark, '#ff5ad8', 3, (q) => q.rect(w * 0.07, h * 0.012, w * 0.86, h * 0.976));
};
/** The arrow that shows the way down to the cars. */
export const parking: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = lit(dark, '#f4e6d0', '#efe6d6');
  g.beginPath();
  g.ellipse(w / 2, h * 0.06, w * 0.5, h * 0.05, 0, 0, 7);
  g.fill();
  type(g, 'NEONOPOLIS', w / 2, h * 0.06, w * 0.8, h * 0.04, { font: SANS, color: '#5a3a86' });
  g.beginPath();
  for (const [i, [x, y]] of [[0.2, 0.12], [0.8, 0.12], [0.8, 0.8], [0.99, 0.8], [0.5, 0.995], [0.01, 0.8], [0.2, 0.8]].entries()) i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h);
  g.closePath();
  g.fillStyle = lit(dark, '#0f5a66', '#2a93a4');
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = lit(dark, '#ffd23a', '#e4b83a');
  g.stroke();
  stack(g, 'PARKING', w / 2, h * 0.14, h * 0.8, w * 0.4, { font: SLAB, color: lit(dark, '#ff9ac0', '#f0a0a0') });
  type(g, 'P', w / 2, h * 0.88, w * 0.4, h * 0.1, { font: HEAVY, color: '#ff5a7a' });
};
/** Diamonds of tile in three greys and two roses, the walls of the old cinemas on top. */
export const diamonds: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#4a3c4e', '#d9c6b0'), 0, 0, w, h);
  const [nx, ny] = [4, 2];
  const [dx, dy] = [w / nx, h / ny];
  const day = ['#b9a5a0', '#c9b7ab', '#a8a0a6', '#d6a898', '#c0988e'];
  const night = ['#3a2f48', '#4c3a58', '#33304a', '#5e3a56', '#523048'];
  for (let j = -1; j <= ny * 2; j++) for (let i = -1; i <= nx; i++) {
    const [cx, cy] = [(i + (j % 2 ? 0.5 : 0)) * dx + dx / 2, (j * dy) / 2 + dy / 2];
    for (const [k, s] of [[0, 0.96], [2, 0.62], [3, 0.3]]) {
      g.beginPath();
      g.moveTo(cx, cy - (dy / 2) * s);
      g.lineTo(cx + (dx / 2) * s, cy);
      g.lineTo(cx, cy + (dy / 2) * s);
      g.lineTo(cx - (dx / 2) * s, cy);
      g.closePath();
      g.fillStyle = (dark ? night : day)[(i * 2 + j + k + 10) % 5];
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(40,30,40,0.18)';
  g.lineWidth = 1;
  for (let y = 0; y < h; y += h / 8) g.strokeRect(0, y, w, h / 8);
};
/** The galleries' windows: teal bars, rooms behind. */
export const window: (lamp: string) => Paint = (lamp) => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w * 0.3, h);
  for (const [t, c] of dark ? [[0, lamp], [1, '#3a2030']] as const : [[0, '#7f98a6'], [0.5, '#3e4d5a'], [1, '#252e38']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.fillStyle = dark ? 'rgba(20,10,22,0.75)' : 'rgba(12,16,20,0.6)';
  for (let i = 0; i < 4; i++) {
    const x = w * (0.14 + i * 0.24);
    disc(g, g.fillStyle as string, x, h * (0.6 + (i % 2) * 0.03), w * 0.028);
    g.fillRect(x - w * 0.045, h * (0.65 + (i % 2) * 0.03), w * 0.09, h * 0.35);
  }
  const bar = lit(dark, '#174a50', TEAL);
  for (let i = 0; i <= 4; i++) fill(g, bar, Math.min(w - 5, (w * i) / 4 - (i ? 2.5 : 0)), 0, 5, h);
  for (const y of [0, 0.3, 0.965]) fill(g, bar, 0, h * y, w, 5);
};

// ---- shops

/** A shopfront: a lit band with its name, glass, two doors in the middle, and what is behind the glass. */
export const front = (o: { name: string; sub?: string; font?: string; band: string; ink: string; glow: string; frame?: string; inside?: 'bar' | 'toys' | 'lanes' | 'counter' | 'dark' }): Paint => (g, w, h, dark) => {
  const top = h * 0.24;
  fill(g, dark ? shadeOf(o.band, 0.45) : o.band, 0, 0, w, top);
  type(g, o.name, w / 2, top * (o.sub ? 0.4 : 0.52), w * 0.8, top * (o.sub ? 0.56 : 0.72), { font: o.font ?? HEAVY, color: dark ? o.glow : o.ink });
  if (o.sub) type(g, o.sub, w / 2, top * 0.82, w * 0.7, top * 0.2, { font: SANS, color: dark ? '#ffffff' : o.ink });
  const deep = g.createLinearGradient(0, top, 0, h);
  for (const [t, c] of dark ? [[0, '#ffe2a8'], [0.55, '#d08a4a'], [1, '#4a2a22']] as const : [[0, '#93a3a8'], [0.5, '#4d5558'], [1, '#2a2d30']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, top, w, h - top);
  const m = h / 4.6;
  const tone = (i: number): string => (dark ? ['#ff5a5a', '#5ad0ff', '#ffd24a', '#7aff8a', '#ff8ae0', '#ffffff'] : ['#b8423c', '#3f7fa6', '#d2a53a', '#4f9a5a', '#b8649c', '#ddd6c8'])[i % 6];
  if (o.inside === 'toys') {
    for (let r = 0; r < 4; r++) {
      const y = top + (0.34 + r * 0.62) * m;
      fill(g, dark ? '#6e4a2c' : '#6b5a48', w * 0.03, y + 0.42 * m, w * 0.94, 0.07 * m);
      for (let x = w * 0.05, i = r * 2; x < w * 0.92; x += 0.42 * m, i++) i % 3 ? fill(g, tone(i * 5 + r), x, y + 0.14 * m, 0.34 * m, 0.27 * m) : disc(g, tone(i + r), x + 0.17 * m, y + 0.26 * m, 0.16 * m);
    }
  } else if (o.inside === 'lanes') {
    for (let i = 0; i < 4; i++) {
      const x = w * (0.125 + i * 0.25);
      for (const [k, r] of [0.62, 0.44, 0.27, 0.1].entries()) disc(g, k % 2 ? tone(5) : k ? '#c43030' : '#8a6238', x, top + 1.15 * m, r * m);
      fill(g, '#4a3222', x - 0.03 * m, top + 1.8 * m, 0.06 * m, h);
    }
  } else if (o.inside === 'counter' || o.inside === 'bar') {
    fill(g, dark ? '#7a4a2a' : '#4c3a2e', w * 0.06, h - 1.2 * m, w * 0.88, 1.2 * m);
    for (let i = 0; i < 14; i++) fill(g, tone(i * 3 + 1), w * (0.1 + i * 0.058), top + 0.5 * m, 0.11 * m, 0.42 * m);
    fill(g, dark ? '#ffdf9a' : '#7a6a58', w * 0.08, top + 0.95 * m, w * 0.84, 0.06 * m);
    g.fillStyle = 'rgba(24,14,14,0.85)';
    for (let i = 0; i < 5; i++) {
      const x = w * (0.15 + i * 0.17);
      disc(g, 'rgba(24,14,14,0.85)', x, h - 1.72 * m, 0.13 * m);
      g.fillRect(x - 0.2 * m, h - 1.58 * m, 0.4 * m, 0.7 * m);
    }
  }
  const bar = o.frame ?? '#22262c';
  const n = 6;
  for (let i = 0; i <= n; i++) fill(g, bar, Math.min(w - 4, (w * i) / n - (i ? 2 : 0)), top, 4, h - top);
  fill(g, bar, 0, top, w, 5);
  fill(g, bar, 0, top + 0.95 * m, w, 4);
  fill(g, bar, 0, h - 0.22 * m, w, 0.22 * m);
  for (const s of [-1, 1]) fill(g, '#d8dce0', w / 2 + s * 0.09 * m - 1.5, h - 1.5 * m, 3, 0.8 * m);
};
function shadeOf(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k)).join(',')})`;
}
/** A cat on a stage: ears, a microphone, one long note. */
export const singer: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  disc(g, lit(dark, '#4a1470', '#5b2f78'), w * 0.5, h * 0.5, w * 0.48);
  tube(g, dark, '#ff5ad8', 3.4, (q) => q.arc(w * 0.5, h * 0.5, w * 0.44, 0, 7));
  g.fillStyle = '#120a16';
  g.beginPath();
  g.ellipse(w * 0.44, h * 0.46, w * 0.18, h * 0.15, 0, 0, 7);
  g.fill();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(w * (0.44 + s * 0.17), h * 0.42);
    g.lineTo(w * (0.44 + s * 0.16), h * 0.2);
    g.lineTo(w * (0.44 + s * 0.04), h * 0.33);
    g.fill();
  }
  g.beginPath();
  g.ellipse(w * 0.44, h * 0.76, w * 0.15, h * 0.18, 0, 0, 7);
  g.fill();
  tube(g, dark, '#ffe24a', 2.6, (q) => {
    for (const s of [-1, 1]) {
      q.moveTo(w * (0.44 + s * 0.12), h * 0.44);
      q.quadraticCurveTo(w * (0.44 + s * 0.075), h * 0.39, w * (0.44 + s * 0.03), h * 0.44);
    }
  });
  g.beginPath();
  g.ellipse(w * 0.45, h * 0.53, w * 0.05, h * 0.045, 0, 0, 7);
  g.fillStyle = '#ff5a7a';
  g.fill();
  tube(g, dark, '#d8f0ff', 4, (q) => {
    q.moveTo(w * 0.56, h * 0.6);
    q.lineTo(w * 0.7, h * 0.82);
  });
  disc(g, lit(dark, '#ffffff', '#d2d6da'), w * 0.54, h * 0.57, w * 0.05);
  tube(g, dark, '#5affea', 3, (q) => {
    q.moveTo(w * 0.7, h * 0.46);
    q.lineTo(w * 0.7, h * 0.24);
    q.lineTo(w * 0.82, h * 0.2);
    q.lineTo(w * 0.82, h * 0.42);
  });
  for (const [x, y] of [[0.67, 0.47], [0.79, 0.43]]) disc(g, lit(dark, '#5affea', '#a8d8d4'), w * x, h * y, w * 0.035);
};
/** The eatery's curved band and the awnings under it. */
export const eatery: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#2c1a4c', PURPLE), 0, 0, w, h);
  type(g, 'INTERNATIONAL EATERY', w / 2, h / 2, w * 0.94, h * 0.66, { font: SANS, color: '#ffffff' });
};
export const awning = (word: string, color: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? shadeOf(color, 0.62) : color, 0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 6; i += 2) g.fillRect((w * i) / 6, 0, w / 6, h);
  type(g, word, w / 2, h * 0.74, w * 0.86, h * 0.34, { font: SANS });
};
/** The diner behind the yellow bands: booths, lamps, people. */
export const diner: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#fff0c0'], [0.5, '#f2b04a'], [1, '#7a3a18']] as const : [[0, '#6a6048'], [0.5, '#3a3228'], [1, '#221c18']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const x = w * (0.07 + i * 0.143);
    fill(g, '#1c1612', x - 1, 0, 2, h * 0.2);
    disc(g, lit(dark, '#fffbe6', '#d8c47c'), x, h * 0.24, h * 0.05);
    fill(g, lit(dark, '#c42a20', '#7c2a24'), x - w * 0.045, h * 0.56, w * 0.02, h * 0.44);
    fill(g, lit(dark, '#c42a20', '#7c2a24'), x + w * 0.03, h * 0.56, w * 0.02, h * 0.44);
    fill(g, '#d8c8a8', x - w * 0.02, h * 0.72, w * 0.045, h * 0.03);
    for (const s of i % 3 ? [-1, 1] : [1]) {
      disc(g, ['#8a5a3c', '#c8946a', '#5a3a28'][(i + s + 3) % 3], x + s * w * 0.026, h * 0.53, h * 0.045);
      fill(g, ['#3f7fa6', '#b8423c', '#4f9a5a', '#e4e0d4'][(i * 2 + s + 4) % 4], x + s * w * 0.026 - w * 0.012, h * 0.58, w * 0.024, h * 0.2);
    }
  }
  for (let i = 0; i <= 8; i++) fill(g, '#15110e', Math.min(w - 4, (w * i) / 8), 0, 4, h);
};
/** The grill's doors, shut for good in May 2026. */
export const grill: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#56504e', '#e9e6e0'), 0, 0, w, h);
  const m = w / 12;
  for (let i = 0; i < 2; i++) {
    const x = m * (0.4 + i * 9);
    fill(g, lit(dark, '#3a3c42', '#a9adb2'), x, h * 0.2, m * 2.3, h * 0.8);
    for (let y = h * 0.2; y < h; y += m * 0.14) fill(g, 'rgba(20,20,26,0.35)', x, y, m * 2.3, 2);
  }
  fill(g, lit(dark, '#2a1a1c', '#cfd6d8'), m * 3, h * 0.12, m * 6, h * 0.88);
  for (let i = 0; i <= 4; i++) fill(g, '#f2f0ea', m * 3 + m * 1.5 * i - 3, h * 0.12, 6, h * 0.88);
  fill(g, '#f2f0ea', m * 3, h * 0.12, m * 6, 6);
  fill(g, '#f2f0ea', m * 3, h * 0.42, m * 6, 6);
  for (const [i, lines] of [['WEIGH', 'YOURSELF', 'HERE'], ['CLOSED', 'GET WELL', 'SOON']].entries()) {
    fill(g, '#f4f1ea', m * (3.35 + i * 3), h * 0.47, m * 2.3, h * 0.42);
    for (const [j, t] of lines.entries()) type(g, t, m * (4.5 + i * 3), h * (0.55 + j * 0.13), m * 2, h * 0.12, { font: SLAB, color: '#b3182a' });
  }
  type(g, 'CASH ONLY', m * 6, h * 0.27, m * 3.4, h * 0.11, { font: SLAB, color: lit(dark, '#ff6a6a', '#b3182a') });
  fill(g, '#b3182a', 0, 0, w, h * 0.07);
};
/** Shutters and posters where a shop stands empty. */
export const shutter = (poster: string, color: string): Paint => (g, w, h, dark) => {
  fill(g, lit(dark, '#4a4550', '#c9b89c'), 0, 0, w, h);
  fill(g, lit(dark, '#34363c', '#9ea3a8'), w * 0.06, h * 0.16, w * 0.88, h * 0.84);
  for (let y = h * 0.16; y < h; y += h * 0.032) fill(g, 'rgba(20,20,26,0.3)', w * 0.06, y, w * 0.88, 2);
  fill(g, dark ? shadeOf(color, 0.7) : color, w * 0.3, h * 0.3, w * 0.4, h * 0.5);
  for (const [i, t] of poster.split('|').entries()) type(g, t, w / 2, h * (0.4 + i * 0.13), w * 0.34, h * 0.11, { font: HEAVY });
};
/** A garage door on 4th Street, down: the cars go in (or come out) when there is room, which there never is. */
export const garage = (over: string, sign: string): Paint => (g, w, h, dark) => {
  fill(g, lit(dark, '#241344', PURPLE), 0, 0, w, h * 0.22);
  type(g, over, w / 2, h * 0.115, w * 0.88, h * 0.14, { font: SANS });
  fill(g, lit(dark, '#5a5046', '#a9aba8'), 0, h * 0.22, w, h * 0.78);
  for (let i = 0; i < 13; i++) {
    fill(g, 'rgba(0,0,0,0.28)', w * 0.04, h * (0.25 + i * 0.056), w * 0.92, h * 0.012);
    fill(g, 'rgba(255,255,255,0.16)', w * 0.04, h * (0.262 + i * 0.056), w * 0.92, h * 0.008);
  }
  for (const x of [0, 0.96]) for (let i = 0; i < 8; i++) fill(g, i % 2 ? '#1c1c1e' : '#e2b72c', w * x, h * (0.6 + i * 0.05), w * 0.04, h * 0.05);
  fill(g, lit(dark, '#2a0608', '#1a1214'), w * 0.2, h * 0.42, w * 0.6, h * 0.24);
  type(g, sign, w / 2, h * 0.545, w * 0.52, h * 0.17, { font: HEAVY, color: lit(dark, '#ff4a3a', '#d8483c') });
};
/** The tower's glass between its ribs. */
export const glass: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w, h);
  for (const [t, c] of dark ? [[0, '#241c4a'], [0.5, '#3c2a5a'], [1, '#6a3a4a']] as const : [[0, '#9db4c0'], [0.4, '#4a5d68'], [1, '#26323a']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  const bar = lit(dark, '#143a40', '#2f7f84');
  for (let i = 0; i <= 3; i++) fill(g, bar, Math.min(w - 4, (w * i) / 3 - (i ? 2 : 0)), 0, 4, h);
  for (let i = 0; i <= 5; i++) fill(g, bar, 0, Math.min(h - 4, (h * i) / 5 - (i ? 2 : 0)), w, 4);
};
/** The board over the way in. */
export const board: Paint = (g, w, h, dark) => {
  const back = g.createLinearGradient(0, 0, w, 0);
  for (const [t, c] of [[0, '#1a1040'], [0.5, '#5a1a6a'], [1, '#a02a5a']] as const) back.addColorStop(t, c);
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  type(g, 'EAT • DRINK • SHOP • PLAY', w / 2, h * 0.36, w * 0.88, h * 0.42, { font: HEAVY, color: '#fff2b0' });
  type(g, 'CAT’S MEOW KARAOKE  •  TOY SHACK  •  AXEHOLE  •  THE NERD', w / 2, h * 0.76, w * 0.92, h * 0.18, { font: SANS, color: '#8af0ff' });
  if (dark) return;
  fill(g, 'rgba(255,255,255,0.08)', 0, 0, w, h);
};
export const truss: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#2a1440', '#241a2c'), 0, 0, w, h);
  type(g, 'NEONOPOLIS LIVE', w / 2, h * 0.52, w * 0.9, h * 0.7, { font: ROUND, color: lit(dark, '#ff7ae0', '#e4c2e0') });
};
