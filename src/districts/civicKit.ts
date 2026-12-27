// What the public buildings of downtown are put together from: walls with openings and their reveals, arches, steps with rails, columns, tiled roofs, and the
// pictures they are clad with (stone in courses, brick, stucco, clay tiles). Each building has a `Frame`: u along its front, v out of it, y up.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes } from '../world/buildingGen.ts';
import type { Cut } from './boneyardKit.ts';
import { sheetOf, wall } from './heroChapelKit.ts';
import type { Frame, Kit } from './heroChapelKit.ts';
import type { Faces, P2, P3 } from './heroFaces.ts';
import { paint } from './heroLinqKit.ts';
import { picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { disc, fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

export interface Hole {
  /** Its middle and its width. */
  u: number;
  w: number;
  /** Sill and head; with `arch` the head is the crown of a half circle. */
  y0: number;
  y1: number;
  arch?: boolean;
}

const SEGMENTS = 12;
/** The line of an opening's head from its left to its right. */
export function head(h: Hole, n = SEGMENTS): P2[] {
  if (!h.arch) return [[h.u - h.w / 2, h.y1], [h.u + h.w / 2, h.y1]];
  const r = h.w / 2;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / n);
    return [h.u + Math.cos(a) * r, h.y1 - r + Math.sin(a) * r] as const;
  });
}

/** An upright wall at depth `v` with openings cut in it and their reveals `d` deep. The picture lies in metres. */
export function pierced(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, holes: readonly Hole[], v: number, c: number, d = 0.3, inside = c): void {
  const piece = (a: number, b: number, lo: number, hi: number): void => {
    if (b - a > 0.004 && hi - lo > 0.004) f.quad(F.p(a, lo, v), F.p(b, lo, v), F.p(b, hi, v), F.p(a, hi, v), c, a, b, lo, hi);
  };
  let at = u0;
  for (const h of [...holes].sort((p, q) => p.u - q.u)) {
    const [l, r] = [h.u - h.w / 2, h.u + h.w / 2];
    piece(at, l, y0, y1);
    piece(l, r, y0, h.y0);
    const line = head(h);
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      f.quad(F.p(p[0], p[1], v), F.p(q[0], q[1], v), F.p(q[0], y1, v), F.p(p[0], y1, v), c);
      f.place([[p[0], p[1]], [q[0], q[1]], [q[0], y1], [p[0], y1]]);
      f.quad(F.p(p[0], p[1], v - d), F.p(q[0], q[1], v - d), F.p(q[0], q[1], v), F.p(p[0], p[1], v), inside, p[0], q[0], 0, d);
    }
    const spring = line[0][1];
    f.quad(F.p(l, h.y0, v), F.p(l, h.y0, v - d), F.p(l, spring, v - d), F.p(l, spring, v), inside, 0, d, h.y0, spring);
    f.quad(F.p(r, h.y0, v - d), F.p(r, h.y0, v), F.p(r, spring, v), F.p(r, spring, v - d), inside, 0, d, h.y0, spring);
    sheetOf(f, F, [l, h.y0, v], [r, h.y0, v], [r, h.y0, v - d], [l, h.y0, v - d], inside);
    at = r;
  }
  piece(at, u1, y0, y1);
}

/** A moulding round an opening: a band `w` wide standing `out` from the wall at `v`. */
export function surround(f: Faces, F: Frame, h: Hole, w: number, v: number, out: number, c: number, sill = 0): void {
  const line = head(h);
  const mid = h.y1 - h.w / 2;
  const push = ([u, y]: P2): P2 => {
    if (!h.arch) return [u + Math.sign(u - h.u) * w, y + w];
    const l = Math.hypot(u - h.u, y - mid) || 1;
    return [u + ((u - h.u) / l) * w, y + ((y - mid) / l) * w];
  };
  const inner: P2[] = [[h.u - h.w / 2, h.y0], ...line, [h.u + h.w / 2, h.y0]];
  const outer: P2[] = [[h.u - h.w / 2 - w, h.y0], ...line.map(push), [h.u + h.w / 2 + w, h.y0]];
  for (let i = 1; i < inner.length; i++) {
    const [a, b, p, q] = [inner[i - 1], inner[i], outer[i - 1], outer[i]];
    f.quad(F.p(...at(a, v + out)), F.p(...at(b, v + out)), F.p(...at(q, v + out)), F.p(...at(p, v + out)), c, a[0], b[0], a[1], b[1]);
    f.quad(F.p(...at(p, v + out)), F.p(...at(q, v + out)), F.p(...at(q, v)), F.p(...at(p, v)), c, 0, 0, 0, 0);
  }
  if (sill) boxOf(f, F, h.u - h.w / 2 - w, h.u + h.w / 2 + w, h.y0 - 0.14, h.y0, v - 0.02, v + sill, c);
}
const at = ([u, y]: P2, v: number): P3 => [u, y, v];

