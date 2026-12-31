// What is painted for the showgirls' corner and the Arts District (artsDistrict.district.ts): the showgirls, the roulette wheel, dice and chips, the front of the
// Arts Factory, a postcard wall and the 18b sign. All drawn here, after the look of the real ones. (g, w, h, dark): pixels, day or night.
import type { Ctx } from './heroParisKit.ts';
import type { Paint } from './placeKit.ts';
import { HEAVY, SANS, SCRIPT, disc, fill, type } from './placeKit.ts';
import { run } from './roadsideKit.ts';

const TAU = Math.PI * 2;

// ---- the showgirls

export interface Girl {
  /** The feather boa, its inside, the gown, the gloves. */
  boa: string;
  lining: string;
  gown: string;
  glove: string;
  plumes: readonly string[];
  skin: string;
  hair: string;
  /** One arm up, waving. */
  wave?: boolean;
}
export const GIRLS: Record<'violet' | 'teal' | 'gold' | 'purple', Girl> = {
  violet: { boa: '#4a48c8', lining: '#3a2a8c', gown: '#3d4fc4', glove: '#d8dce8', plumes: ['#2456c8', '#1f8fb4', '#5a3cc0'], skin: '#f0b48c', hair: '#1c1216', wave: true },
  teal: { boa: '#157f9c', lining: '#0f4f78', gown: '#148098', glove: '#d8dce8', plumes: ['#17a0a4', '#1c62b8', '#3a3a9c'], skin: '#d99a72', hair: '#141014' },
  gold: { boa: '#ec7a4c', lining: '#b04a34', gown: '#e8884a', glove: '#c8f04a', plumes: ['#f0c04c', '#e8683c', '#f4dc8c'], skin: '#e4b8a0', hair: '#7a3a1c', wave: true },
  purple: { boa: '#a45ce0', lining: '#6c34a8', gown: '#9a50dc', glove: '#c8f04a', plumes: ['#a04ce8', '#e05cb4', '#6a4ce0'], skin: '#dcc0b4', hair: '#4a1c5c' },
};
/** What one is painted on, metres wide for one of 15.24 high. */
export const GIRL_W = 6.2;

/** The outline of her in metres about her middle, against the clock from her right foot (the viewer's right): what the black board behind her is cut to. */
export function outline(wave: boolean): [number, number][] {
  const half: [number, number][] = [[1.1, 0], [1.2, 2.2], [2.1, 2.2], [2.55, 3], [2.55, 7.2], [2.15, 8.6], [1.2, 9], [0.8, 9.1], [0.76, 9.8], [1.35, 11.3], [2.3, 11.4], [2.9, 12.6], [2.55, 14.1], [1.5, 15], [0, 15.24]];
  const left = half.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y]);
  if (!wave) return [...half, ...left];
  // the arm goes up between the shoulder and the plumes
  const at = left.findIndex(([, y]) => y === 9.1);
  left.splice(at, 2, [-0.8, 9.2], [-1.35, 9.2], [-1.95, 10.5], [-2.5, 10.75], [-2.75, 10.3], [-2.3, 9]);
  return [...half, ...left];
}

const shade = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.max(0, Math.min(255, k > 1 ? v + (255 - v) * (k - 1) : v * k))));
  return `rgb(${c.join(',')})`;
};

