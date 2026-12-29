// What the French fronts of Paris Las Vegas are cut from (heroParisFront.ts): ashlar with its joints, cornices, columns, windows with their pediments, carved
// panels, balustrades, figures of stone and green bronze, slate roofs with dormers, ribbed domes. Everything is given in a front's own numbers (`Frame`: u to
// the right of whoever looks at it, y up, v towards them), a colour at every corner, so the whole street front is a handful of meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { makeRng } from '../streaming/rng.ts';
import { marbleFigure } from '../world/marble.ts';
import type { Figure } from '../world/marble.ts';
import { Frame, box, hangCell, plate, sheetOf, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { paint, washed } from './heroLinqKit.ts';
import { mesh, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { Sheet, disc, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';

export const STONE = 0xead8b6;
export const PALE = 0xdfccaa;
export const SHADE = 0xc0a67e;
export const SLATE = 0x66788a;
export const VERDIGRIS = 0x86ac9a;
export const GOLD = 0xd9a83c;
export const IRON = 0x5d9681;

/** A colour a little darker or lighter. */
export function dim(c: number, k: number): number {
  const t = new THREE.Color(c).multiplyScalar(k);
  return new THREE.Color(Math.min(1, t.r), Math.min(1, t.g), Math.min(1, t.b)).getHex();
}

/** Everything the fronts are drawn with, gathered while they are built, one mesh to a paint at the end. */
export class Stone {
  readonly ashlar = new Faces();
  readonly trim = new Faces();
  readonly slate = new Faces();
  readonly metal = new Faces();
  /** What comes on at dusk. */
  readonly lamp = new Faces();
  /** Both sides seen, light goes through: the glass of a canopy, cloth. */
  readonly cloth = new Faces();
  readonly art: Sheet;
  private readonly figures: THREE.BufferGeometry[] = [];
  private readonly b: DistrictBuilder;
  readonly cells: Cells;

  constructor(b: DistrictBuilder) {
    this.b = b;
    this.art = new Sheet(b, 1024, true);
    this.cells = cut(this.art);
  }

  /** A figure `h` metres high standing at (x, y, z) of the district, looking the way of `yaw`. */
  figure(kind: Figure, x: number, y: number, z: number, h: number, yaw: number, c: number): void {
    const g = marbleFigure(kind, h, false);
    g.clearGroups();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const n = g.getAttribute('position').count;
    const t = new THREE.Color(c);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([t.r, t.g, t.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    this.figures.push(g);
    if (kind !== 'victory') return;
    // the winged one has lost her head in the Louvre; here she has it
    const f = this.trim;
    f.post(x, z, h * 0.034, y + h * 0.84, y + h * 0.92, c, 8, h * 0.028);
    f.post(x, z, h * 0.034, y + h * 0.9, y + h * 0.955, c, 9, h * 0.056);
    f.post(x, z, h * 0.056, y + h * 0.955, y + h * 1.02, c, 9, h * 0.026);
    f.post(x - Math.sin(yaw) * h * 0.045, z - Math.cos(yaw) * h * 0.045, h * 0.022, y + h * 0.94, y + h * 0.985, c, 7, h * 0.034);
  }

  /** Once, when everything is drawn. */
  *finish(night = 0.5): Generator<string> {
    const { b } = this;
    const gold = { emissive: 0xffc684 };
    if (this.ashlar.corners) this.ashlar.mesh(b, washed(b, { map: joints(b), roughness: 0.88, ...gold }, night));
    const smooth = washed(b, { roughness: 0.8, ...gold }, night);
    if (this.trim.corners) this.trim.mesh(b, smooth);
    yield 'paris stone';
    if (this.figures.length) {
      const all = mergeGeometries(this.figures, false)!;
      for (const g of this.figures) g.dispose();
      mesh(b, b.res.geometry(all), smooth);
    }
    if (this.slate.corners) this.slate.mesh(b, washed(b, { map: slates(b), roughness: 0.6, metalness: 0.15 }, 0.16));
    if (this.metal.corners) this.metal.mesh(b, washed(b, { roughness: 0.45, metalness: 0.4 }, 0.3));
    yield 'paris roofs';
    if (this.lamp.corners) this.lamp.mesh(b, paint(b, { roughness: 0.6 }, 0.08, 1, 1), false);
    if (this.cloth.corners) this.cloth.mesh(b, washed(b, { roughness: 0.7, side: THREE.DoubleSide }, 0.5));
    yield* this.art.build(0, 0.72, { alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  }
}

/** Ashlar: courses of 0.6 m, stones of 1.2 m, a soft stain here and there. */
function joints(b: DistrictBuilder): THREE.CanvasTexture {
  const t = picture(b, 256, 256, (g) => {
    fill(g, '#f4f0e8', 0, 0, 256, 256);
    const R = makeRng(71);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 2; i++) {
      const x = i * 128 + (row % 2) * 64;
      for (const at of [x, x - 256]) {
        fill(g, `rgba(${120 + R() * 40},${100 + R() * 30},70,${(0.04 + R() * 0.12).toFixed(3)})`, at, row * 64, 128, 64);
        fill(g, 'rgba(92,72,44,0.3)', at, row * 64, 2, 64);
        fill(g, 'rgba(255,255,255,0.55)', at + 2.4, row * 64 + 3, 1.4, 59);
      }
      fill(g, 'rgba(92,72,44,0.36)', 0, row * 64, 256, 2.2);
      fill(g, 'rgba(255,255,255,0.6)', 0, row * 64 + 2.6, 256, 1.4);
    }
  });
  t.repeat.set(1 / 2.4, 1 / 2.4);
  return t;
}
/** Slates with round tails, 0.5 m to a course. */
function slates(b: DistrictBuilder): THREE.CanvasTexture {
  const t = picture(b, 256, 256, (g) => {
    fill(g, '#dfe4ea', 0, 0, 256, 256);
    const R = makeRng(9);
    for (let row = 0; row < 8; row++) for (let i = -1; i < 9; i++) {
      const [x, y] = [i * 32 + (row % 2) * 16, row * 32];
      const v = Math.round(196 + R() * 58);
      fill(g, `rgb(${v - 8},${v - 3},${v})`, x + 1, y, 30, 30);
      fill(g, 'rgba(20,28,40,0.45)', x, y + 29, 32, 3);
      fill(g, 'rgba(20,28,40,0.35)', x, y, 1.6, 32);
    }
  });
  t.repeat.set(1 / 4, 1 / 4);
  return t;
}

// ---- what is painted: windows, arches, carvings

export interface Cells {
  readonly arch: Cell;
  readonly door: Cell;
  readonly tall: Cell;
  readonly round: Cell;
  readonly small: Cell;
  readonly dormer: Cell;
  readonly tympan: Cell;
  readonly frieze: Cell;
  readonly battle: Cell;
  readonly spandrel: Cell;
  readonly balusters: Cell;
  readonly coffer: Cell;
  readonly niche: Cell;
}

const GLASS = ['#3c6b70', '#1f3d44'] as const;
/** Sea-green panes with the sky in them by day, a lit room by night. */
function panes(g: Ctx, x: number, y: number, w: number, h: number, cols: number, rows: number, dark: boolean, lit = true): void {
  const s = g.createLinearGradient(x, y, x + w * 0.6, y + h);
  if (dark) (s.addColorStop(0, lit ? '#ffdf9e' : '#3a3428'), s.addColorStop(1, lit ? '#c98a3e' : '#2a2418'));
  else (s.addColorStop(0, '#6f9ea0'), s.addColorStop(0.45, GLASS[0]), s.addColorStop(1, GLASS[1]));
  g.fillStyle = s;
  g.fillRect(x, y, w, h);
  const bar = dark ? '#5b5136' : '#2c4f4a';
  for (let i = 0; i <= cols; i++) fill(g, bar, x + (w * i) / cols - 2, y, 4, h);
  for (let j = 0; j <= rows; j++) fill(g, bar, x, y + (h * j) / rows - 1.6, w, 3.2);
}
const stoneOf = (dark: boolean): string => (dark ? '#c98f45' : '#dcc59f');

/** An opening with a round head: cut out along `path`, a deep reveal, panes, a fan in the arch. */
const arched = (cols: number, rows: number, doors: boolean): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const r = w / 2;
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(0, r);
  g.arc(r, r, r, Math.PI, 0);
  g.lineTo(w, h);
  g.closePath();
  g.save();
  g.clip();
  fill(g, dark ? '#8a5c26' : '#a48861', 0, 0, w, h); // the reveal
  g.fillStyle = 'rgba(40,26,10,0.45)';
  g.fillRect(0, 0, w * 0.09, h);
  const m = w * 0.085;
  g.beginPath();
  g.moveTo(m, h);
  g.lineTo(m, r);
  g.arc(r, r, r - m, Math.PI, 0);
  g.lineTo(w - m, h);
  g.closePath();
  g.clip();
  panes(g, m, 0, w - 2 * m, h, cols, rows, dark);
  // the fan
  const bar = dark ? '#5b5136' : '#2c4f4a';
  g.strokeStyle = bar;
  g.lineWidth = 3.4;
  for (const k of [0.5, 0.98]) {
    g.beginPath();
    g.arc(r, r, (r - m) * k, Math.PI, 0);
    g.stroke();
  }
  fill(g, bar, 0, r - 3, w, 6);
  if (doors) {
    // two glazed leaves with brass pulls, and people's light behind them
    const top = h * 0.36;
    fill(g, dark ? '#3b2a18' : '#2f4a43', m, top, w - 2 * m, h - top);
    for (const s of [0, 1]) {
      const x = m + ((w - 2 * m) / 2) * s + w * 0.035;
      fill(g, dark ? '#ffd891' : '#8fb0ac', x, top + h * 0.03, (w - 2 * m) / 2 - w * 0.07, h * 0.42);
      fill(g, dark ? '#e0a552' : '#4d7674', x, top + h * 0.47, (w - 2 * m) / 2 - w * 0.07, h * 0.12);
      fill(g, '#e2b64e', s ? w / 2 + 5 : w / 2 - 9, top + h * 0.26, 4, h * 0.12);
    }
  }
  g.restore();
};

/** A crowd cut in stone: bodies, heads, arms, each with its shadow under it and its light over it. */
export function carve(g: Ctx, x: number, y: number, w: number, h: number, seed: number, dark: boolean, tall = 0.86, back = true): void {
  const R = makeRng(seed);
  const [deep, mid, high] = dark ? ['#7a4d1c', '#c98f45', '#ffd694'] : ['#94784f', '#cfb58a', '#f3e4c6'];
  if (back) fill(g, deep, x, y, w, h);
  g.lineCap = 'round';
  const one = (cx: number, foot: number, s: number, lean: number) => {
    const limb = (x0: number, y0: number, x1: number, y1: number, t: number) => {
      for (const [c, o, k] of [[dark ? 'rgba(50,26,4,0.8)' : 'rgba(70,48,20,0.7)', s * 0.05, 1.25], [mid, 0, 1], [high, -s * 0.022, 0.42]] as const) {
        g.strokeStyle = c;
        g.lineWidth = t * s * k;
        g.beginPath();
        g.moveTo(cx + x0 * s + o, foot - y0 * s + o);
        g.lineTo(cx + x1 * s + o, foot - y1 * s + o);
        g.stroke();
      }
    };
    limb(-0.1, 0, -0.04 + lean * 0.3, 0.46, 0.13);
    limb(0.12, 0, 0.05 + lean * 0.3, 0.46, 0.13);
    limb(lean * 0.3, 0.42, lean * 0.7, 0.78, 0.25);
    const a = R() * 0.6;
    limb(lean * 0.7 - 0.08, 0.76, lean * 0.7 - 0.28, 0.5 + a, 0.085);
    limb(lean * 0.7 + 0.08, 0.76, lean * 0.7 + 0.3, 0.46 + R() * 0.6, 0.085);
    for (const [c, o, k] of [[deep, 0.03, 1.2], [mid, 0, 1], [high, -0.02, 0.5]] as const) disc(g, c, cx + (lean * 0.8 + o) * s, foot - (0.92 - o) * s, 0.075 * s * k);
  };
  const n = Math.max(3, Math.round((w / (h * tall)) * 2.6));
  for (const row of [0, 1]) for (let i = 0; i < n; i++) one(x + ((i + 0.5 + row * 0.5 + (R() - 0.5) * 0.4) * w) / n, y + h * (row ? 0.99 : 0.93), h * tall * (row ? 0.94 : 0.99) * (0.86 + R() * 0.14), (R() - 0.5) * 0.7);
}

/** Leaf scrolls either side of a shield. */
function scrolls(g: Ctx, x: number, y: number, w: number, h: number, dark: boolean): void {
  const [mid, high] = dark ? ['#c98f45', '#ffd694'] : ['#d8bf95', '#f6ead0'];
  const cy = y + h / 2;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const cx = x + w / 2 + s * (h * 0.62 + i * h * 0.6);
    if (Math.abs(cx - x - w / 2) > w / 2 - h * 0.3) break;
    for (const [c, o, t] of [['rgba(60,40,16,0.75)', 2, 0.11], [mid, 0, 0.1], [high, -1.4, 0.035]] as const) {
      g.strokeStyle = c;
      g.lineWidth = h * t;
      g.beginPath();
      for (let k = 0; k <= 26; k++) {
        const q = k / 26;
        const a = q * 7.2 * s * (i % 2 ? -1 : 1);
        const r = h * 0.3 * (1 - q * 0.78);
        g.lineTo(cx + Math.cos(a) * r + o, cy + Math.sin(a) * r + o);
      }
      g.stroke();
    }
  }
  disc(g, 'rgba(60,40,16,0.75)', x + w / 2 + 2, cy + 2, h * 0.36);
  disc(g, mid, x + w / 2, cy, h * 0.35);
  disc(g, high, x + w / 2 - 2, cy - 2, h * 0.2);
}

function cut(art: Sheet): Cells {
  return {
    arch: art.cell(150, 260, arched(4, 6, false)),
    door: art.cell(150, 260, arched(4, 6, true)),
    tall: art.cell(96, 230, (g, w, h, dark) => {
      fill(g, dark ? '#8a5c26' : '#a48861', 0, 0, w, h);
      panes(g, 7, 7, w - 14, h - 7, 2, 5, dark, true);
      fill(g, dark ? '#5b5136' : '#2c4f4a', 0, h * 0.24, w, 6);
      fill(g, 'rgba(30,20,8,0.4)', 7, 7, w - 14, 9);
      // the iron of a small balcony
      for (let i = 0; i < 12; i++) fill(g, dark ? '#2a2014' : '#1f2f2b', 8 + (i * (w - 18)) / 11, h * 0.84, 2.4, h * 0.16);
      fill(g, dark ? '#2a2014' : '#1f2f2b', 4, h * 0.83, w - 8, 4);
    }),
    round: art.cell(90, 90, (g, w, h, dark) => {
      g.clearRect(0, 0, w, h);
      disc(g, dark ? '#8a5c26' : '#a48861', w / 2, h / 2, w / 2 - 1);
      g.save();
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2);
      g.clip();
      panes(g, 0, 0, w, h, 4, 4, dark, false);
      g.restore();
    }),
    small: art.cell(64, 92, (g, w, h, dark) => {
      fill(g, dark ? '#8a5c26' : '#a48861', 0, 0, w, h);
      panes(g, 6, 6, w - 12, h - 6, 2, 3, dark, false);
      fill(g, 'rgba(30,20,8,0.4)', 6, 6, w - 12, 7);
    }),
    dormer: art.cell(84, 130, arched(2, 4, false)),
    tympan: art.cell(420, 150, (g, w, h, dark) => {
      // the inside of a round pediment: wide at the foot, a flat arc over it
      g.clearRect(0, 0, w, h);
      g.save();
      g.beginPath();
      const r = (w * w) / (8 * h) + h / 2;
      g.arc(w / 2, r, r, -Math.PI, 0);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.clip();
      carve(g, 0, 0, w, h, 23, dark, 0.8);
      disc(g, dark ? '#7a4d1c' : '#94784f', w / 2 + 3, h * 0.56 + 3, h * 0.35);
      disc(g, dark ? '#e0a552' : '#ecd9b4', w / 2, h * 0.56, h * 0.34);
      disc(g, dark ? '#a8702c' : '#c5a878', w / 2, h * 0.56, h * 0.24);
      g.restore();
    }),
    frieze: art.cell(420, 96, (g, w, h, dark) => {
      fill(g, stoneOf(dark), 0, 0, w, h);
      fill(g, dark ? '#e0a552' : '#c79a52', w * 0.02, h * 0.1, w * 0.96, h * 0.8);
      scrolls(g, w * 0.03, h * 0.12, w * 0.94, h * 0.76, dark);
    }),
    battle: art.cell(330, 120, (g, w, h, dark) => {
      fill(g, dark ? '#ffd694' : '#efdfc0', 0, 0, w, h);
      fill(g, dark ? '#7a4d1c' : '#8d7149', 8, 8, w - 16, h - 16);
      carve(g, 13, 13, w - 26, h - 26, 5, dark, 0.92);
    }),
    spandrel: art.cell(170, 130, (g, w, h, dark) => {
      g.clearRect(0, 0, w, h);
      // a winged figure lying along the arch
      const [mid, high, deep] = dark ? ['#c98f45', '#ffd694', '#7a4d1c'] : ['#d3ba8f', '#f6ead0', '#94784f'];
      g.lineCap = 'round';
      const limb = (p: readonly P2[], t: number) => {
        for (const [c, o, k] of [[deep, 3, 1.2], [mid, 0, 1], [high, -1.6, 0.4]] as const) {
          g.strokeStyle = c;
          g.lineWidth = t * k;
          g.beginPath();
          for (const [x, y] of p) g.lineTo(x * w + o, y * h + o);
          g.stroke();
        }
      };
      for (let i = 0; i < 5; i++) limb([[0.5, 0.42], [0.66 + i * 0.05, 0.12 + i * 0.07], [0.9, 0.1 + i * 0.1]], 9);
      limb([[0.5, 0.46], [0.34, 0.62], [0.14, 0.86]], 24);
      limb([[0.5, 0.46], [0.42, 0.7], [0.3, 0.92]], 18);
      limb([[0.52, 0.44], [0.56, 0.3]], 26);
      limb([[0.52, 0.34], [0.34, 0.3], [0.2, 0.42]], 9);
      disc(g, mid, w * 0.57, h * 0.2, 12);
      disc(g, high, w * 0.56, h * 0.19, 7);
    }),
    balusters: art.cell(200, 72, (g, w, h, dark) => {
      g.clearRect(0, 0, w, h);
      const c = stoneOf(dark);
      fill(g, c, 0, 0, w, h * 0.17);
      fill(g, c, 0, h * 0.86, w, h * 0.14);
      for (let i = 0; i < 10; i++) {
        const x = (i + 0.5) * (w / 10);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x - 3, h * 0.16);
        g.bezierCurveTo(x - 3, h * 0.45, x - 7.5, h * 0.55, x - 7, h * 0.7);
        g.lineTo(x - 4, h * 0.88);
        g.lineTo(x + 4, h * 0.88);
        g.lineTo(x + 7, h * 0.7);
        g.bezierCurveTo(x + 7.5, h * 0.55, x + 3, h * 0.45, x + 3, h * 0.16);
        g.fill();
        fill(g, 'rgba(70,48,20,0.35)', x + 1, h * 0.2, 3, h * 0.64);
      }
    }),
    coffer: art.cell(64, 64, (g, w, h, dark) => {
      fill(g, dark ? '#ffce86' : '#e6d2ac', 0, 0, w, h);
      fill(g, dark ? '#8f5d22' : '#a88b60', 9, 9, w - 18, h - 18);
      fill(g, dark ? '#d89a48' : '#cbb084', 14, 14, w - 26, h - 26);
      for (let i = 0; i < 8; i++) disc(g, dark ? '#ffe2ac' : '#f3e4c6', w / 2 + Math.cos(i * 0.785) * 9, h / 2 + Math.sin(i * 0.785) * 9, 4);
      disc(g, dark ? '#ffce86' : '#e6d2ac', w / 2, h / 2, 5);
    }),
    niche: art.cell(120, 220, (g, w, h, dark) => {
      g.clearRect(0, 0, w, h);
      const r = w / 2;
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, r);
      g.arc(r, r, r, Math.PI, 0);
      g.lineTo(w, h);
      g.closePath();
      const s = g.createLinearGradient(0, 0, w, 0);
      s.addColorStop(0, dark ? '#4a2c0c' : '#6d5433');
      s.addColorStop(0.5, dark ? '#a8702c' : '#a98d62');
      s.addColorStop(1, dark ? '#d89a48' : '#cfb58a');
      g.fillStyle = s;
      g.fill();
    }),
  };
}

// ---- mouldings

/** A cornice in three steps along a front, `out` metres proud at its top; `teeth`: a row of blocks under it, so many metres apart. */
export function cornice(f: Faces, F: Frame, u0: number, u1: number, y: number, h: number, out: number, c = PALE, teeth = 0): void {
  box(f, F, u0 - out * 0.4, u1 + out * 0.4, y, y + h * 0.34, -0.2, out * 0.4, dim(c, 0.9));
  box(f, F, u0 - out * 0.78, u1 + out * 0.78, y + h * 0.34, y + h * 0.66, -0.2, out * 0.78, c);
  box(f, F, u0 - out, u1 + out, y + h * 0.66, y + h, -0.2, out, dim(c, 1.05));
  if (!teeth) return;
  const n = Math.round((u1 - u0) / teeth);
  for (let i = 0; i < n; i++) {
    const u = u0 + ((i + 0.5) * (u1 - u0)) / n;
    box(f, F, u - teeth * 0.22, u + teeth * 0.22, y + h * 0.08, y + h * 0.34, out * 0.36, out * 0.74, dim(c, 0.84));
  }
}

/** A round column with its base and a leafy capital. */
export function column(f: Faces, F: Frame, u: number, v: number, y0: number, y1: number, r: number, c = PALE): void {
  const [x, z] = F.g(u, v);
  box(f, F, u - r * 1.45, u + r * 1.45, y0, y0 + r * 0.55, v - r * 1.45, v + r * 1.45, c, false);
  f.post(x, z, r * 1.3, y0 + r * 0.55, y0 + r * 1.1, dim(c, 0.94), 10, r * 1.08);
  const top = y1 - r * 2.3;
  f.post(x, z, r, y0 + r * 1.1, top, c, 10, r * 0.86);
  f.post(x, z, r * 0.95, top, top + r * 0.9, dim(c, 0.86), 10, r * 1.18);
  f.post(x, z, r * 0.98, top + r * 0.8, top + r * 1.75, dim(c, 0.92), 8, r * 1.42);
  box(f, F, u - r * 1.45, u + r * 1.45, y1 - r * 0.5, y1, v - r * 1.45, v + r * 1.45, dim(c, 1.04));
}

/** A flat pilaster on the wall. */
export function pilaster(f: Faces, F: Frame, u: number, y0: number, y1: number, w: number, d: number, c = PALE): void {
  box(f, F, u - w * 0.62, u + w * 0.62, y0, y0 + w * 0.5, -0.1, d * 1.3, c, false);
  box(f, F, u - w / 2, u + w / 2, y0 + w * 0.5, y1 - w * 0.7, -0.1, d, c, false);
  box(f, F, u - w * 0.6, u + w * 0.6, y1 - w * 0.7, y1 - w * 0.25, -0.1, d * 1.35, dim(c, 0.9));
  box(f, F, u - w * 0.72, u + w * 0.72, y1 - w * 0.25, y1, -0.1, d * 1.7, c);
}

/** A window from the painted sheet with its stone frame; `head`: a triangle, a bow or a plain lintel over it. */
export function window(s: Stone, F: Frame, c: Cell, u: number, y: number, w: number, h: number, head: 'point' | 'bow' | 'flat' | 'none', v = 0): void {
  const f = s.trim;
  hangCell(s.art, c, F, u, y, w, h, v + 0.03);
  if (head === 'none') return;
  const j = 0.2;
  for (const q of [-1, 1]) box(f, F, u + q * (w / 2 + j / 2) - j / 2, u + q * (w / 2 + j / 2) + j / 2, y - 0.1, y + h + 0.05, v - 0.1, v + 0.16, PALE, false);
  box(f, F, u - w / 2 - j * 1.6, u + w / 2 + j * 1.6, y - 0.28, y - 0.06, v - 0.1, v + 0.34, PALE);
  const [a, top] = [w / 2 + j * 2, y + h + 0.05];
  box(f, F, u - a, u + a, top, top + 0.24, v - 0.1, v + 0.36, PALE);
  if (head === 'flat') return;
  const rise = head === 'bow' ? w * 0.34 : w * 0.4;
  const ring: P2[] = head === 'bow'
    ? [[u + a, top + 0.24], ...Array.from({ length: 7 }, (_, i): P2 => [u + a * Math.cos(((i + 0.5) / 7) * Math.PI), top + 0.24 + rise * Math.sin(((i + 0.5) / 7) * Math.PI)]), [u - a, top + 0.24]]
    : [[u + a, top + 0.24], [u, top + 0.24 + rise], [u - a, top + 0.24]];
  plate(f, F, ring, v + 0.36, dim(PALE, 0.93), 0.46, PALE, false);
}

/** A round pediment over a wide bay: its carved field, the moulding that bends over it. Gives back how high it reaches. */
export function bow(s: Stone, F: Frame, u: number, y: number, w: number, h: number, v: number): number {
  const f = s.trim;
  const r = (w * w) / (8 * h) + h / 2;
  const half = Math.asin(Math.min(1, w / 2 / r));
  hangCell(s.art, s.cells.tympan, F, u, y, w, h, v + 0.05);
  const n = 12;
  const at = (i: number, k: number): P2 => {
    const a = -half + (2 * half * i) / n;
    return [u + Math.sin(a) * (r + k), y + h - r + Math.cos(a) * (r + k)];
  };
  for (let i = 0; i < n; i++) for (const [k0, k1, d, c] of [[0, 0.32, 0.34, PALE], [0.32, 0.62, 0.62, dim(PALE, 1.05)]] as const) {
    const [a, b, e, g] = [at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1)];
    sheetOf(f, F, [a[0], a[1], v + d], [b[0], b[1], v + d], [e[0], e[1], v + d], [g[0], g[1], v + d], c);
    sheetOf(f, F, [g[0], g[1], v + d], [e[0], e[1], v + d], [e[0], e[1], v - 0.4], [g[0], g[1], v - 0.4], c);
    sheetOf(f, F, [a[0], a[1], v - 0.1], [b[0], b[1], v - 0.1], [b[0], b[1], v + d], [a[0], a[1], v + d], dim(c, 0.75));
  }
  return y + h + 0.62;
}