/** A box with the picture in metres on its faces, without its back and its underside unless asked. */
export function boxOf(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: number, under = true): void {
  wall(f, F, u0, v1, u1, v1, y0, y1, c);
  wall(f, F, u1, v1, u1, v0, y0, y1, c);
  wall(f, F, u0, v0, u0, v1, y0, y1, c);
  sheetOf(f, F, [u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [u0, y1, v0], c);
  if (under) sheetOf(f, F, [u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], c);
}

/** Solid ground, a floor or a thin wall along a slanted line, its boxes no more than `strip` out of true. */
export function snug(b: DistrictBuilder, F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, strip = 0.3, shut = false): void {
  const o = [F.g(u0, v0), F.g(u1, v0), F.g(u1, v1), F.g(u0, v1)] as [number, number][];
  for (const [x0, x1, z0, z1] of footprintBoxes({ o, h: [] }, strip, strip * 0.8)) b.collider(x0, x1, z0, z1, y0, y1, shut);
}

export interface Steps {
  u0: number;
  u1: number;
  /** The edge of the landing, the number of risers from the ground up to it, a riser's height and a tread's depth. */
  v: number;
  n: number;
  rise: number;
  run: number;
  c: number;
}
/** Steps down from a landing `n * rise` high, drawn and solid. Returns how far out the lowest reaches. */
export function steps(b: DistrictBuilder, f: Faces, F: Frame, s: Steps): number {
  for (let i = 0; i < s.n; i++) {
    const y = s.rise * (s.n - i);
    const v = s.v + i * s.run;
    wall(f, F, s.u0, v, s.u1, v, y - s.rise, y, s.c);
    if (i === s.n - 1) break;
    sheetOf(f, F, [s.u0, y - s.rise, v + s.run], [s.u1, y - s.rise, v + s.run], [s.u1, y - s.rise, v], [s.u0, y - s.rise, v], s.c);
    snug(b, F, s.u0, s.u1, v, v + s.run, 0, y - s.rise);
  }
  return s.v + (s.n - 1) * s.run;
}

/** A handrail down a flight of steps at `u`: posts and two rails. */
export function rail(f: Faces, F: Frame, u: number, s: Steps, c: number, bar = 0.045): void {
  const [top, out] = [s.rise * s.n, s.v + (s.n - 1) * s.run];
  const line: P3[] = [[u, top, s.v - 0.7], [u, top, s.v - 0.1], [u, s.rise, out - 0.1], [u, 0, out + 0.4]];
  for (const [i, h] of [[0, 0.92], [1, 0.5]] as const) {
    for (let k = 1; k < line.length - (i ? 1 : 0); k++) f.bar(F.p(line[k - 1][0], line[k - 1][1] + h, line[k - 1][2]), F.p(line[k][0], (k === 3 ? s.rise * 0.2 : line[k][1]) + h, line[k][2]), bar, c);
  }
  for (const p of line) f.bar(F.p(p[0], p[1], p[2]), F.p(p[0], p[1] + 0.92, p[2]), bar, c);
}

/** A flat fluted column before a wall: a foot, a shaft with `flutes` hollows, a capital with two scrolls. */
export function pilaster(f: Faces, F: Frame, u: number, w: number, y0: number, y1: number, v: number, d: number, c: number, flutes = 7): void {
  const h = w / 2;
  boxOf(f, F, u - h - 0.08, u + h + 0.08, y0, y0 + 0.32, v, v + d + 0.08, c);
  const [lo, hi] = [y0 + 0.32, y1 - 0.56];
  wall(f, F, u + h, v + d, u + h, v, lo, hi, c);
  wall(f, F, u - h, v, u - h, v + d, lo, hi, c);
  const n = flutes * 2 + 1;
  const hollow = shade(c, 0.72);
  for (let i = 0; i < n; i++) {
    const [a, q] = [u - h + (w * i) / n, u - h + (w * (i + 1)) / n];
    const back = i % 2 ? 0.05 : 0;
    wall(f, F, a, v + d - back, q, v + d - back, lo, hi, i % 2 ? hollow : c);
    if (i % 2) {
      wall(f, F, a, v + d, a, v + d - back, lo, hi, hollow);
      wall(f, F, q, v + d - back, q, v + d, lo, hi, hollow);
    }
  }
  boxOf(f, F, u - h - 0.06, u + h + 0.06, hi, hi + 0.2, v, v + d + 0.05, c);
  boxOf(f, F, u - h - 0.14, u + h + 0.14, y1 - 0.16, y1, v, v + d + 0.12, c);
  for (const s of [-1, 1]) {
    const m = u + s * (h - 0.02);
    const ring = Array.from({ length: 10 }, (_, i): P2 => [m + Math.cos((i / 10) * Math.PI * 2) * 0.2, y1 - 0.34 + Math.sin((i / 10) * Math.PI * 2) * 0.2]);
    disk(f, F, ring, v + d + 0.1, 0.12, c);
    disk(f, F, ring.map(([a, y]) => [m + (a - m) * 0.42, y1 - 0.34 + (y - y1 + 0.34) * 0.42] as const), v + d + 0.13, 0.03, hollow);
  }
}
function disk(f: Faces, F: Frame, ring: readonly P2[], v: number, d: number, c: number): void {
  f.fan(ring.map(([u, y]) => F.p(u, y, v)), ring, c);
  for (let i = 0; i < ring.length; i++) {
    const [a, q] = [ring[i], ring[(i + 1) % ring.length]];
    f.quad(F.p(a[0], a[1], v - d), F.p(q[0], q[1], v - d), F.p(q[0], q[1], v), F.p(a[0], a[1], v), c, 0, 0, 0, 0);
  }
}

/** A colour made darker (or, over 1, lighter). */
export function shade(c: number, k: number): number {
  const q = (s: number): number => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k)));
  return (q(16) << 16) | (q(8) << 8) | q(0);
}

