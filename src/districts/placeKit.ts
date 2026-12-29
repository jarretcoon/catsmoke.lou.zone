// What the hand-made shop rows share (the Showcase block, Casino Royale's row): one painted sheet for all of a district's signs and one for its street
// windows, so a row with forty names on it is two meshes and not forty; quads cut from those sheets; and the shops' own spots.
//
// Each row keeps its big screens in one list (`Board`), and `boards` below makes moving LED signs of them (ledBoards.ts), so what it calls must end with
// finishLeds (raiseDistrict does).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { led } from './ledBoards.ts';
import type { Led, LedPage } from './ledBoards.ts';
import type { ShopKind } from '../world/builder.ts';
import { lit, mesh } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import type { Place } from './rowGeo.ts';

export type { Ctx } from './heroParisKit.ts';
export type V3 = readonly [number, number, number];

/** One picture that will stand somewhere on a sheet. */
interface Patch {
  readonly w: number;
  readonly h: number;
  readonly paint: Paint;
  x: number;
  y: number;
}

/** A painted patch, or a part of one: which part, 0..1, v counted from the bottom as three.js does. */
export interface Cell {
  readonly patch: Patch;
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
}

export type Paint = (g: Ctx, w: number, h: number, dark: boolean) => void;

const GAP = 6;

/** Lays patches on shelves, tallest first, in a sheet `width` across; returns how tall the sheet must be. */
export function pack(list: { readonly w: number; readonly h: number; x: number; y: number }[], width: number): number {
  const shelves: { y: number; h: number; x: number }[] = [];
  let tall = 0;
  for (const p of [...list].sort((a, c) => c.h - a.h || c.w - a.w)) {
    if (p.w > width) throw new Error(`placeKit: a patch ${p.w} wide on a sheet ${width} wide`);
    let shelf = shelves.find((s) => s.h >= p.h && s.x + p.w <= width);
    if (!shelf) {
      shelves.push((shelf = { y: tall, h: p.h, x: 0 }));
      tall += p.h + GAP;
    }
    p.x = shelf.x;
    p.y = shelf.y;
    shelf.x += p.w + GAP;
  }
  return Math.ceil(tall / 64) * 64;
}

/**
 * One big picture that many flat pieces are cut from. With `two`, everything is painted twice, by day and by night (windows, walls); without, the day
 * picture is also what glows (signs). The patches are laid out when all are known, so the sheet is only as tall as they need.
 */
export class Sheet {
  private readonly patches: Patch[] = [];
  private readonly pos: number[] = [];
  private readonly uv: { c: Cell; u: number; v: number }[] = [];
  private readonly b: DistrictBuilder;
  private readonly w: number;
  private readonly two: boolean;

  constructor(b: DistrictBuilder, w: number, two: boolean) {
    this.b = b;
    this.w = w;
    this.two = two;
  }

  cell(w: number, h: number, paint: Paint): Cell {
    const patch: Patch = { w: Math.round(w), h: Math.round(h), paint, x: 0, y: 0 };
    this.patches.push(patch);
    return { patch, u0: 0, u1: 1, v0: 0, v1: 1 };
  }

  /** A flat piece by its corners, seen from the front: top left, top right, bottom right, bottom left. */
  quad(c: Cell, tl: V3, tr: V3, br: V3, bl: V3): void {
    this.pos.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
    for (const [u, v] of [[c.u0, c.v0], [c.u1, c.v0], [c.u1, c.v1], [c.u0, c.v0], [c.u1, c.v1], [c.u0, c.v1]]) this.uv.push({ c, u, v });
  }

  /** Paints the sheet and makes the mesh of every piece cut from it; `day` and `night` are how much it glows. Once, when all pieces are known. */
  *build(day: number, night: number, params: THREE.MeshStandardMaterialParameters = {}): Generator<string, THREE.Mesh, void> {
    const { b, w } = this;
    // art that no piece uses (a screen's: `boards` paints it) takes no room
    const used = new Set(this.uv.map((v) => v.c.patch));
    const patches = this.patches.filter((p) => used.has(p));
    if (!patches.length) {
      // (a place without a picture on it: no sheet of no height for the graphics card)
      const none = mesh(b, new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)), lit(b, params, 0, 0));
      none.visible = false;
      return none;
    }
    const h = pack(patches, w);
    if (h > 4096) throw new Error(`placeKit: a sheet ${w} by ${h}`);
    const texs: THREE.CanvasTexture[] = [];
    for (const dark of this.two ? [false, true] : [false]) {
      const c = b.res.canvas(w, h);
      const g = c.getContext('2d') as Ctx;
      for (const p of patches) {
        g.save();
        g.beginPath();
        g.rect(p.x, p.y, p.w, p.h);
        g.clip();
        g.translate(p.x, p.y);
        p.paint(g, p.w, p.h, dark);
        g.restore();
        paintNow(g);
        yield 'sheet';
      }
      const t = b.res.texture(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      texs.push(t);
    }
    const m = lit(b, { map: texs[0], emissiveMap: texs[texs.length - 1], roughness: 0.45, ...params }, day, night);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    // half a pixel in from the patch's edge, so a neighbour never bleeds in
    const uv = this.uv.flatMap(({ c: { patch: p }, u, v }) => [(p.x + 0.5 + u * (p.w - 1)) / w, 1 - (p.y + 0.5 + (1 - v) * (p.h - 1)) / h]);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const o = mesh(b, g, m);
    o.castShadow = false;
    return o;
  }
}