/** A balustrade: painted balusters between a foot and a rail, a pier every few metres. */
export function balustrade(s: Stone, F: Frame, u0: number, u1: number, y: number, h: number, v: number, gap = 3.6): void {
  const f = s.trim;
  const n = Math.max(1, Math.round((u1 - u0) / gap));
  const l = (u1 - u0) / n;
  for (let i = 0; i < n; i++) hangCell(s.art, { ...s.cells.balusters, u1: Math.min(1, l / 3.6) }, F, u0 + (i + 0.5) * l, y + 0.08, l, h - 0.16, v);
  box(f, F, u0 - 0.1, u1 + 0.1, y + h - 0.16, y + h, v - 0.2, v + 0.2, PALE);
  box(f, F, u0 - 0.1, u1 + 0.1, y, y + 0.14, v - 0.18, v + 0.18, PALE);
  for (let i = 0; i <= n; i++) box(f, F, u0 + i * l - 0.24, u0 + i * l + 0.24, y, y + h + 0.1, v - 0.24, v + 0.24, dim(PALE, 0.96), false);
}

/** A roof's steep slope on all four sides of a rectangle of a front (u0..u1, v0 at the back..v1), from its eaves to a smaller top. */
export function steep(s: Stone, F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, lean: number, c = SLATE): void {
  const f = s.slate;
  const sides: [P2, P2, P2, P2][] = [
    [[u0, v1], [u1, v1], [u1 - lean, v1 - lean], [u0 + lean, v1 - lean]],
    [[u1, v1], [u1, v0], [u1 - lean, v0 + lean], [u1 - lean, v1 - lean]],
    [[u1, v0], [u0, v0], [u0 + lean, v0 + lean], [u1 - lean, v0 + lean]],
    [[u0, v0], [u0, v1], [u0 + lean, v1 - lean], [u0 + lean, v0 + lean]],
  ];
  const up = Math.hypot(y1 - y0, lean);
  for (const [a, b, e, d] of sides) {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    f.quad(F.p(a[0], y0, a[1]), F.p(b[0], y0, b[1]), F.p(e[0], y1, e[1]), F.p(d[0], y1, d[1]), c, 0, w, 0, up);
    f.place([[0, 0], [w, 0], [w - lean, up], [lean, up]]);
  }
  // leads down the corners, a gilt rail round the flat top
  for (const [a, e] of [[sides[0][0], sides[0][3]], [sides[0][1], sides[0][2]], [sides[2][0], sides[2][3]], [sides[2][1], sides[2][2]]]) s.metal.bar(F.p(a[0], y0, a[1]), F.p(e[0], y1, e[1]), 0.34, dim(c, 0.8));
  box(s.trim, F, u0 + lean - 0.2, u1 - lean + 0.2, y1 - 0.1, y1 + 0.35, v0 + lean - 0.2, v1 - lean + 0.2, dim(c, 0.9));
  box(s.metal, F, u0 + lean - 0.3, u1 - lean + 0.3, y1 + 0.35, y1 + 0.6, v0 + lean - 0.3, v1 - lean + 0.3, GOLD);
}