/** A sloped roof face in a frame, its lower edge first, seen from above; tiles run up it in metres. */
export function slope(f: Faces, F: Frame, low: readonly [P3, P3], high: readonly [P3, P3], c: number): void {
  const len = (p: P3, q: P3): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const [w, up] = [len(low[0], low[1]), Math.max(len(low[0], high[0]), len(low[1], high[1]))];
  const skew = (p: P3): number => ((p[0] - low[0][0]) * (low[1][0] - low[0][0]) + (p[2] - low[0][2]) * (low[1][2] - low[0][2])) / w;
  f.quad(F.p(...low[0]), F.p(...low[1]), F.p(...high[1]), F.p(...high[0]), c);
  f.place([[0, 0], [w, 0], [skew(high[1]), up], [skew(high[0]), up]]);
}

// ---- what they are clad with

let seed = 1;
const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
const N = 512;

/** Smooth stone in courses with thin joints: four blocks across, eight courses up, in 4.8 by 4.8 m. */
function ashlar(g: Ctx): void {
  seed = 61;
  fill(g, '#cfcac0', 0, 0, N, N);
  const [w, h] = [N / 4, N / 8];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
    const x = i * w + (j % 2 ? w / 2 : 0);
    const v = 236 + roll() * 19;
    for (const o of [0, -N]) {
      fill(g, `rgb(${v | 0},${(v - 1) | 0},${(v - 4) | 0})`, x + o + 1, j * h + 1, w - 2, h - 2);
      fill(g, 'rgba(255,255,255,0.35)', x + o + 1, j * h + 1, w - 2, 1.5);
    }
  }
  for (let i = 0; i < 1500; i++) fill(g, roll() < 0.5 ? 'rgba(120,108,90,0.06)' : 'rgba(255,255,255,0.12)', roll() * N, roll() * N, 1 + roll() * 5, 1 + roll() * 3);
}

