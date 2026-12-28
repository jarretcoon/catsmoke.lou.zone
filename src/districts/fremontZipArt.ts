// The painted things of SlotZilla (fremontSlotzilla.ts): the slot machine's glass, the showgirls beside it, the neon palm and flamingo at its foot. By day and by night.
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

const fill = (g: Ctx, x: number, y: number, w: number, h: number, c: string): void => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const disc = (g: Ctx, x: number, y: number, r: number, c: string): void => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const lit = (dark: boolean, night: string, day: string): string => (dark ? night : day);

/** A line of neon: a dead pale tube by day, glowing by night. */
function neon(g: Ctx, dark: boolean, color: string, width: number, draw: (g: Ctx) => void): void {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  draw(g);
  g.strokeStyle = color;
  g.lineWidth = width;
  if (dark) {
    g.shadowColor = color;
    g.shadowBlur = width * 3;
  }
  g.stroke();
  if (dark) {
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = width * 0.4;
    g.stroke();
  }
  g.restore();
}
function bulbs(g: Ctx, dark: boolean, pts: readonly (readonly [number, number])[], r: number): void {
  for (const [x, y] of pts) {
    if (dark) disc(g, x, y, r * 2.1, 'rgba(255,210,120,0.4)');
    disc(g, x, y, r, dark ? '#fff6d8' : '#fff0c4');
  }
}

/** The monster's red hide: round scales, one row over the next. */
export const scales: Paint = (g, w, h, dark) => {
  fill(g, 0, 0, w, h, lit(dark, '#7c1020', '#7a1420'));
  const r = 7;
  for (let y = -r, n = 0; y < h + r; y += r * 0.95, n++) for (let x = (n % 2) * r; x < w + r; x += r * 2) {
    const k = (x * 7 + n * 13) % 5;
    disc(g, x, y, r * 0.96, lit(dark, ['#d32a3c', '#c22034', '#dc3444', '#b81c30', '#ca2638'][k], ['#a81e2e', '#9c1a2a', '#b32434', '#921726', '#a21c2c'][k]));
    g.strokeStyle = 'rgba(40,0,8,0.55)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(x, y, r * 0.96, 0.1, Math.PI - 0.1);
    g.stroke();
  }
};

/** SLOTZILLA in its jagged letters, green running down into yellow, bulbs all over them. */
export const name: Paint = (g, w, h, dark) => {
  scales(g, w, h, dark);
  const text = 'SLOTZILLA';
  const wide = [1, 0.86, 1, 0.92, 1.12, 0.5, 0.82, 0.86, 1.06];
  const all = wide.reduce((s, n) => s + n, 0);
  const [x0, span] = [w * 0.08, w * 0.84];
  let t = 0;
  // (a violet shadow of claws under the word)
  g.fillStyle = lit(dark, '#5a34c8', '#2a1c5e');
  g.beginPath();
  g.moveTo(w * 0.06, h * 0.7);
  for (let i = 0; i <= 14; i++) g.lineTo(w * (0.06 + (0.88 * i) / 14), h * (i % 2 ? 0.76 : 0.93));
  g.lineTo(w * 0.94, h * 0.66);
  g.fill();
  const grade = g.createLinearGradient(0, -52, 0, 40);
  grade.addColorStop(0, lit(dark, '#16e05a', '#0f9a3e'));
  grade.addColorStop(0.5, lit(dark, '#a8ff3a', '#7ec21e'));
  grade.addColorStop(1, lit(dark, '#fff23a', '#f2d21a'));
  for (const [i, ch] of [...text].entries()) {
    const cx = x0 + ((t + wide[i] / 2) / all) * span;
    t += wide[i];
    const bend = Math.abs(i - 4) / 4;
    const high = h * (0.8 - (1 - bend) * 0.1 + (i % 2) * 0.05);
    g.save();
    g.translate(cx, h * (0.5 + bend * 0.02 + (i % 2 ? 0.02 : -0.02)));
    g.rotate((i - 4) * 0.018);
    g.font = "900 100px Impact, 'Arial Black', sans-serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.scale(((span / all) * wide[i] * 1.02) / Math.max(1, g.measureText(ch).width), high / 92);
    g.lineJoin = 'miter';
    g.lineWidth = 15;
    g.strokeStyle = lit(dark, '#2a0838', '#1c0a2a');
    g.strokeText(ch, 0, 6);
    g.fillStyle = grade;
    g.fillText(ch, 0, 6);
    g.restore();
    bulbs(g, dark, [-0.24, -0.08, 0.08, 0.24].map((q) => [cx + (i % 2 ? 2 : -2), h * (0.5 + q)] as const), 1.7);
  }
};