/** A screen or a big lit board on a row's front. The corners are in the district's own numbers. */
export interface Board {
  readonly id: string;
  readonly art: Cell;
  readonly tl: V3;
  readonly tr: V3;
  readonly br: V3;
  readonly bl: V3;
}

/** The screens' texels for each one their art was drawn with on a sign sheet, and the widest page (a district's one picture is 2048 across). */
const SCREEN_PX = 0.72;
const SCREEN_MAX = 1980;

/**
 * Draws a row's screens as moving LED signs (ledBoards.ts; the district ends with finishLeds). A screen shows its own art first, then the pages `more`
 * has for its id. A long screen that bends is several boards cut from one art: they are one sign.
 */
export function boards(b: DistrictBuilder, list: readonly Board[], more: Readonly<Record<string, readonly LedPage[]>> = {}): void {
  const signs = new Map<Patch, Led>();
  for (const s of list) {
    const p = s.art.patch;
    let sign = signs.get(p);
    if (!sign) {
      const px = Math.min(SCREEN_PX, SCREEN_MAX / p.w);
      const own: LedPage = { paint: (g, w, h) => p.paint(g, w, h, false), move: 'drift', change: 'wipe' };
      signs.set(p, (sign = led(b, { w: p.w, h: p.h, px, hold: 8, pages: [own, ...(more[s.id.replace(/-\d+$/, '')] ?? [])] })));
    }
    const { u0, u1, v0, v1 } = s.art;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...s.bl, ...s.br, ...s.tr, ...s.bl, ...s.tr, ...s.tl], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
    sign.on(g);
  }
}

export interface Type {
  font?: string;
  color?: string;
  /** An outline round the letters and its width as a share of their size. */
  edge?: string;
  edgeW?: number;
  align?: 'left' | 'center' | 'right';
  /** Radians, about the middle of the box. */
  turn?: number;
}

export const SANS = "bold 100px Arial, sans-serif";
export const HEAVY = "900 100px 'Arial Black', Arial, sans-serif";
export const NARROW = "bold 100px 'Arial Narrow', Arial, sans-serif";
export const SLAB = "bold 100px 'Rockwell Extra Bold', Rockwell, Georgia, serif";
export const SCRIPT = "italic bold 100px 'Brush Script MT', 'Segoe Script', cursive";
export const SERIF = "bold 100px Georgia, 'Times New Roman', serif";