export const girl = (o: Girl): Paint => (g, w, h, dark) => {
  const s = h / 15.24;
  const r = run(o.wave ? 7 : 19);
  // by night she is lit from inside: every colour at its full
  const c = (hex: string, k = 1): string => shade(hex, dark ? k * 1.12 : k * 0.92);
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h);
  g.scale(s, -s);
  g.lineCap = g.lineJoin = 'round';
  const path = (d: string): Path2D => new Path2D(d);
  const put = (p: Path2D, color: string | CanvasGradient, line = 0.09): void => {
    g.fillStyle = color;
    g.fill(p);
    g.strokeStyle = '#0c0c12';
    g.lineWidth = line;
    g.stroke(p);
  };
  /** Sequins: small bright and dark dots inside a shape. */
  const sequins = (p: Path2D, box: readonly [number, number, number, number], color: string, n: number): void => {
    g.save();
    g.clip(p);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 3 ? shade(color, 1.28) : shade(color, 0.62);
      g.beginPath();
      g.arc(box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), 0.035 + r() * 0.035, 0, TAU);
      g.fill();
    }
    g.restore();
  };
  // the plumes of the headdress, the outer ones first
  for (const a of [-1.42, 1.42, -1.08, 1.08, -0.74, 0.74, -0.38, 0.38, 0]) {
    const long = 3.75 - Math.abs(a) * 0.62;
    g.save();
    g.translate(0, 11.35);
    g.rotate(-a);
    const k = o.plumes[Math.round(Math.abs(a) * 3 + (a > 0 ? 1 : 0)) % o.plumes.length];
    const f = g.createLinearGradient(0, 0, 0, long);
    f.addColorStop(0, c(k, 0.6));
    f.addColorStop(0.55, c(k));
    f.addColorStop(1, c(k, 1.45));
    put(path(`M 0 0 C -0.55 ${long * 0.4} -0.85 ${long * 0.72} -0.5 ${long * 0.93} Q 0 ${long * 1.06} 0.5 ${long * 0.93} C 0.85 ${long * 0.72} 0.55 ${long * 0.4} 0 0 Z`), f, 0.07);
    g.strokeStyle = c(k, 0.5);
    g.lineWidth = 0.05;
    g.stroke(path(`M 0 0.3 L 0 ${long * 0.9} M 0 ${long * 0.5} L -0.36 ${long * 0.74} M 0 ${long * 0.5} L 0.36 ${long * 0.74} M 0 ${long * 0.68} L -0.3 ${long * 0.88} M 0 ${long * 0.68} L 0.3 ${long * 0.88}`));
    g.restore();
  }
  // the boa over both shoulders, down to the knee
  for (const m of [-1, 1]) {
    const p = path(`M ${m * 0.45} 8.45 C ${m * 1.3} 9.1 ${m * 2.35} 8.5 ${m * 2.35} 7 L ${m * 2.35} 3.3 C ${m * 2.3} 2.3 ${m * 1.3} 2.3 ${m * 1.2} 3.3 L ${m * 0.75} 6.2 Z`);
    put(p, c(o.boa));
    sequins(p, [m > 0 ? 0.4 : -2.4, m > 0 ? 2.4 : -0.4, 2.3, 8.9], o.boa, 420);
    put(path(`M ${m * 0.7} 7.9 C ${m * 1.3} 7.6 ${m * 1.5} 6.2 ${m * 1.42} 4.4 C ${m * 1.4} 3.5 ${m * 0.98} 3.4 ${m * 0.92} 4.2 L ${m * 0.62} 6.6 Z`), c(o.lining), 0.05);
  }
  // the gown, open over one leg
  const gown = path('M -0.62 6.5 C -0.98 5.6 -1.02 4.6 -0.82 3 L -1 0.16 L 0.98 0.16 L 0.78 3 C 0.98 4.6 0.95 5.6 0.62 6.5 Z');
  put(gown, c(o.gown));
  sequins(gown, [-1, 1, 0.2, 6.5], o.gown, 620);
  put(path('M -0.42 5.75 C -0.78 4.7 -0.6 3.5 -0.5 2.7 C -0.44 1.9 -0.4 1.2 -0.52 0.62 L -0.2 0.56 C -0.06 1.3 0.08 2.1 0.08 3 C 0.12 4 0.02 5.1 -0.06 5.8 Z'), c(o.skin), 0.05);
  put(path('M -0.62 0.62 L -0.2 0.62 L -0.12 0.2 L -0.24 0.2 L -0.28 0.42 L -0.78 0.18 Z'), c('#e8e8f0'), 0.04);
  // shoulders to waist, and the costume
  put(path('M -0.78 8.2 C -0.84 7.6 -0.44 7.1 -0.52 6.4 L 0.52 6.4 C 0.44 7.1 0.84 7.6 0.78 8.2 C 0.45 8.55 -0.45 8.55 -0.78 8.2 Z'), c(o.skin), 0.05);
  const top = path('M -0.7 7.95 Q -0.35 7.6 0 7.72 Q 0.35 7.6 0.7 7.95 Q 0.76 7.35 0.36 7.26 Q 0.12 7.24 0 7.42 Q -0.12 7.24 -0.36 7.26 Q -0.76 7.35 -0.7 7.95 Z');
  put(top, c('#dfe2ee'), 0.05);
  sequins(top, [-0.7, 0.7, 7.2, 8], '#c4c8dc', 90);
  const belt = path('M -0.66 6.75 Q 0 6.2 0.66 6.75 L 0.6 6.1 Q 0.3 5.75 0 5.45 Q -0.3 5.75 -0.6 6.1 Z');
  put(belt, c('#dfe2ee'), 0.05);
  sequins(belt, [-0.66, 0.66, 5.4, 6.8], '#c4c8dc', 90);
  // arms: long gloves; a hand on the hip, the other up or on the hip too
  const arm = (pts: readonly (readonly [number, number])[], color: string, wide: number): void => {
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
    for (const [k, l] of [['#0c0c12', wide + 0.1], [color, wide]] as const) {
      g.strokeStyle = k;
      g.lineWidth = l;
      g.stroke(path(d));
    }
  };
  for (const m of o.wave ? [1] : [-1, 1]) {
    arm([[m * 0.72, 8.05], [m * 1.18, 7.4]], c(o.skin), 0.3);
    arm([[m * 1.18, 7.4], [m * 1.42, 7.02], [m * 0.72, 6.5]], c(o.glove), 0.29);
  }
  if (o.wave) {
    arm([[-0.72, 8.1], [-1.3, 8.55]], c(o.skin), 0.3);
    arm([[-1.3, 8.55], [-1.72, 9.05], [-2.12, 10.05], [-2.42, 10.4]], c(o.glove), 0.27);
  }
  // neck, necklace, hair, face
  put(path('M -0.17 8.25 L -0.15 8.95 L 0.15 8.95 L 0.17 8.25 Z'), c(o.skin, 0.94), 0.03);
  g.strokeStyle = c('#eef0fa');
  g.lineWidth = 0.09;
  g.stroke(path('M -0.42 8.36 Q 0 7.98 0.42 8.36'));
  put(path('M -0.62 9.9 C -0.86 9.2 -0.66 8.6 -0.5 8.45 L 0.5 8.45 C 0.66 8.6 0.86 9.2 0.62 9.9 Z'), c(o.hair), 0.04);
  put(path('M -0.42 9.75 C -0.5 9.2 -0.3 8.72 0 8.66 C 0.3 8.72 0.5 9.2 0.42 9.75 Z'), c(o.skin), 0.03);
  for (const m of [-1, 1]) {
    fillAt(g, '#ffffff', m * 0.19, 9.32, 0.1, 0.055);
    fillAt(g, '#16202c', m * 0.19, 9.32, 0.05, 0.055);
    g.strokeStyle = '#1a1014';
    g.lineWidth = 0.045;
    g.stroke(path(`M ${m * 0.07} 9.38 Q ${m * 0.2} 9.44 ${m * 0.34} 9.36 M ${m * 0.08} 9.5 Q ${m * 0.22} 9.6 ${m * 0.35} 9.48`));
    fillAt(g, c('#f08a84'), m * 0.27, 9.1, 0.08, 0.05);
    fillAt(g, c('#f4f6ff'), m * 0.5, 8.95, 0.06, 0.12);
  }
  g.strokeStyle = shade(o.skin, 0.72);
  g.lineWidth = 0.03;
  g.stroke(path('M 0.02 9.28 L -0.05 9.1 L 0.04 9.08'));
  fillAt(g, c('#d01c3c'), 0, 8.93, 0.17, 0.065);
  fillAt(g, '#ffffff', 0, 8.945, 0.12, 0.022);
  // the crown under the plumes: gold ribs that open upward
  const crown = path('M -0.56 9.78 Q 0 9.56 0.56 9.78 L 1.22 11.45 Q 0 12 -1.22 11.45 Z');
  put(crown, c(o.boa, 0.8), 0.06);
  sequins(crown, [-1.2, 1.2, 9.6, 11.8], o.boa, 130);
  g.strokeStyle = c('#f0cf78');
  g.lineWidth = 0.075;
  for (let i = -4; i <= 4; i++) g.stroke(path(`M ${i * 0.13} ${9.68 + Math.abs(i) * 0.02} L ${i * 0.285} ${11.68 - Math.abs(i) * 0.05}`));
  g.lineWidth = 0.13;
  g.stroke(path('M -0.56 9.78 Q 0 9.56 0.56 9.78'));
  g.restore();
};

