// A tower of flats, wall by wall: each stretch of its outline is written as a row of piers, strips of glass, single windows and balconies, and this draws it
// from the podium up. Downtown's three (downtownTowersPlan.ts) are made of it; the sheet they are painted from is laid out like Allure's (heroAllureArt.ts).
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { COLS } from './heroAllureArt.ts';
import type { Faces, P2, P3 } from './heroFaces.ts';
import { fill } from './placeKit.ts';
import { curtain, shine } from './towerGlass.ts';
import type { Panes } from './towerGlass.ts';

export interface Flats {
  /** Where the flats begin, how high each floor is, and where the roof is. */
  readonly foot: number;
  readonly floor: number;
  readonly top: number;
  /** The outline with what stands on each wall, read by somebody before it from right to left: P plain, G glass, W one window, B balconies; then metres, and `/` a colour of its own. */
  readonly walls: readonly (readonly [P2, string])[];
  readonly pier: number;
  readonly slab: number;
  readonly rail: number;
  /** How far the balconies reach. */
  readonly deep: number;
  readonly paint: { readonly wall: string; readonly glass: readonly [number, number, number]; readonly frame: string };
}

const day = (b: DistrictBuilder, o: Flats['paint']): Panes => ({
  cols: 8, rows: 4, w: 512, h: 256,
  paint(g, pw, ph) {
    const [r0, g0, b0] = o.glass;
    for (let j = 0; j < 4; j++) {
      const y = j * ph;
      const pane = (x: number, top: number, w: number, h: number, c = 0): void => { const v = Math.round(b.rand() * 24) + c; fill(g, `rgb(${r0 + v},${g0 + v},${b0 + v})`, x, top, w, h); };
      // a strip: three panes to a floor, two side by side, a dark band where the floor is
      for (const i of [0, 1]) for (let q = 0; q < 3; q++) pane(i * pw, y + (q * ph) / 3, pw, ph / 3, q === 2 ? -40 : 0);
      for (const x of [0, pw - 1.5, 2 * pw - 3]) fill(g, o.frame, x, y, 3, ph);
      for (let q = 1; q <= 3; q++) fill(g, o.frame, 0, y + (q * ph) / 3 - 2, pw * 2, q === 3 ? 4 : 2);
      // behind a balcony: a door of two leaves and a window
      fill(g, o.wall, pw * 2, y, pw * 3, ph);
      pane(pw * 2.25, y + ph * 0.16, pw * 1.6, ph * 0.84, -34);
      for (const x of [2.25, 3.03, 3.82]) fill(g, o.frame, pw * x, y + ph * 0.16, 3, ph * 0.84);
      fill(g, o.frame, pw * 2.25, y + ph * 0.14, pw * 1.6, 3);
      pane(pw * 4.15, y + ph * 0.2, pw * 0.55, ph * 0.5, -30);
      // a window by itself, of two lights
      fill(g, o.wall, pw * 5, y, pw * 3, ph);
      fill(g, 'rgba(70,60,52,0.22)', pw * 5, y + ph - 2, pw * 3, 2);
      fill(g, o.frame, pw * 5.72, y + ph * 0.18, pw * 1.56, ph * 0.56);
      for (const x of [5.79, 6.53]) pane(pw * x, y + ph * 0.22, pw * 0.68, ph * 0.48, -20);
      fill(g, 'rgba(70,60,52,0.35)', pw * 5.68, y + ph * 0.74, pw * 1.64, 2.5);
    }
  },
});
const surface: Panes = {
  cols: 8, rows: 4, w: 512, h: 256,
  paint(g, pw, ph) {
    fill(g, shine(0.24, 1), 0, 0, 512, 256);
    const wall = shine(1, 0);
    for (let j = 0; j < 4; j++) {
      const y = j * ph;
      for (const x of [0, pw - 1.5, 2 * pw - 3]) fill(g, wall, x, y, 3, ph);
      fill(g, wall, 0, y + ph - 3, pw * 2, 4);
      fill(g, wall, pw * 2, y, pw * 6, ph);
      fill(g, shine(0.3, 0.9), pw * 2.3, y + ph * 0.18, pw * 1.5, ph * 0.82);
      for (const x of [5.79, 6.53]) fill(g, shine(0.3, 0.9), pw * x, y + ph * 0.22, pw * 0.68, ph * 0.48);
    }
  },
};
const night = (b: DistrictBuilder): Panes => ({
  cols: 32, rows: 16, w: 1024, h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 1024, 512);
    const lamp = (x: number, y: number, w: number, h: number): void => { const k = b.rand(); g.globalAlpha = 0.35 + k * 0.55; fill(g, k > 0.8 ? '#dfe6f4' : k > 0.35 ? '#ffc880' : '#ffae5c', x, y, w, h); g.globalAlpha = 1; };
    for (let j = 0; j < 16; j++) for (let i = 0; i < 4; i++) {
      const [x, y] = [i * 8 * pw, j * ph];
      fill(g, '#4a4138', x + pw * 2, y, pw * 3, ph);
      fill(g, '#554b40', x + pw * 5, y, pw * 3, ph);
      fill(g, '#000', x + pw * 2.25, y + ph * 0.16, pw * 1.6, ph * 0.84);
      fill(g, '#000', x + pw * 5.79, y + ph * 0.22, pw * 1.42, ph * 0.48);
      if (b.rand() < 0.24) for (const s of [0, 1]) lamp(x + s * pw + 2, y + 1, pw - 4, ph * 0.64);
      if (b.rand() < 0.28) lamp(x + pw * 2.3, y + ph * 0.2, pw * 1.5, ph * 0.78);
      if (b.rand() < 0.24) lamp(x + pw * 5.81, y + ph * 0.24, pw * 1.38, ph * 0.44);
    }
  },
});
/** The one paint of a tower's glass, doors and windows. */
export const flatsPaint = (b: DistrictBuilder, o: Flats): THREE.Material =>
  curtain(b, { day: day(b, o.paint), surface, night: night(b), rough: 0.9, metal: 0.9, lean: 0.01, sky: [1.1, 0.45], foot: { color: 0x4a3c2a, y: o.foot, reach: 16 }, lamp: 0.95 });