/** A dormer with a round head that stands on the eaves before a steep roof. */
export function dormer(s: Stone, F: Frame, u: number, y: number, w: number, h: number, v: number, deep: number): void {
  const f = s.trim;
  box(f, F, u - w / 2, u + w / 2, y, y + h * 0.72, v - deep, v, STONE);
  hangCell(s.art, s.cells.dormer, F, u, y + h * 0.08, w * 0.52, h * 0.6, v + 0.03);
  const ring: P2[] = [[u + w * 0.62, y + h * 0.72], ...Array.from({ length: 7 }, (_, i): P2 => [u + w * 0.62 * Math.cos(((i + 0.5) / 7) * Math.PI), y + h * 0.72 + h * 0.28 * Math.sin(((i + 0.5) / 7) * Math.PI)]), [u - w * 0.62, y + h * 0.72]];
  plate(f, F, ring, v + 0.16, PALE, deep + 0.1, dim(PALE, 0.9), false);
  for (const q of [-1, 1]) box(f, F, u + q * w * 0.42 - w * 0.07, u + q * w * 0.42 + w * 0.07, y, y + h * 0.72, v - 0.1, v + 0.14, PALE, false);
}

/** A wall with one round-headed opening through it: its middle, half its width, and the height its arch springs from. */
export interface Opening { readonly u: number; readonly r: number; readonly spring: number }
export function pierced(f: Faces, F: Frame, u0: number, u1: number, y1: number, o: Opening, c = STONE): void {
  wall(f, F, u0, 0, o.u - o.r, 0, 0, y1, c);
  wall(f, F, o.u + o.r, 0, u1, 0, 0, y1, c);
  const n = 14;
  const at = (i: number): P2 => [o.u - Math.cos((i / n) * Math.PI) * o.r, o.spring + Math.sin((i / n) * Math.PI) * o.r];
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i), at(i + 1)];
    f.quad(F.p(p[0], p[1], 0), F.p(q[0], q[1], 0), F.p(q[0], y1, 0), F.p(p[0], y1, 0), c);
    f.place([[p[0], p[1]], [q[0], q[1]], [q[0], y1], [p[0], y1]]);
  }
}

