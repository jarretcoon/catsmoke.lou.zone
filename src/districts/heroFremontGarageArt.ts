// The painted things of the Fremont Street garage (heroFremontGarage.district.ts): its shopfronts, the cars in the dark upstairs, the red fence. Day and night.
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

const lit = (dark: boolean, night: string, day: string): string => (dark ? night : day);

/** One bay of a parking floor from outside: tubes on the ceiling, bonnets and roofs over the rail. */
export const cars = (seed: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  deep.addColorStop(0, lit(dark, '#5a4c36', '#2c2b29'));
  deep.addColorStop(1, lit(dark, '#2e271d', '#1a1a1a'));
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  for (const x of [0.18, 0.62]) fill(g, lit(dark, '#fff3cc', '#c9c6b8'), w * x, h * 0.1, w * 0.2, h * 0.035);
  const paint = ['#d8dade', '#3c434d', '#8a2028', '#2a4c7c', '#a9adb3', '#e8e4da', '#1e2024'];
  for (let i = 0; i < 3; i++) {
    if ((seed * 5 + i * 3) % 4 === 0) continue;
    const [x, c] = [w * (0.17 + i * 0.33), paint[(seed * 3 + i * 2) % paint.length]];
    const s = w * 0.115;
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x - s, h * 0.62, s * 2, h * 0.3, 6);
    g.roundRect(x - s * 0.78, h * 0.44, s * 1.56, h * 0.26, 9);
    g.fill();
    g.fillStyle = lit(dark, '#4a4f58', '#14181d');
    g.beginPath();
    g.roundRect(x - s * 0.66, h * 0.48, s * 1.32, h * 0.13, 5);
    g.fill();
    for (const q of [-0.72, 0.72]) fill(g, i % 2 ? '#f2efe2' : '#c02a22', x + s * q - s * 0.15, h * 0.7, s * 0.3, h * 0.055);
    fill(g, '#0c0c0e', x - s * 0.95, h * 0.9, s * 1.9, h * 0.06);
  }
  fill(g, 'rgba(0,0,0,0.35)', 0, h * 0.94, w, h * 0.06);
};

/** Red posts and wire over the ground floor's openings. */
export const fence: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const red = lit(dark, '#8a2026', '#b02a30');
  g.strokeStyle = red;
  g.lineWidth = 2.6;
  g.beginPath();
  for (let x = -h; x < w + h; x += 15) {
    g.moveTo(x, 0);
    g.lineTo(x + h, h);
    g.moveTo(x + h, 0);
    g.lineTo(x, h);
  }
  g.stroke();
  for (const x of [0, 0.325, 0.65, 0.975]) fill(g, red, w * x, 0, w * 0.025, h);
  for (const y of [0, 0.48, 0.95]) fill(g, red, 0, h * y, w, h * 0.05);
};

const glass = (g: Ctx, x: number, y: number, w: number, h: number, dark: boolean): void => {
  const c = g.createLinearGradient(0, y, 0, y + h);
  c.addColorStop(0, lit(dark, '#fff4d2', '#6f8088'));
  c.addColorStop(1, lit(dark, '#ffe2a0', '#38464e'));
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
/** Walgreens' windows: shelves right up to the glass, white stone under them. */
export const windows: Paint = (g, w, h, dark) => {
  fill(g, '#e9e7e1', 0, 0, w, h);
  glass(g, w * 0.02, h * 0.02, w * 0.96, h * 0.66, dark);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) fill(g, ['#d23a34', '#2f6fc0', '#f0c030', '#3aa05a', '#f4f2ea', '#c05aa8', '#e87820'][(i * 5 + r * 3) % 7], w * (0.04 + i * 0.0425), h * (0.2 + r * 0.16), w * 0.032, h * 0.11);
  for (const x of [0.02, 0.255, 0.49, 0.725, 0.96]) fill(g, '#dfe2e4', w * x, h * 0.02, w * 0.02, h * 0.66);
  fill(g, lit(dark, '#bcd8dc', '#c9dfe2'), w * 0.02, h * 0.56, w * 0.96, h * 0.12);
  fill(g, 'rgba(0,0,0,0.12)', 0, h * 0.68, w, h * 0.025);
};
/** Its doors, that slide, under a screen that shows the sea. */
export const doors: Paint = (g, w, h, dark) => {
  fill(g, '#7c1a20', 0, 0, w, h);
  const sea = g.createLinearGradient(0, 0, w, h * 0.3);
  sea.addColorStop(0, '#0f3ad8');
  sea.addColorStop(0.5, '#2f9aff');
  sea.addColorStop(1, '#1a4ae0');
  g.fillStyle = sea;
  g.fillRect(w * 0.08, h * 0.03, w * 0.84, h * 0.27);
  type(g, 'OPEN 24 HOURS', w / 2, h * 0.165, w * 0.7, h * 0.12, { font: HEAVY, color: '#ffffff' });
  glass(g, w * 0.08, h * 0.34, w * 0.84, h * 0.64, dark);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) fill(g, ['#d23a34', '#2f6fc0', '#f0c030', '#3aa05a', '#f4f2ea'][(i * 2 + r) % 5], w * (0.13 + i * 0.085), h * (0.46 + r * 0.14), w * 0.06, h * 0.09);
  for (const x of [0.08, 0.28, 0.492, 0.7, 0.9]) fill(g, '#d5d9dc', w * x, h * 0.34, w * 0.02, h * 0.64);
};
/** The red tin of an awning, seam by seam. */
export const awning: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#a02630', '#b32a36'), 0, 0, w, h);
  for (let i = 0; i < 15; i++) {
    fill(g, 'rgba(60,0,8,0.5)', (w * i) / 14 - 1.4, 0, 2.8, h);
    fill(g, 'rgba(255,190,190,0.28)', (w * i) / 14 + 1.6, 0, 1.8, h);
  }
  fill(g, 'rgba(60,0,8,0.4)', 0, h * 0.93, w, h * 0.07);
};
/** The board that sticks out at the corner. */
export const flag: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#fffaf2', '#f4f2ee'), 0, 0, w, h);
  g.fillStyle = '#d8182c';
  g.beginPath();
  g.roundRect(w * 0.12, h * 0.1, w * 0.76, h * 0.56, 8);
  g.moveTo(w * 0.2, h * 0.64);
  g.lineTo(w * 0.2, h * 0.8);
  g.lineTo(w * 0.42, h * 0.64);
  g.fill();
  type(g, 'W', w * 0.5, h * 0.39, w * 0.6, h * 0.42, { font: SCRIPT, color: '#ffffff' });
  type(g, '24 HR', w * 0.56, h * 0.87, w * 0.66, h * 0.13, { font: HEAVY, color: '#d8182c' });
};

