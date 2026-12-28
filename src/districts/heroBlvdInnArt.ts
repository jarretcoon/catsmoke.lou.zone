// What is painted on the BLVD's walls (heroBlvdInn.district.ts), after photographs: bricks from cream to rose, blue shutters, doors of brown wood, screens of
// bent wood, clay tiles, dark pavers in a herringbone, the thin letters of the sign.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { BRICK, EAVES, FLOORS } from './heroBlvdInnPlan.ts';
import type { Ctx } from './heroParisKit.ts';
import { SANS, SCRIPT, fill, type } from './placeKit.ts';
import { look, run } from './roadsideKit.ts';
import type { Paint } from './roadsideKit.ts';

const PALE = ['#d8c8ba', '#cdb5a4', '#e2d8cc', '#c4a898', '#b8a49a', '#dccdbf', '#c9b9ad', '#b99a8a', '#d2c4b8'];
const PALE_NIGHT = ['#574b42', '#4d423a', '#61554b', '#453a33', '#4a4038', '#5a4e45', '#51463e', '#43372f', '#574c44'];
const RED = ['#8a4a3a', '#7a4032', '#94564a', '#6a3a30', '#84503e'];
const RED_NIGHT = ['#4a2a20', '#40241c', '#523026', '#38201a', '#472b21'];

const bricks = (g: Ctx, x0: number, y0: number, w: number, h: number, bw: number, bh: number, colors: readonly string[], joint: string, seed: number): void => {
  const r = run(seed);
  fill(g, joint, x0, y0, w, h);
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  for (let j = 0; j * bh < h; j++) for (let i = -1; i * bw < w; i++) fill(g, colors[Math.floor(r() * colors.length)], x0 + (i + (j % 2 ? 0.5 : 0)) * bw + 0.7, y0 + h - (j + 1) * bh + 0.7, bw - 1.4, bh - 1.4);
  g.restore();
};

const shutter = (g: Ctx, x: number, y: number, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#0c141c' : '#24384c', x, y, w, h);
  for (let q = 0; q < 15; q++) fill(g, dark ? '#16222e' : '#3a5570', x + w * 0.1, y + h * (0.05 + q * 0.061), w * 0.8, h * 0.032);
};
const boardsAcross = (g: Ctx, x: number, y: number, w: number, h: number, n: number, dark: boolean, seed: number): void => {
  const r = run(seed);
  for (let q = 0; q < n; q++) fill(g, (dark ? ['#6a3a10', '#74420f', '#5e340e'] : ['#d08828', '#c47c20', '#da9434'])[Math.floor(r() * 3)], x, y + (q * h) / n + 1, w, h / n - 2);
};