function fillAt(g: Ctx, color: string, x: number, y: number, rx: number, ry: number): void {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}

// ---- the letters

export const lasVegas: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  type(g, 'Las Vegas', w * 0.5, h * 0.53, w * 0.97, h * 0.98, { font: SCRIPT, color: dark ? '#ff6f98' : '#d83a64', edge: dark ? '#ff6f98' : '#d83a64', edgeW: 0.09 });
};
export const cityOf: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  type(g, 'CITY OF', w / 2, h / 2, w * 0.98, h * 0.94, { font: SANS, color: dark ? '#ffffff' : '#e8eaf0', edge: '#50545c', edgeW: 0.05 });
};
/** Three four-pointed stars. */
export const stars: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0.36, 0.3, 0.3, '#e8322c'], [0.62, 0.62, 0.36, dark ? '#ffd84a' : '#f0b41c'], [0.2, 0.74, 0.17, '#3aa0e8']] as const) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const q = i % 2 ? r * 0.26 : r;
      g.lineTo(w * x + Math.sin((i * TAU) / 8) * q * w, h * y - Math.cos((i * TAU) / 8) * q * h * (i % 4 ? 0.72 : 1));
    }
    g.fill();
  }
};

// ---- the games on the ground

const WHEEL_ORDER = ['0', '28', '9', '26', '30', '11', '7', '20', '32', '17', '5', '22', '34', '15', '3', '24', '36', '13', '1', '00', '27', '10', '25', '29', '12', '8', '19', '31', '18', '6', '21', '33', '16', '4', '23', '35', '14', '2'];
/** An American wheel, 38 pockets. */
export const wheel: Paint = (g, w, h, dark) => {
  const k = dark ? 0.55 : 1;
  const [cx, R] = [w / 2, w * 0.495];
  g.clearRect(0, 0, w, h);
  disc(g, shade('#e6dfcc', k), cx, cx, R);
  WHEEL_ORDER.forEach((n, i) => {
    const [a0, a1] = [((i - 0.5) / 38) * TAU, ((i + 0.5) / 38) * TAU];
    g.fillStyle = shade(n === '0' || n === '00' ? '#12703a' : i % 2 ? '#1c1c20' : '#b81c26', k);
    g.beginPath();
    g.arc(cx, cx, R * 0.965, a0 - Math.PI / 2, a1 - Math.PI / 2);
    g.arc(cx, cx, R * 0.72, a1 - Math.PI / 2, a0 - Math.PI / 2, true);
    g.fill();
    g.strokeStyle = shade('#e6dfcc', k);
    g.lineWidth = w * 0.004;
    g.stroke();
    g.save();
    g.translate(cx, cx);
    g.rotate((i / 38) * TAU);
    type(g, n, 0, -R * 0.87, R * 0.1, R * 0.12, { font: SANS, color: shade('#f4f0e4', k) });
    g.restore();
  });
  for (let i = 0; i < 8; i++) {
    g.fillStyle = shade(i % 2 ? '#d2c8ae' : '#f0ead8', k);
    g.beginPath();
    g.moveTo(cx, cx);
    g.arc(cx, cx, R * 0.7, (i / 8) * TAU, ((i + 1) / 8) * TAU);
    g.fill();
  }
  for (const [r, c] of [[0.27, '#1c1c20'], [0.24, '#f4f0e4'], [0.15, '#1c1c20'], [0.12, '#e8d02c']] as const) disc(g, shade(c, k), cx, cx, R * r);
};