/** Three reels in the red: a cherry, a bar, a seven. */
export const reels: Paint = (g, w, h, dark) => {
  scales(g, w, h, dark);
  for (let i = 0; i < 3; i++) {
    const [x, y, a, t] = [w * (0.13 + i * 0.27), h * 0.1, w * 0.2, h * 0.8];
    fill(g, x - 4, y - 4, a + 8, t + 8, '#17181c');
    const shine = g.createLinearGradient(0, y, 0, y + t);
    for (const [k, c] of [[0, '#8a8478'], [0.3, '#fffaf0'], [0.7, '#fffaf0'], [1, '#7c776c']] as const) shine.addColorStop(k, c);
    g.fillStyle = shine;
    g.fillRect(x, y, a, t);
    const cx = x + a / 2;
    if (i === 0) {
      g.strokeStyle = '#2f7a2c';
      g.lineWidth = 3.4;
      g.beginPath();
      g.moveTo(cx - 14, y + t * 0.68);
      g.quadraticCurveTo(cx - 8, y + t * 0.3, cx + 10, y + t * 0.18);
      g.quadraticCurveTo(cx + 14, y + t * 0.4, cx + 16, y + t * 0.62);
      g.stroke();
      for (const [q, p] of [[-15, 0.72], [16, 0.66]] as const) {
        disc(g, cx + q, y + t * p, t * 0.17, '#c8141f');
        disc(g, cx + q - 4, y + t * (p - 0.06), t * 0.04, '#ffd0cc');
      }
    } else if (i === 1) {
      for (const p of [0.3, 0.68]) {
        fill(g, x + 6, y + t * (p - 0.13), a - 12, t * 0.27, '#1b2a66');
        type(g, 'BAR', cx, y + t * p, a - 22, t * 0.24, { font: HEAVY, color: '#ffffff' });
      }
    } else type(g, '7', cx, y + t * 0.5, a * 0.7, t * 0.92, { font: SERIF, color: '#d3121f', edge: '#4a0408', edgeW: 0.07 });
  }
};

/** What it pays: nothing, mostly. */
export const pays: Paint = (g, w, h, dark) => {
  fill(g, 0, 0, w, h, lit(dark, '#fff2c4', '#f0e4bc'));
  const rows = [['3 CATS', '7 LIVES'], ['3 CIGS', '1 COUGH'], ['3 PALMS', 'SHADE'], ['ANY TWO', 'NOTHING'], ['ANY ONE', 'NOTHING'], ['777', 'A WEDDING'], ['3 BUSES', 'A SEAT'], ['3 MOMS', 'A CALL'], ['LEMONS', 'A LAWYER']] as const;
  for (const [i, [a, b]] of rows.entries()) {
    const [x, y] = [w * (0.01 + Math.floor(i / 3) * 0.333), h * (0.05 + (i % 3) * 0.32)];
    fill(g, x, y, w * 0.315, h * 0.26, ['#d23a2a', '#e8a81c', '#c22a5a'][(i + Math.floor(i / 3)) % 3]);
    type(g, a, x + w * 0.082, y + h * 0.135, w * 0.14, h * 0.2, { font: HEAVY, color: '#ffffff' });
    type(g, b, x + w * 0.235, y + h * 0.135, w * 0.14, h * 0.2, { font: NARROW, color: '#fff6c8' });
  }
};

