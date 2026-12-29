// The painted walls most of the big hotels share (heroNynyKit's `Skin`): one bay by one floor is a cell of 32 by 32 units, repeated `cells` by `cells`.
// Everything is drawn in those units, so a sheet can be painted as large as its wall deserves: sharp where Lou walks past it, small high up a tower.
// The day picture and the night one (which windows are lit) come from the same seed, in the same order, and either can be painted again by itself.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { releaseAfterUpload } from '../world/textureKeep.ts';

type Ctx = CanvasRenderingContext2D;

export interface FacadeStyle {
  wall: string;
  glass: string;
  trim: string;
  pattern: 'punched' | 'piers' | 'ribbon' | 'curtain' | 'fins' | 'deco' | 'stone' | 'deck' | 'arch' | 'banded';
  bayW: number;
  floorH: number;
  lit: number;
  light?: string;
  rough?: number;
  metal?: number;
}

/** Units across a cell. */
const U = 32;
/** The corner of a sheet that holds the bare wall colour, for the pieces too narrow for a bay: this many of the night sheet's pixels square, read at its middle. */
const BARE = 3;
/** Where the bare corner is read on sheets whose night picture is `size` pixels wide. */
export const bareAt = (size: number): number => BARE / 2 / size;

/** A phone gets sheets half as large. */
const HALF = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 0.5 : 1;

/** How a skin's sheet is cut: bays across it, and its pixels by day and by night. `near`: most of it is a low building's, seen from the sidewalk. */
export function sheetFor(near: boolean): { cells: number; day: number; night: number } {
  return near ? { cells: 4, day: 1024 * HALF, night: 512 * HALF } : { cells: 8, day: 512 * HALF, night: 512 * HALF };
}