/** The felt of a craps table, read from the tip of the corner. */
export const felt: Paint = (g, w, h, dark) => {
  const k = dark ? 0.55 : 1;
  fill(g, shade('#1c6a3c', k), 0, 0, w, h);
  const r = run(3);
  for (let i = 0; i < 260; i++) fill(g, 'rgba(0,0,0,0.05)', r() * w, r() * h, 5, 5);
  g.strokeStyle = shade('#eef0e8', k);
  g.lineWidth = w * 0.02;
  g.strokeRect(w * 0.05, h * 0.02, w * 0.9, h * 0.96);
  g.strokeRect(w * 0.05, h * 0.02, w * 0.27, h * 0.96);
  g.save();
  g.translate(w * 0.185, h / 2);
  g.rotate(-Math.PI / 2);
  type(g, 'PASS LINE', 0, 0, h * 0.86, w * 0.17, { font: HEAVY, color: shade('#eef0e8', k) });
  g.restore();
  ['COME', 'FIELD', 'LUCKY 7'].forEach((t, i) => {
    type(g, t, w * 0.63, h * (0.18 + i * 0.32), w * 0.5, h * 0.09, { font: HEAVY, color: shade(i === 2 ? '#f0c23a' : '#eef0e8', k) });
    if (i) fill(g, shade('#eef0e8', k), w * 0.32, h * (0.02 + i * 0.32), w * 0.63, h * 0.006);
  });
};

/** One face of a red die with `n` pips. */
export const die = (n: number): Paint => (g, w, h, dark) => {
  const k = dark ? 0.7 : 1;
  fill(g, shade('#a8141c', k), 0, 0, w, h);
  fill(g, shade('#d4202a', k), w * 0.03, h * 0.03, w * 0.94, h * 0.94);
  const [a, m, z] = [0.24, 0.5, 0.76];
  const spots = { 1: [[m, m]], 2: [[a, a], [z, z]], 3: [[a, a], [m, m], [z, z]], 4: [[a, a], [z, a], [a, z], [z, z]], 5: [[a, a], [z, a], [m, m], [a, z], [z, z]], 6: [[a, a], [z, a], [a, m], [z, m], [a, z], [z, z]] }[n] ?? [];
  for (const [x, y] of spots) disc(g, shade('#fbf8f0', k), w * x, h * y, w * 0.11);
};