/** One line of type as big as fits a box given by its middle and size. */
export function type(g: Ctx, text: string, cx: number, cy: number, w: number, h: number, s: Type = {}): void {
  const font = (s.font ?? SANS).replace(/(#|[\d.]+)px/, '100px'); // (measured at 100, whatever size the caller wrote)
  g.save();
  g.translate(cx, cy);
  if (s.turn) g.rotate(s.turn);
  g.font = font;
  const px = Math.max(5, Math.min(h * 1.15, (100 * w) / Math.max(1, g.measureText(text).width)));
  g.font = font.replace('100px', `${px.toFixed(1)}px`);
  g.textAlign = s.align ?? 'center';
  g.textBaseline = 'middle';
  const x = s.align === 'left' ? -w / 2 : s.align === 'right' ? w / 2 : 0;
  if (s.edge) {
    g.lineJoin = 'round';
    g.strokeStyle = s.edge;
    g.lineWidth = px * (s.edgeW ?? 0.16);
    g.strokeText(text, x, px * 0.04);
  }
  g.fillStyle = s.color ?? '#ffffff';
  g.fillText(text, x, px * 0.04);
  g.restore();
}

/** Letters one under the other, as on a blade sign. */
export function stack(g: Ctx, text: string, cx: number, y0: number, y1: number, w: number, s: Type = {}): void {
  const step = (y1 - y0) / text.length;
  for (let i = 0; i < text.length; i++) if (text[i] !== ' ') type(g, text[i], cx, y0 + step * (i + 0.5), w, step * 0.86, s);
}

export function fill(g: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

export function disc(g: Ctx, color: string, x: number, y: number, r: number): void {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

/** What stands behind a shop's glass. */
export type Goods = 'clothes' | 'shoes' | 'hats' | 'shelves' | 'tables' | 'counter' | 'racks';

export interface Glass {
  goods: Goods;
  /** The room's light at night, and its back wall by day. */
  room?: string;
  tint?: string;
  /** Colours of the goods. */
  paint?: readonly string[];
  /** Where the double door is, 0..1 of the width; none leaves plain glass. */
  door?: number;
  frame?: string;
  /** Panes across. */
  panes?: number;
  /** Metres across, so a door is a door's size. */
  metres: number;
  /** Metres high. */
  tall: number;
}

/** A shop's street window with its room and goods behind it, and its doors. By night the room is lit. */
export function glass(f: Glass): Paint {
  return (g, w, h, dark) => {
    const m = w / f.metres; // pixels a metre
    const floor = h - 0.12 * m;
    const paint = f.paint ?? ['#7a2f3a', '#2f5a6a', '#b58a3a', '#4a3a6a', '#d8d2c4'];
    const room = g.createLinearGradient(0, 0, 0, h);
    room.addColorStop(0, dark ? (f.room ?? '#ffe2ae') : (f.tint ?? '#53636f'));
    room.addColorStop(1, dark ? '#7d5c37' : '#252c33');
    g.fillStyle = room;
    g.fillRect(0, 0, w, h);
    const hue = (i: number) => paint[((i % paint.length) + paint.length) % paint.length];
    // ceiling lamps
    for (let x = 0.7; x < f.metres; x += 1.6) fill(g, dark ? '#fffbe8' : '#c9d3d8', x * m, 0.25 * m, 0.55 * m, 0.07 * m);
    g.globalAlpha = dark ? 0.92 : 0.72;
    if (f.goods === 'clothes' || f.goods === 'racks') {
      for (let x = 0.5, i = 0; x < f.metres - 1; x += 2.1, i++) {
        fill(g, '#2a2a2e', x * m, floor - 1.55 * m, 1.7 * m, 0.05 * m);
        for (let k = 0; k < 8; k++) fill(g, hue(k + i * 3), (x + 0.05 + k * 0.2) * m, floor - 1.5 * m, 0.17 * m, (0.8 + ((k * 7 + i) % 4) * 0.09) * m);
      }
      if (f.goods === 'clothes') {
        for (let x = 1.4, i = 0; x < f.metres - 0.6; x += 3.4, i++) {
          disc(g, '#d9c7b0', x * m, floor - 1.72 * m, 0.12 * m);
          fill(g, hue(i), (x - 0.24) * m, floor - 1.58 * m, 0.48 * m, 0.66 * m);
          fill(g, hue(i + 2), (x - 0.2) * m, floor - 0.92 * m, 0.4 * m, 0.82 * m);
        }
      }
    } else if (f.goods === 'shoes' || f.goods === 'hats' || f.goods === 'shelves') {
      const each = f.goods === 'shelves' ? 0.24 : 0.42;
      for (let row = 0; row < Math.floor((f.tall - 0.9) / 0.55); row++) {
        const y = floor - (0.45 + row * 0.55) * m;
        fill(g, dark ? '#fff0cf' : '#8c98a0', 0.15 * m, y, w - 0.3 * m, 0.05 * m);
        for (let x = 0.3, k = 0; x < f.metres - 0.5; x += each, k++) {
          g.fillStyle = hue(k * 3 + row);
          if (f.goods === 'shoes') {
            g.beginPath();
            g.ellipse((x + 0.17) * m, y - 0.07 * m, 0.16 * m, 0.08 * m, 0, 0, Math.PI * 2);
            g.fill();
          } else if (f.goods === 'hats') {
            g.beginPath();
            g.arc((x + 0.17) * m, y, 0.13 * m, Math.PI, 0);
            g.fill();
            g.fillRect((x + 0.17) * m, y - 0.035 * m, 0.22 * m, 0.035 * m);
          } else {
            const tall = 0.16 + ((k * 13 + row * 7) % 5) * 0.05;
            g.fillRect(x * m, y - tall * m, 0.19 * m, tall * m);
          }
        }
      }
    } else {
      if (f.goods === 'counter') {
        fill(g, hue(0), 0.4 * m, floor - 1.1 * m, w - 0.8 * m, 1.1 * m);
        for (let x = 0.6, k = 0; x < f.metres - 1.2; x += 1.35, k++) fill(g, dark ? '#fff4d8' : hue(k + 1), x * m, floor - 2.6 * m, 1.15 * m, 0.7 * m);
      } else {
        for (let x = 0.7, k = 0; x < f.metres - 0.8; x += 1.9, k++) {
          fill(g, '#3a2a1e', x * m, floor - 0.78 * m, 1 * m, 0.07 * m);
          fill(g, '#3a2a1e', (x + 0.46) * m, floor - 0.72 * m, 0.08 * m, 0.72 * m);
          for (const s of [-0.25, 1.0]) fill(g, hue(k), (x + s) * m, floor - 0.95 * m, 0.24 * m, 0.95 * m);
          disc(g, dark ? '#fff2c0' : '#c8b27a', (x + 0.5) * m, floor - 2 * m, 0.13 * m);
        }
      }
    }
    g.globalAlpha = 1;
    // the street's reflection, stronger by day
    const sheen = g.createLinearGradient(0, 0, w * 0.35, h);
    sheen.addColorStop(0, dark ? 'rgba(180,205,255,0.10)' : 'rgba(196,222,240,0.42)');
    sheen.addColorStop(1, dark ? 'rgba(0,0,0,0)' : 'rgba(150,180,200,0.10)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);
    const frame = dark ? '#15130f' : (f.frame ?? '#2b2f33');
    const panes = f.panes ?? Math.max(1, Math.round(f.metres / 1.8));
    const bar = Math.max(2, 0.07 * m);
    for (let i = 0; i <= panes; i++) fill(g, frame, Math.min(w - bar, (i * w) / panes), 0, bar, h);
    fill(g, frame, 0, 0, w, bar);
    fill(g, frame, 0, h - 0.12 * m, w, 0.12 * m);
    if (f.tall > 3.2) fill(g, frame, 0, h - 2.7 * m, w, bar * 0.8);
    if (f.door !== undefined) {
      const cx = f.door * w;
      const top = h - 2.45 * m;
      fill(g, frame, cx - 1.05 * m, top, 2.1 * m, bar);
      for (const s of [-1.05, -0.04, 0.97]) fill(g, frame, cx + s * m, top, 0.09 * m, h - top);
      for (const s of [-0.18, 0.12]) fill(g, dark ? '#ffeccb' : '#dfe5e8', cx + s * m, h - 1.45 * m, 0.06 * m, 0.7 * m);
      fill(g, frame, cx - 1.05 * m, h - 0.28 * m, 2.1 * m, 0.28 * m);
    }
  };
}

/** Cladding: `cols` by `rows` panels with thin joints, no two quite the same shade; the same dim at night. */
export function panels(b: DistrictBuilder, f: { base: string; joint: string; night: string; cols: number; rows: number; vary?: number; lamp?: number; metalness?: number; roughness?: number }): THREE.MeshStandardMaterial {
  const size = 256;
  const tone = Array.from({ length: f.cols * f.rows }, () => b.rand() - 0.5);
  const paint = (g: Ctx, dark: boolean) => {
    fill(g, dark ? f.night : f.base, 0, 0, size, size);
    const cw = size / f.cols;
    const ch = size / f.rows;
    for (let i = 0; i < f.cols * f.rows; i++) {
      const t = tone[i] * (f.vary ?? 0.12);
      fill(g, t > 0 ? `rgba(255,255,255,${t.toFixed(3)})` : `rgba(0,0,0,${(-t).toFixed(3)})`, (i % f.cols) * cw, Math.floor(i / f.cols) * ch, cw, ch);
    }
    g.fillStyle = f.joint;
    for (let i = 0; i < f.cols; i++) g.fillRect(i * cw, 0, 2, size);
    for (let j = 0; j < f.rows; j++) g.fillRect(0, j * ch, size, 2);
  };
  const tex = (dark: boolean) => {
    const c = b.res.canvas(size, size);
    paint(c.getContext('2d') as Ctx, dark);
    const t = b.res.texture(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  return lit(b, { map: tex(false), emissiveMap: tex(true), roughness: f.roughness ?? 0.7, metalness: f.metalness ?? 0 }, 0, f.lamp ?? 0.6);
}

/** Where a player presses F for a shop: at its door, world metres. */
export function shop(b: DistrictBuilder, o: Place, wx: number, wz: number, label: string, hint: string, catalog?: string, kind: ShopKind = 'store'): void {
  b.shopSpots.push({ kind, position: b.toWorld(wx - o.x, 0, wz - o.z), radius: 2.4, label, hint, ...(catalog ? { catalog } : {}) });
}