const dice = (seed: number) => {
  let a = Math.floor(seed * 4294967296) >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** `hex` towards black (k < 0) or white (k > 0). */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const to = k < 0 ? 0 : 255;
  const f = (v: number) => Math.round(v + (to - v) * Math.abs(k));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const black = (a: number) => `rgba(0,0,0,${a})`;
const white = (a: number) => `rgba(255,255,255,${a})`;

function rect(g: Ctx, color: string | CanvasGradient, x: number, y: number, w: number, h: number): void {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

/** What one window shows: drawn alike by day and by night. */
interface Pane {
  lit: boolean;
  /** How strongly the lamp behind it burns. */
  lamp: number;
  /** Sky in the glass. */
  sky: number;
  /** 0 bare glass, 1 curtains drawn back, 2 drawn shut, 3 a blind part way down. */
  dress: 0 | 1 | 2 | 3;
  drop: number;
}

function paneOf(rand: () => number, chance: number): Pane {
  const lit = rand() < chance;
  const lamp = 0.45 + rand() * 0.55;
  const sky = rand();
  const d = rand();
  return { lit, lamp, sky, dress: d < 0.34 ? 0 : d < 0.64 ? 1 : d < 0.86 ? 2 : 3, drop: 0.2 + rand() * 0.45 };
}

/** The glass of a window, w by h units with its top left at x, y: the sky in it, the curtains behind it and, at night, the lamp. */
function glass(c: Ctx, e: Ctx, s: FacadeStyle, p: Pane, x: number, y: number, w: number, h: number, dressed = true): void {
  rect(c, s.glass, x, y, w, h);
  const cloth = 'rgba(232,222,200,';
  if (dressed && p.dress === 2) {
    rect(c, `${cloth}0.3)`, x, y, w, h);
    c.fillStyle = black(0.09);
    for (let i = 0.7; i < w; i += 1.5) c.fillRect(x + i, y, 0.6, h);
  } else if (dressed && p.dress === 1) {
    const side = w * 0.2;
    for (const x0 of [x, x + w - side]) {
      rect(c, `${cloth}0.34)`, x0, y, side, h);
      c.fillStyle = black(0.1);
      for (let i = 0.5; i < side; i += 1.3) c.fillRect(x0 + i, y, 0.5, h);
    }
  } else if (dressed && p.dress === 3) {
    rect(c, `${cloth}0.3)`, x, y, w, h * p.drop);
    rect(c, black(0.25), x, y + h * p.drop, w, 0.4);
  }
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, `rgba(176,202,236,${(0.16 + p.sky * 0.2).toFixed(3)})`);
  sky.addColorStop(0.55, `rgba(150,178,214,${(0.04 + p.sky * 0.07).toFixed(3)})`);
  sky.addColorStop(1, 'rgba(0,0,0,0.16)');
  rect(c, sky, x, y, w, h);
  if (!p.lit) return;
  e.globalAlpha = p.lamp * (dressed && p.dress === 2 ? 0.62 : 1);
  rect(e, s.light ?? '#ffd48a', x, y, w, h);
  e.globalAlpha = 1;
  if (dressed && p.dress === 1) {
    rect(e, black(0.45), x, y, w * 0.2, h);
    rect(e, black(0.45), x + w * 0.8, y, w * 0.2, h);
  } else if (dressed && p.dress === 3) rect(e, black(0.4), x, y, w, h * p.drop);
  else if (dressed && p.dress === 2) {
    e.fillStyle = black(0.16);
    for (let i = 0.7; i < w; i += 1.5) e.fillRect(x + i, y, 0.6, h);
  }
}

/** The shadow the wall's own thickness throws on a window: along its head and down one side. */
function reveal(c: Ctx, x: number, y: number, w: number, h: number, deep = 1): void {
  rect(c, black(0.42), x, y, w, 0.8 * deep);
  rect(c, black(0.2), x, y + 0.8 * deep, w, 0.8 * deep);
  rect(c, black(0.3), x, y, 0.7 * deep, h);
}

/** Bars across a window, dark at night against the lamp: `v` uprights and `h` rails, all [x or y, thickness]. */
function bars(c: Ctx, e: Ctx, color: string, x: number, y: number, w: number, h: number, up: ReadonlyArray<readonly [number, number]>, rails: ReadonlyArray<readonly [number, number]> = []): void {
  for (const [g, col] of [[c, color], [e, '#000']] as const) {
    for (const [u, t] of up) rect(g, col, x + u, y, t, h);
    for (const [v, t] of rails) rect(g, col, x, y + v, w, t);
  }
}

/** A frame all round a window, `t` thick. */
function sash(c: Ctx, e: Ctx, color: string, x: number, y: number, w: number, h: number, t = 0.6): void {
  bars(c, e, color, x, y, w, h, [[0, t], [w - t, t]], [[0, t], [h - t, t]]);
}

/** The cars standing behind a garage's parapet: their roofs and glass, over the edge at `foot`. */
function parked(c: Ctx, rand: () => number, x: number, foot: number, stalls: number): void {
  const paints = ['#c9ccd0', '#8d1f1c', '#23262b', '#4a5a70', '#e8e6e0', '#5c5f63', '#2f4a3c', '#8a7a5e'];
  const wide = U / stalls;
  for (let i = 0; i < stalls; i++) {
    const here = rand() < 0.62;
    const color = paints[Math.floor(rand() * paints.length)];
    const tall = 3.4 + rand() * 2.6;
    if (!here) continue;
    const m = x + (i + 0.5) * wide;
    const half = wide * 0.34;
    c.fillStyle = shade(color, -0.45);
    c.beginPath();
    c.moveTo(m - half, foot);
    c.lineTo(m - half * 0.74, foot - tall);
    c.lineTo(m + half * 0.74, foot - tall);
    c.lineTo(m + half, foot);
    c.fill();
    c.fillStyle = 'rgba(20,24,30,0.9)';
    c.beginPath();
    c.moveTo(m - half * 0.86, foot);
    c.lineTo(m - half * 0.64, foot - tall + 0.8);
    c.lineTo(m + half * 0.64, foot - tall + 0.8);
    c.lineTo(m + half * 0.86, foot);
    c.fill();
    rect(c, white(0.18), m - half * 0.7, foot - tall, half * 1.4, 0.35);
  }
}

/** One cell of a wall, its top left at 0, 0. `row` and `col` say where in the sheet it is. */
type Cell = (c: Ctx, e: Ctx, s: FacadeStyle, rand: () => number, row: number, col: number) => void;

const CELL: Record<FacadeStyle['pattern'], Cell> = {
  punched(c, e, s, rand) {
    rect(c, black(0.1), 0, 31.5, U, 0.5);
    rect(c, white(0.12), 0, 0, U, 0.35);
    rect(c, black(0.07), 0, 0, 0.35, U);
    const p = paneOf(rand, s.lit);
    // the moulded head, the opening, the sash and the sill with the rain's marks under it
    rect(c, s.trim, 6.8, 5.4, 18.4, 1.9);
    rect(c, white(0.25), 6.8, 5.4, 18.4, 0.4);
    rect(c, black(0.3), 6.8, 7.3, 18.4, 0.5);
    glass(c, e, s, p, 8, 7.8, 16, 18.2);
    reveal(c, 8, 7.8, 16, 18.2);
    sash(c, e, shade(s.trim, -0.35), 8, 7.8, 16, 18.2, 0.65);
    bars(c, e, shade(s.trim, -0.35), 8, 7.8, 16, 18.2, [[7.7, 0.6]]);
    rect(c, shade(s.trim, 0.12), 6.6, 26, 18.8, 1.4);
    rect(c, black(0.28), 6.6, 27.4, 18.8, 0.7);
    const run = c.createLinearGradient(0, 28, 0, 32);
    run.addColorStop(0, black(0.11));
    run.addColorStop(1, black(0));
    rect(c, run, 7, 28, 1.3, 4);
    rect(c, run, 23.6, 28, 1.3, 4);
  },
  piers(c, e, s, rand) {
    for (const x of [5, 18]) {
      const p = paneOf(rand, s.lit);
      // the sunk strip between two piers: a window, and a panel under it
      rect(c, black(0.18), x, 0, 9, U);
      rect(c, black(0.26), x, 0, 0.8, U);
      rect(c, white(0.12), x + 8.5, 0, 0.5, U);
      rect(c, black(0.12), x + 1.4, 1, 6.4, 3.4);
      rect(c, white(0.14), x + 1.4, 4.4, 6.4, 0.3);
      rect(c, s.trim, x + 0.6, 5.2, 8, 0.8);
      glass(c, e, s, p, x + 0.6, 6, 8, 20);
      reveal(c, x + 0.6, 6, 8, 20, 0.8);
      sash(c, e, shade(s.trim, -0.45), x + 0.6, 6, 8, 20, 0.5);
      bars(c, e, shade(s.trim, -0.45), x + 0.6, 6, 8, 20, [[3.75, 0.45]], [[13.6, 0.45]]);
      rect(c, shade(s.trim, 0.1), x + 0.3, 26, 8.5, 1);
      rect(c, black(0.3), x + 0.3, 27, 8.5, 0.6);
    }
    rect(c, s.trim, 14.9, 0, 2.2, U);
    rect(c, white(0.3), 14.9, 0, 0.5, U);
    rect(c, black(0.3), 16.7, 0, 0.6, U);
    rect(c, white(0.12), 31.2, 0, 0.5, U);
    rect(c, black(0.1), 0, 0, 0.4, U);
    rect(c, black(0.12), 0, 31.6, U, 0.4);
  },
  ribbon(c, e, s, rand) {
    const dark = shade(s.trim, -0.4);
    for (const x of [0, 16]) glass(c, e, s, paneOf(rand, s.lit), x, 13, 16, 19);
    reveal(c, 0, 13, U, 19);
    bars(c, e, dark, 0, 13, U, 19, [[8, 0.45], [24, 0.45]], [[18.4, 0.6], [5.2, 0.35]]);
    bars(c, e, s.trim, 0, 13, U, 19, [[0, 1.7], [15.6, 1]]);
    rect(c, white(0.3), 0.1, 13, 0.4, 19);
    // the panels between two rows of windows
    rect(c, shade(s.trim, 0.15), 0, 0, U, 0.9);
    rect(c, black(0.24), 0, 0.9, U, 0.6);
    rect(c, white(0.22), 0, 12.2, U, 0.4);
    rect(c, black(0.16), 0, 12.6, U, 0.4);
    for (const x of [0, 16]) {
      rect(c, black(0.2), x, 1.5, 0.35, 10.7);
      rect(c, white(0.12), x + 0.35, 1.5, 0.3, 10.7);
    }
  },
  curtain(c, e, s, rand) {
    const p = paneOf(rand, s.lit);
    glass(c, e, s, p, 0, 0, U, U, false);
    // the edge of the floor behind the glass, and each half pane a shade off the other
    rect(c, black(0.05 + rand() * 0.09), 16, 0, 16, U);
    rect(c, black(0.22), 0, 26.5, U, 5.5);
    bars(c, e, shade(s.trim, -0.25), 0, 0, U, U, [[15.75, 0.5]], [[26, 0.6]]);
    bars(c, e, s.trim, 0, 0, U, U, [[0, 1.5]], [[0, 1.5]]);
    rect(c, white(0.3), 0, 0, U, 0.4);
    rect(c, white(0.22), 0, 0, 0.4, U);
    rect(c, black(0.35), 1.5, 1.5, U - 1.5, 0.6);
    rect(c, black(0.25), 1.5, 1.5, 0.5, U - 1.5);
  },
  fins(c, e, s, rand) {
    const p = paneOf(rand, s.lit);
    glass(c, e, s, { ...p, lit: false }, 11, 0, 10, U);
    if (p.lit) rect(e, s.light ?? '#ffd48a', 11.6, 7, 8.8, 18);
    reveal(c, 11, 7, 10, 18, 0.7);
    sash(c, e, shade(s.trim, -0.45), 11, 7, 10, 18, 0.5);
    bars(c, e, shade(s.trim, -0.45), 11, 7, 10, 18, [[4.75, 0.5]]);
    rect(c, s.trim, 11, 28.6, 10, 3.4);
    rect(c, white(0.25), 11, 28.6, 10, 0.4);
    rect(c, black(0.2), 11, 31.6, 10, 0.4);
    rect(c, black(0.3), 11, 0, 0.6, U);
    rect(c, black(0.16), 27, 0, 2, U);
    rect(c, white(0.22), 29, 0, 0.6, U);
    rect(c, black(0.12), 5, 0, 1.2, U);
    rect(c, white(0.16), 6.2, 0, 0.5, U);
  },
  deco(c, e, s, rand) {
    const p = paneOf(rand, s.lit);
    // a stepped head over the window, in three setbacks
    rect(c, black(0.22), 7.6, 1.9, 17, 6);
    rect(c, s.trim, 12, 0, 8, 3);
    rect(c, s.trim, 10, 1.6, 12, 3);
    rect(c, s.trim, 8, 3.4, 16, 3.8);
    c.fillStyle = white(0.3);
    c.fillRect(12, 0, 8, 0.35);
    c.fillRect(10, 1.6, 2, 0.35);
    c.fillRect(20, 1.6, 2, 0.35);
    c.fillRect(8, 3.4, 2, 0.35);
    c.fillRect(22, 3.4, 2, 0.35);
    c.fillStyle = black(0.16);
    for (let x = 9.4; x < 23; x += 2.2) c.fillRect(x, 4.4, 0.5, 2.8);
    glass(c, e, s, p, 9, 7.6, 14, 21.6);
    reveal(c, 9, 7.6, 14, 21.6);
    sash(c, e, shade(s.trim, -0.45), 9, 7.6, 14, 21.6, 0.6);
    bars(c, e, shade(s.trim, -0.45), 9, 7.6, 14, 21.6, [[6.7, 0.6]], [[10.4, 0.5]]);
    rect(c, shade(s.trim, 0.1), 8, 29.2, 16, 1.2);
    rect(c, black(0.26), 8, 30.4, 16, 0.6);
    rect(c, black(0.1), 0, 0, 0.4, U);
  },
  banded(c, e, s, rand) {
    // mirrored glass with one thin pale line a floor, the line lit after dark; no sky painted on: it is the copper that has to carry through the haze
    const lit = rand() < s.lit;
    const warm = s.light ?? '#ffd48a';
    rect(c, black(rand() * 0.16), 0, 0, 16, 28);
    rect(c, black(rand() * 0.16), 16, 0, 16, 28);
    rect(c, white(0.05), 0, 4, U, 7);
    rect(c, black(0.2), 0, 21.5, U, 6.5);
    rect(c, black(0.4), 0, 0, 0.45, 28);
    rect(c, white(0.1), 0.45, 0, 0.3, 28);
    rect(c, black(0.26), 15.9, 0, 0.35, 28);
    rect(c, black(0.22), 0, 21.2, U, 0.35);
    if (lit) {
      e.globalAlpha = 0.45 + rand() * 0.55;
      rect(e, warm, 1, 4, 14.7, 17);
      rect(e, warm, 16.4, 4, 15, 17);
      e.globalAlpha = 1;
    }
    rect(c, s.trim, 0, 28, U, 3);
    rect(c, white(0.3), 0, 28, U, 0.5);
    rect(c, black(0.35), 0, 31, U, 0.7);
    e.globalAlpha = 0.8;
    rect(e, warm, 0, 28, U, 2);
    e.globalAlpha = 1;
  },
  stone(c, e, s, rand, row, col) {
    // two courses of dressed slabs a cell, the second half a slab along
    for (const [y, off] of [[0, 0], [16, 16]] as const) {
      for (const x of off ? [0, 16] : [0]) {
        const w = off ? 16 : 32;
        const t = rand() - 0.5;
        rect(c, t > 0 ? white(t * 0.1) : black(-t * 0.1), x, y, w, 16);
      }
      rect(c, black(0.24), 0, y, U, 0.45);
      rect(c, white(0.2), 0, y + 0.45, U, 0.35);
      rect(c, black(0.22), off, y, 0.45, 16);
      rect(c, white(0.14), off + 0.45, y, 0.3, 16);
    }
    const p = paneOf(rand, s.lit);
    if (col % 2 || row % 2 === 0) return;
    rect(c, black(0.22), 7.6, 3.6, 17, 25.4);
    rect(c, s.trim, 8, 4, 16, 24);
    rect(c, white(0.25), 8, 4, 16, 0.5);
    rect(c, black(0.2), 8.8, 5.6, 14.4, 21.8);
    glass(c, e, s, p, 10, 7, 12, 20);
    reveal(c, 10, 7, 12, 20);
    sash(c, e, shade(s.trim, -0.4), 10, 7, 12, 20, 0.6);
    bars(c, e, shade(s.trim, -0.4), 10, 7, 12, 20, [[5.75, 0.5]], [[9.7, 0.5]]);
    rect(c, shade(s.trim, 0.12), 7.4, 27.6, 17.2, 1.3);
    rect(c, black(0.26), 7.4, 28.9, 17.2, 0.7);
  },
  deck(c, e, s, rand) {
    // an open parking deck: the dark under a slab, its lamps, the cars looking over the parapet
    const dark = c.createLinearGradient(0, 10, 0, 27);
    dark.addColorStop(0, shade(s.glass, -0.5));
    dark.addColorStop(0.45, s.glass);
    dark.addColorStop(1, shade(s.glass, 0.1));
    rect(c, dark, 0, 10, U, 17);
    rect(c, black(0.5), 0, 10, U, 1.6);
    rect(c, white(0.07), 0, 13.4, U, 0.5);
    const lit = rand() < s.lit;
    if (lit) {
      const warm = s.light ?? '#ffd48a';
      const glow = e.createLinearGradient(0, 10, 0, 27);
      glow.addColorStop(0, warm);
      glow.addColorStop(0.5, shade(warm.startsWith('#') ? warm : '#ffd48a', -0.62));
      glow.addColorStop(1, '#000');
      e.globalAlpha = 0.5;
      rect(e, glow, 0, 11, U, 16);
      e.globalAlpha = 0.9;
      rect(e, warm, 5, 11.6, 9, 0.8);
      rect(e, warm, 19, 11.6, 9, 0.8);
      e.globalAlpha = 1;
      rect(c, 'rgba(255,246,220,0.55)', 5, 11.6, 9, 0.7);
      rect(c, 'rgba(255,246,220,0.55)', 19, 11.6, 9, 0.7);
    }
    parked(c, rand, 0, 27, 3);
    // the column, lit down one side, and the parapet's joints, cap and drip
    rect(c, black(0.4), 4.6, 10, 1.2, 17);
    rect(c, s.trim, 1.6, 10, 3.2, 17);
    rect(c, white(0.2), 1.6, 10, 0.6, 17);
    rect(e, '#000', 1.6, 10, 3.2, 17);
    rect(c, white(0.3), 0, 27, U, 0.6);
    rect(c, black(0.16), 0, 28.2, U, 0.35);
    rect(c, black(0.3), 0, 9.2, U, 0.8);
    rect(c, black(0.18), 0, 27.6, 0.4, 4.4);
    rect(c, black(0.18), 0, 0, 0.4, 9.2);
    rect(c, black(0.1), 16, 27.6, 0.35, 4.4);
    rect(c, black(0.1), 16, 0, 0.35, 9.2);
    const run = c.createLinearGradient(0, 0, 0, 9);
    run.addColorStop(0, black(0));
    run.addColorStop(1, black(0.07));
    rect(c, run, 2 + rand() * 26, 0, 0.9, 9);
  },
  arch(c, e, s, rand) {
    // a round-headed window: dressed stone, a moulded arch with its keystone, bronze frames, curtains and lamps behind
    const opening = (g: Ctx, r: number, foot: number) => {
      g.beginPath();
      g.arc(16, 13, r, Math.PI, 0);
      g.lineTo(16 + r, foot);
      g.lineTo(16 - r, foot);
      g.closePath();
    };
    c.fillStyle = 'rgba(50,35,15,0.28)';
    opening(c, 11.4, 29.4);
    c.fill();
    c.fillStyle = s.trim;
    opening(c, 10.9, 29);
    c.fill();
    c.strokeStyle = 'rgba(90,70,40,0.4)';
    c.lineWidth = 0.3;
    for (let i = 1; i < 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      c.beginPath();
      c.moveTo(16 + Math.cos(a) * 8, 13 + Math.sin(a) * 8);
      c.lineTo(16 + Math.cos(a) * 10.9, 13 + Math.sin(a) * 10.9);
      c.stroke();
    }
    c.strokeStyle = white(0.35);
    c.lineWidth = 0.35;
    c.beginPath();
    c.arc(16, 13, 10.6, Math.PI, 0);
    c.stroke();
    rect(c, white(0.45), 4.4, 12.4, 3.8, 1.5);
    rect(c, white(0.45), 23.8, 12.4, 3.8, 1.5);
    c.fillStyle = 'rgba(40,28,12,0.75)';
    opening(c, 8.2, 28.4);
    c.fill();
    const lit = rand() < s.lit;
    const lamp = 0.5 + rand() * 0.35;
    const sky = c.createLinearGradient(0, 5, 0, 28);
    sky.addColorStop(0, '#8fa9c4');
    sky.addColorStop(0.35, s.glass);
    sky.addColorStop(1, '#1d2126');
    c.fillStyle = sky;
    opening(c, 7.4, 28);
    c.fill();
    if (lit) {
      const room = e.createLinearGradient(0, 5, 0, 28);
      room.addColorStop(0, s.light ?? '#ffd48a');
      room.addColorStop(1, '#6b4418');
      e.globalAlpha = lamp;
      e.fillStyle = room;
      opening(e, 7.4, 28);
      e.fill();
      e.globalAlpha = 1;
    }
    for (const g of [c, e]) {
      g.save();
      opening(g, 7.4, 28);
      g.clip();
      g.fillStyle = g === c ? 'rgba(150,120,80,0.35)' : 'rgba(0,0,0,0.4)';
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(16 + side * 7.6, 4);
        g.quadraticCurveTo(16 + side * 3, 14, 16 + side * 6.4, 22);
        g.lineTo(16 + side * 7.6, 28);
        g.fill();
      }
      g.fillStyle = g === c ? '#2b2116' : '#000';
      for (const u of [12.1, 15.7, 19.3]) g.fillRect(u, 13, 0.6, 15);
      for (const v of [12.8, 20]) g.fillRect(8, v, 16, 0.7);
      g.strokeStyle = g.fillStyle;
      g.lineWidth = 0.55;
      for (const a of [-2.36, -1.57, -0.78]) {
        g.beginPath();
        g.moveTo(16, 13);
        g.lineTo(16 + Math.cos(a) * 8, 13 + Math.sin(a) * 8);
        g.stroke();
      }
      g.beginPath();
      g.arc(16, 13, 3, Math.PI, 0);
      g.stroke();
      g.restore();
    }
    c.fillStyle = s.trim;
    c.beginPath();
    c.moveTo(14.6, 5.6);
    c.lineTo(14, 0.8);
    c.lineTo(18, 0.8);
    c.lineTo(17.4, 5.6);
    c.fill();
    c.strokeStyle = 'rgba(90,70,40,0.5)';
    c.lineWidth = 0.3;
    c.stroke();
    // the sill, and the band between the floors
    c.fillRect(4, 28, 24, 1.4);
    rect(c, 'rgba(60,40,15,0.3)', 4, 29.4, 24, 0.5);
    rect(c, s.trim, 0, 30.3, U, 1.7);
    rect(c, 'rgba(60,40,15,0.22)', 0, 31.5, U, 0.5);
  },
};

