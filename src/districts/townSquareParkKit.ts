// The furniture of Town Square Park (heroTownSquarePark.district.ts), one piece at a time: garden chairs, benches, tables under umbrellas, balusters, lamps, games. Each stands
// in a frame of its own (u along it, v to its front), in the district's metres, and is solid where one would bump into it.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { shade } from './civicKit.ts';
import { Frame, box, hangCell, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { Faces, P3 } from './heroFaces.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

export const WHITE = 0xf1ede2;
export const BLACK = 0x1d1e20;
const TEAK = 0xa8683a;
const BRICK = 0xc4552f;
type P2 = readonly [number, number];

/** A board that leans: from (v, y) to (v, y), `t` thick, u0 to u1. */
export function slab(f: Faces, F: Frame, u0: number, u1: number, a: P2, c: P2, t: number, color: number): void {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  // (its face: a quarter turn from the way it goes, so that a back looks forward and a seat looks up)
  const [nv, ny] = [((c[1] - a[1]) / l) * t, (-(c[0] - a[0]) / l) * t];
  const at = (u: number, p: P2, k: number): P3 => F.p(u, p[1] + ny * k, p[0] + nv * k);
  const s = shade(color, 0.82);
  f.quad(at(u0, a, 1), at(u1, a, 1), at(u1, c, 1), at(u0, c, 1), color, 0, 0, 0, 0);
  f.quad(at(u1, a, 0), at(u0, a, 0), at(u0, c, 0), at(u1, c, 0), s, 0, 0, 0, 0);
  f.quad(at(u0, a, 0), at(u0, a, 1), at(u0, c, 1), at(u0, c, 0), s, 0, 0, 0, 0);
  f.quad(at(u1, a, 1), at(u1, a, 0), at(u1, c, 0), at(u1, c, 1), s, 0, 0, 0, 0);
  f.quad(at(u0, c, 1), at(u1, c, 1), at(u1, c, 0), at(u0, c, 0), color, 0, 0, 0, 0);
}

/** A wide-armed wooden garden chair: a sloping seat, a fan of five boards behind it. */
export function gardenChair(b: DistrictBuilder, k: Kit, F: Frame, c: number): void {
  const f = k.plain;
  const d = shade(c, 0.9);
  for (const s of [-1, 1]) {
    box(f, F, s * 0.33 - 0.03, s * 0.33 + 0.03, 0, 0.54, 0.3, 0.4, d);
    slab(f, F, s * 0.33 - 0.025, s * 0.33 + 0.025, [0.36, 0.26], [-0.56, 0.02], 0.1, d);
    box(f, F, s * 0.36 - 0.075, s * 0.36 + 0.075, 0.54, 0.565, -0.36, 0.45, c);
    box(f, F, s * 0.34 - 0.03, s * 0.34 + 0.03, 0.24, 0.54, -0.33, -0.25, d);
  }
  for (let i = 0; i < 5; i++) {
    const v = 0.4 - i * 0.135;
    slab(f, F, -0.31, 0.31, [v - 0.118, 0.395 - (i + 1) * 0.032], [v, 0.395 - i * 0.032], 0.022, i % 2 ? d : c);
  }
  for (let i = -2; i <= 2; i++) slab(f, F, i * 0.118 - 0.052, i * 0.118 + 0.052, [-0.2, 0.24], [-0.52 - (i === 0 ? 0.02 : 0), 1.02 - Math.abs(i) * 0.055], 0.022, i % 2 ? d : c);
  solid(b, F, -0.42, 0.42, -0.5, 0.42, 0, 0.42, false);
  b.seat({ kind: 'bench', x: F.g(0, 0.12)[0], y: 0, z: F.g(0, 0.12)[1], h: 0.36, yaw: F.yaw });
}

/** A slatted bench on black legs. */
export function parkBench(b: DistrictBuilder, k: Kit, F: Frame): void {
  const f = k.plain;
  for (const u of [-0.72, 0.72]) {
    box(f, F, u - 0.035, u + 0.035, 0, 0.42, -0.2, 0.2, BLACK);
    slab(f, F, u - 0.035, u + 0.035, [-0.18, 0.4], [-0.34, 0.92], 0.05, BLACK);
    box(f, F, u - 0.1, u + 0.1, 0, 0.03, -0.26, 0.26, BLACK, false);
  }
  for (let i = 0; i < 4; i++) box(f, F, -1, 1, 0.42, 0.465, -0.2 + i * 0.125, -0.095 + i * 0.125, i % 2 ? shade(TEAK, 0.93) : TEAK);
  for (let i = 0; i < 3; i++) slab(f, F, -1, 1, [-0.215 - i * 0.045, 0.54 + i * 0.145], [-0.25 - i * 0.045, 0.665 + i * 0.145], 0.04, i % 2 ? shade(TEAK, 0.93) : TEAK);
  solid(b, F, -1, 1, -0.34, 0.24, 0, 0.47, false);
  b.seat({ kind: 'bench', x: F.g(0, 0.04)[0], y: 0, z: F.g(0, 0.04)[1], h: 0.47, yaw: F.yaw });
}

/** An umbrella of eight sails with a small second roof, its pole at (u, v). */
export function umbrella(k: Kit, F: Frame, u: number, v: number, r = 1.32, high = 2.72, base = true): void {
  const f = k.plain;
  const [x, z] = F.g(u, v);
  k.metal.post(x, z, 0.022, 0, high - 0.08, 0xb9bdc0, 8);
  if (base) f.post(x, z, 0.26, 0, 0.07, BLACK, 12, 0.22);
  const at = (i: number, q: number, y: number): P3 => [x + Math.cos((i * Math.PI) / 4 + F.yaw) * q, y, z + Math.sin((i * Math.PI) / 4 + F.yaw) * q];
  const [eave, neck] = [high - 0.5, high - 0.1];
  for (let i = 0; i < 8; i++) {
    const c = shade(BRICK, [1, 0.94, 0.88, 0.94][i % 4]);
    // each sail sags between its ribs
    const mid = (q: number, y: number): P3 => { const [p, w] = [at(i, q, y), at(i + 1, q, y)]; return [(p[0] + w[0]) / 2, y, (p[2] + w[2]) / 2]; };
    const [a, d, m] = [at(i, r, eave), at(i + 1, r, eave), mid(r * 0.96, eave + 0.07)];
    const [ta, td] = [at(i, 0.2, neck), at(i + 1, 0.2, neck)];
    f.tri(d, m, td, c);
    f.tri(m, a, ta, c);
    f.tri(m, ta, td, c);
    const under = shade(c, 1.25);
    f.tri(m, d, td, under);
    f.tri(a, m, ta, under);
    f.tri(ta, m, td, under);
    f.tri(at(i + 1, 0.3, neck + 0.01), at(i, 0.3, neck + 0.01), [x, high + 0.04, z], shade(c, 1.05));
    k.metal.bar(at(i, 0.05, high - 0.9), at(i, r * 0.62, eave + 0.12), 0.012, 0xb9bdc0);
  }
}

/** A chair at a table: a white frame, boards for a seat and a back. */
function cafeChair(b: DistrictBuilder, k: Kit, F: Frame): void {
  const f = k.plain;
  for (const u of [-0.24, 0.24]) {
    for (const v of [-0.22, 0.22]) box(f, F, u - 0.018, u + 0.018, 0, v < 0 ? 0.82 : 0.64, v - 0.018, v + 0.018, WHITE, false);
    box(f, F, u - 0.02, u + 0.02, 0.62, 0.65, -0.24, 0.24, WHITE);
  }
  for (let i = 0; i < 4; i++) box(f, F, -0.23, 0.23, 0.43, 0.46, -0.22 + i * 0.112, -0.122 + i * 0.112, i % 2 ? 0x7d5334 : 0x8a5d3b);
  for (const y of [0.56, 0.69]) box(f, F, -0.23, 0.23, y, y + 0.1, -0.24, -0.21, 0x84583a);
  const [x, z] = F.g(0, 0);
  b.seat({ kind: 'bench', furniture: true, x, y: 0, z, h: 0.46, yaw: F.yaw, exitBack: true });
}
/** A square white table with a boarded top, four chairs, an umbrella through its middle. */
export function parkTable(b: DistrictBuilder, k: Kit, F: Frame): void {
  const f = k.plain;
  for (const u of [-0.4, 0.4]) for (const v of [-0.4, 0.4]) box(f, F, u - 0.028, u + 0.028, 0, 0.7, v - 0.028, v + 0.028, WHITE, false);
  for (const s of [-1, 1]) {
    box(f, F, -0.45, 0.45, 0.69, 0.75, s * 0.42 - 0.03, s * 0.42 + 0.03, WHITE);
    box(f, F, s * 0.42 - 0.03, s * 0.42 + 0.03, 0.69, 0.75, -0.39, 0.39, WHITE);
  }
  for (let i = 0; i < 6; i++) box(f, F, -0.39, 0.39, 0.715, 0.745, -0.385 + i * 0.13, -0.265 + i * 0.13, i % 2 ? 0x7d5334 : 0x8a5d3b);
  umbrella(k, F, 0, 0);
  for (let i = 0; i < 4; i++) cafeChair(b, k, new Frame(F.g(Math.sin((i * Math.PI) / 2) * 0.78, Math.cos((i * Math.PI) / 2) * 0.78)[0], F.g(Math.sin((i * Math.PI) / 2) * 0.78, Math.cos((i * Math.PI) / 2) * 0.78)[1], F.yaw + (i * Math.PI) / 2 + Math.PI));
  solid(b, F, -0.45, 0.45, -0.45, 0.45, 0, 0.75, false);
}

/** A white balustrade along a line: posts, a rail and turned balusters. */
export function balustrade(b: DistrictBuilder, k: Kit, line: readonly P2[], h = 0.92): void {
  const f = k.plain;
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [cx, cz]] = [line[i - 1], line[i]];
    const l = Math.hypot(cx - ax, cz - az);
    const F = new Frame(ax, az, Math.atan2(-(cz - az), cx - ax));
    box(f, F, 0, l, 0, 0.16, -0.17, 0.17, WHITE, false);
    box(f, F, -0.04, l + 0.04, h - 0.13, h, -0.16, 0.16, WHITE);
    const n = Math.max(1, Math.round(l / 0.235));
    for (let j = 0; j < n; j++) {
      const [x, z] = F.g(((j + 0.5) * l) / n, 0);
      f.post(x, z, 0.042, 0.16, 0.36, WHITE, 6, 0.075);
      f.post(x, z, 0.075, 0.36, h - 0.13, shade(WHITE, 0.96), 6, 0.036);
    }
    solid(b, F, 0, l, -0.17, 0.17, 0, h, true);
  }
  let run = 1e9;
  line.forEach(([x, z], i) => {
    if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    if (run < 1.9 && i < line.length - 1) return;
    run = 0;
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const F = new Frame(x, z, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    box(f, F, -0.21, 0.21, 0, h + 0.05, -0.21, 0.21, WHITE, false);
    box(f, F, -0.27, 0.27, h + 0.05, h + 0.14, -0.27, 0.27, WHITE);
  });
}