/** A gold coin with a paw on it. */
export const coin: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const [c, r] = [w / 2, w * 0.48];
  disc(g, c, h / 2, r, lit(dark, '#d88a12', '#b0740e'));
  disc(g, c, h / 2, r * 0.9, lit(dark, '#ffd23c', '#eab021'));
  disc(g, c, h / 2, r * 0.74, lit(dark, '#e69e18', '#c4850f'));
  disc(g, c, h / 2, r * 0.7, lit(dark, '#ffc62c', '#dfa51b'));
  const ink = lit(dark, '#9a5a04', '#8a5404');
  g.fillStyle = ink;
  g.beginPath();
  g.ellipse(c, h * 0.6, r * 0.27, r * 0.22, 0, 0, Math.PI * 2);
  g.fill();
  for (const [x, y] of [[-0.34, -0.02], [-0.13, -0.24], [0.13, -0.24], [0.34, -0.02]] as const) disc(g, c + r * x, h * 0.5 + r * y, r * 0.11, ink);
};

/** The palm of tubes on its cloud, two dice by it. */
export const palm: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const [cx, cy] = [w * 0.5, h * 0.27];
  // the trunk: a teal zigzag
  for (let i = 0; i < 17; i++) {
    const [y, x] = [cy + ((h * 0.9 - cy) * i) / 17, cx - Math.sin((i / 17) * 2.4) * w * 0.12 + w * 0.02];
    const [q, d] = [w * (0.05 + i * 0.0016), (h * 0.63) / 17];
    g.fillStyle = i % 2 ? lit(dark, '#2fd8d0', '#1f9a98') : lit(dark, '#1aa8b4', '#157a86');
    g.beginPath();
    g.moveTo(x - q, y);
    g.lineTo(x + q, y + d * 0.35);
    g.lineTo(x + q * 0.9, y + d * 1.15);
    g.lineTo(x - q * 1.1, y + d * 0.9);
    g.fill();
  }
  // the crown: long leaves with a bright rib and a toothed edge
  for (const [a, l] of [[-2.9, 1], [-2.45, 1.05], [-1.95, 0.98], [-1.35, 0.98], [-0.8, 1.05], [-0.32, 1], [0.25, 0.82], [2.85, 0.82]] as const) {
    const [ex, ey] = [cx + Math.cos(a) * w * 0.47 * l, cy + Math.sin(a) * w * 0.44 * l + w * 0.17];
    const [mx, my] = [cx + Math.cos(a) * w * 0.3 * l, cy + Math.sin(a) * w * 0.52 * l];
    const leaf = (k: number): void => {
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(mx, my - w * k, ex, ey);
      g.quadraticCurveTo(mx + w * 0.02, my + w * k * 1.6, cx, cy + 4);
    };
    leaf(0.1);
    g.fillStyle = lit(dark, '#0f8a3a', '#0c5a2a');
    g.fill();
    leaf(0.055);
    g.fillStyle = lit(dark, '#3cf06a', '#2f9e48');
    g.fill();
    neon(g, dark, lit(dark, '#d8ff6a', '#bfe07a'), 2, (q) => {
      q.moveTo(cx, cy);
      q.quadraticCurveTo(mx, my + w * 0.02, ex, ey);
    });
  }
  for (const [x, y] of [[-9, 6], [8, 8], [-1, 15]] as const) {
    disc(g, cx + x, cy + y, 9, lit(dark, '#8a4a24', '#5c321a'));
    disc(g, cx + x - 3, cy + y - 3, 2.4, '#c98a54');
  }
  // the cloud it grows out of
  for (const [x, r] of [[0.24, 0.13], [0.42, 0.17], [0.62, 0.15], [0.78, 0.1]] as const) disc(g, w * x, h * 0.945, w * r, lit(dark, '#e8fbff', '#dfe9ec'));
  fill(g, w * 0.14, h * 0.955, w * 0.72, h * 0.035, lit(dark, '#e8fbff', '#dfe9ec'));
  for (const [x, y, s, a] of [[0.17, 0.62, 0.105, -0.25], [0.84, 0.7, 0.115, 0.3]] as const) die(g, w * x, h * y, w * s, a, dark);
};
/** A red die on a corner, three of its sides showing. */
function die(g: Ctx, x: number, y: number, s: number, turn: number, dark: boolean): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  const k = 0.52;
  const faces = [
    { c: lit(dark, '#ff4050', '#d8202e'), at: (u: number, v: number): [number, number] => [-s + u * 2 * s * 0.96, -s * 0.5 + v * 2 * s * 0.86 + u * s * k * 0.4], pips: [[0.25, 0.25], [0.75, 0.75], [0.5, 0.5], [0.25, 0.75], [0.75, 0.25]] },
    { c: lit(dark, '#c81c30', '#9c1420'), at: (u: number, v: number): [number, number] => [s * 0.92 + u * s * 0.62, -s * 0.29 + v * 2 * s * 0.86 - u * s * 0.55], pips: [[0.5, 0.25], [0.5, 0.75]] },
    { c: lit(dark, '#ff7080', '#ee4250'), at: (u: number, v: number): [number, number] => [-s + u * 2 * s * 0.96 + (1 - v) * s * 0.62, -s * 0.5 + u * s * k * 0.4 - (1 - v) * s * 0.76], pips: [[0.5, 0.5]] },
  ] as const;
  for (const f of faces) {
    g.fillStyle = f.c;
    g.beginPath();
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) g.lineTo(...f.at(u, v));
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,220,210,0.7)';
    g.lineWidth = 1.2;
    g.stroke();
    for (const [u, v] of f.pips) disc(g, ...f.at(u, v), s * 0.15, '#ffffff');
  }
  g.restore();
}

