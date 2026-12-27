// The painted things of the Trump International: its gold glass by day and after dark, the lobby behind the doors, the shutters, the ceiling over the drive.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SERIF, disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';
import { rooms, shine } from './towerGlass.ts';
import type { Panes } from './towerGlass.ts';

/** The tower's wall: a tall pane and a low one to a floor between thin gold bars, and the pale line of each floor. */
const LINE = 0.075;
const SILL = 0.3;

const gold = (b: DistrictBuilder): string => {
  const v = b.rand();
  return `rgb(${Math.round(222 + v * 18)},${Math.round(174 + v * 16)},${Math.round(98 + v * 12)})`;
};

export const towerDay = (b: DistrictBuilder): Panes => ({
  cols: 8,
  rows: 4,
  w: 512,
  h: 512,
  paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 8; i++) {
        const [x, y] = [i * pw, j * ph];
        fill(g, gold(b), x, y, pw, ph);
        fill(g, 'rgba(90,50,14,0.32)', x, y + ph * (1 - SILL), pw, ph * SILL); // the low pane, darker for the floor's edge behind it
        fill(g, '#e0b664', x, y, 3.4, ph);
        fill(g, '#caa050', x + pw / 2 - 1, y, 2, ph);
      }
      fill(g, '#dcb260', 0, (j + 1 - SILL) * ph - 1.5, g.canvas.width, 3);
      fill(g, '#f5ead2', 0, (j + 1 - LINE) * ph, g.canvas.width, ph * LINE);
      fill(g, 'rgba(70,45,15,0.55)', 0, (j + 1) * ph - 1.4, g.canvas.width, 1.4);
    }
  },
});

export const towerSurface: Panes = {
  cols: 8,
  rows: 4,
  w: 256,
  h: 256,
  paint(g, pw, ph) {
    fill(g, shine(0.24, 1), 0, 0, 256, 256);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 8; i++) fill(g, shine(0.8, 0.75), i * pw, j * ph, 2, ph);
      fill(g, shine(1, 0), 0, (j + 1 - LINE) * ph - 1, 256, ph * LINE + 1);
    }
  },
};

/** After dark: a few rooms at home behind the gold, and the floors' lines just showing. */
export const towerNight = (b: DistrictBuilder): Panes => ({
  cols: 24,
  rows: 16,
  w: 768,
  h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 768, 512);
    rooms(b, this, 3, 0.17, (x, y, w, h, k) => {
      g.globalAlpha = 0.32 + k * 0.6;
      const t = g.createLinearGradient(0, y, 0, y + h * (1 - SILL));
      t.addColorStop(0, '#ffd48c');
      t.addColorStop(1, '#c98a3e');
      g.fillStyle = t;
      const [from, wide] = k < 0.3 ? [0, 2] : k > 0.8 ? [1, 2] : [0, 3];
      g.fillRect(x + (from * w) / 3 + 1, y + 1, (wide * w) / 3 - 2, h * (1 - SILL) - 2);
      g.globalAlpha = 1;
    }, pw, ph);
    for (let i = 0; i < 24; i++) fill(g, '#000', i * pw, 0, 2, 512);
    for (let j = 0; j < 16; j++) fill(g, '#3a2c18', 0, (j + 1 - LINE) * ph, 768, ph * LINE);
  },
});

/** The base's great windows: panes of a metre and a half between double gold bars, no floors to be seen. */
export const baseDay = (b: DistrictBuilder): Panes => ({
  cols: 4,
  rows: 4,
  w: 256,
  h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const v = b.rand() * 18;
        fill(g, `rgb(${Math.round(168 + v)},${Math.round(128 + v)},${Math.round(76 + v * 0.7)})`, i * pw, j * ph, pw, ph);
      }
    }
    for (let i = 0; i < 4; i++) {
      fill(g, '#dcb45f', i * pw, 0, 3, 256);
      fill(g, '#dcb45f', 0, i * ph, 256, 3);
      if (i % 2) fill(g, '#dcb45f', 0, i * ph + 9, 256, 2.4);
      else fill(g, '#dcb45f', i * pw + 9, 0, 2.4, 256);
    }
  },
});
export const baseSurface: Panes = {
  cols: 4,
  rows: 4,
  w: 128,
  h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.24, 1), 0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      fill(g, shine(0.8, 0.75), i * pw, 0, 2, 128);
      fill(g, shine(0.8, 0.75), 0, i * ph, 128, 2);
    }
  },
};
/** Ballrooms behind them, dim. */
export const baseNight = (b: DistrictBuilder): Panes => ({
  cols: 16,
  rows: 8,
  w: 256,
  h: 128,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 256, 128);
    rooms(b, this, 4, 0.4, (x, y, w, h, k) => {
      g.globalAlpha = 0.12 + k * 0.2;
      fill(g, '#ffc678', x, y, w, h);
      g.globalAlpha = 1;
    }, pw, ph);
    for (let i = 0; i < 16; i++) fill(g, '#000', i * pw, 0, 1.4, 128);
    for (let i = 0; i < 8; i++) fill(g, '#000', 0, i * ph, 256, 1.4);
  },
});