/** A balcony with its slab, its white edge and its rail. `p` to `q` runs from the right to the left of somebody before it. */
function balcony(f: Faces, p: P2, q: P2, y: number, o: Flats): void {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  const at = (d: number, out: number): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
  const line = [at(0.05, 0), at(0.05, o.deep), at(len - 0.05, o.deep), at(len - 0.05, 0)];
  for (let i = 1; i < 4; i++) {
    const [a, c] = [line[i - 1], line[i]];
    f.quad([c[0], y - 0.24, c[1]], [a[0], y - 0.24, a[1]], [a[0], y + 0.07, a[1]], [c[0], y + 0.07, c[1]], o.slab);
    for (const [y0, y1, k] of [[0.16, 0.98, o.rail], [1.02, 1.09, o.slab]] as const) f.quad([c[0], y + y0, c[1]], [a[0], y + y0, a[1]], [a[0], y + y1, a[1]], [c[0], y + y1, c[1]], k);
  }
  const up = (h: number): [P3, P3, P3, P3] => line.map(([x, z]): P3 => [x, h, z]) as [P3, P3, P3, P3];
  f.quad(...(up(y - 0.24)), 0xcfc8bc);
  f.quad(...(up(y + 0.07).reverse() as [P3, P3, P3, P3]), 0xb9b1a4);
}

/** Which of the picture's columns and floors a stretch of wall starts at, by where it stands: taken in turn, the same two or three columns of lit rooms went along a whole front. */
const roomsAt = ([x, z]: P2): [col: number, floor: number] => {
  let h = (Math.imul(Math.round(x * 10), 0x9e3779b1) ^ Math.imul(Math.round(z * 10), 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return [((h >>> 8) % 4) * 8, (h >>> 12) % 16];
};

/** Every wall of the flats, from `foot` to `top` (or as far up as `reach` says for that wall); `hue` paints each wall its own colour, over a sheet of white. */
export function* flats(glass: Faces, plain: Faces, o: Flats, reach: (wall: number) => number = () => o.top, hue?: (wall: number) => number): Generator<string> {
  for (const [i, [p, looks]] of o.walls.entries()) {
    const q = o.walls[(i + 1) % o.walls.length][0];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const parts = looks.split(' ').map((s) => { const [m, own] = s.slice(1).split('/'); return [s[0], Number(m), own === undefined ? hue?.(i) : parseInt(own, 16)] as const; });
    const k = len / parts.reduce((a, [, m]) => a + m, 0);
    const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const at = (d: number, out = 0): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
    const top = reach(i);
    let d = 0;
    for (const [kind, m, tint] of parts) {
      const [a, c] = [d, d + m * k];
      d = c;
      if (kind === 'P') { plain.prism([at(a, -0.05), at(c, -0.05), at(c, 0.3), at(a, 0.3)], o.foot, top, tint ?? o.pier, o.foot > 0.5); continue; }
      const [from, wide] = COLS[kind as 'G' | 'B' | 'W'];
      const [r, l] = [at(a), at(c)];
      const [col, up] = roomsAt(r);
      glass.quad([l[0], o.foot, l[1]], [r[0], o.foot, r[1]], [r[0], top, r[1]], [l[0], top, l[1]], tint ?? 0xffffff, col + from, col + from + wide, up, up + (top - o.foot) / o.floor);
      if (kind === 'B') for (let y = o.foot + o.floor; y < top - 1; y += o.floor) balcony(plain, at(a), at(c), y, o);
    }
    yield 'flats';
  }
}
