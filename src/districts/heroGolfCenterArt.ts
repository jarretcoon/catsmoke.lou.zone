// What is painted on the Las Vegas Golf Center: red stucco over stacked stone, the clubhouse windows, clay tiles, the name, the boards. (g, w, h, dark): pixels.
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, SANS, SCRIPT, fill, type } from './placeKit.ts';
import { run } from './roadsideKit.ts';
import type { Paint } from './roadsideKit.ts';

/** Six metres of wall, 4.1 tall: a yard of thin stacked stone, red above it, grey under the eaves. */
export const stucco: Paint = (g, w, h, dark) => {
  const r = run(77);
  const k = h / 4.1;
  fill(g, dark ? '#200807' : '#a8221e', 0, 0, w, h);
  for (let i = 0; i < 500; i++) fill(g, r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,220,200,0.05)', r() * w, r() * h, 3 + r() * 5, 2);
  fill(g, dark ? '#0e0f0e' : '#565a55', 0, 0, w, k * 0.62);
  fill(g, 'rgba(0,0,0,0.35)', 0, k * 0.62, w, 3);
  const top = h - k * 0.95;
  fill(g, dark ? '#0c0c0b' : '#4e4d4a', 0, top, w, h - top);
  for (let y = top + 3; y < h; y += 7) for (let x = -r() * 20; x < w;) {
    const long = 16 + r() * 34;
    const c = dark ? 16 + r() * 12 : 116 + r() * 54;
    fill(g, `rgb(${c | 0},${(c * 0.98) | 0},${(c * 0.93) | 0})`, x + 1, y, long - 2, 5.4);
    x += long;
  }
  fill(g, dark ? '#1c1b19' : '#aaa69c', 0, top - 4, w, 6);
};
/** The same with two wide windows in it, the bar lit behind them. */
export const windows: Paint = (g, w, h, dark) => {
  stucco(g, w, h, dark);
  const k = h / 4.1;
  for (const x of [w * 0.06, w * 0.54]) {
    const [ww, y0, y1] = [w * 0.4, k * 0.95, h - k * 0.95];
    fill(g, '#191b1c', x - 4, y0 - 4, ww + 8, y1 - y0 + 8);
    const room = g.createLinearGradient(0, y0, 0, y1);
    room.addColorStop(0, dark ? '#c88a4a' : '#26323a');
    room.addColorStop(1, dark ? '#5a3418' : '#4a5a62');
    g.fillStyle = room;
    g.fillRect(x, y0, ww, y1 - y0);
    const r = run(Math.round(x));
    for (let i = 0; i < 6; i++) fill(g, dark ? 'rgba(40,20,8,0.75)' : 'rgba(10,14,16,0.5)', x + (0.06 + i * 0.16) * ww, y1 - (0.32 + r() * 0.22) * (y1 - y0), ww * 0.07, (y1 - y0) * 0.55);
    if (!dark) for (const q of [0.12, 0.2]) fill(g, 'rgba(200,220,230,0.14)', x + ww * q, y0, ww * 0.05, y1 - y0);
    for (const q of [1 / 3, 2 / 3]) fill(g, '#191b1c', x + ww * q - 2, y0, 4, y1 - y0);
    fill(g, '#191b1c', x, y0 + (y1 - y0) * 0.26, ww, 3);
  }
};
/** Flat clay tiles, two metres of them. */
export const tiles: Paint = (g, w, h, dark) => {
  const r = run(13);
  fill(g, dark ? '#100b08' : '#6e5442', 0, 0, w, h);
  for (let j = 0; j < 7; j++) for (let i = -1; i < 7; i++) {
    const c = dark ? 14 + r() * 8 : 150 + r() * 44;
    fill(g, `rgb(${c | 0},${(c * 0.8) | 0},${(c * 0.64) | 0})`, ((i + (j % 2) * 0.5) * w) / 7 + 1, (j * h) / 7, w / 7 - 2, h / 7 - 4);
  }
};

