// What a lodge and a western street are built with: round logs, log walls, stacked ledgestone, piers of it, roofs that lean and roofs with a gable whose boards show under
// the eaves, trusses, lanterns, boulders. In a front's own numbers (Frame: u along it, v out of it, y up), like the walls of valleyKit.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { Frame, box, hangCell, plate, sheetOf, solid } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import type { Faces, P2, P3 } from '../../districts/heroFaces.ts';
import { fill, type } from '../../districts/placeKit.ts';
import { standers } from '../../districts/standers.ts';
import type { Works } from './valleyKit.ts';

/** A number between 0 and 1 that is the same every time for the same three. */
export const chance = (i: number, j: number, s: number): number => { const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };

/** A round log from a to b, `r` thick. */
export function pole(f: Faces, a: P3, b: P3, r: number, c: number, n = 7, r1 = r): void {
  const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d) || 1;
  const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l];
  const e: P3 = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (p: P3, q: P3): P3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const p = cross(e, [x, y, z]);
  const k = Math.hypot(...p);
  const e1: P3 = [p[0] / k, p[1] / k, p[2] / k];
  const e2 = cross([x, y, z], e1);
  const at = (o: P3, i: number, q: number): P3 => { const t = (i / n) * Math.PI * 2; const [s, m] = [Math.sin(t) * q, Math.cos(t) * q]; return [o[0] + e1[0] * m + e2[0] * s, o[1] + e1[1] * m + e2[1] * s, o[2] + e1[2] * m + e2[2] * s]; };
  for (let i = 0; i < n; i++) {
    f.quad(at(a, i, r), at(a, i + 1, r), at(b, i + 1, r1), at(b, i, r1), c, 0, 0, 0, 0);
    f.tri(at(b, i, r1), at(b, i + 1, r1), b, c);
    f.tri(at(a, i + 1, r), at(a, i, r), a, c);
  }
}
/** The same, its ends in a front's numbers. */
export const beam = (f: Faces, F: Frame, a: P3, b: P3, r: number, c: number, n = 7): void => pole(f, F.p(...a), F.p(...b), r, c, n);

/** A wall of logs lying one on the other, each round in front, no two the same brown. `clip`: from where to where the row at a height runs (a gable). */
export function logs(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number, cols: readonly number[], o: { h?: number; seed?: number; clip?: (y: number) => readonly [number, number] } = {}): void {
  const n = Math.max(1, Math.round((y1 - y0) / (o.h ?? 0.34)));
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h;
    const [a, c] = o.clip ? o.clip(y + h * 0.5) : [u0, u1];
    const [p, q] = [Math.max(u0, a), Math.min(u1, c)];
    if (q - p < 0.1) continue;
    const col = cols[Math.floor(chance(i, 3, o.seed ?? 1) * cols.length)];
    const round: P2[] = [[0, 0], [0.22, 0.24], [0.78, 0.24], [1, 0]];
    for (let j = 1; j < 4; j++) {
      const [[s0, d0], [s1, d1]] = [round[j - 1], round[j]];
      sheetOf(f, F, [p, y + s0 * h, v + d0 * h], [q, y + s0 * h, v + d0 * h], [q, y + s1 * h, v + d1 * h], [p, y + s1 * h, v + d1 * h], col);
    }
  }
}

/** Flat stones laid dry, long and short, every one a shade of its own and a finger further out or in than its neighbour. */
export function ledge(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number, cols: readonly number[], o: { h?: number; w?: number; seed?: number; cap?: number } = {}): void {
  const { h = 0.22, w = 0.62, seed = 1, cap } = o;
  const n = Math.max(1, Math.round((y1 - y0) / h));
  const t = (y1 - y0) / n;
  for (let i = 0; i < n; i++) for (let u = u0, j = 0; u < u1 - 0.01; j++) {
    const e = Math.min(u1, u + w * (0.5 + chance(i, j, seed)));
    const d = v + chance(j, i, seed + 5) * 0.05;
    const c = cols[Math.floor(chance(i, j, seed + 9) * cols.length)];
    const [p, q] = [y0 + i * t, y0 + (i + 1) * t];
    sheetOf(f, F, [u, p, d], [e, p, d], [e, q, d], [u, q, d], c);
    sheetOf(f, F, [u, q, d], [e, q, d], [e, q, v - 0.02], [u, q, v - 0.02], c);
    u = e;
  }
  if (cap !== undefined) box(f, F, u0 - 0.04, u1 + 0.04, y1, y1 + 0.1, v - 0.1, v + 0.12, cap);
}