/** The flamingo in its bulbs, one leg up, a die behind it. */
export const flamingo: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  die(g, w * 0.24, h * 0.6, w * 0.2, -0.2, dark);
  const pink = lit(dark, '#ff6a8a', '#e0607a');
  const deep = lit(dark, '#ff3a68', '#b83a56');
  g.lineJoin = g.lineCap = 'round';
  const line = (c: string, width: number, pts: readonly (readonly [number, number])[]): void => {
    g.strokeStyle = c;
    g.lineWidth = width;
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(w * x, h * y);
    g.stroke();
  };
  line(deep, w * 0.035, [[0.6, 0.48], [0.62, 0.72], [0.6, 0.97], [0.5, 0.975]]);
  line(deep, w * 0.035, [[0.66, 0.48], [0.84, 0.66], [0.64, 0.74], [0.68, 0.79]]);
  // the neck: an S up to the bent head
  g.strokeStyle = pink;
  g.lineWidth = w * 0.1;
  g.beginPath();
  g.moveTo(w * 0.42, h * 0.38);
  g.bezierCurveTo(w * 0.1, h * 0.36, w * 0.52, h * 0.16, w * 0.26, h * 0.07);
  g.stroke();
  disc(g, w * 0.25, h * 0.075, w * 0.085, pink);
  g.fillStyle = '#1a1a1e';
  g.beginPath();
  g.moveTo(w * 0.19, h * 0.05);
  g.quadraticCurveTo(w * 0.02, h * 0.09, w * 0.09, h * 0.15);
  g.quadraticCurveTo(w * 0.13, h * 0.11, w * 0.22, h * 0.1);
  g.fill();
  disc(g, w * 0.24, h * 0.066, w * 0.014, '#fff7d0');
  g.fillStyle = pink;
  g.beginPath();
  g.moveTo(w * 0.32, h * 0.4);
  g.bezierCurveTo(w * 0.42, h * 0.24, w * 0.78, h * 0.26, w * 0.99, h * 0.38);
  g.bezierCurveTo(w * 0.86, h * 0.5, w * 0.48, h * 0.56, w * 0.32, h * 0.4);
  g.fill();
  for (let i = 0; i < 4; i++) neon(g, dark, i % 2 ? '#ffd0dc' : deep, 2, (q) => {
    q.moveTo(w * (0.44 + i * 0.03), h * (0.35 + i * 0.027));
    q.quadraticCurveTo(w * 0.68, h * (0.28 + i * 0.04), w * (0.92 - i * 0.04), h * (0.375 + i * 0.02));
  });
  bulbs(g, dark, [[0.62, 0.6], [0.62, 0.68], [0.62, 0.76], [0.61, 0.84], [0.605, 0.92], [0.74, 0.55], [0.8, 0.62], [0.74, 0.7]].map(([x, y]) => [w * x, h * y] as const), 1.8);
};