/** Running bond: eight bricks across and twenty-four courses in 1.8 m. */
function bricks(g: Ctx): void {
  seed = 88;
  fill(g, '#cdbfae', 0, 0, N, N);
  const [w, h] = [N / 8, N / 24];
  for (let j = 0; j < 24; j++) for (let i = 0; i < 8; i++) {
    const x = i * w + (j % 2 ? w / 2 : 0);
    const v = 150 + roll() * 100;
    for (const o of [0, -N]) fill(g, `rgb(${v | 0},${(v * 0.95) | 0},${(v * 0.92) | 0})`, x + o + 1.5, j * h + 1.5, w - 3, h - 3);
  }
}

/** Plaster laid on by hand. */
function stucco(g: Ctx): void {
  seed = 17;
  fill(g, '#f1efea', 0, 0, N, N);
  for (let i = 0; i < 2600; i++) {
    const [x, y, r] = [roll() * N, roll() * N, 2 + roll() * 13];
    g.fillStyle = roll() < 0.5 ? 'rgba(150,140,124,0.05)' : 'rgba(255,255,255,0.14)';
    g.beginPath();
    g.ellipse(x, y, r, r * 0.45, roll() * 3, 0, 7);
    g.fill();
  }
}

/** Clay tiles, half round, eight rows across and four courses up in 2 m, each its own red. */
function tiles(g: Ctx): void {
  seed = 41;
  const [w, h] = [N / 8, N / 4];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const v = 190 + roll() * 65;
    const x = i * w;
    const round = g.createLinearGradient(x, 0, x + w, 0);
    for (const [k, q] of [[0, 0.28], [0.16, 0.7], [0.42, 1], [0.68, 0.82], [0.86, 0.45], [1, 0.24]]) round.addColorStop(k, `rgb(${(v * q) | 0},${(v * q * 0.98) | 0},${(v * q * 0.96) | 0})`);
    g.fillStyle = round;
    g.fillRect(x, j * h, w + 1, h + 1);
    const lip = g.createLinearGradient(0, j * h + h - 16, 0, j * h + h);
    lip.addColorStop(0, 'rgba(30,12,8,0)');
    lip.addColorStop(0.75, 'rgba(30,12,8,0.15)');
    lip.addColorStop(1, 'rgba(30,12,8,0.75)');
    g.fillStyle = lip;
    g.fillRect(x, j * h + h - 16, w + 1, 16);
  }
}

/** Rough pieces of flagstone laid flat against a wall, 2.4 m square. */
function flagstone(g: Ctx): void {
  seed = 23;
  fill(g, '#b9ada2', 0, 0, N, N);
  const [across, down] = [6, 7];
  const pts: [number, number][] = [];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) pts.push([(i + 0.15 + roll() * 0.7) * (N / across), (j + 0.15 + roll() * 0.7) * (N / down)]);
  const tone = pts.map((_, who) => {
    const v = 182 + roll() * 66;
    return `rgb(${v | 0},${(v * (0.94 + (who % 3) * 0.02)) | 0},${(v * (0.88 + (who % 4) * 0.03)) | 0})`;
  });
  // (worked out in a corner of the picture and drawn out over all of it, which rounds the joints; a pixel looks only at the stones round its own place)
  const S = 256;
  const px = N / S;
  for (let y = 0; y < S; y++) {
    const row = Math.floor((y * down) / S);
    let [from, last] = [0, -2];
    for (let x = 0; x <= S; x++) {
      let look = -3;
      if (x < S) {
        const col = Math.floor((x * across) / S);
        let [a, b, who] = [1e9, 1e9, 0];
        for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
          const k = ((row + r + down) % down) * across + ((col + c + across) % across);
          const dx = Math.abs(x * px - pts[k][0]);
          const dy = Math.abs(y * px - pts[k][1]);
          const d = Math.hypot(Math.min(dx, N - dx), Math.min(dy, N - dy) * 1.3);
          if (d < a) [b, a, who] = [a, d, k];
          else if (d < b && k !== who) b = d;
        }
        look = b - a < 5 ? -1 : who;
      }
      if (look === last) continue;
      if (last > -2) fill(g, last < 0 ? '#80786f' : tone[last], from, y, x - from, 1);
      [from, last] = [x, look];
    }
  }
  for (let i = 0; i < 900; i++) fill(g, roll() < 0.5 ? 'rgba(90,76,60,0.12)' : 'rgba(255,255,255,0.14)', roll() * S, roll() * S, 1 + roll() * 3, 1);
  g.drawImage(g.canvas, 0, 0, S, S, 0, 0, N, N);
}

