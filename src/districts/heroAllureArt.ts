// What is painted at Allure: its strips of glass, the walls behind its balconies and its single windows (one sheet), the lobby, the plate on the sign.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Ctx } from './heroParisKit.ts';
import { SANS, SERIF, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { shine } from './towerGlass.ts';
import type { Panes } from './towerGlass.ts';

/** Where on the sheet's eight columns each kind of wall lies: from, how many. */
export const COLS = { G: [0, 2], B: [2, 3], W: [5, 3] } as const;
const CREAM = '#ece3d3';

export const wallDay = (b: DistrictBuilder): Panes => ({
  cols: 8, rows: 4, w: 512, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) {
      const y = j * ph;
      const pane = (x: number, top: number, w: number, h: number, c = 0): void => {
        const v = Math.round(b.rand() * 26) + c;
        fill(g, `rgb(${116 + v},${158 + v},${196 + v})`, x, top, w, h);
      };
      // two panes from side to side, a white rail under each floor
      for (const i of [0, 1]) {
        pane(i * pw, y, pw, ph * 0.66);
        pane(i * pw, y + ph * 0.66, pw, ph * 0.34, -34);
        fill(g, '#f2f2ee', i * pw, y, 3, ph);
        fill(g, '#f2f2ee', (i + 1) * pw - 3, y, 3, ph);
      }
      fill(g, '#f2f2ee', 0, y + ph * 0.64, pw * 2, 2.5);
      fill(g, '#f5f4f0', 0, y + ph - 6, pw * 2, 6);
      // behind a balcony: a sliding door of two leaves, a strip of wall
      fill(g, '#d9cfbd', pw * 2, y, pw * 3, ph);
      pane(pw * 2.2, y + ph * 0.14, pw * 1.75, ph * 0.86, -46);
      for (const x of [2.2, 3.05, 3.9]) fill(g, '#e9e7e0', pw * x, y + ph * 0.14, 3, ph * 0.86);
      fill(g, '#e9e7e0', pw * 2.2, y + ph * 0.12, pw * 1.75, 3);
      pane(pw * 4.2, y + ph * 0.2, pw * 0.5, ph * 0.5, -40);
      // a window by itself
      fill(g, CREAM, pw * 5, y, pw * 3, ph);
      fill(g, 'rgba(120,104,80,0.3)', pw * 5, y + ph - 2, pw * 3, 2);
      fill(g, '#f7f5ef', pw * 5.78, y + ph * 0.2, pw * 1.44, ph * 0.54);
      pane(pw * 5.84, y + ph * 0.24, pw * 0.63, ph * 0.45, -20);
      pane(pw * 6.53, y + ph * 0.24, pw * 0.63, ph * 0.45, -20);
    }
  },
});
export const wallSurface: Panes = {
  cols: 8, rows: 4, w: 512, h: 256,
  paint(g, pw, ph) {
    fill(g, shine(0.24, 1), 0, 0, 512, 256);
    const wall = shine(1, 0);
    for (let j = 0; j < 4; j++) {
      const y = j * ph;
      for (const i of [0, 1]) for (const x of [i * pw, (i + 1) * pw - 3]) fill(g, wall, x, y, 3, ph);
      fill(g, wall, 0, y + ph * 0.64, pw * 2, 2.5);
      fill(g, wall, 0, y + ph - 6, pw * 2, 6);
      fill(g, wall, pw * 2, y, pw * 6, ph);
      fill(g, shine(0.3, 0.9), pw * 2.25, y + ph * 0.17, pw * 1.65, ph * 0.83);
      for (const x of [5.84, 6.53]) fill(g, shine(0.3, 0.9), pw * x, y + ph * 0.24, pw * 0.63, ph * 0.45);
    }
  },
};
/** Lamps in some of the flats; the plain wall keeps a breath of the light from the street. */
export const wallNight = (b: DistrictBuilder): Panes => ({
  cols: 32, rows: 16, w: 1024, h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 1024, 512);
    const lamp = (x: number, y: number, w: number, h: number): void => {
      const k = b.rand();
      g.globalAlpha = 0.35 + k * 0.55;
      fill(g, k > 0.8 ? '#dfe6f4' : k > 0.35 ? '#ffc880' : '#ffae5c', x, y, w, h);
      g.globalAlpha = 1;
    };
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 4; i++) {
        const [x, y] = [i * 8 * pw, j * ph];
        fill(g, '#4c4136', x + pw * 2, y, pw * 3, ph);
        fill(g, '#584c3f', x + pw * 5, y, pw * 3, ph);
        fill(g, '#000', x + pw * 2.2, y + ph * 0.14, pw * 1.75, ph * 0.86);
        fill(g, '#000', x + pw * 5.84, y + ph * 0.24, pw * 1.32, ph * 0.45);
        if (b.rand() < 0.2) for (const s of [0, 1]) lamp(x + s * pw + 2, y + 1, pw - 4, ph * 0.62);
        if (b.rand() < 0.26) lamp(x + pw * 2.26, y + ph * 0.18, pw * 1.6, ph * 0.8);
        if (b.rand() < 0.2) lamp(x + pw * 5.86, y + ph * 0.26, pw * 1.28, ph * 0.41);
      }
    }
  },
});

