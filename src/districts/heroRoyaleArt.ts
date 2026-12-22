// The Casino Royale row's painted signs (heroRoyale.district.ts cuts them from one sheet). All drawn here; no picture files.
import { HEAVY, SANS, SCRIPT, SERIF, disc, fill, stack, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

const poly = (g: Ctx, pts: readonly (readonly [number, number])[], color: string | CanvasGradient): void => {
  g.fillStyle = color;
  g.beginPath();
  for (const [i, [x, y]] of pts.entries()) i ? g.lineTo(x, y) : g.moveTo(x, y);
  g.closePath();
  g.fill();
};
const bulbs = (g: Ctx, x0: number, y0: number, x1: number, y1: number, step: number, r: number, color = '#fff6cf'): void => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  for (let i = 0; i <= n; i++) disc(g, color, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r);
};

/** The tall sign on the blue tower: CASINO and ROYALE side by side, each letter under the last, sky blue going to violet, pink wings. */
export const tower: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  // the wings first
  poly(g, [[w * 0.02, h * 0.31], [w * 0.17, h * 0.3], [w * 0.24, h * 0.98], [w * 0.14, h * 0.98]], '#ffffff');
  poly(g, [[w * 0.98, h * 0.31], [w * 0.83, h * 0.3], [w * 0.76, h * 0.98], [w * 0.86, h * 0.98]], '#ffffff');
  poly(g, [[w * 0.045, h * 0.325], [w * 0.15, h * 0.315], [w * 0.2, h * 0.72], [w * 0.115, h * 0.74]], '#e86aa8');
  poly(g, [[w * 0.955, h * 0.325], [w * 0.85, h * 0.315], [w * 0.8, h * 0.72], [w * 0.885, h * 0.74]], '#e86aa8');
  poly(g, [[w * 0.12, h * 0.76], [w * 0.21, h * 0.75], [w * 0.235, h * 0.96], [w * 0.155, h * 0.97]], '#35b8ea');
  poly(g, [[w * 0.88, h * 0.76], [w * 0.79, h * 0.75], [w * 0.765, h * 0.96], [w * 0.845, h * 0.97]], '#35b8ea');
  poly(g, [[0, h * 0.015], [w, h * 0.015], [w * 0.79, h], [w * 0.21, h]], '#ffffff');
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2fc0ee');
  sky.addColorStop(0.35, '#2a93dc');
  sky.addColorStop(0.62, '#4a3cb0');
  sky.addColorStop(1, '#5a1f92');
  poly(g, [[w * 0.03, h * 0.026], [w * 0.97, h * 0.026], [w * 0.77, h * 0.99], [w * 0.23, h * 0.99]], sky);
  poly(g, [[w * 0.42, 0], [w * 0.58, 0], [w * 0.5, h * 0.075]], '#4b1a72');
  fill(g, 'rgba(20,10,60,0.7)', w * 0.496, h * 0.07, w * 0.012, h * 0.92);
  for (const [word, cx, y0, y1] of [['CASINO', 0.3, 0.06, 0.95], ['ROYALE', 0.68, 0.1, 0.985]] as const) {
    const step = (y1 - y0) / word.length;
    for (let i = 0; i < word.length; i++) {
      const lean = (cx < 0.5 ? 1 : -1) * i * 0.022;
      type(g, word[i], w * (cx + lean), h * (y0 + step * (i + 0.5)), w * 0.3, h * step * 0.96, { font: SERIF, color: '#fffdf2', edge: '#3a1a66', edgeW: 0.14 });
    }
  }
};