/** Big smooth panels in a straight grid with thin open joints: four across, eight up, in 6 by 6 m. */
function panels(g: Ctx): void {
  seed = 29;
  fill(g, '#a8a196', 0, 0, N, N);
  const [w, h] = [N / 4, N / 8];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
    const v = 238 + roll() * 14;
    fill(g, `rgb(${v | 0},${(v - 1) | 0},${(v - 3) | 0})`, i * w + 1, j * h + 1, w - 2, h - 2);
  }
  for (let i = 0; i < 700; i++) fill(g, roll() < 0.5 ? 'rgba(120,108,90,0.045)' : 'rgba(255,255,255,0.1)', roll() * N, roll() * N, 2 + roll() * 7, 1 + roll() * 3);
}

const LOOKS = { ashlar: [ashlar, 4.8, 4.8], panels: [panels, 6, 6], bricks: [bricks, 1.8, 1.8], stucco: [stucco, 3, 3], tiles: [tiles, 2, 1.6], flagstone: [flagstone, 2.4, 2.4] } as const;
export type Cladding = keyof typeof LOOKS;

/**
 * A mesh of all that was gathered in `f`, clad with a picture tinted by its corners; after dark in light of the colour `glow`, `night` strong. `flood`: that
 * light comes from lamps in the ground, and is down to a third at this height; what looks sideways to it or down gets more or less of it.
 */
export function clad(b: DistrictBuilder, f: Faces, kind: Cladding, glow = 0xffe2bd, night = 0.12, flood = 0, roughness = 0.9): void {
  if (!f.corners) return;
  const [draw, w, h] = LOOKS[kind];
  const map = picture(b, N, N, draw, true);
  map.repeat.set(1 / w, 1 / h);
  const m = paint(b, { map, roughness, emissive: glow }, 0, night, 1);
  if (flood) {
    const was = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      was.call(m, sh, r);
      sh.uniforms.floodTop = { value: flood };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlood;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvFlood.y = 0.86 + 0.24 * objectNormal.x - 0.3 * objectNormal.y;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood.x = position.y;');
      sh.fragmentShader = sh.fragmentShader.replace('uniform float wash;', 'uniform float wash;\nuniform float floodTop;\nvarying vec2 vFlood;').replace('diffuseColor.rgb, wash);', 'diffuseColor.rgb, wash) * vFlood.y * (0.3 + 0.7 * pow(1.0 - clamp(vFlood.x / floodTop, 0.0, 1.0), 1.4));');
    };
    m.customProgramCacheKey = () => 'civic-flood';
  }
  f.mesh(b, m);
}

// ---- painted things

/** A window with bars: `cols` by `rows` panes in a frame of one colour, the light on behind some of it after dark. */
export const sash = (frame: string, cols: number, rows: number, o: { mid?: number; lit?: string; pane?: string; blind?: number } = {}): Paint => (g, w, h, dark) => {
  fill(g, frame, 0, 0, w, h);
  const [m, bar] = [Math.max(3, w * 0.05), Math.max(1.5, w * 0.018)];
  const [cw, ch] = [(w - m * 2) / cols, (h - m * 2) / rows];
  const sky = g.createLinearGradient(0, 0, 0, h);
  if (dark) {
    sky.addColorStop(0, o.lit ?? '#f3cf8c');
    sky.addColorStop(1, o.lit ?? '#c98f4c');
  } else {
    sky.addColorStop(0, o.pane ?? '#7f97a4');
    sky.addColorStop(0.5, '#3d4c56');
    sky.addColorStop(1, '#27323a');
  }
  g.fillStyle = sky;
  g.fillRect(m, m, w - m * 2, h - m * 2);
  if (o.blind) fill(g, dark ? 'rgba(255,240,208,0.5)' : 'rgba(226,222,208,0.8)', m, m, w - m * 2, (h - m * 2) * o.blind);
  for (let i = 1; i < cols; i++) fill(g, frame, m + i * cw - bar / 2, m, bar, h - m * 2);
  for (let i = 1; i < rows; i++) fill(g, frame, m, m + i * ch - bar / 2, w - m * 2, bar);
  if (o.mid) fill(g, frame, 0, h * o.mid - m * 0.6, w, m * 1.2);
};

