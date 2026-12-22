// The Showcase block's signs, painted: every name on the block as it hangs there in 2026. Each is a painter for a patch of the district's sign sheet
// (placeKit.ts), so none of them knows where it hangs.
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, disc, fill, stack, type } from './placeKit.ts';
import type { Ctx, Paint, Type } from './placeKit.ts';

const washes = (g: Ctx, w: number, h: number, stops: readonly string[], slant = 1): void => {
  const l = g.createLinearGradient(0, 0, w * slant, h);
  stops.forEach((c, i) => l.addColorStop(i / Math.max(1, stops.length - 1), c));
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
};

/** A name on its own ground; `sub` is a small second line. */
export const plate = (text: string, ground: string | null, s: Type = {}, sub?: string, subType: Type = {}): Paint => (g, w, h) => {
  if (ground) fill(g, ground, 0, 0, w, h);
  type(g, text, w / 2, sub ? h * 0.4 : h / 2, w * 0.9, sub ? h * 0.6 : h * 0.74, s);
  if (sub) type(g, sub, w / 2, h * 0.82, w * 0.86, h * 0.24, { font: SANS, color: s.color, ...subType });
};

/** A tall sign with the letters one under the other. */
export const blade = (text: string, ground: string, s: Type = {}, frame = 'rgba(255,255,255,0.5)'): Paint => (g, w, h) => {
  fill(g, ground, 0, 0, w, h);
  g.strokeStyle = frame;
  g.lineWidth = Math.max(2, w * 0.05);
  g.strokeRect(w * 0.05, w * 0.05, w * 0.9, h - w * 0.1);
  stack(g, text, w / 2, w * 0.2, h - w * 0.2, w * 0.76, s);
};

const planks = (g: Ctx, w: number, h: number, down: boolean): void => {
  fill(g, '#7a3a1c', 0, 0, w, h);
  const n = Math.round((down ? w : h) / 14);
  for (let i = 0; i < n; i++) {
    g.fillStyle = ['#8a4522', '#6e3318', '#944d26', '#7c3b1b'][(i * 7) % 4];
    if (down) g.fillRect((i * w) / n, 0, w / n - 1.5, h);
    else g.fillRect(0, (i * h) / n, w, h / n - 1.5);
  }
};

const sprig = (g: Ctx, x: number, y: number, r: number): void => {
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.28;
    g.fillStyle = '#e8c860';
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * (0.4 + i * 0.09), y - Math.sin(a) * r * 0.7, r * 0.26, r * 0.1, -a, 0, Math.PI * 2);
    g.fill();
  }
};

export const oliveBand: Paint = (g, w, h) => {
  planks(g, w, h, false);
  type(g, 'Olive Garden', w * 0.5, h * 0.52, w * 0.5, h * 0.62, { font: SCRIPT, color: '#fffaf0' });
  sprig(g, w * 0.8, h * 0.6, h * 0.5);
};
export const oliveBlade: Paint = (g, w, h) => {
  planks(g, w, h, true);
  for (const y of [0.09, 0.8]) type(g, '»', w / 2, h * y, w * 0.6, w * 0.8, { color: '#ffffff', turn: Math.PI / 2 });
  type(g, 'Olive Garden', w * 0.46, h * 0.42, h * 0.44, w * 0.52, { font: SCRIPT, color: '#fffaf0', turn: Math.PI / 2 });
  sprig(g, w * 0.4, h * 0.7, w * 0.4);
  type(g, 'ENTER', w / 2, h * 0.9, w * 0.72, w * 0.26);
  type(g, 'HERE', w / 2, h * 0.94, w * 0.6, w * 0.26);
};
/** Three plates of pasta on a table. */
export const oliveFood: Paint = (g, w, h) => {
  planks(g, w, h, false);
  for (const [u, v, r, sauce] of [[0.4, 0.72, 0.42, '#c8431f'], [0.68, 0.42, 0.4, '#e6c988'], [0.9, 0.84, 0.36, '#a83a1c']] as const) {
    disc(g, '#f4efe6', w * u, h * v, h * r);
    disc(g, '#e0d8c8', w * u, h * v, h * r * 0.8);
    disc(g, sauce, w * u, h * v, h * r * 0.7);
    g.strokeStyle = '#f0d489';
    g.lineWidth = Math.max(1.5, h * 0.025);
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(w * u + (k - 2.5) * h * 0.05, h * v, h * r * (0.2 + k * 0.07), k, k + 2.6);
      g.stroke();
    }
    for (let k = 0; k < 4; k++) disc(g, '#4c7a2c', w * u + Math.cos(k * 2.1) * h * r * 0.35, h * v + Math.sin(k * 2.1) * h * r * 0.35, h * 0.03);
  }
  type(g, 'Olive Garden', w * 0.24, h * 0.42, w * 0.4, h * 0.42, { font: SCRIPT, color: '#ffffff', edge: 'rgba(40,16,6,0.7)', edgeW: 0.12 });
};

/** Target's rings: red on white, or white on red. */
export const rings = (ground: string | null): Paint => (g, w, h) => {
  if (ground) fill(g, ground, 0, 0, w, h);
  const r = Math.min(w, h) * 0.49;
  disc(g, '#e4002b', w / 2, h / 2, r);
  disc(g, '#ffffff', w / 2, h / 2, r * 0.68);
  disc(g, '#e4002b', w / 2, h / 2, r * 0.36);
};