/** One iron lantern: a cap, four lit panes, a drop. */
function lantern(k: Kit, x: number, y: number, z: number, s = 1): void {
  k.lamp.post(x, z, 0.075 * s, y, y + 0.3 * s, 0xfff0cf, 6, 0.13 * s);
  k.plain.post(x, z, 0.17 * s, y + 0.3 * s, y + 0.44 * s, BLACK, 6, 0.03);
  k.plain.post(x, z, 0.02, y + 0.44 * s, y + 0.56 * s, BLACK, 5, 0.01);
  k.plain.post(x, z, 0.05 * s, y - 0.06 * s, y, BLACK, 6, 0.09 * s);
}
/** A black post with four lanterns on arms and one over them. */
export function candelabra(b: DistrictBuilder, k: Kit, x: number, z: number, y = 0): void {
  const f = k.plain;
  f.post(x, z, 0.24, y, y + 0.34, BLACK, 8, 0.2);
  f.post(x, z, 0.15, y + 0.34, y + 0.8, BLACK, 8, 0.075);
  f.post(x, z, 0.06, y + 0.8, y + 3.35, BLACK, 8, 0.05);
  f.post(x, z, 0.1, y + 2.5, y + 2.62, BLACK, 8);
  for (let i = 0; i < 4; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 2 + 0.4), Math.sin((i * Math.PI) / 2 + 0.4)];
    const at = (r: number, h: number): P3 => [x + c * r, y + h, z + s * r];
    f.bar(at(0.04, 2.6), at(0.28, 2.44), 0.03, BLACK);
    f.bar(at(0.28, 2.44), at(0.48, 2.62), 0.03, BLACK);
    lantern(k, x + c * 0.48, y + 2.7, z + s * 0.48);
  }
  lantern(k, x, y + 3.4, z, 1.15);
  b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, y, y + 3.3, true);
}
/** A tall fluted mast on a heavy foot, an iron lantern with amber panes hanging from its arm toward `yaw`. */
export function mast(b: DistrictBuilder, k: Kit, x: number, z: number, yaw: number): void {
  const f = k.plain;
  const c = 0x34373b;
  f.box(x, 0.09, z, 0.66, 0.18, 0.66, yaw, c, false);
  f.post(x, z, 0.29, 0.18, 0.62, c, 12, 0.17);
  f.post(x, z, 0.2, 0.62, 0.72, c, 12);
  f.post(x, z, 0.12, 0.72, 5.6, c, 12, 0.085);
  for (const y of [2.6, 4.2, 5.6]) f.post(x, z, 0.14, y, y + 0.1, c, 12);
  f.post(x, z, 0.05, 5.7, 6.5, c, 6, 0.012);
  const [sx, cz] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (r: number, y: number): P3 => [x + sx * r, y, z + cz * r];
  f.bar(at(0.05, 4.9), at(0.78, 4.9), 0.035, c);
  f.bar(at(0.08, 4.4), at(0.55, 4.88), 0.025, c);
  const [lx, , lz] = at(0.66, 0);
  f.post(lx, lz, 0.02, 4.72, 4.9, c, 5);
  f.post(lx, lz, 0.2, 4.56, 4.74, c, 6, 0.05);
  k.lamp.post(lx, lz, 0.135, 3.86, 4.56, 0xf0a850, 6);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; f.bar([lx + Math.cos(a) * 0.145, 3.86, lz + Math.sin(a) * 0.145], [lx + Math.cos(a) * 0.145, 4.56, lz + Math.sin(a) * 0.145], 0.022, c); }
  for (const y of [4.08, 4.32]) f.post(lx, lz, 0.147, y, y + 0.02, c, 6);
  f.post(lx, lz, 0.08, 3.7, 3.86, c, 6, 0.17);
  b.collider(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0, 5.6, true);
}