const golfer = (g: Ctx, x: number, y: number, s: number, c: string): void => {
  g.strokeStyle = g.fillStyle = c;
  g.lineCap = 'round';
  g.lineWidth = s * 0.09;
  g.beginPath();
  g.arc(x, y - s * 0.44, s * 0.09, 0, Math.PI * 2);
  g.fill();
  for (const l of [[[0, -0.32], [0.04, 0.02]], [[0.04, 0.02], [-0.12, 0.46]], [[0.04, 0.02], [0.18, 0.46]], [[0, -0.28], [0.26, -0.4]]]) {
    g.beginPath();
    l.forEach(([u, v], i) => (i ? g.lineTo(x + u * s, y + v * s) : g.moveTo(x + u * s, y + v * s)));
    g.stroke();
  }
  g.lineWidth = s * 0.035;
  g.beginPath();
  g.moveTo(x + s * 0.26, y - s * 0.4);
  g.lineTo(x - s * 0.2, y - s * 0.62);
  g.stroke();
};
/** The grey board by the porch. */
export const plate: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#0d0e0d' : '#565a55', 0, 0, w, h);
  golfer(g, w * 0.13, h * 0.52, h * 0.5, dark ? '#ffffff' : '#f2efe8');
  type(g, 'LAS VEGAS', w * 0.6, h * 0.4, w * 0.68, h * 0.34, { font: HEAVY, color: dark ? '#ffffff' : '#f6f4ee' });
  type(g, 'GOLF CENTER', w * 0.6, h * 0.68, w * 0.68, h * 0.18, { font: SANS, color: dark ? '#ff5a4a' : '#e2483c' });
};
/** The sign by the drive. */
export const roadSign: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#16302a' : '#1d4a34', 0, 0, w, h);
  golfer(g, w * 0.14, h * 0.4, h * 0.5, '#f6f4ee');
  type(g, 'LAS VEGAS', w * 0.6, h * 0.26, w * 0.66, h * 0.24, { font: HEAVY, color: '#ffffff' });
  type(g, 'GOLF CENTER', w * 0.6, h * 0.5, w * 0.66, h * 0.17, { font: SANS, color: '#f2d22e' });
  fill(g, dark ? '#fff2c8' : '#f4efe0', 0, h * 0.7, w, h * 0.3);
  type(g, '9 HOLES • 80 BAYS • LIT TILL LATE', w * 0.5, h * 0.855, w * 0.9, h * 0.13, { color: '#1a1a1c' });
};
/** Over the bar's window. */
export const happy: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#0c0e0d' : '#17191a', 0, 0, w, h);
  g.strokeStyle = dark ? '#5aff8a' : '#2f8a4c';
  g.lineWidth = 6;
  g.strokeRect(10, 10, w - 20, h - 20);
  type(g, 'the Tenth Hole', w * 0.5, h * 0.3, w * 0.8, h * 0.3, { font: SCRIPT, color: '#f6f4ee' });
  type(g, 'HAPPY HOUR', w * 0.5, h * 0.6, w * 0.7, h * 0.2, { font: HEAVY, color: dark ? '#5aff8a' : '#62c880' });
  type(g, 'every hour • it is only worth it if he enjoys it', w * 0.5, h * 0.81, w * 0.84, h * 0.1, { color: '#cfcac0' });
};
/** How far it is to here. */
export const yards = (n: number): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#12301f' : '#1f5636', 0, 0, w, h);
  g.strokeStyle = '#f4f2ea';
  g.lineWidth = 4;
  g.strokeRect(5, 5, w - 10, h - 10);
  type(g, String(n), w * 0.5, h * 0.53, w * 0.8, h * 0.72, { font: HEAVY, color: '#ffffff' });
};
/** The black mesh between two bays: high by the ball, low behind the golfer; clear round it. */
export const mesh: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const line = (): void => {
    g.beginPath();
    g.moveTo(3, h - 3);
    g.lineTo(3, h * 0.62);
    g.bezierCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.05, w * 0.88, 4);
    g.quadraticCurveTo(w - 4, 4, w - 4, h * 0.2);
    g.lineTo(w - 4, h - 3);
    g.closePath();
  };
  g.save();
  line();
  g.clip();
  g.strokeStyle = '#1a1c1e';
  g.lineWidth = 1.5;
  for (let i = -h; i < w + h; i += 6) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + h, h);
    g.moveTo(i + h, 0);
    g.lineTo(i, h);
    g.stroke();
  }
  g.restore();
  line();
  g.strokeStyle = '#101214';
  g.lineWidth = 4.5;
  g.stroke();
};