/** The red wall with the rings and the white dog looking over its edge, paws and all. */
export const bullseye: Paint = (g, w, h) => {
  fill(g, '#a30f24', 0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,0.28)';
  g.lineWidth = 2;
  for (let i = 1; i < 8; i++) g.strokeRect((i * w) / 8, 0, 0.01, h);
  for (let i = 1; i < 4; i++) g.strokeRect(0, (i * h) / 4, w, 0.01);
  disc(g, '#ffffff', w * 0.14, h * 0.27, h * 0.21);
  disc(g, '#e4002b', w * 0.14, h * 0.27, h * 0.14);
  disc(g, '#ffffff', w * 0.14, h * 0.27, h * 0.07);
  const x = (u: number) => w * 0.62 + u * h;
  const y = (v: number) => h * v;
  g.fillStyle = '#f7f4f0';
  g.strokeStyle = '#b9aea6';
  g.lineWidth = 3;
  const shape = (p: readonly (readonly [number, number])[]) => {
    g.beginPath();
    p.forEach(([u, v], i) => (i ? g.lineTo(x(u), y(v)) : g.moveTo(x(u), y(v))));
    g.closePath();
    g.fill();
    g.stroke();
  };
  // ears, head, muzzle
  shape([[-0.3, 0.3], [-0.46, 0.12], [-0.42, 0.02], [-0.16, 0.1], [-0.12, 0.24]]);
  shape([[0.3, 0.3], [0.46, 0.12], [0.42, 0.02], [0.16, 0.1], [0.12, 0.24]]);
  for (const [cx, cy, rx, ry] of [[0, 0.36, 0.33, 0.31], [0, 0.62, 0.23, 0.26]] as const) {
    g.beginPath();
    g.ellipse(x(cx), y(cy), rx * h, ry * h, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  shape([[-0.27, 0.36], [0.27, 0.36], [0.2, 0.62], [-0.2, 0.62]]);
  g.lineWidth = h * 0.035;
  g.strokeStyle = '#d3122e';
  for (const r of [0.15, 0.085]) {
    g.beginPath();
    g.arc(x(0.15), y(0.33), r * h, 0, Math.PI * 2);
    g.stroke();
  }
  disc(g, '#1c1512', x(0.15), y(0.33), h * 0.04);
  disc(g, '#1c1512', x(-0.15), y(0.33), h * 0.04);
  g.fillStyle = '#241a18';
  g.beginPath();
  g.ellipse(x(0), y(0.66), h * 0.1, h * 0.065, 0, 0, Math.PI * 2);
  g.fill();
  // the paws over the edge
  g.fillStyle = '#f7f4f0';
  g.strokeStyle = '#b9aea6';
  g.lineWidth = 3;
  for (const u of [-0.5, 0.42]) {
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.ellipse(x(u + k * 0.11), y(0.93), h * 0.075, h * 0.11, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }
};

export const brewdog: Paint = (g, w, h) => {
  washes(g, w, h, ['#1d9be0', '#0c62ad'], 0);
  // the shield with the dog's head
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(w * 0.24, h * 0.05);
  g.lineTo(w * 0.76, h * 0.05);
  g.lineTo(w * 0.72, h * 0.16);
  g.lineTo(w * 0.5, h * 0.2);
  g.lineTo(w * 0.28, h * 0.16);
  g.fill();
  disc(g, '#0c62ad', w * 0.5, h * 0.115, w * 0.13);
  stack(g, 'BREWDOG', w / 2, h * 0.26, h * 0.94, w * 0.62, { font: HEAVY });
};

/** A dark tee with a red tag on it: the tall T.J. Maxx board. */
export const tjBoard: Paint = (g, w, h) => {
  washes(g, w, h, ['#e9e4dc', '#c9c1b6'], 0);
  g.fillStyle = '#2c2c30';
  g.beginPath();
  g.moveTo(w * 0.3, h * 0.03);
  g.quadraticCurveTo(w * 0.5, h * 0.1, w * 0.7, h * 0.03);
  g.lineTo(w * 1.02, h * 0.12);
  g.lineTo(w * 1.02, h * 0.38);
  g.lineTo(w * 0.86, h * 0.34);
  g.lineTo(w * 0.88, h);
  g.lineTo(w * 0.12, h);
  g.lineTo(w * 0.14, h * 0.34);
  g.lineTo(-2, h * 0.38);
  g.lineTo(-2, h * 0.12);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.10)';
  g.lineWidth = 3;
  for (const u of [0.3, 0.44, 0.6, 0.74]) {
    g.beginPath();
    g.moveTo(w * u, h * 0.55);
    g.quadraticCurveTo(w * (u + 0.06), h * 0.75, w * u, h * 0.98);
    g.stroke();
  }
  fill(g, '#c8102e', w * 0.2, h * 0.2, w * 0.6, h * 0.1);
  type(g, 'T.J. Maxx', w / 2, h * 0.25, w * 0.52, h * 0.07, { font: SANS });
};

/** A woman in an orange blouse and a striped skirt, on yellow. */
export const burlingtonBoard: Paint = (g, w, h) => {
  washes(g, w, h, ['#ffcf57', '#f4a92e'], 0.4);
  const cx = w * 0.5;
  const skirt = ['#c8302e', '#1f6f8b', '#f2efe6', '#2d3a5a', '#e07a2f', '#3f7a4a'];
  for (let i = 0; i < 12; i++) {
    g.fillStyle = skirt[i % 6];
    g.beginPath();
    g.moveTo(cx - w * 0.13 + (i * w * 0.26) / 12, h * 0.5);
    g.lineTo(cx - w * 0.13 + ((i + 1) * w * 0.26) / 12, h * 0.5);
    g.lineTo(cx - w * 0.42 + ((i + 1) * w * 0.84) / 12, h * 0.97);
    g.lineTo(cx - w * 0.42 + (i * w * 0.84) / 12, h * 0.97);
    g.fill();
  }
  g.fillStyle = '#e2601c';
  g.beginPath();
  g.moveTo(cx - w * 0.16, h * 0.27);
  g.lineTo(cx + w * 0.16, h * 0.27);
  g.lineTo(cx + w * 0.34, h * 0.42);
  g.lineTo(cx + w * 0.22, h * 0.47);
  g.lineTo(cx + w * 0.14, h * 0.5);
  g.lineTo(cx - w * 0.14, h * 0.5);
  g.lineTo(cx - w * 0.3, h * 0.55);
  g.lineTo(cx - w * 0.34, h * 0.4);
  g.fill();
  fill(g, '#8a5636', cx - w * 0.04, h * 0.22, w * 0.08, h * 0.06);
  disc(g, '#241510', cx, h * 0.17, w * 0.22);
  g.fillStyle = '#9a6240';
  g.beginPath();
  g.ellipse(cx, h * 0.18, w * 0.11, h * 0.05, 0, 0, Math.PI * 2);
  g.fill();
};
export const burlingtonBlade: Paint = (g, w, h) => {
  washes(g, w, h, ['#e3123f', '#a40c2c'], 0);
  stack(g, 'Burlington', w / 2, h * 0.05, h * 0.84, w * 0.8, { font: SERIF });
  for (const v of [0.88, 0.94]) type(g, '›', w / 2, h * v, w, w * 1.3, { turn: Math.PI / 2 });
};

/** The tilted Ross board: rays of every color behind the name. */
export const rossBoard: Paint = (g, w, h) => {
  fill(g, '#1c1030', 0, 0, w, h);
  const rays = ['#ff2f6d', '#ff8a1e', '#ffe23a', '#3bdc6c', '#17b8e8', '#6a3bff', '#e23bd8'];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    g.fillStyle = rays[i % rays.length];
    g.globalAlpha = i % 2 ? 0.75 : 0.4;
    g.beginPath();
    g.moveTo(w * 0.55, h * 0.55);
    g.lineTo(w * 0.55 + Math.cos(a) * w, h * 0.55 + Math.sin(a) * w);
    g.lineTo(w * 0.55 + Math.cos(a + 0.13) * w, h * 0.55 + Math.sin(a + 0.13) * w);
    g.fill();
  }
  g.globalAlpha = 1;
  const v = g.createRadialGradient(w * 0.55, h * 0.55, h * 0.1, w * 0.55, h * 0.55, w * 0.6);
  v.addColorStop(0, 'rgba(255,255,255,0.55)');
  v.addColorStop(0.3, 'rgba(40,10,70,0.1)');
  v.addColorStop(1, 'rgba(14,6,30,0.8)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  type(g, 'ROSS', w / 2, h * 0.38, w * 0.86, h * 0.52, { font: HEAVY, edge: '#150a28', edgeW: 0.1 });
  type(g, 'DRESS FOR LESS', w / 2, h * 0.76, w * 0.84, h * 0.2, { font: HEAVY, edge: '#150a28', edgeW: 0.12 });
};
export const rossDisc: Paint = (g, w, h) => {
  disc(g, '#0d4f8c', w / 2, h / 2, Math.min(w, h) * 0.49);
  disc(g, '#1470b8', w / 2, h / 2, Math.min(w, h) * 0.43);
  ['DRESS', 'FOR', 'LESS'].forEach((t, i) => type(g, t, w / 2, h * (0.3 + i * 0.2), w * 0.6, h * 0.17));
};

export const garage: Paint = (g, w, h) => {
  fill(g, '#eceae2', 0, 0, w, h);
  washesAt(g, 0, 0, w * 0.62, h, ['#c4141f', '#e0452a', '#3f8fc4', '#d8b27a']);
  type(g, 'FlyOver', w * 0.16, h * 0.42, w * 0.24, h * 0.46, { font: SCRIPT });
  type(g, 'THE ULTIMATE FLYING RIDE', w * 0.16, h * 0.76, w * 0.24, h * 0.14);
  g.fillStyle = 'rgba(120,60,30,0.6)';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(w * (0.32 + i * 0.06), h);
    g.lineTo(w * (0.36 + i * 0.06), h * (0.35 + (i % 2) * 0.2));
    g.lineTo(w * (0.41 + i * 0.06), h);
    g.fill();
  }
  type(g, 'PARKING', w * 0.81, h / 2, w * 0.32, h * 0.62, { font: HEAVY, color: '#17477e' });
  bulbs(g, w, h);
};
const washesAt = (g: Ctx, x: number, y: number, w: number, h: number, stops: readonly string[]): void => {
  g.save();
  g.translate(x, y);
  washes(g, w, h, stops, 1);
  g.restore();
};
/** A border of little lamps, as on a theater's marquee. */
const bulbs = (g: Ctx, w: number, h: number, step = 9): void => {
  for (let x = step / 2; x < w; x += step) for (const y of [3.5, h - 3.5]) disc(g, '#fff3c0', x, y, 2.4);
  for (let y = step / 2; y < h; y += step) for (const x of [3.5, w - 3.5]) disc(g, '#fff3c0', x, y, 2.4);
};

/** A flight over red canyons, for the pier and the side wall. */
export const flyover = (tall: boolean): Paint => (g, w, h) => {
  washes(g, w, h, ['#0f6f7c', '#4fb3b4', '#e8b27a', '#b5472a'], 0);
  g.fillStyle = 'rgba(90,30,24,0.8)';
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo((w * i) / 6 - w * 0.1, h);
    g.lineTo((w * (i + 0.4)) / 6, h * (0.55 + (i % 3) * 0.09));
    g.lineTo((w * (i + 1.3)) / 6, h);
    g.fill();
  }
  if (tall) {
    type(g, 'FlyOver', w * 0.5, h * 0.12, w * 0.86, h * 0.09, { font: SCRIPT });
    ['THE', 'ULTIMATE', 'FLYING', 'RIDE'].forEach((t, i) => type(g, t, w / 2, h * (0.66 + i * 0.065), w * 0.84, h * 0.055, { font: NARROW, color: '#ffe9d0' }));
    type(g, 'ENTER HERE', w / 2, h * 0.94, w * 0.7, h * 0.03);
  } else {
    fill(g, '#d8202a', 0, 0, w, h);
    type(g, 'FlyOver', w * 0.14, h / 2, w * 0.22, h * 0.7, { font: SCRIPT });
    type(g, 'THE ULTIMATE FLYING RIDE', w * 0.6, h * 0.52, w * 0.66, h * 0.44, { font: HEAVY });
  }
};