/** CASINO ROYALE over the corner entrance, under a crown of pink scallops. */
export const crown: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const petal = (cx: number, cy: number, r: number, a: number, c: string) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(a);
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(0, -r * 0.62, r * 0.27, r * 0.62, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  for (let i = -3; i <= 3; i++) petal(w / 2, h * 0.33, h * (0.33 - Math.abs(i) * 0.03), i * 0.42, i % 2 ? '#f6a6c4' : '#ea5a92');
  disc(g, '#ffd76a', w / 2, h * 0.27, h * 0.045);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) disc(g, i % 2 ? '#f6a6c4' : '#d8447e', w / 2 + s * w * (0.2 + i * 0.09), h * (0.3 + i * 0.035), h * (0.085 - i * 0.008));
    disc(g, '#ea5a92', w / 2 + s * w * 0.46, h * 0.46, h * 0.09);
    disc(g, '#ffd9e6', w / 2 + s * w * 0.46, h * 0.46, h * 0.045);
  }
  g.fillStyle = '#14606e';
  g.beginPath();
  g.roundRect(w * 0.07, h * 0.3, w * 0.86, h * 0.69, h * 0.07);
  g.fill();
  g.fillStyle = '#0d3f4c';
  g.beginPath();
  g.roundRect(w * 0.09, h * 0.33, w * 0.82, h * 0.63, h * 0.05);
  g.fill();
  type(g, 'CASINO', w / 2, h * 0.48, w * 0.72, h * 0.3, { font: SERIF, color: '#fffbe6', edge: '#c8447e', edgeW: 0.12 });
  type(g, 'ROYALE', w / 2, h * 0.79, w * 0.8, h * 0.36, { font: SERIF, color: '#fffbe6', edge: '#c8447e', edgeW: 0.12 });
};

/** The screen under it. The row's own offer, no more than the place is known for. */
export const offer: Paint = (g, w, h) => {
  const back = g.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, '#0f7a2c');
  back.addColorStop(0.5, '#45c840');
  back.addColorStop(1, '#0c5f24');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  type(g, 'LOW LIMITS', w / 2, h * 0.17, w * 0.86, h * 0.2, { font: HEAVY, color: '#fff36a', edge: '#0a3a14' });
  type(g, 'Craps • Blackjack • Slots', w / 2, h * 0.37, w * 0.86, h * 0.13, { color: '#ffffff' });
  // two dice
  for (const [cx, cy, turn, pips] of [[0.34, 0.68, -0.25, 6], [0.66, 0.7, 0.3, 5]] as const) {
    g.save();
    g.translate(w * cx, h * cy);
    g.rotate(turn);
    const s = h * 0.2;
    fill(g, '#c41224', -s, -s, s * 2, s * 2);
    const spots = pips === 6 ? [[-0.5, -0.55], [-0.5, 0], [-0.5, 0.55], [0.5, -0.55], [0.5, 0], [0.5, 0.55]] : [[-0.5, -0.5], [0.5, -0.5], [0, 0], [-0.5, 0.5], [0.5, 0.5]];
    for (const [x, y] of spots) disc(g, '#ffffff', x * s, y * s, s * 0.16);
    g.restore();
  }
};

/** The black screen under the tower's sign. */
export const night: Paint = (g, w, h) => {
  const back = g.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, '#0a1a4a');
  back.addColorStop(1, '#3a0f5a');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) fill(g, ['#1f7ab8', '#7a3fc0', '#2fa08a'][i % 3], (w * i) / 9, 0, w * 0.035, h);
  fill(g, 'rgba(6,8,30,0.78)', w * 0.06, h * 0.16, w * 0.88, h * 0.68);
  type(g, 'ROOMS ON THE STRIP', w / 2, h * 0.35, w * 0.78, h * 0.18, { font: SANS, color: '#8fe0ff' });
  type(g, 'OPEN 24 HOURS', w / 2, h * 0.62, w * 0.8, h * 0.24, { font: HEAVY, color: '#ffe066' });
};

export const bestWestern: Paint = (g, w, h) => {
  fill(g, '#a8142c', 0, 0, w, h);
  disc(g, '#ffffff', h * 0.55, h * 0.5, h * 0.36);
  disc(g, '#a8142c', h * 0.55, h * 0.5, h * 0.31);
  type(g, 'BW', h * 0.55, h * 0.5, h * 0.44, h * 0.34, { font: SANS });
  type(g, 'Best Western Plus', w * 0.58, h * 0.5, w * 0.68, h * 0.5, { font: SANS });
};
export const bestWesternTall: Paint = (g, w, h) => {
  fill(g, '#dfe5ea', 0, 0, w, h);
  fill(g, '#1d3f63', w * 0.02, h * 0.05, w * 0.96, h * 0.9);
  type(g, 'Best Western', w / 2, h * 0.32, w * 0.86, h * 0.4, { font: SERIF });
  type(g, 'Plus', w / 2, h * 0.72, w * 0.34, h * 0.36, { font: SERIF });
};