/** Paints a sheet: the day picture on `c`, the night one on `e`, each at its own size. */
function paintSheet(s: FacadeStyle, seed: number, cells: number, c: Ctx, day: number, e: Ctx, night: number): void {
  const rand = dice(seed);
  const span = cells * U;
  const dk = day / span;
  const nk = night / span;
  c.setTransform(dk, 0, 0, dk, 0, 0);
  e.setTransform(nk, 0, 0, nk, 0, 0);
  const glazed = s.pattern === 'curtain' || s.pattern === 'banded';
  rect(c, glazed ? s.glass : s.wall, 0, 0, span, span);
  rect(e, '#000', 0, 0, span, span);
  if (!glazed) {
    // stucco and stone are never one flat colour: broad soft patches, then a fine grain
    for (let i = 0; i < 40; i++) {
      const pale = rand() < 0.5;
      const x = rand() * span;
      const y = rand() * span;
      const r = 8 + rand() * 16;
      const soft = c.createRadialGradient(x, y, 0, x, y, r);
      soft.addColorStop(0, pale ? white(0.09) : black(0.06));
      soft.addColorStop(1, pale ? white(0) : black(0));
      rect(c, soft, x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = rand() < 0.5 ? white(0.07) : black(0.05);
      c.fillRect(rand() * span, rand() * span, 0.2 + rand() * 0.5, 0.2 + rand() * 0.3);
    }
  }
  if (s.pattern === 'arch') {
    // the joints of the stones
    for (let y = 0; y < span; y += 4) {
      rect(c, 'rgba(60,45,25,0.16)', 0, y, span, 0.35);
      rect(c, white(0.14), 0, y + 0.35, span, 0.3);
      c.fillStyle = 'rgba(60,45,25,0.13)';
      for (let x = ((y / 4) % 2) * 4; x < span; x += 8) c.fillRect(x, y, 0.3, 4);
    }
  }
  const cell = CELL[s.pattern];
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      c.setTransform(dk, 0, 0, dk, col * U * dk, row * U * dk);
      e.setTransform(nk, 0, 0, nk, col * U * nk, row * U * nk);
      cell(c, e, s, rand, row, col);
    }
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  e.setTransform(1, 0, 0, 1, 0, 0);
  rect(c, s.pattern === 'banded' ? s.glass : ['ribbon', 'curtain', 'arch'].includes(s.pattern) ? s.trim : s.wall, 0, day - (BARE * day) / night, (BARE * day) / night, (BARE * day) / night);
  rect(e, '#000', 0, night - BARE, BARE, BARE);
}