export const hardRock: Paint = (g, w, h) => {
  type(g, 'Hard Rock Cafe', w / 2, h * 0.5, w * 0.93, h * 0.84, { font: "italic 900 100px 'Cooper Black', 'Rockwell Extra Bold', Georgia, serif", color: '#e01f2d', edge: '#fff4ee', edgeW: 0.17 });
};
export const ticker = (text: string): Paint => (g, w, h) => {
  fill(g, '#1d130f', 0, 0, w, h);
  type(g, text, w / 2, h / 2, w * 0.88, h * 0.5, { font: SLAB, color: '#fff0dd' });
};
export const abc: Paint = (g, w, h) => {
  fill(g, '#ece7da', 0, 0, w, h);
  g.strokeStyle = '#2458b8';
  g.lineWidth = h * 0.045;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(w / 2 + s * w * 0.2, h * 1.02, h * (0.42 + i * 0.09), s < 0 ? Math.PI : Math.PI * 1.45, s < 0 ? Math.PI * 1.55 : 0);
    g.stroke();
  }
  type(g, 'ABC', w / 2, h * 0.36, w * 0.5, h * 0.56, { font: HEAVY, color: '#f6f2e4', edge: '#1b1b20', edgeW: 0.16 });
  type(g, 'STORES', w / 2, h * 0.78, w * 0.5, h * 0.3, { font: HEAVY, color: '#f6f2e4', edge: '#1b1b20', edgeW: 0.18 });
};
/** The yellow diner sign with red script. */
export const dennys: Paint = (g, w, h) => {
  g.fillStyle = '#ffd230';
  g.beginPath();
  g.moveTo(w * 0.04, h * 0.3);
  g.quadraticCurveTo(w * 0.5, h * -0.12, w * 0.96, h * 0.3);
  g.lineTo(w * 0.86, h * 0.88);
  g.quadraticCurveTo(w * 0.5, h * 1.04, w * 0.14, h * 0.88);
  g.closePath();
  g.fill();
  g.strokeStyle = '#d0121e';
  g.lineWidth = h * 0.05;
  g.stroke();
  type(g, "Denny's", w / 2, h * 0.52, w * 0.72, h * 0.6, { font: "900 100px 'Cooper Black', 'Arial Rounded MT Bold', Arial, sans-serif", color: '#d0121e' });
};
export const heart: Paint = (g, w, h) => {
  washes(g, w, h, ['#ff5fb4', '#e6007a'], 0.6);
  type(g, 'WE', w * 0.2, h * 0.36, w * 0.3, h * 0.46, { font: HEAVY });
  type(g, '♥', w * 0.45, h * 0.36, w * 0.22, h * 0.6, { color: '#ffc4e2' });
  type(g, 'VEGAS', w * 0.55, h * 0.72, w * 0.6, h * 0.4, { font: HEAVY });
  type(g, 'T-Mobile', w * 0.86, h * 0.2, w * 0.2, h * 0.16);
};
export const outback: Paint = (g, w, h) => {
  type(g, 'OUTBACK', w / 2, h * 0.4, w * 0.92, h * 0.6, { font: SLAB, color: '#e3202a', edge: '#6a0a10', edgeW: 0.08 });
  type(g, 'STEAKHOUSE', w / 2, h * 0.83, w * 0.66, h * 0.26, { font: SLAB, color: '#e3202a' });
};
/** The white bear in a cap, holding a bottle, on red. */
export const bear: Paint = (g, w, h) => {
  fill(g, '#d8121f', 0, 0, w, h);
  g.fillStyle = '#f6f3ee';
  const e = (x: number, y: number, rx: number, ry: number, c = '#f6f3ee') => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(w * x, h * y, w * rx, h * ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  e(0.52, 0.6, 0.27, 0.2);
  e(0.42, 0.86, 0.11, 0.12);
  e(0.64, 0.86, 0.11, 0.12);
  e(0.22, 0.52, 0.08, 0.13);
  e(0.8, 0.5, 0.08, 0.13);
  e(0.52, 0.31, 0.2, 0.12);
  e(0.36, 0.22, 0.05, 0.03);
  e(0.68, 0.22, 0.05, 0.03);
  e(0.5, 0.35, 0.09, 0.045, '#e4ded2');
  e(0.5, 0.33, 0.035, 0.016, '#17171a');
  e(0.43, 0.28, 0.018, 0.011, '#17171a');
  e(0.58, 0.28, 0.018, 0.011, '#17171a');
  fill(g, '#f6f3ee', w * 0.34, h * 0.17, w * 0.38, h * 0.06);
  fill(g, '#1f8a4c', w * 0.34, h * 0.215, w * 0.46, h * 0.018);
  for (let i = 0; i < 5; i++) fill(g, i % 2 ? '#1f8a4c' : '#d8121f', w * (0.28 + i * 0.1), h * 0.44, w * 0.08, h * 0.05);
  e(0.17, 0.4, 0.035, 0.06, '#5a2414');
  type(g, 'Vegas', w * 0.26, h * 0.72, w * 0.4, h * 0.1, { font: SCRIPT });
};
export const coke: Paint = (g, w, h) => {
  fill(g, '#d8121f', 0, 0, w, h);
  type(g, 'Coca-Cola', w / 2, h * 0.42, w * 0.84, h * 0.6, { font: SCRIPT });
  type(g, 'store', w / 2, h * 0.82, w * 0.4, h * 0.24);
};
/** The band round the bottle: the script three times, so that one always faces you. */
export const label: Paint = (g, w, h) => {
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, '#f23a24');
  v.addColorStop(1, '#c80f1c');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    type(g, 'Coca-Cola', w * ((i + 0.5) / 3), h * 0.52, w * 0.3, h * 0.72, { font: SCRIPT, edge: '#7a0a10', edgeW: 0.06 });
  }
  fill(g, '#f7ede4', 0, 0, w, h * 0.03);
  fill(g, '#f7ede4', 0, h * 0.97, w, h * 0.03);
};
export const marshalls: Paint = (g, w, h) => {
  fill(g, '#14336e', 0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (let x = 6; x < w; x += 13) for (let y = 5 + ((x / 13) % 2) * 5; y < h; y += 11) g.fillRect(x, y, 1.6, 1.6);
  type(g, 'Marshalls', w / 2, h * 0.5, w * 0.9, h * 0.8, { font: "italic 900 100px Arial, sans-serif", edge: '#14336e', edgeW: 0.2 });
};

const CANDY = ['#d61f26', '#f07a1c', '#f5c71c', '#2b9a45', '#1f63c4', '#5b3420'];
/** The bag: brown letters filled with candy on yellow, its two crimped ends, and the round badge. It hangs tilted, letters running down it. */
export const bag: Paint = (g, w, h) => {
  washes(g, w, h, ['#ffd53a', '#f7b60e', '#ffdf5c', '#f2a90a'], 1);
  g.fillStyle = 'rgba(150,90,0,0.35)';
  for (let x = 0; x < w; x += 6) for (const y of [0, h * 0.965]) g.fillRect(x, y, 3, h * 0.035);
  // the letters run down the bag
  type(g, "m&m's", w * 0.62, h * 0.52, h * 0.86, w * 0.6, { font: "900 100px 'Cooper Black', Rockwell, Georgia, serif", color: '#5a2c14', edge: '#fff1c4', edgeW: 0.1, turn: Math.PI / 2 });
  for (let i = 0; i < 70; i++) disc(g, 'rgba(240,120,40,0.35)', w * (0.42 + (((i * 73) % 97) / 97) * 0.4), h * (0.12 + (((i * 41) % 101) / 101) * 0.8), w * 0.022);
  disc(g, '#5a2c14', w * 0.17, h * 0.56, w * 0.13);
  disc(g, '#d61f26', w * 0.17, h * 0.56, w * 0.105);
  type(g, 'm', w * 0.17, h * 0.555, w * 0.13, w * 0.16, { font: SERIF });
  ['W', 'O', 'R', 'L', 'D'].forEach((t, i) => {
    fill(g, CANDY[(i + 3) % 5], w * 0.07, h * (0.64 + i * 0.055), w * 0.2, h * 0.048);
    type(g, t, w * 0.17, h * (0.664 + i * 0.055), w * 0.16, h * 0.04, { turn: Math.PI / 2 });
  });
};
export const buttons: Paint = (g, w, h) => {
  fill(g, '#f3f0ec', 0, 0, w, h);
  ['#d61f26', '#2b9a45', '#2b9a45', '#1f63c4', '#5b3420', '#f07a1c', '#d61f26'].forEach((c, i) => {
    const x = (w * (i + 0.5)) / 7;
    disc(g, 'rgba(0,0,0,0.25)', x + 2, h * 0.52 + 2, h * 0.34);
    disc(g, c, x, h * 0.5, h * 0.34);
    disc(g, 'rgba(255,255,255,0.35)', x - h * 0.1, h * 0.38, h * 0.09);
    type(g, 'm', x, h * 0.49, h * 0.4, h * 0.42, { font: SERIF });
  });
};

const COURT: readonly [string, string, string, string, string, Type?][] = [
  // name, ground, letters, second line, second line's colour
  ["Rock N' Potato", '#17120e', '#ffcf3f', '', ''],
  ['SUBWAY', '#0a8a43', '#ffffff', '', ''],
  ['Popeyes', '#e2681c', '#ffffff', 'LOUISIANA KITCHEN', '#ffffff'],
  ['INDIA EXPRESS', '#f4f1ea', '#e0721c', '', ''],
  ['PANDA EXPRESS', '#c4121f', '#ffffff', 'CHINESE KITCHEN', '#ffffff'],
  ['DIRT DOG', '#efe6d2', '#8a2c1c', 'LAS VEGAS', '#3a2a20'],
  ['DEL TACO', '#17813b', '#ffffff', '', ''],
  ['OPEN LATE', '#c4121f', '#ffffff', '', ''],
  ['SBARRO', '#c4121f', '#ffffff', 'NEW YORK PIZZA', '#ffffff'],
];
/** Dark slats with the food court's names on them. */
export const court: Paint = (g, w, h) => {
  fill(g, '#26262a', 0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < h; y += 9) g.fillRect(0, y, w, 3);
  const at: readonly (readonly [number, number, number, number])[] = [
    [0.13, 0.15, 0.2, 0.2], [0.47, 0.13, 0.36, 0.17], [0.85, 0.2, 0.2, 0.3], [0.27, 0.39, 0.46, 0.13], [0.13, 0.72, 0.2, 0.34], [0.4, 0.74, 0.2, 0.28], [0.66, 0.45, 0.26, 0.2], [0.62, 0.82, 0.15, 0.18], [0.85, 0.79, 0.22, 0.2],
  ];
  COURT.forEach(([name, ground, ink, sub, subInk], i) => {
    const [u, v, cw, ch] = at[i];
    const [x, y] = [w * u, h * v];
    if (i === 2 || i === 4) disc(g, ground, x, y, (h * ch) / 2);
    else {
      g.fillStyle = ground;
      g.beginPath();
      g.roundRect(x - (w * cw) / 2, y - (h * ch) / 2, w * cw, h * ch, 5);
      g.fill();
    }
    const words = name.split(' ');
    const two = words.length > 1 && cw < 0.3;
    const lines = two ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [name];
    lines.forEach((t, k) => type(g, t, x, y + h * ch * ((k - (lines.length - 1) / 2) * 0.32 - (sub ? 0.08 : 0)), w * cw * (i === 2 || i === 4 ? 0.62 : 0.86), h * ch * (two ? 0.32 : 0.6), { font: HEAVY, color: ink }));
    if (sub) type(g, sub, x, y + h * ch * 0.33, w * cw * 0.56, h * ch * 0.12, { color: subInk });
  });
};
export const breeze: Paint = (g, w, h) => {
  fill(g, '#2c2a2c', 0, 0, w, h);
  type(g, 'Breeze', w * 0.34, h * 0.48, w * 0.54, h * 0.86, { font: SCRIPT, color: '#3fd6d8' });
  type(g, 'DAIQUIRI BAR', w * 0.8, h * 0.66, w * 0.3, h * 0.26);
  g.fillStyle = '#f0567a';
  g.beginPath();
  g.moveTo(w * 0.72, h * 0.12);
  g.lineTo(w * 0.88, h * 0.12);
  g.lineTo(w * 0.8, h * 0.46);
  g.fill();
};
export const stage: Paint = (g, w, h) => {
  washes(g, w, h, ['#5a0a8c', '#b01fd0', '#3a1fc0', '#0f0a3a'], 1);
  for (let i = 0; i < 26; i++) disc(g, `rgba(255,${120 + ((i * 53) % 130)},255,${0.05 + (i % 5) * 0.03})`, ((i * 97) % 100) * 0.01 * w, ((i * 61) % 100) * 0.01 * h, h * (0.05 + (i % 6) * 0.035));
  type(g, 'SHOWCASE', w / 2, h * 0.34, w * 0.84, h * 0.3, { font: HEAVY });
  type(g, 'EAT  •  SHOP  •  PLAY', w / 2, h * 0.62, w * 0.74, h * 0.14);
  type(g, '3785 LAS VEGAS BLVD', w / 2, h * 0.82, w * 0.6, h * 0.1, { color: '#ffd6ff' });
};
export const strange: Paint = (g, w, h) => {
  fill(g, '#141012', 0, 0, w, h);
  type(g, 'STRANGER THINGS', w * 0.36, h * 0.5, w * 0.62, h * 0.62, { font: SERIF, color: 'rgba(0,0,0,0)', edge: '#e0241c', edgeW: 0.07 });
  type(g, 'STRANGER THINGS', w * 0.36, h * 0.5, w * 0.62, h * 0.62, { font: SERIF, color: '#141012' });
  type(g, 'THE OFFICIAL STORE', w * 0.84, h * 0.5, w * 0.26, h * 0.24);
};
export const fiveGuys: Paint = (g, w, h) => {
  fill(g, '#ffffff', 0, 0, w, h);
  const n = Math.round(w / (h * 0.09));
  for (let i = 0; i < n; i++) for (const [row, y] of [[0, 0], [1, 0.09], [0, 0.82], [1, 0.91]] as const) if ((i + row) % 2) fill(g, '#d8121f', (i * w) / n, h * y, w / n + 0.5, h * 0.09);
  type(g, 'FIVE GUYS', w / 2, h * 0.42, w * 0.88, h * 0.46, { font: HEAVY, color: '#d8121f' });
  type(g, 'BURGERS and FRIES', w / 2, h * 0.7, w * 0.74, h * 0.18, { font: HEAVY, color: '#d8121f' });
};
/** A girl in a pink top on a city street, holding a card. */
export const aerieBoard: Paint = (g, w, h) => {
  washes(g, w, h, ['#c9dbe2', '#a9b9a6', '#8f8f84'], 0);
  for (let i = 0; i < 9; i++) {
    const tall = 0.35 + ((i * 37) % 10) * 0.03;
    fill(g, ['#8d7f70', '#6f7f8a', '#a08c74'][i % 3], (i * w) / 9, h * 0.1, w / 9 - 2, h * tall);
    for (let k = 0; k < 9; k++) fill(g, 'rgba(255,255,255,0.35)', (i * w) / 9 + 4, h * (0.12 + k * 0.045), w / 9 - 10, 3);
  }
  const cx = w * 0.6;
  disc(g, '#d9b26a', cx, h * 0.16, w * 0.1);
  g.fillStyle = '#e2a988';
  g.beginPath();
  g.ellipse(cx, h * 0.165, w * 0.06, h * 0.05, 0, 0, Math.PI * 2);
  g.fill();
  fill(g, '#e2a988', cx - w * 0.1, h * 0.24, w * 0.2, h * 0.24);
  fill(g, '#f58ab0', cx - w * 0.12, h * 0.23, w * 0.24, h * 0.13);
  g.fillStyle = '#7c8a62';
  g.beginPath();
  g.moveTo(cx - w * 0.12, h * 0.47);
  g.lineTo(cx + w * 0.12, h * 0.47);
  g.lineTo(cx + w * 0.17, h * 0.96);
  g.lineTo(cx + w * 0.03, h * 0.96);
  g.lineTo(cx, h * 0.6);
  g.lineTo(cx - w * 0.05, h * 0.96);
  g.lineTo(cx - w * 0.18, h * 0.96);
  g.fill();
  g.strokeStyle = '#e2a988';
  g.lineWidth = w * 0.05;
  g.beginPath();
  g.moveTo(cx - w * 0.1, h * 0.27);
  g.lineTo(cx - w * 0.28, h * 0.44);
  g.stroke();
  fill(g, '#fdfbf5', w * 0.08, h * 0.44, w * 0.34, h * 0.42);
  ['REAL', 'AS', 'EVER'].forEach((t, i) => type(g, t, w * 0.25, h * (0.52 + i * 0.12), w * 0.26, h * 0.06, { font: SANS, color: '#333333' }));
};
export const canes: Paint = (g, w, h) => {
  washes(g, w, h, ['#ffb81c', '#f59a00', '#ffc23a'], 0.3);
  type(g, 'Raising', w / 2, h * 0.09, w * 0.36, h * 0.05, { font: SCRIPT, color: '#ffffff', edge: '#c41222', edgeW: 0.3 });
  type(g, "Cane's", w / 2, h * 0.17, w * 0.62, h * 0.12, { font: SCRIPT, color: '#ffffff', edge: '#c41222', edgeW: 0.24 });
  type(g, 'CHICKEN FINGERS', w / 2, h * 0.25, w * 0.5, h * 0.03, { color: '#ffffff', edge: '#c41222', edgeW: 0.4 });
  type(g, 'On The Strip', w / 2, h * 0.35, w * 0.6, h * 0.07, { font: SCRIPT });
  type(g, 'ONE LOVE', w / 2, h * 0.47, w * 0.8, h * 0.12, { font: HEAVY });
  // a tray of chicken fingers and the sauce
  fill(g, '#c41222', w * 0.14, h * 0.62, w * 0.72, h * 0.24);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#c97a2a' : '#dd9238';
    g.beginPath();
    g.ellipse(w * (0.24 + (i % 3) * 0.17), h * (0.69 + Math.floor(i / 3) * 0.09), w * 0.1, h * 0.028, (i % 3) * 0.3 - 0.3, 0, Math.PI * 2);
    g.fill();
  }
  disc(g, '#f3efe6', w * 0.74, h * 0.76, w * 0.08);
  disc(g, '#e2956a', w * 0.74, h * 0.76, w * 0.06);
};
export const tScreen: Paint = (g, w, h) => {
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6);
  v.addColorStop(0, '#ffffff');
  v.addColorStop(1, '#8feee6');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  const s = h * 0.2;
  const [cx, cy] = [w / 2, h / 2];
  g.fillStyle = '#d6006e';
  g.fillRect(cx - s, cy - s, s * 2, s * 0.42);
  g.fillRect(cx - s * 0.24, cy - s, s * 0.48, s * 2);
  g.fillRect(cx - s * 0.62, cy + s * 0.72, s * 1.24, s * 0.28);
  g.fillRect(cx - s, cy - s, s * 0.28, s * 0.85);
  g.fillRect(cx + s * 0.72, cy - s, s * 0.28, s * 0.85);
  for (const u of [-1, 0.6]) g.fillRect(cx + s * u, cy - s * 0.02, s * 0.4, s * 0.4);
};
/** Quilted magenta diamonds. */
export const quilt: Paint = (g, w, h) => {
  fill(g, '#4d0a45', 0, 0, w, h);
  const s = w / 13;
  for (let j = -1; j * s * 0.5 < h + s; j++) {
    for (let i = 0; i < 14; i++) {
      const cx = (i + (j % 2 ? 0.5 : 0)) * s;
      const cy = j * s * 0.5;
      const tone = ['#7a1870', '#8f1f80', '#641260', '#a32a8e'];
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        g.fillStyle = tone[(k + ((i * 5 + j * 3) & 1)) % 4];
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * s * 0.48, cy + Math.sin(a) * s * 0.48);
        g.lineTo(cx + Math.cos(a + Math.PI / 2) * s * 0.48, cy + Math.sin(a + Math.PI / 2) * s * 0.48);
        g.fill();
      }
      disc(g, '#ff7ad8', cx + s / 2, cy, 1.6);
    }
  }
};
const cap = (g: Ctx, crown: string, brim: string, x: number, y: number, r: number, turn: number): void => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.fillStyle = brim;
  g.beginPath();
  g.ellipse(r * 0.75, r * 0.12, r * 1.05, r * 0.26, 0.05, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = crown;
  g.beginPath();
  g.arc(0, 0, r, Math.PI, 0);
  g.lineTo(r, r * 0.14);
  g.lineTo(-r, r * 0.14);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)';
  g.lineWidth = Math.max(1.5, r * 0.025);
  for (const u of [-0.5, 0, 0.5]) {
    g.beginPath();
    g.moveTo(0, -r);
    g.quadraticCurveTo(r * u * 1.8, -r * 0.7, r * u * 1.5, r * 0.14);
    g.stroke();
  }
  disc(g, brim, 0, -r, r * 0.07);
  g.restore();
};
export const lids: Paint = (g, w, h) => {
  fill(g, '#101213', 0, 0, w, h);
  cap(g, '#d41f2b', '#a3141f', w * 0.16, h * 0.4, h * 0.42, -0.25);
  cap(g, '#1f5fd0', '#1748a0', w * 0.9, h * 0.62, h * 0.42, 0.2);
  cap(g, '#7f8a5a', '#d06a28', w * 0.24, h * 1.02, h * 0.36, 0.1);
  type(g, 'Lids', w * 0.56, h * 0.36, w * 0.56, h * 0.4, { font: "italic 900 100px 'Arial Black', Arial, sans-serif", edge: '#101213', edgeW: 0.12 });
  type(g, 'FIND YOUR FIT', w * 0.58, h * 0.72, w * 0.44, h * 0.12, { font: HEAVY, edge: '#101213', edgeW: 0.2 });
};
export const camo: Paint = (g, w, h) => {
  fill(g, '#565e46', 0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = ['#3d4433', '#6c7354', '#2c3026', '#7e7a58'][i % 4];
    g.beginPath();
    g.ellipse(((i * 37) % 100) * 0.01 * w, ((i * 59) % 100) * 0.01 * h, w * 0.18, h * 0.05, i, 0, Math.PI * 2);
    g.fill();
  }
};
export const westgate: Paint = (g, w, h) => {
  type(g, 'WESTGATE  RESORTS', w / 2, h / 2, w * 0.96, h * 0.86, { font: "100px Georgia, 'Times New Roman', serif", color: '#d6e6e6' });
};