/** Denny's: the yellow lozenge with its red word. */
export const dennys: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const hex = (d: number): [number, number][] => [[w * (0.12 + d * 0.3), h * d], [w * (0.88 - d * 0.3), h * d], [w * (1 - d), h * 0.5], [w * (0.88 - d * 0.3), h * (1 - d)], [w * (0.12 + d * 0.3), h * (1 - d)], [w * d, h * 0.5]];
  poly(g, hex(0), '#c8781a');
  poly(g, hex(0.04), '#ffc81f');
  type(g, 'Denny’s', w / 2, h * 0.5, w * 0.72, h * 0.62, { font: "italic 900 100px 'Arial Black', Arial, sans-serif", color: '#c8141e', edge: '#ffe58a', edgeW: 0.06 });
};
export const dennysBand: Paint = (g, w, h) => {
  fill(g, '#c8141e', 0, 0, w, h);
  type(g, 'Denny’s', w * 0.26, h * 0.5, w * 0.36, h * 0.72, { font: "italic 900 100px 'Arial Black', Arial, sans-serif", color: '#ffd23a' });
  type(g, 'OPEN 24 HOURS  •  UPSTAIRS', w * 0.72, h * 0.5, w * 0.46, h * 0.4, { font: SANS });
};
export const walgreens: Paint = (g, w, h) => {
  fill(g, '#f4f2ee', 0, 0, w, h);
  type(g, 'Walgreens', w * 0.5, h * 0.52, w * 0.82, h * 0.72, { font: SCRIPT, color: '#e01a33' });
};
export const fatTuesday: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  type(g, 'FAT TUESDAY', w / 2, h * 0.42, w * 0.96, h * 0.66, { font: HEAVY, color: '#f04a8c', edge: '#3a0c58', edgeW: 0.22 });
  fill(g, '#c0143c', w * 0.05, h * 0.82, w * 0.9, h * 0.1);
};
export const outback: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  type(g, 'OUTBACK', w / 2, h * 0.32, w * 0.96, h * 0.52, { font: HEAVY, color: '#ff3a26', edge: '#3a0a08', edgeW: 0.14 });
  type(g, 'STEAKHOUSE', w / 2, h * 0.78, w * 0.8, h * 0.32, { font: SANS, color: '#ff5a3c', edge: '#3a0a08', edgeW: 0.14 });
};
export const outbackDown: Paint = (g, w, h) => {
  fill(g, '#8c1210', 0, 0, w, h);
  g.strokeStyle = '#ff6a50';
  g.lineWidth = w * 0.07;
  g.strokeRect(w * 0.08, w * 0.08, w * 0.84, h - w * 0.16);
  stack(g, 'OUTBACK', w / 2, h * 0.04, h * 0.96, w * 0.7, { font: HEAVY, color: '#ffe9d8' });
};
/** The little red shield on the green awning. */
export const outbackBadge: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#c8261c';
  g.beginPath();
  g.ellipse(w / 2, h * 0.5, w * 0.49, h * 0.48, 0, 0, Math.PI * 2);
  g.fill();
  type(g, 'OUTBACK', w / 2, h * 0.46, w * 0.84, h * 0.4, { font: HEAVY });
};