/** The edge of a stack of `n` chips, once round. */
export const chipEdge = (color: string, n: number): Paint => (g, w, h, dark) => {
  const k = dark ? 0.7 : 1;
  for (let j = 0; j < n; j++) {
    const y = (j * h) / n;
    fill(g, shade(color, k), 0, y, w, h / n);
    for (let i = 0; i < 12; i++) fill(g, shade('#f2efe6', k), ((i + (j % 2) * 0.5) * w) / 12, y + (h / n) * 0.06, w / 26, (h / n) * 0.88);
    fill(g, 'rgba(0,0,0,0.45)', 0, y, w, Math.max(1.5, (h / n) * 0.07));
  }
};
export const chipTop = (color: string): Paint => (g, w, h, dark) => {
  const k = dark ? 0.7 : 1;
  g.clearRect(0, 0, w, h);
  disc(g, shade(color, k), w / 2, h / 2, w * 0.495);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = shade('#f2efe6', k);
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.495, (i / 12) * TAU, ((i + 0.45) / 12) * TAU);
    g.arc(w / 2, h / 2, w * 0.38, ((i + 0.45) / 12) * TAU, (i / 12) * TAU, true);
    g.fill();
  }
  disc(g, shade('#f2efe6', k), w / 2, h / 2, w * 0.33);
  type(g, 'Las Vegas', w / 2, h / 2, w * 0.56, h * 0.2, { font: SCRIPT, color: '#1c1c22' });
};

// ---- the walls

const BANDS = ['#d8203c', '#f0702c', '#1f4a78', '#f4a83c', '#8c1c4c', '#e8483c', '#2a9c98', '#c43468', '#f8c860', '#233a68'] as const;
/** The Arts Factory's front on Charleston, 48.6 metres: slanting bands of colour over a row of shop windows, the letters across them. `from`..`to`: the part of it. */
export const loveFront = (from: number, to: number): Paint => (g, w, h, dark) => {
  const W = w / (to - from);
  const m = h / 7.4;
  const k = dark ? 0.52 : 0.96;
  g.save();
  g.translate(-from * W, 0);
  fill(g, shade('#c8283c', k), 0, 0, W, h);
  const r = run(23);
  let x = -h * 1.6;
  for (let i = 0; x < W + h; i++) {
    const wide = (1.6 + r() * 3.6) * m;
    g.fillStyle = shade(BANDS[i % BANDS.length], k);
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(x + wide, h);
    g.lineTo(x + wide + h * 1.7, 0);
    g.lineTo(x + h * 1.7, 0);
    g.fill();
    x += wide;
  }
  // the windows and doors under a pale lintel
  const y0 = h - 3 * m;
  for (let i = 0; i < 12; i++) {
    const px = (1.6 + i * 3.92) * m;
    fill(g, dark ? '#2c1c14' : '#e4ded2', px - 0.12 * m, y0 - 0.12 * m, 3.1 * m, 3.12 * m);
    const lit = dark && i % 5 !== 3;
    const f = g.createLinearGradient(0, y0, 0, h);
    f.addColorStop(0, dark ? (lit ? '#ffd9a0' : '#1c2028') : '#5a6e7c');
    f.addColorStop(1, dark ? (lit ? '#c8864a' : '#12141a') : '#26303a');
    g.fillStyle = f;
    g.fillRect(px, y0, 2.86 * m, 3 * m);
    if (i % 4 === 1) {
      // a pair of doors with their bars
      fill(g, dark ? '#120c0a' : '#2a2c30', px + 1.39 * m, y0, 0.08 * m, 3 * m);
      for (const q of [1.22, 1.58]) fill(g, '#c8ccd2', px + q * m, y0 + 1.3 * m, 0.06 * m, 0.7 * m);
    } else {
      // pictures on the walls inside
      for (let j = 0; j < 3; j++) {
        const q = px + (0.22 + j * 0.9) * m;
        fill(g, dark ? '#fff4e0' : '#e8e4da', q, y0 + (0.7 + r() * 0.3) * m, 0.66 * m, 0.86 * m);
        fill(g, BANDS[Math.floor(r() * BANDS.length)], q + 0.08 * m, y0 + 1.06 * m, 0.5 * m, 0.42 * m);
      }
      fill(g, dark ? 'rgba(0,0,0,0.35)' : 'rgba(210,228,238,0.25)', px, y0, 0.9 * m, 3 * m);
    }
  }
  for (const [t, a, b] of [['LOVE', 0.05, 0.36], ['LAS VEGAS', 0.41, 0.97]] as const) {
    type(g, t, ((a + b) / 2) * W, h * 0.32, (b - a) * W, h * 0.4, { font: HEAVY, color: dark ? '#fff6e4' : '#f8f4ea' });
  }
  g.restore();
};
/** The sign that stands out over the door. */
export const blade: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3020' : '#d8b08c', 0, 0, w, h);
  g.strokeStyle = dark ? '#ffdca8' : '#7a4a2c';
  g.lineWidth = w * 0.03;
  g.strokeRect(w * 0.04, h * 0.02, w * 0.92, h * 0.96);
  const ink = dark ? '#ffe8c4' : '#3a2418';
  type(g, 'THE', w / 2, h * 0.14, w * 0.4, h * 0.1, { font: SANS, color: ink });
  type(g, 'ARTS', w / 2, h * 0.32, w * 0.76, h * 0.2, { font: HEAVY, color: ink });
  type(g, 'FACTORY', w / 2, h * 0.52, w * 0.8, h * 0.15, { font: HEAVY, color: ink });
  type(g, '107', w / 2, h * 0.8, w * 0.6, h * 0.2, { font: HEAVY, color: dark ? '#ffb060' : '#a8302c' });
};