/** A showgirl cut out of tin: a fan of plumes on her head, plumes behind her, one knee up. */
export const showgirl: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.lineCap = g.lineJoin = 'round';
  const at = (x: number, y: number): [number, number] => [w * x, h * y];
  const plume = (x: number, y: number, a: number, l: number, fat: number, c: string, rim: string): void => {
    g.save();
    g.translate(...at(x, y));
    g.rotate(a);
    g.fillStyle = rim;
    g.beginPath();
    g.ellipse(0, -l * h * 0.5, fat * w, l * h * 0.54, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(0, -l * h * 0.5, fat * w * 0.72, l * h * 0.48, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -l * h * 0.95);
    g.stroke();
    g.restore();
  };
  const [rose, blue, violet, gold] = [lit(dark, '#ff4aa0', '#d8327e'), lit(dark, '#38c8ff', '#2a8fc4'), lit(dark, '#a25aff', '#6f3cc0'), lit(dark, '#ffd84a', '#e0b030')];
  const skin = lit(dark, '#ffc09a', '#e9a37c');
  const shade = lit(dark, '#e08a66', '#c47e5a');
  const limb = (pts: readonly (readonly [number, number, number])[]): void => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      for (const [c, k, dx] of [[shade, 1, 0], [skin, 0.8, -1]] as const) {
        g.strokeStyle = c;
        g.lineWidth = ((a[2] + b[2]) / 2) * w * k;
        g.beginPath();
        g.moveTo(w * a[0] + dx, h * a[1]);
        g.lineTo(w * b[0] + dx, h * b[1]);
        g.stroke();
      }
    }
  };
  // the tail of plumes behind her
  for (const [a, c] of [[2.5, violet], [2.85, blue], [3.2, violet], [3.5, blue], [2.2, rose]] as const) plume(0.42, 0.52, a, 0.27, 0.07, c, gold);
  // the headdress
  for (let i = -4; i <= 4; i++) plume(0.5, 0.165, i * 0.27, 0.165 - Math.abs(i) * 0.008, 0.075, [rose, blue, violet][(i + 6) % 3], i % 2 ? gold : rose);
  // arms: one out with a long glove, one on her hip
  limb([[0.42, 0.285, 0.075], [0.22, 0.31, 0.065]]);
  limb([[0.58, 0.285, 0.075], [0.75, 0.36, 0.065], [0.62, 0.445, 0.055]]);
  g.strokeStyle = violet;
  g.lineWidth = w * 0.072;
  g.beginPath();
  g.moveTo(...at(0.22, 0.31));
  g.lineTo(...at(0.09, 0.235));
  g.lineTo(...at(0.03, 0.215));
  g.stroke();
  // legs: one straight down to a red heel, one bent at the knee
  limb([[0.46, 0.5, 0.17], [0.44, 0.7, 0.12], [0.45, 0.93, 0.07]]);
  limb([[0.56, 0.5, 0.17], [0.86, 0.585, 0.13], [0.7, 0.76, 0.07]]);
  g.fillStyle = lit(dark, '#ff3a48', '#c41c2a');
  for (const [x, y] of [[0.45, 0.94], [0.69, 0.765]] as const) {
    g.beginPath();
    g.moveTo(...at(x + 0.05, y - 0.012));
    g.lineTo(...at(x + 0.05, y + 0.045));
    g.lineTo(...at(x + 0.01, y + 0.02));
    g.lineTo(...at(x - 0.12, y + 0.045));
    g.lineTo(...at(x - 0.04, y - 0.012));
    g.fill();
  }
  // the costume, all sequins
  g.fillStyle = blue;
  g.beginPath();
  g.moveTo(...at(0.39, 0.29));
  g.quadraticCurveTo(...at(0.5, 0.325), ...at(0.61, 0.29));
  g.quadraticCurveTo(...at(0.64, 0.36), ...at(0.575, 0.415));
  g.quadraticCurveTo(...at(0.62, 0.47), ...at(0.65, 0.5));
  g.quadraticCurveTo(...at(0.52, 0.56), ...at(0.5, 0.575));
  g.quadraticCurveTo(...at(0.44, 0.55), ...at(0.36, 0.5));
  g.quadraticCurveTo(...at(0.38, 0.46), ...at(0.425, 0.415));
  g.quadraticCurveTo(...at(0.36, 0.36), ...at(0.39, 0.29));
  g.fill();
  for (let i = 0; i < 46; i++) disc(g, w * (0.42 + ((i * 0.137) % 0.17)), h * (0.315 + ((i * 0.0611) % 0.2)), 1.3, i % 3 ? gold : '#ffffff');
  g.strokeStyle = gold;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(...at(0.38, 0.48));
  g.quadraticCurveTo(...at(0.5, 0.53), ...at(0.64, 0.48));
  g.stroke();
  // neck, face, crown
  limb([[0.5, 0.235, 0.075], [0.5, 0.275, 0.09]]);
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(...at(0.5, 0.198), w * 0.088, h * 0.044, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = gold;
  g.beginPath();
  g.moveTo(...at(0.4, 0.186));
  g.quadraticCurveTo(...at(0.5, 0.122), ...at(0.6, 0.186));
  g.quadraticCurveTo(...at(0.5, 0.162), ...at(0.4, 0.186));
  g.fill();
  for (const s of [-1, 1]) {
    disc(g, w * (0.5 + s * 0.036), h * 0.195, 2, '#2a1a3a');
    g.strokeStyle = '#2a1a3a';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(...at(0.5 + s * 0.02, 0.187));
    g.lineTo(...at(0.5 + s * 0.058, 0.185));
    g.stroke();
    disc(g, w * (0.5 + s * 0.098), h * 0.212, 2.6, gold);
  }
  g.fillStyle = '#d01c3c';
  g.beginPath();
  g.ellipse(...at(0.5, 0.219), w * 0.026, h * 0.005, 0, 0, Math.PI * 2);
  g.fill();
  bulbs(g, dark, Array.from({ length: 9 }, (_, i) => [w * 0.5 + Math.sin((i - 4) * 0.27) * h * 0.158, h * 0.165 - Math.cos((i - 4) * 0.27) * h * 0.158] as const), 2);
};