/** The two pictures of a skin, [day, night]. Their canvases are given back once the card has them, and painted again from the same seed if it asks. */
export function facadeSheets(b: DistrictBuilder, s: FacadeStyle, sheet: { cells: number; day: number; night: number }): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const { cells, day, night } = sheet;
  const seed = b.rand();
  const ctx = (cv: HTMLCanvasElement) => cv.getContext('2d') as Ctx;
  const spare = () => ctx(document.createElement('canvas'));
  const cv = b.res.canvas(day, day);
  const ev = b.res.canvas(night, night);
  paintSheet(s, seed, cells, ctx(cv), day, ctx(ev), night);
  paintNow(ctx(cv));
  paintNow(ctx(ev));
  const made = [cv, ev].map((canvas) => {
    const t = b.res.texture(new THREE.CanvasTexture(canvas));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });
  releaseAfterUpload(made[0], (to) => paintSheet(s, seed, cells, ctx(to), day, spare(), night), 'hotel wall');
  releaseAfterUpload(made[1], (to) => paintSheet(s, seed, cells, spare(), day, ctx(to), night), 'hotel wall lit');
  return [made[0], made[1]];
}

// ---- for the hotels that paint their own walls ------------------------------------------------------------------------------------------

/** Soft patches and a fine grain over a wall `w` by `h` of the painter's units, so no wall is one flat colour. `grain` is the size of a speck. */
export function weather(g: Ctx, w: number, h: number, seed: number, grain = 1): void {
  const rand = dice(seed);
  for (let i = 0; i < 26; i++) {
    const pale = rand() < 0.5;
    const x = rand() * w;
    const y = rand() * h;
    const r = Math.min(w, h) * (0.08 + rand() * 0.16);
    const soft = g.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, pale ? white(0.1) : black(0.07));
    soft.addColorStop(1, pale ? white(0) : black(0));
    rect(g, soft, x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = rand() < 0.5 ? white(0.07) : black(0.06);
    g.fillRect(rand() * w, rand() * h, grain * (0.4 + rand()), grain * (0.4 + rand() * 0.6));
  }
}