/** A pier of such stones that narrows as it goes up: `w0` wide at the foot, `w1` at the top, a flat cap on it. Solid. */
export function pier(b: DistrictBuilder, f: Faces, F: Frame, u: number, v: number, w0: number, w1: number, h: number, cols: readonly number[], seed = 1, y0 = 0): void {
  const n = Math.max(2, Math.round(h / 0.24));
  for (let i = 0; i < n; i++) {
    const half = (w0 + ((w1 - w0) * i) / (n - 1)) / 2;
    const [p, q] = [y0 + (i * h) / n, y0 + ((i + 1) * h) / n];
    for (let k = 0; k < 4; k++) {
      const S = F.turn(u, v, k);
      const d = half + (chance(i, k, seed) - 0.4) * 0.09;
      const m = half * 2 > 1.1 ? 2 : 1;
      const cut = m === 2 ? [-half, (chance(k, i, seed + 3) - 0.5) * half, half] : [-half, half];
      for (let j = 1; j < cut.length; j++) sheetOf(f, S, [cut[j - 1], p, d], [cut[j], p, d], [cut[j], q, d], [cut[j - 1], q, d], cols[Math.floor(chance(i * 4 + k, j, seed + 7) * cols.length)]);
      sheetOf(f, S, [-half, q, d], [half, q, d], [half, q, 0], [-half, q, 0], cols[(i + k) % cols.length]);
    }
  }
  box(f, F, u - w1 / 2 - 0.1, u + w1 / 2 + 0.1, y0 + h, y0 + h + 0.12, v - w1 / 2 - 0.1, v + w1 / 2 + 0.1, cols[0]);
  const [x, z] = F.g(u, v);
  // (one that stands askew is a diamond on the map: three boxes over one another)
  for (const [p, q] of Math.abs(Math.sin(F.yaw * 2)) > 0.3 ? [[0.6, 0.18], [0.4, 0.4], [0.18, 0.6]] : [[0.5, 0.5]]) b.collider(x - p * w0, x + p * w0, z - q * w0, z + q * w0, y0, y0 + h + 0.1);
}

export interface Lean { tile: number; trim: number; under?: number; thick?: number; /** How far each end's upper corner is set in (a hip). */ hips?: readonly [number, number] }
/** A roof that leans: from its low edge [v, y] to its high edge, boards below, a fascia along the eave. */
export function lean(k: Kit, F: Frame, u0: number, u1: number, low: P2, high: P2, o: Lean): void {
  const { tile, trim, under = 0x6b4a30, thick = 0.2, hips = [0, 0] } = o;
  const [[v1, y1], [v0, y0]] = [low, high];
  const [a, c] = [u0 + hips[0], u1 - hips[1]];
  sheetOf(k.roof, F, [u0, y1 + thick, v1], [u1, y1 + thick, v1], [c, y0 + thick, v0], [a, y0 + thick, v0], tile);
  sheetOf(k.plain, F, [a, y0, v0], [c, y0, v0], [u1, y1, v1], [u0, y1, v1], under);
  sheetOf(k.plain, F, [u0, y1, v1], [u1, y1, v1], [u1, y1 + thick, v1], [u0, y1 + thick, v1], trim);
  sheetOf(k.plain, F, [u1, y1, v1], [c, y0, v0], [c, y0 + thick, v0], [u1, y1 + thick, v1], trim);
  sheetOf(k.plain, F, [a, y0, v0], [u0, y1, v1], [u0, y1 + thick, v1], [a, y0 + thick, v0], trim);
}

export interface Saddle { half: number; eave: number; apex: number; /** Its front edge and its back edge. */ v1: number; v0: number; tile: number; trim: number; under?: number; thick?: number; /** The back's edge is trimmed too. */ both?: boolean }
/** A roof of two slopes, its ridge running back from the frame at u: thick boards up both sides of its gable, planks below. No walls. */
export function saddle(k: Kit, F: Frame, u: number, o: Saddle): void {
  const { half, eave, apex, v1, v0, tile, trim, under = 0x6b4a30, thick = 0.34, both = false } = o;
  const P = k.plain;
  for (const s of [-1, 1]) {
    const e = u + s * half;
    // (seen from above and from the side it falls to)
    const [p, q] = s > 0 ? [v1, v0] : [v0, v1];
    sheetOf(k.roof, F, [e, eave + thick, p], [e, eave + thick, q], [u, apex + thick, q], [u, apex + thick, p], tile);
    sheetOf(P, F, [u, apex, p], [u, apex, q], [e, eave, q], [e, eave, p], under);
    sheetOf(P, F, [e, eave, p], [e, eave, q], [e, eave + thick, q], [e, eave + thick, p], trim);
    const face = (v: number, front: boolean): void => {
      const [a, c]: [P3, P3] = (s > 0) === front ? [[u, apex, v], [e, eave, v]] : [[e, eave, v], [u, apex, v]];
      sheetOf(P, F, a, c, [c[0], c[1] + thick, v], [a[0], a[1] + thick, v], trim);
    };
    face(v1, true);
    if (both) face(v0, false);
  }
}
/** The wall in a gable, or a flat part of it: everything under the slopes above `from`. */
export function gableWall(f: Faces, F: Frame, u: number, v: number, half: number, eave: number, apex: number, c: number, from = eave): void {
  const w = from > eave ? (half * (apex - from)) / (apex - eave) : half;
  plate(f, F, from >= eave ? [[u - w, from], [u + w, from], [u, apex]] : [[u - half, from], [u + half, from], [u + half, eave], [u, apex], [u - half, eave]], v, c);
}