export const mcdonalds: Paint = (g, w, h) => {
  fill(g, '#ffd24a', 0, 0, w, h);
  fill(g, '#b3141f', w * 0.012, h * 0.06, w * 0.976, h * 0.88);
  arches(g, w * 0.13, h * 0.5, h * 0.58);
  type(g, 'McDonald’s', w * 0.6, h * 0.52, w * 0.66, h * 0.62, { font: SANS });
};
export const mcdonaldsEnd: Paint = (g, w, h) => {
  fill(g, '#ffd24a', 0, 0, w, h);
  fill(g, '#b3141f', w * 0.06, h * 0.06, w * 0.88, h * 0.88);
  arches(g, w * 0.5, h * 0.5, Math.min(h, w) * 0.6);
};
function arches(g: Ctx, cx: number, cy: number, s: number): void {
  g.strokeStyle = '#ffc72c';
  g.lineWidth = s * 0.17;
  g.lineCap = 'butt';
  for (const d of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + d * s * 0.27, cy + s * 0.48, s * 0.25, s * 0.95, 0, Math.PI, 0);
    g.stroke();
  }
}
export const chipotle: Paint = (g, w, h) => {
  fill(g, '#451400', 0, 0, w, h);
  type(g, 'CHIPOTLE', w * 0.5, h * 0.5, w * 0.8, h * 0.6, { font: SANS });
};
export const oneArch: Paint = (g, w, h) => {
  fill(g, '#c8901a', 0, 0, w, h);
  type(g, '3475', w / 2, h / 2, w * 0.86, h * 0.7, { font: SANS, color: '#3a2a08' });
};
/** The red band over the casino's doors with its row of lamps. */
export const casinoDoor: Paint = (g, w, h) => {
  fill(g, '#5a0f2c', 0, 0, w, h);
  type(g, 'CASINO ENTRANCE', w / 2, h * 0.5, w * 0.8, h * 0.52, { font: SERIF, color: '#ffe6a0' });
  bulbs(g, h * 0.15, h * 0.14, w - h * 0.15, h * 0.14, h * 0.3, h * 0.06);
  bulbs(g, h * 0.15, h * 0.86, w - h * 0.15, h * 0.86, h * 0.3, h * 0.06);
};
/** Brown paper on the inside of a shut shop's glass. */
export const papered: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a3026' : '#b89f7c', 0, 0, w, h);
  for (let x = 0, i = 0; x < w; x += h * 0.3, i++) {
    fill(g, i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)', x, 0, h * 0.3, h);
    fill(g, 'rgba(60,40,20,0.35)', x, 0, 2, h);
  }
  for (let x = 0; x <= w; x += w / 3) fill(g, dark ? '#1c1814' : '#5a5650', Math.min(w - 5, x), 0, 5, h);
  fill(g, dark ? '#1c1814' : '#5a5650', 0, 0, w, 5);
  fill(g, dark ? '#1c1814' : '#5a5650', 0, h - 8, w, 8);
};

/** A pair of sash windows in one white frame, curtains drawn back; by night some rooms are lit. */
export const sash = (lamp: boolean, tint = '#8fb0c4'): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#4c5266' : '#f7f4ee', 0, 0, w, h);
  const b = w * 0.07;
  for (const x0 of [b, w / 2 + b * 0.5]) {
    const ww = w / 2 - b * 1.5;
    const room = g.createLinearGradient(0, 0, 0, h);
    room.addColorStop(0, dark ? (lamp ? '#ffdf9a' : '#1a2030') : tint);
    room.addColorStop(1, dark ? (lamp ? '#b87a38' : '#10141e') : '#3c4c58');
    g.fillStyle = room;
    g.fillRect(x0, b, ww, h - b * 2);
    fill(g, dark ? (lamp ? '#ffeec4' : '#262c3a') : 'rgba(250,248,240,0.75)', x0, b, ww * 0.2, h - b * 2);
    fill(g, dark ? (lamp ? '#ffeec4' : '#262c3a') : 'rgba(250,248,240,0.75)', x0 + ww * 0.8, b, ww * 0.2, h - b * 2);
    fill(g, dark ? '#4c5266' : '#f7f4ee', x0, h * 0.48, ww, b * 0.6);
  }
};
/** The white lattice round the top of the copper-domed house. */
export const lattice: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3c3428' : '#a99c88', 0, 0, w, h);
  g.strokeStyle = dark ? '#8c8068' : '#fbf8f0';
  g.lineWidth = Math.max(1.5, h * 0.028);
  for (let x = -h; x < w + h; x += h * 0.16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + h, h);
    g.moveTo(x + h, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  fill(g, dark ? '#8c8068' : '#fbf8f0', 0, 0, w, h * 0.07);
  fill(g, dark ? '#8c8068' : '#fbf8f0', 0, h * 0.93, w, h * 0.07);
  fill(g, dark ? '#8c8068' : '#fbf8f0', 0, h * 0.47, w, h * 0.06);
};