/** The screen over the way through: whatever is on. */
export const screen: Paint = (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, lit(dark, '#2a1060', '#3a2470'));
  sky.addColorStop(1, lit(dark, '#ff5a3a', '#d8583e'));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  disc(g, w * 0.5, h * 0.72, h * 0.34, lit(dark, '#ffd24a', '#f0c050'));
  g.strokeStyle = 'rgba(20,8,40,0.8)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(0, h * (0.12 + i * 0.05));
    g.lineTo(w, h * (0.4 + i * 0.06));
    g.stroke();
  }
  // somebody small with a tail, flat out on the wire
  g.fillStyle = '#160a24';
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.44, w * 0.09, h * 0.055, 0.14, 0, Math.PI * 2);
  g.fill();
  disc(g, w * 0.59, h * 0.45, h * 0.075, '#160a24');
  for (const s of [0, 0.035]) {
    g.beginPath();
    g.moveTo(w * (0.565 + s), h * 0.4);
    g.lineTo(w * (0.575 + s), h * 0.32);
    g.lineTo(w * (0.6 + s), h * 0.4);
    g.fill();
  }
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.strokeStyle = '#160a24';
  g.beginPath();
  g.moveTo(w * 0.42, h * 0.43);
  g.quadraticCurveTo(w * 0.32, h * 0.42, w * 0.33, h * 0.27);
  g.stroke();
  type(g, 'FLY THE WHOLE STREET', w / 2, h * 0.7, w * 0.88, h * 0.17, { font: HEAVY, color: '#ffffff', edge: '#2a0c3c' });
  type(g, 'IT ONLY GOES DOWN', w / 2, h * 0.88, w * 0.6, h * 0.12, { font: SANS, color: '#ffe88a', edge: '#2a0c3c' });
};