/** A brick wall between two bays, two of them side by side, the second the first one in a mirror: a planted window on each floor and its shutter. */
export const brickWall = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'blvd brick', 768, Math.round((384 / BRICK) * EAVES), (g, w, h, dark) => {
  const m = w / 2 / BRICK;
  bricks(g, 0, 0, w, h, 0.42 * m, 0.13 * m, dark ? PALE_NIGHT : PALE, dark ? '#38302a' : '#b4a598', 17);
  for (const i of [0, 1]) FLOORS.forEach((y0) => {
    const foot = h - y0 * m;
    const X = (u: number, wide: number): number => (i ? w - (u + wide) * m : u * m);
    fill(g, dark ? '#2a231e' : '#8f8178', X(0.42, 2.02), foot - 2.26 * m, 2.02 * m, 1.5 * m);
    if (y0) fill(g, dark ? (i ? '#ffc47a' : '#171b20') : '#39444a', X(0.52, 1.82), foot - 2.16 * m, 1.82 * m, 1.4 * m);
    else boardsAcross(g, X(0.52, 1.82), foot - 2.16 * m, 1.82 * m, 1.4 * m, 9, dark, 5 + i);
    shutter(g, X(3.02, 0.86), foot - 2.3 * m, 0.86 * m, 1.76 * m, dark);
  });
  // lamps under the eaves wash the wall at night
  if (dark) for (const x of [0.35, 0.85]) {
    const s = g.createRadialGradient(w * x, 0, 4, w * x, 0, h * 0.7);
    s.addColorStop(0, 'rgba(255,196,120,0.5)');
    s.addColorStop(1, 'rgba(255,180,100,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }
}, { night: 0.75 });

/** The back of the bays, two rooms side by side and two floors: a wooden door with its number, a dark window, a lamp. */
export const roomWall = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'blvd rooms', 640, 448, (g, w, h, dark) => {
  const m = h / EAVES;
  const r = run(77);
  fill(g, dark ? '#4c443a' : '#d9d2c4', 0, 0, w, h);
  FLOORS.forEach((y0, f) => {
    const foot = h - y0 * m;
    for (const i of [0, 1]) {
      const x = i * (w / 2);
      const on = f === 1 ? i === 0 : r() < 0.6;
      fill(g, dark ? '#1c1712' : '#2c2a28', x + w * 0.035, foot - 2.2 * m, w * 0.2, 1.62 * m);
      fill(g, dark ? (on ? '#ffca86' : '#12161c') : '#51636c', x + w * 0.045, foot - 2.12 * m, w * 0.18, 1.46 * m);
      fill(g, dark ? '#2a2018' : '#2c2a28', x + w * 0.134, foot - 2.12 * m, w * 0.006, 1.46 * m);
      fill(g, dark ? '#241a12' : '#4a3222', x + w * 0.275, foot - 2.2 * m, w * 0.13, 2.2 * m);
      fill(g, dark ? '#4a2c14' : '#8a5630', x + w * 0.285, foot - 2.12 * m, w * 0.11, 2.12 * m);
      for (let q = 0; q < 3; q++) fill(g, dark ? '#3c2410' : '#744524', x + w * 0.3, foot - (2 - q * 0.66) * m, w * 0.08, 0.52 * m);
      type(g, `${f + 1}${30 + i + f}`, x + w * 0.44, foot - 1.72 * m, w * 0.05, 0.16 * m, { font: SANS, color: dark ? '#cfc4ae' : '#2c2a28' });
      const [lx, ly] = [x + w * 0.44, foot - 2.02 * m];
      if (dark) {
        const s = g.createRadialGradient(lx, ly, 2, lx, ly, 1.3 * m);
        s.addColorStop(0, 'rgba(255,216,150,0.9)');
        s.addColorStop(1, 'rgba(255,190,110,0)');
        g.fillStyle = s;
        g.fillRect(lx - 1.3 * m, ly - 0.7 * m, 2.6 * m, 2.4 * m);
      }
      fill(g, dark ? '#fff0c8' : '#3a3a3c', lx - 4, ly - 7, 8, 14);
    }
  });
}, { night: 0.85 });

/** Clay tiles, two metres of them up and across: rows of half rounds from brown to rose. */
export const clayTiles = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'blvd tiles', 256, 256, (g, w, h, dark) => {
  const r = run(9);
  const [n, k] = [8, 6];
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) {
    const c = (dark ? [['#2a1a16', '#3c2620'], ['#30201a', '#46302a'], ['#261814', '#38241e']] : [['#7a4438', '#a86a5a'], ['#8a5044', '#b87868'], ['#6e3e34', '#9a6052']])[Math.floor(r() * 3)];
    const s = g.createLinearGradient((i * w) / n, 0, ((i + 1) * w) / n, 0);
    s.addColorStop(0, c[0]);
    s.addColorStop(0.45, c[1]);
    s.addColorStop(1, c[0]);
    g.fillStyle = s;
    g.fillRect((i * w) / n, (j * h) / k, w / n + 1, h / k + 1);
    fill(g, 'rgba(20,8,4,0.4)', (i * w) / n, ((j + 1) * h) / k - 5, w / n, 5);
  }
}, { rough: 0.9 });

/** Dark pavers in a herringbone, 2.4 metres of them: wine, brown and slate, worn to a shine. */
export const pavers = (b: DistrictBuilder): THREE.MeshStandardMaterial => {
  const m = look(b, 'blvd pavers', 384, 384, (g, w, h, dark) => {
    const r = run(23);
    fill(g, dark ? '#191514' : '#40342f', 0, 0, w, h);
    const q = w / 24; // half the width of a paver
    const c = dark ? ['#2b2321', '#33292a', '#27211f', '#2e2726'] : ['#6f5650', '#7e6058', '#625049', '#755c5c', '#5c4c4a', '#866a5e'];
    // (one paver lying and one standing, on steps that close after twelve of them)
    const brick = (x: number, y: number, bw: number, bh: number, col: string): void => {
      for (const dx of [0, w]) for (const dy of [0, h]) fill(g, col, ((x % 24) + 24) % 24 * q - dx + 1, ((y % 24) + 24) % 24 * q - dy + 1, bw * q - 2, bh * q - 2);
    };
    for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) {
      const [x, y] = [j * 2 + i * 4 + 0, j * 2 - i * 4];
      const col = [c[Math.floor(r() * c.length)], c[Math.floor(r() * c.length)]];
      brick(x, y, 4, 2, col[0]);
      brick(x, y + 2, 2, 4, col[1]);
    }
  }, { rough: 0.62 });
  return m;
};

