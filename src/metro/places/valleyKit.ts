// What the casinos out in the neighborhoods are put together from: walls with lamps at their foot, tiled hip roofs over white cornices, fluted piers, corners of
// big blocks, lattice panels in lit frames, arched windows, pools with a deck round them. Each part is given in a front's own numbers (Frame: u along it, v out of it, y up).
import * as THREE from 'three';
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { waterMaterial, driftWater } from '../../world/poolWater.ts';
import { clad, slope } from '../../districts/civicKit.ts';
import type { Cladding } from '../../districts/civicKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import { Frame, Kit, box, grown, wall } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { paint, washed } from '../../districts/heroLinqKit.ts';
import { picture, std } from '../../districts/heroParisKit.ts';
import { fill } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';

export interface Spot { readonly x: number; readonly z: number }
export type Blocked = (x: number, z: number, r: number) => boolean;

export const yawOf = (out: readonly [number, number]): number => Math.atan2(out[0], out[1]);
/** An outline of the map in the district's own numbers. */
export const near = (ring: readonly P2[], o: Spot): P2[] => ring.map(([x, z]) => [x - o.x, z - o.z] as const);

/** The front of every wall of an outline (whichever way round it is written), in its middle and looking out, and how long it is. */
export function sides(ring: readonly P2[]): { F: Frame; l: number }[] {
  let area = 0;
  ring.forEach((p, i) => (area += p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1]));
  const s = Math.sign(area) || 1;
  return ring.map((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return { F: new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, yawOf([(s * (q[1] - p[1])) / l, (-s * (q[0] - p[0])) / l])), l };
  });
}

export const inside = (x: number, z: number, r: readonly P2[]): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/** Where lamps stand and how far up a wall they carry: the wall is brightest at `y` and down to a third at `y + reach`; nothing of it below `y`. */
export interface Uplight { glow: number; night: number; y: number; reach: number; map?: THREE.Texture }

/** Walls that lamps at their foot (or on a ledge) light after dark. One program for all of the valley's places: what differs is a number. */
export function uplit(b: DistrictBuilder, f: Faces, o: Uplight, rough = 0.9): void {
  if (!f.corners) return;
  const m = paint(b, { roughness: rough, emissive: o.glow, ...(o.map ? { map: o.map } : {}) }, 0, o.night, 1);
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.uniforms.lampAt = { value: new THREE.Vector2(o.y, o.reach) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('uniform float wash;', 'uniform float wash;\nuniform vec2 lampAt;\nvarying float vUp;')
      .replace('diffuseColor.rgb, wash);', 'diffuseColor.rgb, wash) * (0.3 + 0.8 * exp(-max(0.0, vUp - lampAt.x) / lampAt.y)) * (0.25 + 0.75 * step(lampAt.x - 0.3, vUp));');
  };
  m.customProgramCacheKey = () => 'valley-uplit';
  f.mesh(b, m);
}

/** Brick or split block under many coats of white paint: 0.4 by 0.2 m each, for `Uplight.map` (the walls' pictures lie in metres). */
export const paintedBrick = (b: DistrictBuilder): THREE.Texture => {
  const map = picture(b, 256, 256, (g) => {
    fill(g, '#d3cfc8', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const v = 236 + ((i * 7 + j * 11 + ((i * j) & 3) * 5 + 40) % 5) * 4;
      fill(g, `rgb(${v},${v},${v - 2})`, i * 64 + (j % 2) * 32 + 1.5, j * 32 + 1.5, 61, 29);
      fill(g, 'rgba(120,112,100,0.14)', i * 64 + (j % 2) * 32 + 1.5, j * 32 + 27, 61, 3.5);
    }
  }, true);
  map.repeat.set(1 / 1.6, 1 / 1.6);
  return map;
};