/** Beams across under a roof: a tie, a post in its middle, two struts. */
export function truss(f: Faces, F: Frame, u: number, half: number, v: number, y: number, apex: number, r: number, c: number): void {
  beam(f, F, [u - half, y, v], [u + half, y, v], r, c);
  beam(f, F, [u, y, v], [u, apex, v], r * 0.85, c);
  for (const s of [-1, 1]) {
    beam(f, F, [u + s * half, y, v], [u, apex, v], r * 0.85, c);
    beam(f, F, [u, y + r, v], [u + s * half * 0.5, y + (apex - y) * 0.5, v], r * 0.6, c, 5);
  }
}

/** A lantern of iron and amber glass on a bracket, `y` its middle. */
export function lantern(k: Kit, F: Frame, u: number, y: number, v: number, s = 1, glow = 0xffc878): void {
  const [x, , z] = F.p(u, y, v);
  k.metal.box(x, y + 0.3 * s, z, 0.34 * s, 0.05, 0.34 * s, F.yaw, 0x2a2420);
  k.metal.post(x, z, 0.2 * s, y + 0.32 * s, y + 0.48 * s, 0x2a2420, 6, 0.04);
  k.metal.box(x, y - 0.26 * s, z, 0.28 * s, 0.05, 0.28 * s, F.yaw, 0x2a2420);
  k.lamp.box(x, y + 0.02 * s, z, 0.21 * s, 0.5 * s, 0.21 * s, F.yaw, glow);
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [p, q] = F.g(u + a * 0.12 * s, v + c * 0.12 * s); k.metal.box(p, y + 0.02 * s, q, 0.03, 0.54 * s, 0.03, F.yaw, 0x2a2420, false); }
}

/** A boulder: an uneven lump of nine sides, flat on top. Solid when it is big enough to stand on. */
export function boulder(b: DistrictBuilder | null, f: Faces, x: number, z: number, r: number, h: number, c: number, seed: number): void {
  const n = 9;
  const ring = (q: number, y: number, s: number): P3[] => Array.from({ length: n }, (_, i): P3 => { const t = (i / n) * Math.PI * 2 + seed; const d = r * q * (0.78 + chance(i, s, seed) * 0.4); return [x + Math.cos(t) * d, y * (0.9 + chance(s, i, seed) * 0.2), z + Math.sin(t) * d]; });
  const rows = [ring(1, 0, 1).map((p): P3 => [p[0], 0, p[2]]), ring(1.06, h * 0.42, 2), ring(0.62, h * 0.95, 3)];
  const tone = (i: number, j: number): number => { const g = 0.82 + chance(i, j, seed + 2) * 0.3; return [16, 8, 0].reduce((o, s) => o | (Math.min(255, Math.round(((c >> s) & 255) * g)) << s), 0); };
  for (let j = 1; j < 3; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; f.quad(rows[j - 1][e], rows[j - 1][i], rows[j][i], rows[j][e], tone(i, j), 0, 0, 0, 0); }
  const top: P3 = [x, h, z];
  for (let i = 0; i < n; i++) f.tri(rows[2][(i + 1) % n], rows[2][i], top, tone(i, 5));
  if (b) b.collider(x - r * 0.75, x + r * 0.75, z - r * 0.75, z + r * 0.75, 0, h * 0.95, h > 0.7);
}

/** A small gable on a slope with slats in it, as they stand on long roofs: `y` its foot, `v` where its face stands, `back` how far the ridge runs in. */
export function dormer(k: Kit, F: Frame, u: number, y: number, v: number, half: number, rise: number, back: number, tile: number, trim: number, dark: number): void {
  saddle(k, F, u, { half: half + 0.3, eave: y - 0.1, apex: y + rise, v1: v + 0.3, v0: v - back, tile, trim, thick: 0.16 });
  gableWall(k.plain, F, u, v, half, y, y + rise - 0.1, dark);
  for (let i = 1; i < 4; i++) { const w = half * (1 - i / 4) * 0.86; box(k.plain, F, u - w, u + w, y + (rise * i) / 4 - 0.06, y + (rise * i) / 4, v, v + 0.06, trim, false); }
}