/** The diamond on the Boulevard side. */
export const welcome: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const shape = (k: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(w * (0.02 + k), h * 0.5);
    g.quadraticCurveTo(w * 0.24, h * (0.2 + k), w * 0.5, h * (0.18 + k));
    g.quadraticCurveTo(w * 0.76, h * (0.2 + k), w * (0.98 - k), h * 0.5);
    g.quadraticCurveTo(w * 0.76, h * (0.8 - k), w * 0.5, h * (0.98 - k));
    g.quadraticCurveTo(w * 0.24, h * (0.8 - k), w * (0.02 + k), h * 0.5);
    g.fill();
  };
  shape(0, lit(dark, '#ffb21e', '#c8901c'));
  shape(0.035, lit(dark, '#fffdf4', '#f4f1e6'));
  bulbs(g, dark, Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2;
    const k = 1 / (Math.abs(Math.cos(a)) ** 1.25 + Math.abs(Math.sin(a)) ** 1.25) ** 0.8;
    return [w * (0.5 + Math.cos(a) * 0.465 * k), h * (0.55 + Math.sin(a) * 0.385 * k)] as const;
  }), 2);
  for (const [i, ch] of [...'WELCOME'].entries()) {
    const x = w * (0.245 + i * 0.085);
    disc(g, x, h * 0.13, h * 0.095, lit(dark, '#fffdf4', '#e9e6dc'));
    type(g, ch, x, h * 0.13, h * 0.14, h * 0.15, { font: HEAVY, color: '#c81a24' });
  }
  type(g, 'TO FABULOUS', w * 0.5, h * 0.35, w * 0.36, h * 0.14, { font: SCRIPT, color: '#1f55b8' });
  type(g, 'DOWNTOWN', w * 0.5, h * 0.51, w * 0.6, h * 0.17, { font: HEAVY, color: '#c81a24' });
  type(g, 'LAS VEGAS', w * 0.5, h * 0.67, w * 0.56, h * 0.17, { font: HEAVY, color: '#c81a24' });
  type(g, 'NEVADA', w * 0.5, h * 0.82, w * 0.24, h * 0.1, { font: SANS, color: '#1f55b8' });
};

/** A window onto shelves of shirts, or the ticket desk. */
export const store = (word: string): Paint => (g, w, h, dark) => {
  fill(g, 0, 0, w, h, '#15183a');
  fill(g, w * 0.03, h * 0.2, w * 0.94, h * 0.74, lit(dark, '#ffe2a4', '#3a4660'));
  for (let i = 0; i < 18; i++) {
    const [x, y] = [w * (0.06 + (i % 6) * 0.15), h * (0.26 + Math.floor(i / 6) * 0.22)];
    const c = ['#d8302e', '#2f7ad0', '#2fa052', '#e8a820', '#a03ac8', '#f2eee2'][(i * 5) % 6];
    fill(g, x + w * 0.02, y, w * 0.07, h * 0.15, c);
    fill(g, x, y, w * 0.11, h * 0.05, c);
  }
  for (const x of [0.03, 0.34, 0.655, 0.96]) fill(g, w * x, h * 0.2, w * 0.012, h * 0.74, '#c9ced4');
  fill(g, 0, 0, w, h * 0.19, lit(dark, '#c81c30', '#9c1a2a'));
  type(g, word, w / 2, h * 0.1, w * 0.9, h * 0.13, { font: HEAVY, color: '#fff2b0' });
};
/** The lift's doors. */
export const lift: Paint = (g, w, h, dark) => {
  fill(g, 0, 0, w, h, '#15183a');
  fill(g, w * 0.14, h * 0.24, w * 0.72, h * 0.76, lit(dark, '#b8c0ca', '#9aa2ac'));
  fill(g, w * 0.49, h * 0.24, w * 0.02, h * 0.76, '#4a5058');
  fill(g, w * 0.89, h * 0.52, w * 0.07, h * 0.12, '#c9ced4');
  disc(g, w * 0.925, h * 0.56, w * 0.018, lit(dark, '#ffd24a', '#c8962a'));
  type(g, 'FLY UP HERE', w / 2, h * 0.12, w * 0.9, h * 0.12, { font: HEAVY, color: lit(dark, '#8aff6a', '#d8f0a0') });
};
/** The board along a landing. */
export const landing: Paint = (g, w, h, dark) => {
  fill(g, 0, 0, w, h, lit(dark, '#2a0c3c', '#22102e'));
  fill(g, 0, 0, w, h * 0.07, lit(dark, '#ff3aa0', '#c0307c'));
  fill(g, 0, h * 0.93, w, h * 0.07, lit(dark, '#ff3aa0', '#c0307c'));
  type(g, 'SLOTZILLA', w * 0.27, h * 0.52, w * 0.4, h * 0.62, { font: SLAB, color: lit(dark, '#8aff3a', '#8ac83a') });
  type(g, 'KEEP YOUR PAWS IN', w * 0.735, h * 0.52, w * 0.44, h * 0.44, { font: HEAVY, color: lit(dark, '#ffe45a', '#f0d468') });
};