/** The way through such an opening, `deep` metres: its vault (coffered when `coffers` are given) and, unless they have openings of their own, its two sides. */
export function through(s: Stone, F: Frame, o: Opening, deep: number, c: number, sides: boolean, coffers?: Cell): void {
  const f = s.ashlar;
  if (sides) {
    wall(f, F, o.u - o.r, 0, o.u - o.r, -deep, 0, o.spring, c);
    wall(f, F, o.u + o.r, -deep, o.u + o.r, 0, 0, o.spring, c);
  }
  const n = 14;
  const rows = coffers ? Math.round(deep / 1.5) : 1;
  const at = (i: number, v: number): P3 => F.p(o.u - Math.cos((i / n) * Math.PI) * o.r, o.spring + Math.sin((i / n) * Math.PI) * o.r, v);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const [front, back] = [(-deep * j) / rows, (-deep * (j + 1)) / rows];
    if (coffers) s.art.quad(coffers, at(i, front), at(i + 1, front), at(i + 1, back), at(i, back));
    else f.quad(at(i, back), at(i + 1, back), at(i + 1, front), at(i, front), c, 0, (o.r * Math.PI) / n, 0, front - back);
  }
}

/** The moulding round an arched opening, `t` wide and `d` proud, with its keystone. */
export function archivolt(f: Faces, F: Frame, o: Opening, t: number, d: number, c = PALE, n = 10): void {
  const at = (i: number, k: number): P2 => [o.u - Math.cos((i / n) * Math.PI) * (o.r + k), o.spring + Math.sin((i / n) * Math.PI) * (o.r + k)];
  for (let i = 0; i < n; i++) {
    const [a, b, e, g] = [at(i, 0), at(i + 1, 0), at(i + 1, t), at(i, t)];
    sheetOf(f, F, [a[0], a[1], d], [b[0], b[1], d], [e[0], e[1], d], [g[0], g[1], d], i % 2 ? c : dim(c, 0.95));
    sheetOf(f, F, [g[0], g[1], d], [e[0], e[1], d], [e[0], e[1], 0], [g[0], g[1], 0], c);
    sheetOf(f, F, [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], d], [a[0], a[1], d], dim(c, 0.72));
  }
  box(f, F, o.u - t * 0.42, o.u + t * 0.42, o.spring + o.r - 0.05, o.spring + o.r + t * 1.35, 0, d * 1.9, dim(c, 1.05));
}