/** The flag with its stripes and stars, a fold or two in it. */
export const stars: Paint = (g, w, h) => {
  for (let i = 0; i < 13; i++) fill(g, i % 2 ? '#f4f1ea' : '#b22234', 0, (h * i) / 13, w, h / 13 + 1);
  fill(g, '#3c3b6e', 0, 0, w * 0.4, (h * 7) / 13);
  for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) disc(g, '#ffffff', w * (0.035 + i * 0.066 + (j % 2 ? 0.033 : 0)), h * (0.04 + j * 0.055), h * 0.016);
  for (const x of [0.3, 0.62, 0.9]) {
    const f = g.createLinearGradient(w * (x - 0.12), 0, w * (x + 0.12), 0);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(0.5, 'rgba(0,0,0,0.22)');
    f.addColorStop(1, 'rgba(255,255,255,0.08)');
    g.fillStyle = f;
    g.fillRect(w * (x - 0.12), 0, w * 0.24, h);
  }
};
/** A pole with a gilt ball and the flag flying from it along the frame's u. */
export function flagpole(k: Kit, F: Frame, u: number, v: number, y0: number, h: number, wide: number): void {
  k.metal.bar(F.p(u, y0, v), F.p(u, y0 + h, v), 0.11, 0xd8dade);
  k.metal.box(...F.p(u, y0 + h + 0.1, v), 0.22, 0.22, 0.22, 0.5, 0xe0b84a);
  const c = k.art.cell(150, 84, stars);
  const n = 6;
  const tall = wide * 0.56;
  for (let i = 0; i < n; i++) {
    const [a, q] = [i / n, (i + 1) / n];
    const z = (t: number): number => v + Math.sin(t * 7) * 0.16 * t * wide * 0.4;
    const y = (t: number): number => y0 + h - 0.15 - t * t * wide * 0.12;
    const cell = { ...c, u0: a, u1: q };
    k.art.quad(cell, F.p(u + 0.06 + a * wide, y(a), z(a)), F.p(u + 0.06 + q * wide, y(q), z(q)), F.p(u + 0.06 + q * wide, y(q) - tall, z(q)), F.p(u + 0.06 + a * wide, y(a) - tall, z(a)));
  }
}
export const clear = (b: DistrictBuilder, c = 0x9fb4b8, opacity = 0.28): THREE.MeshStandardMaterial => paint(b, { color: c, roughness: 0.06, metalness: 0.35, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }, 0, 0);

/** Letters or a shape standing off a wall: the face in one of the kit's paints (`k.lamp` comes on at dusk), its edges plain. */
export function raised(k: Kit, F: Frame, cut: Cut, u: number, y: number, v: number, d: number, face: number, edge: number, front: Faces = k.lamp): void {
  for (const { rings, pts, tris } of cut.parts) {
    for (const t of tris) front.tri(...(t.map((i) => F.p(u + pts[i][0], y + pts[i][1], v + d)) as [P3, P3, P3]), face);
    for (const r of rings) for (let i = 0; i < r.length; i++) {
      const [a, c] = [r[i], r[(i + 1) % r.length]];
      k.plain.quad(F.p(u + a[0], y + a[1], v), F.p(u + c[0], y + c[1], v), F.p(u + c[0], y + c[1], v + d), F.p(u + a[0], y + a[1], v + d), edge, 0, 0, 0, 0);
    }
  }
}