/** What shows inside one letter of the postcard: `n` picks it. */
function view(g: Ctx, n: number, x: number, y: number, w: number, h: number): void {
  const sky = (a: string, b: string): void => {
    const f = g.createLinearGradient(0, y, 0, y + h);
    f.addColorStop(0, a);
    f.addColorStop(1, b);
    g.fillStyle = f;
    g.fillRect(x, y, w, h);
  };
  const hills = (c: string, at: number, up: number, k: number): void => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, y + h);
    for (let i = 0; i <= 12; i++) g.lineTo(x + (i * w) / 12, y + h * (at - up * Math.abs(Math.sin(i * k + n))));
    g.lineTo(x + w, y + h);
    g.fill();
  };
  if (n < 3) {
    // sundown behind the tower
    sky('#f8a82c', '#d8401c');
    hills('#a8341c', 0.62, 0.16, 0.9);
    hills('#5c1c14', 0.82, 0.12, 1.7);
    if (n === 0) {
      fill(g, '#2c1010', x + w * 0.3, y + h * 0.24, w * 0.06, h * 0.7);
      fill(g, '#2c1010', x + w * 0.2, y + h * 0.2, w * 0.26, h * 0.06);
      fill(g, '#2c1010', x + w * 0.325, y + h * 0.06, w * 0.014, h * 0.16);
    }
  } else if (n === 3) {
    // dice and cards on the felt
    fill(g, '#14643a', x, y, w, h);
    for (const [u, v, s] of [[0.1, 0.06, 0.3], [0.56, 0.03, 0.34], [0.26, 0.42, 0.3], [0.42, 0.74, 0.24]] as const) {
      fill(g, '#c81c28', x + u * w, y + v * h, s * w, s * w);
      for (const q of [0.25, 0.5, 0.75]) disc(g, '#ffffff', x + (u + s * q) * w, y + v * h + s * q * w, s * w * 0.09);
    }
    fill(g, '#fbf8f0', x + w * 0.6, y + h * 0.44, w * 0.3, h * 0.32);
    type(g, 'A♠', x + w * 0.75, y + h * 0.6, w * 0.22, h * 0.14, { font: SANS, color: '#14141a' });
  } else if (n === 4) {
    // old neon
    sky('#2a1450', '#c83c8c');
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = ['#ffd84a', '#5ae0f0', '#ff6fa8', '#ffffff', '#8cf06a'][i];
      g.lineWidth = w * 0.045;
      g.beginPath();
      g.arc(x + w * 0.5, y + h * 1.02, w * (0.28 + i * 0.17), Math.PI, TAU);
      g.stroke();
    }
    disc(g, '#ffe89a', x + w * 0.72, y + h * 0.16, w * 0.09);
  } else if (n === 5) {
    // Red Rock
    sky('#4aa0dc', '#cfe6f4');
    hills('#b84c28', 0.5, 0.3, 1.1);
    hills('#7c2c18', 0.78, 0.2, 2.1);
    for (let i = 0; i < 7; i++) disc(g, '#3c6a34', x + ((i + 0.5) * w) / 7, y + h * 0.95, w * 0.07);
  } else if (n === 6) {
    // the lake and the dam
    sky('#5ab0e4', '#e4f0f4');
    hills('#a87848', 0.44, 0.2, 1.4);
    fill(g, '#2468a8', x, y + h * 0.42, w, h * 0.24);
    g.fillStyle = '#e8e0cc';
    g.beginPath();
    g.moveTo(x + w * 0.1, y + h * 0.58);
    g.quadraticCurveTo(x + w * 0.5, y + h * 0.7, x + w * 0.9, y + h * 0.58);
    g.lineTo(x + w * 0.72, y + h);
    g.lineTo(x + w * 0.28, y + h);
    g.fill();
  } else {
    // a tabby with a cigarette, by night
    sky('#101c4c', '#2c3c8c');
    for (let i = 0; i < 9; i++) disc(g, '#fff4c8', x + ((i * 37) % 100) * 0.01 * w, y + ((i * 23) % 60) * 0.01 * h, w * 0.012);
    const [cx, cy, q] = [x + w * 0.5, y + h * 0.56, w * 0.27];
    g.fillStyle = '#a87844';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + s * q * 0.25, cy - q * 0.8);
      g.lineTo(cx + s * q * 0.95, cy - q * 1.55);
      g.lineTo(cx + s * q, cy - q * 0.3);
      g.fill();
    }
    g.beginPath();
    g.ellipse(cx, cy, q * 1.08, q * 0.95, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(cx, y + h * 1.02, q * 1.35, h * 0.26, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#4a3018';
    g.lineWidth = q * 0.13;
    for (const s of [-0.4, 0, 0.4]) {
      g.beginPath();
      g.moveTo(cx + s * q, cy - q * 0.9);
      g.lineTo(cx + s * q * 0.8, cy - q * 0.45);
      g.stroke();
    }
    for (const s of [-1, 1]) {
      disc(g, '#d8f07a', cx + s * q * 0.42, cy - q * 0.05, q * 0.2);
      disc(g, '#101014', cx + s * q * 0.42, cy - q * 0.05, q * 0.1);
    }
    fill(g, '#fbf8f0', cx + q * 0.1, cy + q * 0.48, q * 1.15, q * 0.15);
    disc(g, '#ff7a2c', cx + q * 1.3, cy + q * 0.55, q * 0.12);
  }
}