/** Everything one place is made of, gathered while it is built and laid down once at the end of each piece. */
export class Works {
  readonly b: DistrictBuilder;
  readonly k: Kit;
  /** Plain walls, and the walls with lamps at their foot. */
  plain = new Faces();
  lit = new Faces();
  roof = new Faces();
  constructor(b: DistrictBuilder) {
    [this.b, this.k] = [b, Kit.of(b, 'block')];
  }
  /** Lays down what has been gathered since the last time. */
  *lay(o: { up?: Uplight; night?: number; roof?: Cladding } = {}): Generator<string> {
    if (this.plain.corners) this.plain.mesh(this.b, washed(this.b, { roughness: 0.9, vertexColors: true }, o.night ?? 0.2));
    if (this.lit.corners) uplit(this.b, this.lit, o.up ?? { glow: 0xffd9a0, night: 0.4, y: 0, reach: 9 });
    yield 'walls';
    clad(this.b, this.roof, o.roof ?? 'tiles', 0xffe2bd, 0.08);
    // (the same lists, emptied: whoever holds one goes on filling it)
    for (const f of [this.plain, this.lit, this.roof]) f.clear();
    yield 'roofs';
  }
}

export interface Hip { over?: number; tile: number; trim: number; lamp?: number; flat?: number }
/** A tiled hip roof on a white cornice of two steps, boards under its overhang; `lamp`: a line of light under the eaves. `flat`: how much of the middle has no slope. */
export function hip(w: Works, F: Frame, u0: number, u1: number, v0: number, v1: number, y: number, rise: number, o: Hip): void {
  const { over = 0.9, tile, trim, lamp, flat = 0 } = o;
  box(w.plain, F, u0 - 0.25, u1 + 0.25, y - 1, y - 0.5, v0 - 0.25, v1 + 0.25, trim);
  box(w.plain, F, u0 - over * 0.6, u1 + over * 0.6, y - 0.5, y, v0 - over * 0.6, v1 + over * 0.6, trim);
  const [a0, a1, c0, c1] = [u0 - over, u1 + over, v0 - over, v1 + over];
  box(w.plain, F, a0, a1, y, y + 0.22, c0, c1, trim);
  if (lamp !== undefined) for (const [p, q, r, s] of [[a0, a1, c1, c1 + 0.05], [a0, a1, c0 - 0.05, c0]] as const) box(w.k.lamp, F, p, q, y - 0.62, y - 0.5, r - over * 0.35, s - over * 0.35, lamp);
  if (lamp !== undefined) for (const s of [a0, a1]) box(w.k.lamp, F, s - Math.sign(s - (a0 + a1) / 2) * over * 0.35 - 0.03, s - Math.sign(s - (a0 + a1) / 2) * over * 0.35 + 0.03, y - 0.62, y - 0.5, c0, c1, lamp);
  const d = (Math.min(a1 - a0, c1 - c0) / 2) * (1 - flat);
  const [lo, hi] = [y + 0.22, y + 0.22 + rise];
  const [A, B, C, D]: P3[] = [[a0, lo, c1], [a1, lo, c1], [a1, lo, c0], [a0, lo, c0]];
  const [a, q, c, e]: P3[] = [[a0 + d, hi, c1 - d], [a1 - d, hi, c1 - d], [a1 - d, hi, c0 + d], [a0 + d, hi, c0 + d]];
  slope(w.roof, F, [A, B], [a, q], tile);
  slope(w.roof, F, [B, C], [q, c], tile);
  slope(w.roof, F, [C, D], [c, e], tile);
  slope(w.roof, F, [D, A], [e, a], tile);
  if (flat) box(w.plain, F, a[0], q[0], hi - 0.05, hi + 0.05, c[2], a[2], trim, false);
}

/** A pier with flutes: `n` ribs before a darker back. */
export function flutes(f: Faces, F: Frame, u: number, w: number, y0: number, y1: number, v: number, d: number, c: number, back: number, n = 3): void {
  box(f, F, u - w / 2, u + w / 2, y0, y1, v, v + d * 0.45, back, false);
  const step = w / (n * 2 - 1);
  for (let i = 0; i < n; i++) {
    const a = u - w / 2 + i * 2 * step;
    wall(f, F, a, v + d, a + step, v + d, y0, y1, c);
    wall(f, F, a + step, v + d, a + step, v + d * 0.4, y0, y1, c);
    wall(f, F, a, v + d * 0.4, a, v + d, y0, y1, c);
  }
}