// ---- what stands on a porch

/** A counter under a roof: wood in front, bottles behind, its keeper, a board with its name; what it sells is one of the shops. */
export function counter(w: Works, F: Frame, u: number, wide: number, o: { front: number; top: number; name: string; sub: string; bg: string; catalog: string; label: string; hint: string; y?: number; stools?: number; v?: number }): void {
  const { b, k, plain } = w;
  const v = o.v ?? 1.1;
  const h = wide / 2;
  box(plain, F, u - h, u + h, 0, 1.02, v, v + 0.5, o.front);
  for (let i = 0; i < wide * 2; i++) box(plain, F, u - h + 0.06 + i * 0.5, u - h + 0.44 + i * 0.5, 0.12, 0.92, v + 0.5, v + 0.53, i % 2 ? o.front : (o.front & 0xfefefe) >> 1, false);
  box(plain, F, u - h - 0.14, u + h + 0.14, 1.02, 1.1, v - 0.08, v + 0.7, o.top);
  solid(b, F, u - h, u + h, v, v + 0.52, 0, 1.08);
  for (const y of [1.25, 1.75]) box(plain, F, u - h * 0.7, u + h * 0.7, y, y + 0.05, 0.02, 0.28, o.top);
  for (let i = 0; i < 18; i++) { const x = u - h * 0.66 + (i % 9) * h * 0.165; const y = i < 9 ? 1.3 : 1.8; box(plain, F, x - 0.05, x + 0.05, y, y + 0.24 + (i % 3) * 0.05, 0.1, 0.2, [0x3f7a4a, 0xb8862c, 0x8c2f2a, 0xd8d4c4, 0x2a5a8a][(i * 3) % 5], false); }
  hangCell(k.art, k.art.cell(230, 50, (g, x, y, dark) => { fill(g, '#2a1a10', 0, 0, x, y); fill(g, o.bg, 4, 4, x - 8, y - 8); type(g, o.name, x / 2, y * 0.38, x * 0.84, y * 0.44, { color: dark ? '#fff2c8' : '#ffe6ae', font: "'Rockwell Extra Bold', Rockwell, Georgia, serif" }); type(g, o.sub, x / 2, y * 0.78, x * 0.84, y * 0.19, { color: '#ffe6ae' }); }), F, u, o.y ?? 2.45, Math.min(wide * 0.86, 3.6), Math.min(wide * 0.86, 3.6) / 4.6, v + 0.1);
  for (let i = 0; i < (o.stools ?? 0); i++) {
    const [x, z] = F.g(u - h + (wide * (i + 0.5)) / o.stools!, v + 1.02);
    plain.post(x, z, 0.05, 0, 0.72, 0x4a3a30, 6);
    plain.post(x, z, 0.2, 0.72, 0.8, o.top, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: F.yaw + Math.PI, furniture: true, reach: 1.4 });
  }
  const at = (p: number, q: number): [number, number, number] => { const [x, z] = F.g(p, q); return [x, 0, z]; };
  b.shopSpots.push({ kind: 'bar', catalog: o.catalog, position: b.toWorld(...at(u - h * 0.6, v + 1.7)), end: b.toWorld(...at(u + h * 0.6, v + 1.7)), radius: 2, label: o.label, hint: o.hint });
  const [x, y, z] = at(u + 0.4, v - 0.5);
  standers(b, o.catalog, [{ x, y, z, yaw: F.yaw, pose: 'talk' }]);
}
/** A rocking chair of bent wood; he may have it. */
export function rocker(w: Works, F: Frame, u: number, v: number, turn: number, c = 0x7a4c2c): void {
  const G = F.at(u, v, turn);
  const p = w.plain;
  box(p, G, -0.27, 0.27, 0.42, 0.48, -0.25, 0.27, c);
  for (let i = 0; i < 5; i++) box(p, G, -0.24 + i * 0.105, -0.18 + i * 0.105, 0.48, 1.2, -0.3 - 0.02 * (i % 2), -0.25, c, false);
  box(p, G, -0.29, 0.29, 1.14, 1.26, -0.33, -0.25, c);
  for (const s of [-0.27, 0.27]) { beam(p, G, [s, 0.07, -0.5], [s, 0.03, 0], 0.03, c, 4); beam(p, G, [s, 0.03, 0], [s, 0.08, 0.45], 0.03, c, 4); for (const q of [-0.24, 0.24]) beam(p, G, [s, 0.05, q], [s, 0.68, q], 0.028, c, 4); box(p, G, s - 0.05, s + 0.05, 0.66, 0.7, -0.28, 0.32, c, false); }
  w.b.seat({ kind: 'chair', x: G.x, y: 0, z: G.z, h: 0.48, yaw: G.yaw, furniture: true });
}