/** The Les Paul: its outline in a box 1 wide by 1 tall (the body fills the lower part), for the painter and for the slab behind it. */
export const GUITAR: readonly (readonly [number, number])[] = [
  [0.44, 0.985], [0.46, 1], [0.54, 1], [0.56, 0.985], [0.6, 0.95], [0.6, 0.9], [0.55, 0.87], [0.545, 0.36], [0.6, 0.345], [0.7, 0.372], [0.8, 0.368], [0.87, 0.335], [0.86, 0.3], [0.83, 0.27], [0.86, 0.235], [0.93, 0.2],
  [0.99, 0.15], [0.99, 0.09], [0.93, 0.045], [0.8, 0.012], [0.6, 0], [0.4, 0], [0.2, 0.012], [0.07, 0.045], [0.01, 0.09], [0.01, 0.15], [0.07, 0.2], [0.14, 0.235], [0.17, 0.27], [0.12, 0.3], [0.08, 0.335], [0.12, 0.372],
  [0.22, 0.385], [0.34, 0.375], [0.44, 0.36], [0.455, 0.37], [0.45, 0.87], [0.4, 0.9], [0.4, 0.95],
];
export const guitar: Paint = (g, w, h) => {
  g.save();
  g.beginPath();
  GUITAR.forEach(([u, v], i) => (i ? g.lineTo(u * w, (1 - v) * h) : g.moveTo(u * w, (1 - v) * h)));
  g.closePath();
  g.clip();
  const burst = g.createRadialGradient(w * 0.5, h * 0.82, w * 0.08, w * 0.5, h * 0.82, w * 0.62);
  burst.addColorStop(0, '#f2a93c');
  burst.addColorStop(0.55, '#c8541e');
  burst.addColorStop(1, '#5a0f14');
  g.fillStyle = burst;
  g.fillRect(0, 0, w, h);
  // the neck, its frets and the head
  fill(g, '#3a2115', w * 0.44, h * 0.12, w * 0.12, h * 0.58);
  for (let i = 0; i < 20; i++) fill(g, '#d8c79a', w * 0.44, h * (0.13 + 0.55 * (1 - 0.945 ** (i * 1.7))), w * 0.12, 2);
  fill(g, '#16100e', w * 0.38, 0, w * 0.24, h * 0.13);
  type(g, 'Gibson', w * 0.5, h * 0.045, w * 0.15, h * 0.02, { font: SCRIPT, color: '#f0dca0' });
  // pickups, bridge, knobs, strings
  for (const v of [0.715, 0.8]) {
    fill(g, '#1a1a1c', w * 0.39, h * v, w * 0.22, h * 0.032);
    fill(g, '#c8ccd0', w * 0.4, h * (v + 0.004), w * 0.2, h * 0.024);
  }
  fill(g, '#d9dcde', w * 0.38, h * 0.852, w * 0.24, h * 0.012);
  fill(g, '#d9dcde', w * 0.36, h * 0.882, w * 0.28, h * 0.014);
  for (const [u, v] of [[0.74, 0.86], [0.84, 0.885], [0.72, 0.915], [0.82, 0.94]]) disc(g, '#e6b23c', w * u, h * v, w * 0.035);
  for (let i = 0; i < 6; i++) fill(g, '#f3ecd0', w * (0.452 + i * 0.019), h * 0.1, 1.5, h * 0.785);
  g.strokeStyle = '#f3e6c0';
  g.lineWidth = w * 0.03;
  g.beginPath();
  GUITAR.forEach(([u, v], i) => (i ? g.lineTo(u * w, (1 - v) * h) : g.moveTo(u * w, (1 - v) * h)));
  g.closePath();
  g.stroke();
  g.restore();
  type(g, 'Hard Rock', w * 0.42, h * 0.955, w * 0.5, h * 0.04, { font: SCRIPT, color: '#ffffff', edge: '#c41222', edgeW: 0.4 });
};