/** Bulbs on a wire from one spot to another, hanging through by `sag`. */
export function bulbString(k: Kit, a: P3, c: P3, sag: number): void {
  const l = Math.hypot(c[0] - a[0], c[2] - a[2]);
  const n = Math.max(4, Math.round(l / 0.85));
  const at = (i: number): P3 => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; };
  for (let i = 0; i < n; i++) k.plain.bar(at(i), at(i + 1), 0.012, BLACK);
  for (let i = 1; i < n; i++) { const [x, y, z] = at(i); k.lamp.post(x, z, 0.018, y - 0.13, y - 0.07, 0xfff3d8, 5, 0.045); k.lamp.post(x, z, 0.045, y - 0.07, y - 0.02, 0xfff3d8, 5, 0.02); }
}

const four: Paint = (g, w, h) => {
  fill(g, '#c8232c', 0, 0, w, h);
  const [cw, ch] = [w / 7, h / 6];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
    const full = j > 5 - ((i * 3 + 2) % 5);
    g.save();
    g.beginPath();
    g.arc((i + 0.5) * cw, (j + 0.5) * ch, Math.min(cw, ch) * 0.38, 0, Math.PI * 2);
    if (full) { g.fillStyle = (i + j * 2) % 3 ? '#f1c52e' : '#17181b'; g.fill(); } else { g.globalCompositeOperation = 'destination-out'; g.fill(); }
    g.restore();
  }
};
/** Four in a row, waist high: a red board with holes between two blue legs. */
export function fourInARow(b: DistrictBuilder, k: Kit, F: Frame): void {
  const f = k.plain;
  const cell = k.art.cell(168, 144, four);
  for (const s of [-1, 1]) {
    box(f, F, s * 0.62 - 0.05, s * 0.62 + 0.05, 0.02, 1.16, -0.07, 0.07, 0x2457a8);
    box(f, F, s * 0.62 - 0.05, s * 0.62 + 0.05, 0, 0.09, -0.36, 0.36, 0x2457a8, false);
  }
  box(f, F, -0.6, 0.6, 0.17, 0.23, -0.05, 0.05, 0x2457a8);
  for (const v of [-0.035, 0.035]) hangCell(k.art, cell, F, 0, 0.23, 1.16, 0.92, v);
  for (const [u, v, c] of [[-0.3, 0.7, 0xf1c52e], [0.1, 0.9, 0x17181b], [0.36, 0.62, 0xf1c52e]] as const) { const [x, z] = F.g(u, v); f.post(x, z, 0.07, 0.03, 0.05, c, 10); }
  solid(b, F, -0.67, 0.67, -0.1, 0.1, 0, 1.15, true);
}
/** A sloping board with a hole to throw bean bags at. */
export function tossBoard(b: DistrictBuilder, k: Kit, F: Frame, c: number): void {
  const f = k.plain;
  slab(f, F, -0.3, 0.3, [0.6, 0.09], [-0.6, 0.31], 0.04, 0xf2f1ec);
  slab(f, F, -0.2, 0.2, [0.52, 0.115], [-0.52, 0.306], 0.04, c);
  const n = 10;
  const at = (i: number): P3 => { const a = (i * 2 * Math.PI) / n; const v = -0.34 + Math.sin(a) * 0.08; return F.p(Math.cos(a) * 0.08, 0.2 - v * 0.1833 + 0.047, v); };
  for (let i = 1; i < n - 1; i++) f.tri(at(0), at(i + 1), at(i), 0x101113);
  for (const u of [-0.26, 0.26]) box(f, F, u - 0.03, u + 0.03, 0, 0.28, -0.56, -0.5, 0xd9d6cc, false);
  for (const [u, v, d] of [[0.42, 0.9, 0x2457a8], [-0.2, 0.2, 0x2457a8], [0.12, -0.05, 0x202226]] as const) { const y = Math.abs(u) < 0.3 ? 0.2 - v * 0.1833 + 0.05 : 0.03; box(f, F, u - 0.07, u + 0.07, y, y + 0.045, v - 0.07, v + 0.07, d, false); }
  solid(b, F, -0.3, 0.3, -0.6, 0.6, 0, 0.3, false);
}
/** A hoop left on the grass. */
export function hoop(k: Kit, x: number, z: number, c: number): void {
  for (let i = 0; i < 18; i++) { const [a, d] = [(i * Math.PI) / 9, ((i + 1) * Math.PI) / 9]; k.plain.bar([x + Math.cos(a) * 0.45, 0.055, z + Math.sin(a) * 0.45], [x + Math.cos(d) * 0.45, 0.055, z + Math.sin(d) * 0.45], 0.028, c); }
}