/** A dark red brick wall with a white foot: the office between its windows; four metres by the height of the wall. */
export const officeWall = (b: DistrictBuilder, tall: number): THREE.MeshStandardMaterial => look(b, 'blvd office', 512, Math.round(128 * tall), (g, w, h, dark) => {
  const m = w / 4;
  bricks(g, 0, 0, w, h, 0.3 * m, 0.07 * m, dark ? RED_NIGHT : RED, dark ? '#241814' : '#5a3a30', 31);
  fill(g, dark ? '#4a4840' : '#d9d8cc', 0, 0, w, h - 2.75 * m);
  fill(g, dark ? '#3a3834' : '#cfccc0', 0, h - 0.3 * m, w, 0.3 * m);
  if (dark) for (const x of [0.25, 0.75]) {
    const s = g.createRadialGradient(w * x, h - 3.1 * m, 4, w * x, h - 3.1 * m, 1.9 * m);
    s.addColorStop(0, 'rgba(255,220,160,0.75)');
    s.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }
}, { night: 0.8 });

/** A screen of bent laths in an orange frame, 1.3 metres by 2.3. */
export const laths: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#1a120c' : '#3a2820', 0, 0, w, h);
  const n = 11;
  for (let i = 0; i < n; i++) {
    g.strokeStyle = (dark ? ['#8a7258', '#7c664e'] : ['#d8bc98', '#c4a680'])[i % 2];
    g.lineWidth = w / n / 1.9;
    g.beginPath();
    for (let y = 0; y <= h; y += 6) {
      const x = ((i + 0.5) * w) / n + Math.sin(y / (h / 13) + i * 0.4) * w * 0.018;
      if (y) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
  }
  const f = dark ? '#8a4c12' : '#d08426';
  const t = w * 0.08;
  fill(g, f, 0, 0, w, t);
  fill(g, f, 0, h - t, w, t);
  fill(g, f, 0, 0, t, h);
  fill(g, f, w - t, 0, t, h);
  fill(g, f, 0, h * 0.72, w, t * 0.8);
};

/** A window of nine panes in dark steel, a lit lobby behind it. */
export const officeWindow: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffdca0' : '#2c3a40');
  s.addColorStop(1, dark ? '#c88a4a' : '#5a6a6c');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  if (dark) {
    fill(g, '#8a5a30', w * 0.08, h * 0.62, w * 0.4, h * 0.38);
    fill(g, '#3a2a20', w * 0.6, h * 0.55, w * 0.2, h * 0.45);
  }
  for (const x of [0, 0.32, 0.64, 0.965]) fill(g, '#22282c', w * x, 0, w * 0.035, h);
  for (const y of [0, 0.3, 0.62, 0.965]) fill(g, '#22282c', 0, h * y, w, h * 0.035);
};

/** The iron screen before a bay on the ground, clear between its bars: bars that lean and cross like reeds, a gate of laths in the middle. */
export const reeds = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#26323a';
  g.lineWidth = Math.max(3, w * 0.007);
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const x = (i * w) / n;
    if (x > w * 0.34 && x < w * 0.66) continue;
    g.beginPath();
    g.moveTo(x, h);
    g.quadraticCurveTo(x, h * 0.55, x + (i % 3 - 1) * w * 0.022, 0);
    g.stroke();
  }
  for (const y of [0, h * 0.97]) fill(g, '#26323a', 0, y, w, h * 0.03);
  for (let q = 0; q < 12; q++) fill(g, ['#d08828', '#c47c20', '#da9434'][q % 3], w * 0.35, (q * h) / 12 + 1, w * 0.3, h / 12 - 2);
  for (const x of [0, 0.335, 0.65, 0.985]) fill(g, '#26323a', w * x, 0, w * 0.015, h);
};