/** A corner of big smooth blocks with open joints between them. */
export function quoin(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number, d: number, c: number, joint: number, tall = 1.05): void {
  const n = Math.round((y1 - y0) / tall);
  const h = (y1 - y0) / n;
  box(f, F, u0 + 0.06, u1 - 0.06, y0, y1, v, v + d - 0.08, joint, false);
  for (let i = 0; i < n; i++) box(f, F, u0, u1, y0 + i * h + 0.05, y0 + (i + 1) * h - 0.05, v, v + d, c, false);
}

/** Split stone in running bond, every block a shade of its own. `cols`: the shades. */
export function ashlar(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number, cols: readonly number[], o: { h?: number; w?: number; seed?: number } = {}): void {
  const n = Math.max(1, Math.round((y1 - y0) / (o.h ?? 0.9)));
  const m = Math.max(1, Math.round((u1 - u0) / (o.w ?? 2.2)));
  const [h, w] = [(y1 - y0) / n, (u1 - u0) / m];
  for (let i = 0; i < n; i++) for (let j = i % 2 ? -0.5 : 0; j < m; j++) {
    const [a, c] = [Math.max(u0, u0 + j * w), Math.min(u1, u0 + (j + 1) * w)];
    wall(f, F, a, v, c, v, y0 + i * h, y0 + (i + 1) * h, cols[(i * 7 + Math.ceil(j) * 5 + ((i * j) & 3) + (o.seed ?? 0)) % cols.length]);
  }
}

/** A block of split stone that stands free: four sides and a lid. */
export function stoneBlock(f: Faces, F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, cols: readonly number[], o: { h?: number; w?: number; seed?: number; lid?: number } = {}): void {
  const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
  for (let i = 0; i < 4; i++) {
    const half = (i % 2 ? v1 - v0 : u1 - u0) / 2;
    const deep = (i % 2 ? u1 - u0 : v1 - v0) / 2;
    ashlar(f, F.turn(mu, mv, i), -half, half, y0, y1, deep, cols, { ...o, seed: (o.seed ?? 0) + i });
  }
  box(f, F, u0, u1, y1 - 0.02, y1, v0, v1, o.lid ?? cols[0], false);
}

/** A line one can walk along: the front that stands at any stretch of it. `side`: 1 looks to the left hand of a walker who goes south (east), -1 the other way. */
export class Walk {
  readonly length: number;
  private readonly line: readonly P2[];
  private readonly at: number[] = [0];
  private readonly side: 1 | -1;
  constructor(line: readonly P2[], side: 1 | -1) {
    [this.line, this.side] = [line, side];
    for (let i = 1; i < line.length; i++) this.at.push(this.at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    this.length = this.at[this.at.length - 1];
  }
  point(s: number): P2 {
    let i = 1;
    while (i < this.line.length - 1 && this.at[i] < s) i++;
    const [p, q] = [this.line[i - 1], this.line[i]];
    const t = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1]);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  /** The front between two places on the line, and half its width. */
  seg(s0: number, s1: number): { F: Frame; half: number } {
    const [p, q] = [this.point(s0), this.point(s1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { F: new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, yawOf([(this.side * (q[1] - p[1])) / l, (-this.side * (q[0] - p[0])) / l])), half: l / 2 };
  }
}

/** A cornice on one front, its steps from the lowest up: [height, how far out, colour]; it runs round both corners by as much as it stands out. */
export function cornice(f: Faces, F: Frame, u0: number, u1: number, y: number, steps: readonly (readonly [h: number, out: number, c: number])[], v = 0, ends = 1): number {
  let at = y;
  for (const [h, out, c] of steps) {
    box(f, F, u0 - out * ends, u1 + out * ends, at, at + h, v - 0.1, v + out, c);
    at += h;
  }
  return at;
}

// ---- painted parts

const made = new WeakMap<Kit, Map<string, ReturnType<Kit['art']['cell']>>>();
/** A picture painted once for a building, however many windows show it. */
export function once(k: Kit, id: string, w: number, h: number, p: Paint): ReturnType<Kit['art']['cell']> {
  let m = made.get(k);
  if (!m) made.set(k, (m = new Map()));
  let c = m.get(id);
  if (!c) m.set(id, (c = k.art.cell(w, h, p)));
  return c;
}

/** An arched window: bars across and up, a fan of them in its head. Outside of the arch nothing is painted. */
export const archPane = (o: { frame: string; cols: number; rows: number; fan?: number; day?: [string, string]; lit?: [string, string] }): Paint => (g, w, h, dark) => {
  const r = w / 2;
  const [top, foot] = dark ? (o.lit ?? ['#ffe0a0', '#e8a850']) : (o.day ?? ['#76909c', '#2c3a42']);
  const shape = (d: number): void => {
    g.beginPath();
    g.moveTo(d, h - d);
    g.lineTo(d, r);
    g.arc(r, r, r - d, Math.PI, 0);
    g.lineTo(w - d, h - d);
    g.closePath();
  };
  g.fillStyle = o.frame;
  shape(0);
  g.fill();
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, top);
  wash.addColorStop(1, foot);
  g.fillStyle = wash;
  const edge = Math.max(3, w * 0.035);
  shape(edge);
  g.fill();
  g.strokeStyle = o.frame;
  g.lineWidth = Math.max(2, w * 0.018);
  g.beginPath();
  for (let i = 1; i < o.cols; i++) { g.moveTo((i * w) / o.cols, r); g.lineTo((i * w) / o.cols, h - edge); }
  for (let i = 0; i < o.rows; i++) { g.moveTo(edge, r + (i * (h - r)) / o.rows); g.lineTo(w - edge, r + (i * (h - r)) / o.rows); }
  const n = o.fan ?? 5;
  for (let i = 1; i < n; i++) { const a = Math.PI * (1 + i / n); g.moveTo(r + Math.cos(a) * r * 0.34, r + Math.sin(a) * r * 0.34); g.lineTo(r + Math.cos(a) * (r - edge), r + Math.sin(a) * (r - edge)); }
  g.moveTo(r * 0.66, r);
  g.arc(r, r, r * 0.34, Math.PI, 0);
  g.stroke();
};