/** A dome with ribs on a round wall: `r` wide at its foot, `h` high; `from`, `to`: only a part of the round (radians, 0 is east, a quarter south). */
export function dome(f: Faces, x: number, z: number, y: number, r: number, h: number, c: number, rib: number, n = 24, from = 0, to = Math.PI * 2): void {
  const rows = 6;
  const at = (i: number, j: number, k = 1): P3 => {
    const a = from + ((to - from) * i) / n;
    const t = (j / rows) * (Math.PI / 2) * 0.96;
    return [x + Math.cos(a) * r * Math.cos(t) * k, y + h * Math.sin(t) + (k - 1) * h, z + Math.sin(a) * r * Math.cos(t) * k];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) f.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), i % 2 ? c : dim(c, 0.95), 0, 0, 0, 0);
  for (let i = 0; i <= n; i += 2) for (let j = 0; j < rows; j++) f.bar(at(i, j, 1.012), at(i, j + 1, 1.012), r * 0.034, rib);
}

/** A ring of wall: `n` flat pieces round (x, z), seen from outside. */
export function drum(f: Faces, x: number, z: number, r: number, y0: number, y1: number, c: number, n = 24, from = 0, to = Math.PI * 2, top = r): void {
  const at = (i: number, k: number): P2 => {
    const a = from + ((to - from) * i) / n;
    return [x + Math.cos(a) * k, z + Math.sin(a) * k];
  };
  const step = ((to - from) * r) / n;
  for (let i = 0; i < n; i++) {
    const [a, b, u, w] = [at(i + 1, r), at(i, r), at(i, top), at(i + 1, top)];
    f.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [u[0], y1, u[1]], [w[0], y1, w[1]], c, -(i + 1) * step, -i * step, y0, y1);
  }
}