/** Two and a half metres of the iron fence round the pool: bars like water weeds. */
export const weeds = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#2a363e';
  g.lineWidth = Math.max(3, w * 0.012);
  const n = 17;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    g.beginPath();
    for (let y = 0; y <= h; y += 5) {
      const p = x + Math.sin(y / (h / 5) + i * 0.9) * w * 0.016;
      if (y) g.lineTo(p, y);
      else g.moveTo(p, y);
    }
    g.stroke();
  }
  for (const y of [0.04, 0.95]) fill(g, '#2a363e', 0, h * y, w, h * 0.03);
  for (const x of [0, 0.975]) fill(g, '#2a363e', w * x, 0, w * 0.025, h);
};

/** The leaf of a gate: grey boards, and laths that make arrows on it. */
export const gateLeaf: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#12181c' : '#38464e', 0, 0, w, h);
  for (let q = 0; q < 9; q++) fill(g, dark ? '#1a2228' : '#44545e', 0, (q * h) / 9 + 2, w, h / 9 - 4);
  g.save();
  g.beginPath();
  g.rect(w * 0.02, h * 0.04, w * 0.96, h * 0.92);
  g.clip();
  g.lineWidth = h * 0.1;
  for (let i = -1; i < 3; i++) for (const k of [0, 0.22, 0.44]) {
    g.strokeStyle = dark ? '#7a4614' : k === 0.22 ? '#b0803a' : '#d08828';
    g.beginPath();
    g.moveTo(w * (i * 0.5 + k * 0.5), 0);
    g.lineTo(w * (i * 0.5 + k * 0.5 + 0.22), h / 2);
    g.lineTo(w * (i * 0.5 + k * 0.5), h);
    g.stroke();
  }
  g.restore();
  for (const x of [0, 0.485, 0.98]) fill(g, dark ? '#0c1114' : '#26323a', w * x, 0, w * 0.02, h);
};

/** A box of ferns, seen from the front, clear round its leaves. */
export const ferns = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  const r = run(61);
  for (let i = 0; i < 260; i++) {
    const x = w * (0.04 + r() * 0.92);
    g.strokeStyle = ['#4f7a2a', '#648f34', '#3c6422', '#7aa642'][Math.floor(r() * 4)];
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x, h);
    g.quadraticCurveTo(x + (r() - 0.5) * 20, h * 0.5, x + (r() - 0.5) * w * 0.14, h * (0.05 + r() * 0.6));
    g.stroke();
  }
};

/** The sign: thin tall letters, two written lines through them. */
export const board: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a8a69c' : '#e9ebe8', 0, 0, w, h);
  fill(g, dark ? '#8c8a82' : '#c4c8c8', 0, 0, w, h * 0.012);
  const ink = dark ? '#20262a' : '#3c464c';
  g.strokeStyle = ink;
  g.lineWidth = h * 0.034;
  g.lineCap = 'butt';
  const [base, low, top] = [h * 0.62, h * 0.3, h * 0.07];
  const [r, mid] = [(base - low) / 2, (base + low) / 2];
  const stem = (x: number): void => {
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x, base);
    g.stroke();
  };
  const bowl = (x: number): void => {
    g.beginPath();
    g.ellipse(x, mid, r * 1.12, r - h * 0.012, 0, 0, Math.PI * 2);
    g.stroke();
  };
  stem(w * 0.13);
  bowl(w * 0.13 + r * 1.12);
  stem(w * 0.44);
  g.beginPath();
  g.moveTo(w * 0.51, low);
  g.lineTo(w * 0.59, base);
  g.lineTo(w * 0.67, low);
  g.stroke();
  stem(w * 0.89);
  bowl(w * 0.89 - r * 1.12);
  fill(g, ink, w * 0.05, h * 0.665, w * 0.9, h * 0.016);
  type(g, 'the', w * 0.3, h * 0.15, w * 0.2, h * 0.2, { font: SCRIPT, color: ink });
  type(g, 'boutique', w * 0.27, h * 0.77, w * 0.36, h * 0.15, { font: "300 100px 'Century Gothic', 'Futura', 'Segoe UI Light', sans-serif", color: ink });
  type(g, 'apartments', w * 0.67, h * 0.87, w * 0.52, h * 0.2, { font: SCRIPT, color: ink });
};
/** The number of the house, one figure over the other. */
export const number: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a8a69c' : '#e4e6e3', 0, 0, w, h);
  [...'2211'].forEach((c, i) => type(g, c, w / 2, h * (0.14 + i * 0.24), w * 0.7, h * 0.2, { font: SCRIPT, color: '#343d42' }));
};