/** A tall panel of crossed laths in a frame that is a line of light after dark, a small lamp in its middle. */
export const lattice = (ground: string, lath: string, edge: string, glow: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? glow : edge, 0, 0, w, h);
  const m = Math.max(4, w * 0.07);
  fill(g, ground, m, m, w - m * 2, h - m * 2);
  g.save();
  g.beginPath();
  g.rect(m, m, w - m * 2, h - m * 2);
  g.clip();
  g.strokeStyle = lath;
  g.lineWidth = Math.max(1.5, w * 0.02);
  const step = (w - m * 2) / 4;
  g.beginPath();
  for (let q = -h; q < w + h; q += step) { g.moveTo(q, 0); g.lineTo(q + h, h); g.moveTo(q, h); g.lineTo(q + h, 0); }
  g.stroke();
  if (dark) {
    const c = g.createRadialGradient(w / 2, h * 0.42, 2, w / 2, h * 0.42, w * 0.9);
    c.addColorStop(0, 'rgba(255,190,110,0.95)');
    c.addColorStop(0.12, 'rgba(255,120,60,0.55)');
    c.addColorStop(1, 'rgba(120,10,0,0)');
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
};

// ---- pools and paving

/** A closed line with its corners rounded off (Catmull and Rom's curve through the points given). */
export function smooth(pts: readonly P2[], per = 6): P2[] {
  const n = pts.length;
  return pts.flatMap((p1, i) => {
    const [p0, p2, p3] = [pts[(i + n - 1) % n], pts[(i + 1) % n], pts[(i + 2) % n]];
    return Array.from({ length: per }, (_, k): P2 => {
      const t = k / per;
      const at = (a: 0 | 1): number => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t);
      return [at(0), at(1)];
    });
  });
}