/** How a window is finished: the colour of its frame, an uprights' count, a rail part way down, and whether its head is round (above `y`). */
export interface Finish {
  frame: string;
  up?: number;
  rail?: number;
  round?: boolean;
  /** The sill's colour; none is drawn without it. */
  sill?: string;
}

/**
 * What makes a painted rectangle a window: by day the sky in it, the shadow of its head and side, its frame, bars and sill; at night the bars
 * alone, dark against the lamp. Goes over the glass the caller has already filled; sizes follow the window's.
 */
export function finishWindow(g: Ctx, dark: boolean, x: number, y: number, w: number, h: number, f: Finish): void {
  const top = f.round ? y - w / 2 : y;
  const t = Math.max(0.6, w * 0.045);
  g.save();
  g.beginPath();
  if (f.round) {
    g.arc(x + w / 2, y, w / 2, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.closePath();
  } else g.rect(x, y, w, h);
  g.clip();
  const color = dark ? 'rgba(0,0,0,0.85)' : f.frame;
  if (!dark) {
    const sky = g.createLinearGradient(0, top, 0, y + h);
    sky.addColorStop(0, 'rgba(178,204,238,0.3)');
    sky.addColorStop(0.5, 'rgba(150,178,214,0.07)');
    sky.addColorStop(1, 'rgba(0,0,0,0.18)');
    rect(g, sky, x, top, w, y + h - top);
  }
  const n = f.up ?? 1;
  for (let i = 1; i <= n; i++) rect(g, color, x + (w * i) / (n + 1) - t / 2, top, t, y + h - top);
  if (f.rail !== undefined) rect(g, color, x, y + h * f.rail - t / 2, w, t);
  if (f.round) rect(g, color, x, y - t / 2, w, t);
  g.strokeStyle = color;
  g.lineWidth = t * 2;
  g.beginPath();
  if (f.round) {
    g.arc(x + w / 2, y, w / 2, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.closePath();
  } else g.rect(x, y, w, h);
  g.stroke();
  if (!dark) {
    rect(g, black(0.3), x, top, w * 0.08, y + h - top);
    if (!f.round) {
      rect(g, black(0.36), x, y, w, w * 0.07);
      rect(g, black(0.18), x, y + w * 0.07, w, w * 0.07);
    } else {
      g.strokeStyle = black(0.3);
      g.lineWidth = w * 0.14;
      g.beginPath();
      g.arc(x + w / 2, y, w / 2, Math.PI, 0);
      g.stroke();
    }
  }
  g.restore();
  if (f.sill && !dark) {
    rect(g, f.sill, x - w * 0.07, y + h, w * 1.14, w * 0.09);
    rect(g, black(0.26), x - w * 0.07, y + h + w * 0.09, w * 1.14, w * 0.05);
  }
}

/** A picture painted in units of `w` by `h` on a canvas `sharp` times as large (half that on a phone); a painter need not know. */
export function sharpPicture(b: DistrictBuilder, w: number, h: number, paint: (g: Ctx) => void, sharp: number): THREE.CanvasTexture {
  const k = Math.max(1, sharp * HALF);
  const seed = b.rand();
  const draw = (g: Ctx) => {
    // whatever dice the painter throws come from this picture's own seed: it is the same picture when it is painted again
    const own = b as { rand: () => number };
    const before = own.rand;
    own.rand = dice(seed);
    g.setTransform(k, 0, 0, k, 0, 0);
    paint(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    own.rand = before;
  };
  const c = b.res.canvas(Math.round(w * k), Math.round(h * k));
  const g = c.getContext('2d') as Ctx;
  draw(g);
  paintNow(g);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return releaseAfterUpload(t, (to) => draw(to.getContext('2d') as Ctx), 'sharp picture');
}