/** A flat ring, seen from above or from below. */
export function brim(f: Faces, x: number, z: number, r0: number, r1: number, y: number, up: boolean, c: number, n = 24, from = 0, to = Math.PI * 2): void {
  const line = (r: number): P2[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + ((to - from) * i) / n) * r, z + Math.sin(from + ((to - from) * i) / n) * r]);
  f.shelf(line(r0), line(r1), y, up, c);
}

/** A round cornice in two steps. */
export function hoop(f: Faces, x: number, z: number, r: number, y: number, h: number, out: number, c = PALE, n = 24, from = 0, to = Math.PI * 2): void {
  for (const [k0, k1, o] of [[0, 0.5, out * 0.5], [0.5, 1, out]] as const) {
    drum(f, x, z, r + o, y + h * k0, y + h * k1, k0 ? dim(c, 1.04) : c, n, from, to);
    brim(f, x, z, r - 0.2, r + o, y + h * k0, false, dim(c, 0.7), n, from, to);
    brim(f, x, z, r - 0.2, r + o, y + h * k1, true, c, n, from, to);
  }
}

/** Gold letters standing on a front, from the sheet. */
export const lettered = (s: Stone, text: string, w: number, h: number, color: string, font?: string): Cell =>
  s.art.cell(Math.min(1000, w * 60), h * 60, (g, cw, ch) => {
    g.clearRect(0, 0, cw, ch);
    type(g, text, cw / 2, ch / 2, cw * 0.98, ch * 0.8, { color, ...(font ? { font } : {}) });
  });

export { Frame, box, hangCell, plate, sheetOf, wall };