/** The postcard on the wall at Main and Colorado: a picture in every letter. */
export const postcard: Paint = (g, w, h, dark) => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, '#c49cdc');
  f.addColorStop(0.55, '#e4cdf0');
  f.addColorStop(1, '#b488d0');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  for (const [c, at, up, k] of [['#9a6cc0', 0.62, 0.09, 0.8], ['#6c3c98', 0.76, 0.08, 1.3]] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h);
    for (let i = 0; i <= 16; i++) g.lineTo((i * w) / 16, h * (at - up * Math.sin(i * k)));
    g.lineTo(w, h);
    g.fill();
  }
  // the letters are painted on a sheet of their own, cut to their shape, and laid on
  const line = (text: string, first: number, cx: number, cy: number, tw: number, th: number, turn: number): void => {
    const c = document.createElement('canvas');
    const [cw, ch] = [Math.ceil(tw * 1.1), Math.ceil(th * 1.2)];
    [c.width, c.height] = [cw, ch];
    const q = c.getContext('2d') as Ctx;
    type(q, text, cw / 2, ch / 2, tw, th, { font: HEAVY, color: '#ffffff' });
    q.globalCompositeOperation = 'source-atop';
    const each = tw / text.length;
    q.save();
    q.beginPath();
    for (let i = 0; i < text.length; i++) view(q, first + i, (cw - tw) / 2 + i * each, (ch - th) / 2, each + 1, th);
    q.restore();
    g.save();
    g.translate(cx, cy);
    g.rotate(turn);
    for (let i = 14; i > 0; i--) type(g, text, i * h * 0.006, i * h * 0.007, tw, th, { font: HEAVY, color: i > 11 ? '#8c0f1a' : '#d81c26', edge: i > 11 ? '#8c0f1a' : '#d81c26', edgeW: 0.12 });
    type(g, text, 0, 0, tw, th, { font: HEAVY, color: '#ffffff', edge: '#14141a', edgeW: 0.16 });
    type(g, text, 0, 0, tw, th, { font: HEAVY, color: '#ffffff', edge: '#ffffff', edgeW: 0.07 });
    g.drawImage(c, -cw / 2, -ch / 2);
    g.restore();
  };
  line('LAS', 0, w * 0.6, h * 0.27, w * 0.34, h * 0.29, -0.03);
  line('VEGAS', 3, w * 0.5, h * 0.62, w * 0.78, h * 0.38, -0.05);
  // the balloon, and two stars
  g.fillStyle = '#8c1c2c';
  g.beginPath();
  g.moveTo(w * 0.2, h * 0.04);
  g.lineTo(w * 0.25, h * 0.2);
  g.lineTo(w * 0.33, h * 0.02);
  g.lineTo(w * 0.27, h * 0.38);
  g.lineTo(w * 0.24, h * 0.46);
  g.fill();
  fillAt(g, '#fbf9f4', w * 0.245, h * 0.2, w * 0.125, h * 0.115);
  type(g, 'GREETINGS', w * 0.245, h * 0.165, w * 0.19, h * 0.085, { font: HEAVY, color: '#14141a' });
  type(g, 'from', w * 0.245, h * 0.25, w * 0.08, h * 0.08, { font: SCRIPT, color: '#14141a' });
  g.fillStyle = '#ffffff';
  for (const [x, y, r] of [[0.86, 0.2, 0.075], [0.8, 0.32, 0.045]] as const) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const q = i % 2 ? r * 0.14 : r;
      g.lineTo(w * x + Math.sin((i * TAU) / 8) * q * w * 0.8, h * y - Math.cos((i * TAU) / 8) * q * w * 1.1);
    }
    g.fill();
  }
  // courses of block, and the wall by the light of the street
  g.fillStyle = 'rgba(30,10,40,0.08)';
  for (let y = 0; y < h; y += h / 34) g.fillRect(0, y, w, 1);
  if (dark) fill(g, 'rgba(10,4,24,0.5)', 0, 0, w, h);
};
/** A plain painted wall with a few big shapes on it, one look to a seed. */
export const shapes = (base: string, seed: number): Paint => (g, w, h, dark) => {
  const k = dark ? 0.4 : 1;
  const r = run(seed);
  fill(g, shade(base, k), 0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const c = shade(BANDS[Math.floor(r() * BANDS.length)], k);
    const [x, y, q] = [r() * w, h * (0.2 + r() * 0.7), h * (0.18 + r() * 0.34)];
    if (i % 3 === 0) disc(g, c, x, y, q);
    else if (i % 3 === 1) {
      g.strokeStyle = c;
      g.lineWidth = q * 0.34;
      g.beginPath();
      g.arc(x, y, q, r() * TAU, r() * TAU + 2.6);
      g.stroke();
    } else {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - q, y + q * 0.7);
      g.lineTo(x + q, y + q * 0.5);
      g.lineTo(x + q * 0.1, y - q);
      g.fill();
    }
  }
};