/** A cloth between its corners, high and low, hollow at every edge: drawn on both faces by the paint it gets. */
export function sail(f: Faces, corners: readonly P3[], color: number): void {
  const [a, c, d, e] = corners.length === 3 ? [corners[0], corners[1], corners[2], corners[2]] : corners;
  const N = 7;
  const mid: P3 = [0, 1, 2].map((i) => corners.reduce((s, p) => s + p[i], 0) / corners.length) as unknown as P3;
  const at = (i: number, j: number): P3 => {
    const [s, t] = [i / N, j / N];
    const w = [(1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t];
    const p = [0, 1, 2].map((q) => a[q] * w[0] + c[q] * w[1] + d[q] * w[2] + e[q] * w[3]);
    // the edges draw in toward the middle, most halfway along
    const pull = 0.15 * Math.max((4 * s * (1 - s)) * Math.abs(2 * t - 1) ** 2, (4 * t * (1 - t)) * Math.abs(2 * s - 1) ** 2);
    return [p[0] + (mid[0] - p[0]) * pull, p[1] + (mid[1] - p[1]) * pull, p[2] + (mid[2] - p[2]) * pull];
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) f.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), shade(color, 0.96 + ((i + j) % 2) * 0.04), 0, 0, 0, 0);
}

/** The bronze child on the rock by the waterfall, green with age, looking into the water. */
export function bronze(F: Frame, y: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const ball = (u: number, h: number, v: number, a: number, c: number, d: number): void => { const [x, , z] = F.p(u, 0, v); out.push(new THREE.SphereGeometry(1, 14, 10).scale(a, c, d).rotateY(F.yaw).translate(x, y + h, z)); };
  const limb = (p: P3, q: P3, r0: number, r1: number): void => {
    const [A, B] = [new THREE.Vector3(...F.p(p[0], y + p[1], p[2])), new THREE.Vector3(...F.p(q[0], y + q[1], q[2]))];
    const dir = B.clone().sub(A);
    out.push(new THREE.CylinderGeometry(r1, r0, dir.length(), 9).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2));
  };
  ball(0, 0.16, -0.02, 0.2, 0.16, 0.19);
  ball(0, 0.42, 0.03, 0.165, 0.25, 0.13);
  ball(0, 0.79, 0.12, 0.115, 0.135, 0.125);
  ball(0, 0.87, 0.09, 0.128, 0.085, 0.135);
  ball(0, 0.77, 0.235, 0.022, 0.028, 0.025);
  for (const s of [-1, 1]) {
    limb([s * 0.1, 0.17, 0.04], [s * 0.13, 0.3, 0.38], 0.082, 0.062);
    limb([s * 0.13, 0.3, 0.38], [s * 0.12, -0.06, 0.44], 0.06, 0.042);
    ball(s * 0.12, -0.08, 0.5, 0.045, 0.035, 0.1);
    limb([s * 0.16, 0.58, 0.05], [s * 0.21, 0.36, 0.18], 0.045, 0.036);
    limb([s * 0.21, 0.36, 0.18], [s * 0.05, 0.36, 0.36], 0.036, 0.028);
  }
  limb([0, 0.62, 0.04], [0, 0.7, 0.09], 0.05, 0.045);
  // the little boat in his hands
  ball(0, 0.4, 0.42, 0.055, 0.035, 0.13);
  limb([0, 0.42, 0.42], [0, 0.62, 0.42], 0.008, 0.005);
  return out;
}
