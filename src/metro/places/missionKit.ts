// Pieces of a front in the Spanish and the Mediterranean manner that the casinos of the valley share (Sunset Station, the Suncoast): mouldings round an arch, walls with flat bows cut
// through them, a mission's gable with its white edge, domes of clay, turned posts, urns, a lamp of iron.
import type { Hole } from '../../districts/civicKit.ts';
import { slope } from '../../districts/civicKit.ts';
import { box, wall } from '../../districts/heroChapelKit.ts';
import type { Frame, Kit } from '../../districts/heroChapelKit.ts';
import type { Faces, P2 } from '../../districts/heroFaces.ts';
import type { Works } from './valleyKit.ts';

const [PALE, IRON, WARM] = [0xf0e9d8, 0x241f1c, 0xffd690];

export interface Bow { readonly u: number; readonly w: number; readonly spring: number; readonly rise: number }

/** A moulding round an opening, as civicKit's `surround`, its bow in few pieces: there are three hundred of them. */
export function surround(f: Faces, F: Frame, h: Hole, w: number, v: number, out: number, c: number, sill = 0): void {
  const [a, r] = [h.u - h.w / 2, h.w / 2];
  const m = h.arch ? (h.w > 1.9 ? 7 : h.w > 1.2 ? 5 : 4) : 0;
  const mid = h.y1 - r;
  const line = (d: number): P2[] => [[a - d, h.y0], ...(h.arch ? Array.from({ length: m + 1 }, (_, i): P2 => { const q = Math.PI * (1 - i / m); return [h.u + Math.cos(q) * (r + d), mid + Math.sin(q) * (r + d)]; }) : [[a - d, h.y1 + d], [a + h.w + d, h.y1 + d]] as P2[]), [a + h.w + d, h.y0]];
  const [inner, outer] = [line(0), line(w)];
  for (let i = 1; i < inner.length; i++) {
    const [[pu, py], [qu, qy], [ru, ry], [su, sy]] = [inner[i - 1], inner[i], outer[i], outer[i - 1]];
    f.quad(F.p(pu, py, v + out), F.p(qu, qy, v + out), F.p(ru, ry, v + out), F.p(su, sy, v + out), c, pu, qu, py, qy);
    f.quad(F.p(su, sy, v + out), F.p(ru, ry, v + out), F.p(ru, ry, v), F.p(su, sy, v), c, 0, 0, 0, 0);
  }
  if (sill) box(f, F, a - w, a + h.w + w, h.y0 - 0.14, h.y0, v - 0.02, v + sill, c, false);
}

/** A wall with flat bows cut through it from the ground; its top edge may run in any line. Both faces, the soffits and the jambs. */
export function bowed(f: Faces, F: Frame, u0: number, u1: number, bows: readonly Bow[], top: number | ((u: number) => number), v: number, d: number, c: number, under: number, cuts: readonly number[] = [], base = 0): void {
  const high = typeof top === 'number' ? () => top : top;
  const us = [...new Set([u0, u1, ...cuts.filter((u) => u > u0 && u < u1), ...bows.flatMap((b) => Array.from({ length: 13 }, (_, i) => b.u - (b.w / 2) * Math.cos((i / 12) * Math.PI)))])].sort((p, q) => p - q);
  for (let i = 1; i < us.length; i++) {
    const [a, e] = [us[i - 1], us[i]];
    if (e - a < 0.002) continue;
    const m = (a + e) / 2;
    const b = bows.find((q) => Math.abs(m - q.u) < q.w / 2);
    const low = (u: number): number => (b ? b.spring + b.rise * Math.sqrt(Math.max(0, 1 - ((u - b.u) / (b.w / 2)) ** 2)) : base);
    f.quad(F.p(a, low(a), v), F.p(e, low(e), v), F.p(e, high(e - 1e-4), v), F.p(a, high(a + 1e-4), v), c, a, e, low(m), high(m));
    f.quad(F.p(e, low(e), v - d), F.p(a, low(a), v - d), F.p(a, high(a + 1e-4), v - d), F.p(e, high(e - 1e-4), v - d), c, a, e, low(m), high(m));
    f.quad(F.p(a, high(a + 1e-4), v), F.p(e, high(e - 1e-4), v), F.p(e, high(e - 1e-4), v - d), F.p(a, high(a + 1e-4), v - d), c);
    if (b) f.quad(F.p(a, low(a), v - d), F.p(e, low(e), v - d), F.p(e, low(e), v), F.p(a, low(a), v), under);
  }
  for (const b of bows) for (const s of [-1, 1]) {
    const u = b.u + (s * b.w) / 2;
    if (s < 0) wall(f, F, u, v, u, v - d, base, b.spring, under); else wall(f, F, u, v - d, u, v, base, b.spring, under);
  }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) if (s < 0) wall(f, F, u, v - d, u, v, base, high(u + 1e-4), c); else wall(f, F, u, v, u, v - d, base, high(u - 1e-4), c);
}