/** The round board under the small showgirls. */
export const board18b: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const [cx, R] = [w / 2, w * 0.495];
  disc(g, '#5c6068', cx, cx, R);
  disc(g, '#74787f', cx, cx, R * 0.95);
  for (const [i, ch] of [...'ARTS DISTRICT'].entries()) {
    g.save();
    g.translate(cx, cx);
    g.rotate((i - 6) * 0.165);
    type(g, ch, 0, -R * 0.83, R * 0.15, R * 0.19, { font: HEAVY, color: dark ? '#ffffff' : '#eef0f4' });
    g.restore();
  }
  const tube = dark ? '#ffe23a' : '#e0c028';
  for (const [c, l] of [[dark ? 'rgba(255,170,30,0.55)' : 'rgba(0,0,0,0.25)', 0.1], [tube, 0.055], [dark ? '#fffbd0' : '#f8e88c', 0.02]] as const) {
    g.strokeStyle = c;
    g.lineWidth = R * l;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(cx, cx * 1.06, R * 0.66, 0, TAU);
    // 1, 8, b in one line's thickness
    g.moveTo(cx - R * 0.5, cx * 0.86);
    g.lineTo(cx - R * 0.36, cx * 0.76);
    g.lineTo(cx - R * 0.36, cx * 1.42);
    g.moveTo(cx + R * 0.13, cx * 0.88);
    g.arc(cx - R * 0.02, cx * 0.88, R * 0.15, 0, TAU);
    g.moveTo(cx + R * 0.2, cx * 1.24);
    g.arc(cx - R * 0.02, cx * 1.24, R * 0.22, 0, TAU);
    g.moveTo(cx + R * 0.3, cx * 0.74);
    g.lineTo(cx + R * 0.3, cx * 1.24);
    g.arc(cx + R * 0.47, cx * 1.24, R * 0.17, Math.PI, Math.PI * 3);
    g.stroke();
  }
};

/** What runs up a paintbrush: bands of colour behind upright glass tubes; twice as tall as wide it repeats. */
export const tubes = (g: Ctx, w: number, h: number, lit: boolean): void => {
  const bands = ['#7a3cff', '#28e070', '#ffc42c', '#2c8cff', '#20e0d8', '#ff4aa8'];
  const f = g.createLinearGradient(0, 0, 0, h);
  bands.forEach((c, i) => {
    f.addColorStop(i / bands.length, lit ? c : shade(c, 0.9));
    f.addColorStop((i + 0.72) / bands.length, lit ? c : shade(c, 0.9));
  });
  f.addColorStop(1, lit ? bands[0] : shade(bands[0], 0.9));
  if (lit) g.fillStyle = f;
  else g.fillStyle = '#b8c0cc';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    fill(g, lit ? 'rgba(0,0,0,0.72)' : 'rgba(40,46,56,0.75)', (i * w) / 16, 0, w / 60, h);
    fill(g, 'rgba(255,255,255,0.3)', (i * w) / 16 + w / 34, 0, w / 90, h);
  }
};