const bars = (g: Ctx, dark: boolean, x: number, y: number, w: number, h: number, t: number): void => {
  g.strokeStyle = dark ? '#a87f38' : '#c9a04c';
  g.lineWidth = t;
  g.strokeRect(x + t / 2, y + t / 2, w - t, h - t);
};

/** A bay of the lobby: dark glass by day; after dark the crystal lamps, the marble and the desk show through it. The doors in the middle are shut. */
export const lobby: Paint = (g, w, h, dark) => {
  const room = g.createLinearGradient(0, 0, 0, h);
  room.addColorStop(0, dark ? '#8a5a24' : '#2c241b');
  room.addColorStop(0.45, dark ? '#d99a4a' : '#3b3024');
  room.addColorStop(1, dark ? '#7a4d20' : '#1f1913');
  g.fillStyle = room;
  g.fillRect(0, 0, w, h);
  // the wall behind, its pilasters, the desk with flowers on it
  for (let i = 0; i < 6; i++) fill(g, dark ? 'rgba(255,226,170,0.28)' : 'rgba(190,160,110,0.12)', w * (0.03 + i * 0.17), h * 0.2, w * 0.045, h * 0.62);
  fill(g, dark ? '#3c2410' : '#17120c', w * 0.07, h * 0.66, w * 0.24, h * 0.2);
  fill(g, dark ? '#ffdf9c' : '#6b5836', w * 0.06, h * 0.64, w * 0.26, h * 0.025);
  for (let i = 0; i < 9; i++) disc(g, dark ? ['#f3e9e0', '#e39aa8', '#7c9a56'][i % 3] : '#4c4a3a', w * (0.72 + (i % 3) * 0.045), h * (0.5 + Math.floor(i / 3) * 0.045), w * 0.026);
  fill(g, dark ? '#4a2f16' : '#1c1610', w * 0.75, h * 0.62, w * 0.09, h * 0.24);
  // two chandeliers: rows of crystal, widest at the top
  for (const cx of [0.27, 0.73]) {
    for (let r = 0; r < 5; r++) {
      const [half, y] = [w * (0.12 - r * 0.021), h * (0.12 + r * 0.045)];
      for (let i = 0; i <= 12 - r * 2; i++) disc(g, dark ? (i % 2 ? '#fff2cf' : '#ffd58a') : '#7d6c4a', w * cx - half + (2 * half * i) / (12 - r * 2), y, h * 0.0115);
    }
  }
  fill(g, dark ? 'rgba(255,214,140,0.35)' : 'rgba(120,96,60,0.25)', 0, h * 0.86, w, h * 0.14);
  // the frame, the transom, the leaves
  for (let i = 1; i < 8; i++) if (i !== 4) fill(g, dark ? '#6b4b1e' : '#8f713a', (w * i) / 8 - 2, 0, 4, h);
  for (const y of [0.33, 0.36]) fill(g, dark ? '#a87f38' : '#c9a04c', 0, h * y, w, 3);
  bars(g, dark, 0, 0, w, h, 9);
  for (const x of [0.25, 0.5]) bars(g, dark, w * x, h * 0.36, w * 0.25, h * 0.64, 8);
  for (const x of [0.468, 0.518]) fill(g, dark ? '#ffe3a4' : '#e7c57c', w * x, h * 0.6, w * 0.013, h * 0.2);
};
/** The residents' lifts: one dark pair of doors. */
export const lifts: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3216' : '#1b1712', 0, 0, w, h);
  fill(g, dark ? '#a4713a' : '#2a231a', w * 0.08, h * 0.04, w * 0.84, h * 0.2);
  for (const x of [0.06, 0.5]) bars(g, dark, w * x, h * 0.27, w * 0.44, h * 0.71, 7);
  for (const x of [0.43, 0.54]) fill(g, dark ? '#ffe3a4' : '#e7c57c', w * x, h * 0.52, w * 0.03, h * 0.24);
  type(g, 'RESIDENTS', w * 0.5, h * 0.145, w * 0.7, h * 0.09, { font: SERIF, color: dark ? '#ffe2a6' : '#d2ab5c' });
  bars(g, dark, 0, 0, w, h, 7);
};
/** Over the way into the garage. */
export const garage: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#2a1d10' : '#3a2a18', 0, 0, w, h);
  bars(g, dark, 0, 0, w, h, 4);
  type(g, 'HOTEL GARAGE', w / 2, h * 0.52, w * 0.84, h * 0.62, { font: SERIF, color: dark ? '#ffdf9c' : '#e6c67f' });
};
/** What the sign at the street says. */
export const street: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#d8cbb0' : '#f1ede4', 0, 0, w, h);
  g.strokeStyle = dark ? '#a87f38' : '#b98f3e';
  g.lineWidth = h * 0.02;
  g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  const c = dark ? '#7a5312' : '#a77a28';
  type(g, 'TRUMP', w / 2, h * 0.34, w * 0.8, h * 0.4, { font: SERIF, color: c });
  type(g, 'INTERNATIONAL HOTEL', w / 2, h * 0.62, w * 0.8, h * 0.15, { font: SERIF, color: c });
  type(g, 'LAS VEGAS', w / 2, h * 0.8, w * 0.42, h * 0.12, { font: SERIF, color: c });
};
/** The valet's stand. */
export const valet: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#2a1d10' : '#3a2a18', 0, 0, w, h);
  bars(g, dark, 0, 0, w, h, 6);
  type(g, 'VALET', w / 2, h * 0.36, w * 0.7, h * 0.26, { font: SERIF, color: '#e6c67f' });
};