/** Water within a rim of stone. `ring`: its edge in the district's numbers; the zone Lou swims in is its box, a little in from the edge. */
export function pool(b: DistrictBuilder, name: string, rings: readonly (readonly P2[])[], o: { water?: number; rim?: number; y?: number } = {}): void {
  const { water: tint = 0x49c8dc, rim = 0xe2dccd, y = 0.24 } = o;
  const [edge, wet] = [new Faces(), new Faces()];
  for (const [i, r] of rings.entries()) {
    const out = grown(r, 0.42);
    const loop = <T>(l: readonly T[]): T[] => [...l, l[0]];
    let area = 0;
    out.forEach((p, q) => (area += p[0] * out[(q + 1) % out.length][1] - out[(q + 1) % out.length][0] * p[1]));
    const [o1, r1] = area > 0 ? [out, r] : [[...out].reverse(), [...r].reverse()];
    edge.wall(loop(o1), 0, y + 0.1, { c: rim, m: 1e6 });
    edge.wall(loop(r1).reverse(), 0, y + 0.1, { c: rim, m: 1e6 });
    edge.shelf(loop(r1), loop(o1), y + 0.1, true, rim);
    wet.flat(r, y, true, 0xffffff, 5);
    // (where he swims: strips of it from north to south, each as wide as the water is there)
    const zs = r.map((p) => p[1]);
    const [z0, z1] = [Math.min(...zs) + 0.35, Math.max(...zs) - 0.35];
    const n = Math.max(1, Math.round((z1 - z0) / 2.2));
    const at = b.frame;
    for (let j = 0; j < n; j++) {
      const [za, zb] = [z0 + ((z1 - z0) * j) / n, z0 + ((z1 - z0) * (j + 1)) / n];
      const cut = r.flatMap((p, q) => { const o2 = r[(q + 1) % r.length]; const m = (za + zb) / 2; return p[1] > m !== o2[1] > m ? [p[0] + ((o2[0] - p[0]) * (m - p[1])) / (o2[1] - p[1])] : []; });
      if (cut.length < 2 || Math.max(...cut) - Math.min(...cut) < 1.2) continue;
      b.waterZones.push({ name: i ? `${name} ${i + 1}` : name, minX: Math.min(...cut) + at.x + 0.35, maxX: Math.max(...cut) + at.x - 0.35, minZ: za + at.z, maxZ: zb + at.z, y });
    }
  }
  edge.mesh(b, washed(b, { roughness: 0.8, vertexColors: true }, 0.2));
  const m = b.res.material(waterMaterial(b.res, true, { color: tint }));
  m.emissive.setHex(0x2ab4c8);
  b.nightGlow(m, 0.04, 0.5);
  const sheet = wet.mesh(b, m, false);
  if (sheet) sheet.onBeforeRender = driftWater;
}

/** The depth offset of a deck with a pool in it: seen from a plane, one pulled forward like the plazas covers its own water. */
export const UNDER_WATER = 0.8;