const bars = (g: Ctx, c: string, x: number, y: number, w: number, h: number, t: number): void => {
  g.strokeStyle = c;
  g.lineWidth = t;
  g.strokeRect(x + t / 2, y + t / 2, w - t, h - t);
};
/** The lobby behind its glass, 12 by 4.6 m: a stone desk, blue lamps, the lifts; the doors are shut and say for whom they open. */
export const lobby: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffdfae' : '#7d8890');
  s.addColorStop(0.6, dark ? '#d59a5c' : '#4d5a64');
  s.addColorStop(1, dark ? '#8a5a34' : '#39434b');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  fill(g, dark ? '#9c6a3e' : '#4a4640', w * 0.08, h * 0.3, w * 0.24, h * 0.7);
  for (const x of [0.1, 0.21]) fill(g, dark ? '#d8b98a' : '#8c8f8e', w * x, h * 0.4, w * 0.09, h * 0.6);
  fill(g, dark ? '#e8d4b0' : '#9a9a94', w * 0.7, h * 0.62, w * 0.22, h * 0.38);
  fill(g, dark ? '#5a3a22' : '#3a3834', w * 0.69, h * 0.58, w * 0.24, h * 0.05);
  for (const x of [0.36, 0.5, 0.64, 0.76, 0.87]) disc(g, dark ? '#fff3d4' : '#b9c4c8', w * x, h * 0.16, h * 0.028);
  type(g, 'ALLURE', w * 0.81, h * 0.4, w * 0.16, h * 0.13, { font: SERIF, color: dark ? '#fff4dc' : '#dfe3e2' });
  if (!dark) {
    g.fillStyle = 'rgba(190,215,235,0.28)';
    for (const x of [0.05, 0.55]) {
      g.beginPath();
      g.moveTo(w * x, h);
      g.lineTo(w * (x + 0.16), 0);
      g.lineTo(w * (x + 0.3), 0);
      g.lineTo(w * (x + 0.14), h);
      g.fill();
    }
  }
  const f = dark ? '#8f8a80' : '#eceae4';
  for (let i = 0; i <= 8; i++) if (i !== 4) fill(g, f, (w * i) / 8 - 3, 0, 6, h);
  fill(g, f, 0, h * 0.3, w, 5);
  // the pair of doors in the middle
  fill(g, f, w * 0.375, h * 0.28, w * 0.25, 8);
  fill(g, f, w * 0.5 - 4, h * 0.3, 8, h * 0.7);
  for (const x of [0.475, 0.518]) fill(g, dark ? '#fff' : '#fbfbf8', w * x, h * 0.56, w * 0.007, h * 0.22);
  fill(g, '#1d2a4a', w * 0.385, h * 0.44, w * 0.082, h * 0.1);
  type(g, 'RESIDENTS', w * 0.426, h * 0.47, w * 0.07, h * 0.036, { font: SANS });
  type(g, 'ONLY', w * 0.426, h * 0.51, w * 0.05, h * 0.036, { font: SANS });
  bars(g, f, 0, 0, w, h, 8);
};
/** The dark plate across the sign. */
export const plate: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#17191e' : '#24272d', 0, 0, w, h);
  bars(g, dark ? '#5f6672' : '#4a505a', 0, 0, w, h, 5);
  type(g, 'Allure', w / 2, h * 0.42, w * 0.8, h * 0.62, { font: "bold 100px 'Palatino Linotype', Palatino, Georgia, serif", color: '#ffffff' });
  type(g, 'LAS VEGAS', w / 2, h * 0.79, w * 0.36, h * 0.16, { font: SANS, color: '#e8edf4' });
};
/** Short grass. */
export const lawn = (g: Ctx): void => {
  const s = g.canvas.width;
  fill(g, '#5f8f3c', 0, 0, s, s);
  let q = 9;
  const r = (): number => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4200; i++) fill(g, ['rgba(96,150,58,0.7)', 'rgba(66,110,40,0.6)', 'rgba(128,172,78,0.5)'][i % 3], r() * s, r() * s, 1.4, 2 + r() * 4);
};