/** White moulding along such an edge, `m` wide, `out` before the wall. */
export function edging(f: Faces, F: Frame, u0: number, u1: number, top: (u: number) => number, v: number, m: number, out: number, c: number, cuts: readonly number[]): void {
  const us = [...new Set([u0, u1, ...cuts.filter((u) => u > u0 && u < u1)])].sort((p, q) => p - q);
  for (let i = 1; i < us.length; i++) {
    const [a, e] = [us[i - 1], us[i]];
    const [ya, ye] = [top(a + 1e-4), top(e - 1e-4)];
    f.quad(F.p(a, ya - m, v + out), F.p(e, ye - m, v + out), F.p(e, ye + 0.08, v + out), F.p(a, ya + 0.08, v + out), c);
    f.quad(F.p(a, ya + 0.08, v + out), F.p(e, ye + 0.08, v + out), F.p(e, ye + 0.08, v - 0.2), F.p(a, ya + 0.08, v - 0.2), c);
    f.quad(F.p(e, ye - m, v), F.p(a, ya - m, v), F.p(a, ya - m, v + out), F.p(e, ye - m, v + out), c);
    // where the edge steps up, the moulding stands on end
    if (i > 1) { const y0 = top(a - 1e-4); if (Math.abs(y0 - ya) > 0.1) { const s = ya > y0 ? 1 : -1; box(f, F, s > 0 ? a : a - m, s > 0 ? a + m : a, Math.min(y0, ya) - m, Math.max(y0, ya) + 0.08, v - 0.2, v + out + 0.02, c); } }
  }
}

/** A roof of `n` sides from its eave to its point, [distance of a side from the middle, height] row by row: a dome on a square tower with four of them, a hat on a round one with many. */
export function crown(w: Works, F: Frame, n: number, rows: readonly P2[], c: number): void {
  const t = Math.tan(Math.PI / n);
  for (let q = 0; q < n; q++) {
    const S = F.at(0, 0, (q / n) * Math.PI * 2);
    for (let i = 1; i < rows.length; i++) { const [[r0, y0], [r1, y1]] = [rows[i - 1], rows[i]]; slope(w.roof, S, [[-r0 * t, y0, r0], [r0 * t, y0, r0]], [[-r1 * t, y1, r1], [r1 * t, y1, r1]], c); }
  }
}

/** A ball and a spike of stone on a roof. */
export function finial(f: Faces, x: number, z: number, y: number, h: number, c = PALE): void {
  f.post(x, z, h * 0.2, y - 0.2, y + h * 0.16, c, 10, h * 0.15);
  f.post(x, z, h * 0.16, y + h * 0.16, y + h * 0.34, c, 10, h * 0.2);
  f.post(x, z, h * 0.2, y + h * 0.34, y + h * 0.48, c, 10, h * 0.07);
  f.post(x, z, h * 0.08, y + h * 0.48, y + h, c, 8, 0.01);
}

/** A lamp of iron on a wall, lit at dusk. */
export function lantern(k: Kit, F: Frame, u: number, y: number, v: number): void {
  box(k.metal, F, u - 0.03, u + 0.03, y + 0.42, y + 0.48, v, v + 0.34, IRON);
  box(k.lamp, F, u - 0.12, u + 0.12, y, y + 0.36, v + 0.22, v + 0.46, WARM);
  box(k.metal, F, u - 0.16, u + 0.16, y + 0.36, y + 0.42, v + 0.18, v + 0.5, IRON);
}

/** Turned posts between two rails. */
export function balusters(f: Faces, F: Frame, u0: number, u1: number, y: number, v: number, step = 0.78, c = PALE): void {
  box(f, F, u0, u1, y + 0.84, y + 1, v - 0.14, v + 0.14, c);
  box(f, F, u0, u1, y, y + 0.12, v - 0.12, v + 0.12, c, false);
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) { const [u, r] = [u0 + ((u1 - u0) * i) / n, i % 8 === 0 || i === n ? 0.2 : 0.08]; box(f, F, u - r, u + r, y + 0.12, y + 0.84, v - r * 0.8, v + r * 0.8, c, false); }
}

/** An urn as one sees it from the street, `h` high. */
export function vase(f: Faces, x: number, z: number, h: number, c: number, y: number): void {
  f.post(x, z, h * 0.2, y, y + h * 0.16, c, 6);
  f.post(x, z, h * 0.1, y + h * 0.16, y + h * 0.8, c, 6, h * 0.3);
  f.post(x, z, h * 0.22, y + h * 0.8, y + h, c, 6, h * 0.05);
}

/** The outline of a mission's gable from its shoulders to its crown, as a height for every place; `half` wide each way, `rise` high. */
export const mission = (half: number, y: number, rise: number) => (u: number): number => {
  const t = Math.abs(u) / half;
  const hollow = (a: number, b: number, lo: number, hi: number): number => lo + (hi - lo) * (1 - Math.sqrt(Math.max(0, 1 - ((a - t) / (a - b)) ** 2)));
  if (t > 0.84) return y;
  if (t > 0.66) return y + rise * hollow(0.84, 0.66, 0, 0.32);
  if (t > 0.48) return y + rise * 0.42;
  if (t > 0.27) return y + rise * hollow(0.48, 0.27, 0.42, 0.74);
  return y + rise * (0.8 + 0.2 * Math.sqrt(Math.max(0, 1 - (t / 0.27) ** 2)));
};

export const missionCuts = (half: number): number[] => [0.84, 0.8, 0.76, 0.72, 0.68, 0.66, 0.48, 0.43, 0.38, 0.33, 0.29, 0.27, 0.25, 0.2, 0.14, 0.07, 0].flatMap((t) => (t ? [-t * half, t * half] : [0]));

export const dome = (half: number, y: number, rise: number, n = 6): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [half * Math.cos(a) ** 0.8 + 0.02, y + rise * Math.sin(a)] as const; });

/** A cornice round all four sides of a square block. */
export const ledge = (f: Faces, F: Frame, a: number, c: number, y: number, steps: readonly (readonly [h: number, out: number, c: number])[]): number => { let at = y; for (const [h, o, col] of steps) { box(f, F, -a - o, a + o, at, at + h, -c - o, c + o, col); at += h; } return at; };