/** A pool's deck, a plaza: poured in squares, over the lot's asphalt. `pull`: its depth offset (UNDER_WATER for one with a pool in it). */
export function deck(b: DistrictBuilder, ring: readonly P2[], y = 0.03, color = '#cdbd9f', joint = '#b3a283', m = 3, pull = -2): void {
  const f = new Faces();
  f.flat(ring, y, true, 0xffffff, m);
  f.mesh(b, std(b, { map: picture(b, 128, 128, (g) => {
    fill(g, color, 0, 0, 128, 128);
    for (let i = 0; i < 260; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(60,50,40,0.07)', (i * 37) % 128, (i * 53) % 128, 3, 2);
    fill(g, joint, 0, 0, 128, 2);
    fill(g, joint, 0, 0, 2, 128);
  }, true), roughness: 0.95, vertexColors: true, polygonOffset: true, polygonOffsetFactor: pull, polygonOffsetUnits: pull }), false);
}

/** The level of a landmark's own paving where the map has a car park: over that, under the map's streets. */
export const LOT_Y = -0.012;
/** That paving's material: a forecourt that wins from the car park under it from far off too, or the stripes of its stalls run through under the roof before the door. */
export function overLot(b: DistrictBuilder, color?: string, joint?: string): THREE.MeshStandardMaterial {
  return Object.assign(forecourt(b, color, joint), { polygonOffsetFactor: 0.8, polygonOffsetUnits: 0.8 });
}

/** A private drive: asphalt along a line, a light kerb on both edges, flush with the ground. */
export function driveway(b: DistrictBuilder, line: readonly P2[], wide: number, y = LOT_Y): void {
  const edge = (d: number): P2[] => line.map((p, i) => {
    const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [p[0] - ((c[1] - a[1]) / l) * d, p[1] + ((c[0] - a[0]) / l) * d] as const;
  });
  const [road, kerb] = [new Faces(), new Faces()];
  const strip = (f: Faces, d0: number, d1: number, c: number): void => { const [p, q] = [edge(d0), edge(d1)]; for (let i = 1; i < line.length; i++) f.flat([p[i - 1], p[i], q[i], q[i - 1]], y, true, c, 0.7); };
  strip(road, -wide / 2, wide / 2, 0xffffff);
  for (const s of [-1, 1]) strip(kerb, (s * wide) / 2, s * (wide / 2 + 0.28), 0xffffff);
  road.mesh(b, overLot(b, '#4a4a4c', '#444446'), false);
  kerb.mesh(b, overLot(b, '#b9b2a6', '#9c9589'), false);
}

/** Loungers in pairs under a square of canvas, each one his to lie on. `at`: the middle of a pair and the way their feet point. */
export function loungers(w: Works, at: readonly (readonly [x: number, z: number, yaw: number, shade?: boolean])[], cloth: number, shade: number): void {
  const { b, k } = w;
  for (const [x, z, yaw, over] of at) {
    const F = new Frame(x, z, yaw);
    for (const s of [-0.85, 0.85]) {
      box(k.plain, F, s - 0.32, s + 0.32, 0.28, 0.34, -0.5, 1, cloth);
      const [p, q, r, t]: P3[] = [F.p(s - 0.32, 0.34, -0.5), F.p(s + 0.32, 0.34, -0.5), F.p(s + 0.32, 0.86, -1.05), F.p(s - 0.32, 0.86, -1.05)];
      k.plain.quad(p, q, r, t, cloth);
      k.plain.quad(q, p, t, r, cloth);
      for (const [a, c] of [[-0.28, -0.45], [0.28, -0.45], [-0.28, 0.9], [0.28, 0.9]]) k.plain.box(F.g(s + a, c)[0], 0.14, F.g(s + a, c)[1], 0.05, 0.28, 0.05, yaw, 0x8a7d6c, false);
      const [sx, sz] = F.g(s, 0.2);
      b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.34, yaw, furniture: true, reach: 1.4 });
    }
    if (!over) continue;
    const [px, pz] = F.g(0, -0.4);
    k.plain.post(px, pz, 0.04, 0, 2.5, 0xe8e2d4, 6);
    const e = 1.35;
    const edge = ([[-e, e], [e, e], [e, -e], [-e, -e]] as const).map(([a, c]) => F.p(a, 2.25, c - 0.4));
    const top = F.p(0, 2.75, -0.4);
    for (let i = 0; i < 4; i++) { k.plain.tri(edge[i], edge[(i + 1) % 4], top, shade); k.plain.tri(edge[(i + 1) % 4], edge[i], top, shade); }
    b.collider(px - 0.08, px + 0.08, pz - 0.08, pz + 0.08, 0, 2.3, true);
  }
}

/** Machines on a flat roof: boxes with a fan or a duct, scattered where the roof is and nothing stands on it. */
export function plantRoom(f: Faces, ring: readonly P2[], y: number, n: number, seed: number, free: (x: number, z: number) => boolean = () => true, yaw = 0): void {
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  let s = seed;
  const roll = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0, made = 0; i < n * 6 && made < n; i++) {
    const [x, z] = [x0 + roll() * (x1 - x0), z0 + roll() * (z1 - z0)];
    const [w, d, h] = [1.4 + roll() * 2.4, 1.2 + roll() * 1.6, 1 + roll() * 1.3];
    const clear = ([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]] as const).every(([a, c]) => { const [px, pz] = [x + a * (w + 2), z + c * (d + 2)]; return inside(px, pz, ring) && free(px, pz); });
    if (!clear) continue;
    made++;
    const U = new Frame(x, z, yaw);
    box(f, U, -w, w, y, y + 0.25, -d, d, 0x8f8b84, false);
    box(f, U, -w + 0.15, w - 0.15, y + 0.25, y + 0.25 + h, -d + 0.15, d - 0.15, made % 3 ? 0xb9bcbd : 0xa3a7a9, false);
    if (made % 2) f.post(U.g(0, 0)[0], U.g(0, 0)[1], Math.min(w, d) * 0.55, y + 0.25 + h, y + 0.5 + h, 0x5c6063, 10);
    else box(f, U, w - 0.15, w + 3, y + 0.4, y + 0.95, -0.35, 0.35, 0xc6c8c8, false);
  }
}