interface Front {
  name: string;
  sub: string;
  wood: string;
  board: string;
  ink: string;
  font?: string;
  /** Two leaves in the middle, or none. */
  door?: boolean;
}
/** A bar's front: a painted board over dark windows with somebody's evening in them. */
export const front = (o: Front): Paint => (g, w, h, dark) => {
  fill(g, o.wood, 0, 0, w, h);
  fill(g, o.board, w * 0.02, h * 0.03, w * 0.96, h * 0.24);
  g.strokeStyle = o.ink;
  g.lineWidth = 2;
  g.strokeRect(w * 0.03, h * 0.05, w * 0.94, h * 0.2);
  type(g, o.name, w / 2, h * 0.125, w * 0.86, h * 0.14, { font: o.font ?? SLAB, color: o.ink });
  type(g, o.sub, w / 2, h * 0.215, w * 0.8, h * 0.05, { font: NARROW, color: o.ink });
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = w * (0.03 + (i * 0.94) / n);
    const a = (w * 0.94) / n - w * 0.02;
    glass(g, x + w * 0.01, h * 0.32, a, h * 0.44, dark);
    fill(g, lit(dark, 'rgba(60,24,8,0.75)', 'rgba(8,10,14,0.72)'), x + w * 0.01, h * 0.5, a, h * 0.26);
    for (let j = 0; j < 3; j++) {
      const cx = x + w * 0.01 + a * (0.2 + j * 0.3);
      disc(g, lit(dark, '#2a1408', '#0c0e12'), cx, h * (0.53 + ((i + j) % 2) * 0.02), h * 0.035);
      fill(g, lit(dark, '#2a1408', '#0c0e12'), cx - h * 0.045, h * 0.56, h * 0.09, h * 0.2);
      disc(g, dark ? '#ffd890' : '#a89a78', x + w * 0.01 + a * (0.25 + j * 0.25), h * 0.36, h * 0.012);
    }
    fill(g, 'rgba(0,0,0,0.25)', x + w * 0.015, h * 0.8, a - w * 0.01, h * 0.15);
  }
  if (!o.door) return;
  fill(g, o.board, w * 0.38, h * 0.3, w * 0.24, h * 0.7);
  for (const s of [0.395, 0.505]) {
    glass(g, w * s, h * 0.34, w * 0.1, h * 0.34, dark);
    fill(g, 'rgba(0,0,0,0.3)', w * s, h * 0.72, w * 0.1, h * 0.22);
  }
  for (const x of [0.485, 0.51]) fill(g, '#d8b45a', w * x, h * 0.6, w * 0.006, h * 0.16);
};
/** Over a lane. */
export const lane = (word: string, color: string): Paint => (g, w, h, dark) => {
  fill(g, lit(dark, '#16181c', '#22252a'), 0, 0, w, h);
  type(g, word, w / 2, h * 0.52, w * 0.8, h * 0.62, { font: HEAVY, color: dark ? color : '#e8e8e4' });
};
/** The name along 4th Street, and what it costs. */
export const rates: Paint = (g, w, h, dark) => {
  fill(g, lit(dark, '#1c4f9c', '#1a4a90'), 0, 0, w, h);
  type(g, 'PUBLIC PARKING', w * 0.5, h * 0.24, w * 0.86, h * 0.3, { font: HEAVY });
  type(g, 'FREMONT STREET EXPERIENCE', w * 0.5, h * 0.5, w * 0.8, h * 0.16, { font: SANS, color: '#ffe06a' });
  type(g, 'FIRST HOUR: ALL YOUR CASH', w * 0.5, h * 0.76, w * 0.8, h * 0.17, { font: SERIF });
};