/** The ceiling over the drive, 4.8 m square: dark coffers in gold bars, a lamp in every one. */
export const coffers = (g: Ctx, dark: boolean): void => {
  const s = g.canvas.width / 2;
  fill(g, dark ? '#4a3318' : '#3f3222', 0, 0, s * 2, s * 2);
  for (const x of [0, s]) {
    for (const y of [0, s]) {
      fill(g, dark ? '#6d4a22' : '#54432c', x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
      g.strokeStyle = dark ? '#c8923e' : '#b48c42';
      g.lineWidth = s * 0.035;
      g.strokeRect(x + s * 0.06, y + s * 0.06, s * 0.88, s * 0.88);
      g.strokeRect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6);
      disc(g, dark ? '#fff0c8' : '#d8c8a0', x + s / 2, y + s / 2, s * 0.07);
      disc(g, dark ? 'rgba(255,214,140,0.35)' : 'rgba(0,0,0,0)', x + s / 2, y + s / 2, s * 0.16);
    }
  }
};
/** White stone in slabs, 2.4 by 1.8 m a picture. */
export const slabs = (g: Ctx): void => {
  const s = g.canvas.width;
  let q = 5;
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 2; i++) {
      q = (q * 16807) % 2147483647;
      const v = 240 + (q % 14);
      fill(g, `rgb(${v},${v},${v - 1})`, (i * s) / 2, (j * s) / 2, s / 2, s / 2);
    }
    fill(g, 'rgba(120,116,108,0.5)', 0, (j * s) / 2, s, 1.2);
    fill(g, 'rgba(120,116,108,0.4)', (j * s) / 2, 0, 1.1, s);
  }
};
/** The terrace round the pool, tiles of 60 cm. */
export const tiles = (g: Ctx): void => {
  const s = g.canvas.width / 3;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const v = ((i * 5 + j * 7) % 4) * 5;
    fill(g, `rgb(${206 + v},${196 + v},${178 + v})`, i * s, j * s, s, s);
    fill(g, 'rgba(110,98,80,0.5)', i * s, j * s, s, 1.4);
    fill(g, 'rgba(110,98,80,0.5)', i * s, j * s, 1.4, s);
  }
};
