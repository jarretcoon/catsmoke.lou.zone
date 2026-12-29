// The Diamond Inn's pink elephant, by the Boulevard since 1964: concrete painted pink, ears spread, the trunk down and up again, white tusks, a blue eye that has seen
// everything. After photographs (Review-Journal and KLAS, 2023); 13.5 ft (4.1 m) to the tops of its ears. Built from loops of points into a building's part.
import { lin } from './buildingGen.ts';
import type { Part } from './buildingGen.ts';

type V3 = readonly [number, number, number];
/** A loop round (f forward, y up, s to its left): how wide it is across and how tall. */
type Loop = readonly [f: number, y: number, s: number, across: number, tall: number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** `forward`: where it looks, a direction on the ground. */
export function pinkElephant(p: Part, x: number, z: number, forward: readonly [number, number]): void {
  const l = Math.hypot(...forward);
  const [fx, fz] = [forward[0] / l, forward[1] / l];
  const place = ([f, y, s]: V3): V3 => [x + fx * f + fz * s, y, z + fz * f - fx * s];
  const turn = ([f, y, s]: V3): V3 => [fx * f + fz * s, y, fz * f - fx * s];
  const put = (at: V3, n: V3, c: V3): number => {
    p.pos.push(...place(at)); p.nrm.push(...turn(n)); p.uv.push(0, 0); p.col.push(...c);
    return p.pos.length / 3 - 1;
  };
  /** A triangle with its face toward `n`. */
  const face = (a: number, b: number, c: number, n: V3): void => {
    const at = (i: number): V3 => [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]];
    p.idx.push(...(dot(cross(sub(at(b), at(a)), sub(at(c), at(a))), turn(n)) >= 0 ? [a, b, c] : [a, c, b]));
  };
  const PINK = lin(0xd4568f);
  const DARK = lin(0xb5447a);
  const IVORY = lin(0xf0ece0);
  /** A skin over loops, round where it turns; closed with a flat end where asked. */
  const skin = (loops: readonly Loop[], n: number, c: V3, ends: readonly [boolean, boolean] = [true, true], end: V3 = c): void => {
    const mid = loops.map(([f, y, s]): V3 => [f, y, s]);
    const pts = loops.map(([, , , across, tall], i) => {
      const t = unit(sub(mid[Math.min(i + 1, loops.length - 1)], mid[Math.max(i - 1, 0)]));
      const side: V3 = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : unit(cross([0, 1, 0], Math.abs(t[1]) > 0.98 ? [1, 0, 0] : t));
      const up = unit(cross(t, side));
      return Array.from({ length: n }, (_, k): V3 => { const a = (k / n) * Math.PI * 2; const [u, v] = [Math.cos(a) * across, Math.sin(a) * tall]; return [mid[i][0] + side[0] * u + up[0] * v, mid[i][1] + side[1] * u + up[1] * v, mid[i][2] + side[2] * u + up[2] * v]; });
    });
    const out = (i: number, k: number): V3 => {
      const along = sub(pts[Math.min(i + 1, pts.length - 1)][k], pts[Math.max(i - 1, 0)][k]);
      const round = sub(pts[i][(k + 1) % n], pts[i][(k + n - 1) % n]);
      const q = unit(cross(round, along));
      return dot(q, sub(pts[i][k], mid[i])) < 0 ? [-q[0], -q[1], -q[2]] : q;
    };
    const ids = pts.map((r, i) => r.map((q, k) => put(q, out(i, k), c)));
    for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      const q = out(i, k);
      face(ids[i][k], ids[i][m], ids[i + 1][m], q);
      face(ids[i][k], ids[i + 1][m], ids[i + 1][k], q);
    }
    for (const [on, i, j] of [[ends[0], 0, 1], [ends[1], pts.length - 1, pts.length - 2]] as const) if (on) {
      const q = unit(sub(mid[i], mid[j]));
      const m = put(mid[i], q, end);
      const rim = pts[i].map((v) => put(v, q, end));
      rim.forEach((v, k) => face(m, v, rim[(k + 1) % n], q));
    }
  };

  skin([[-1.95, 2.25, 0, 0.3, 0.35], [-1.85, 2.28, 0, 0.66, 0.74], [-1.5, 2.32, 0, 0.92, 1], [-0.9, 2.36, 0, 1.05, 1.12], [-0.1, 2.36, 0, 1.08, 1.1], [0.6, 2.46, 0, 0.98, 1.02], [1.1, 2.68, 0, 0.78, 0.9], [1.5, 2.9, 0, 0.6, 0.7]], 16, PINK, [true, false]);
  // the head with its two bumps, running down into the trunk, which comes up again at the end
  skin([[1.05, 3.02, 0, 0.42, 0.45], [1.3, 3.16, 0, 0.7, 0.72], [1.7, 3.22, 0, 0.78, 0.8], [2.1, 3.12, 0, 0.7, 0.72], [2.42, 2.88, 0, 0.54, 0.54], [2.66, 2.56, 0, 0.42, 0.4], [2.84, 2.2, 0, 0.33, 0.32], [3.02, 1.88, 0, 0.28, 0.27], [3.26, 1.68, 0, 0.245, 0.24], [3.54, 1.68, 0, 0.22, 0.22], [3.76, 1.88, 0, 0.2, 0.2], [3.88, 2.18, 0, 0.185, 0.185], [3.93, 2.46, 0, 0.18, 0.18], [3.94, 2.56, 0, 0.23, 0.23]], 14, PINK, [true, true], lin(0x3a1426));
  for (const [f, s, deep] of [[0.86, 0.52, 2.2], [0.86, -0.52, 2.2], [-1.12, 0.58, 2.1], [-1.12, -0.58, 2.1]] as const) {
    skin([[f, deep, s, 0.46, 0.5], [f, 1.4, s, 0.4, 0.42], [f + 0.02, 0.8, s, 0.35, 0.36], [f + 0.02, 0.28, s, 0.36, 0.37], [f + 0.04, 0, s, 0.42, 0.44]], 12, PINK, [false, false]);
    for (const a of [-0.6, 0, 0.6]) skin([[f + 0.04 + Math.cos(a) * 0.38, 0.02, s + Math.sin(a) * 0.38, 0.1, 0.1], [f + 0.03 + Math.cos(a) * 0.36, 0.13, s + Math.sin(a) * 0.36, 0.075, 0.075], [f + 0.02 + Math.cos(a) * 0.33, 0.19, s + Math.sin(a) * 0.33, 0.02, 0.02]], 6, IVORY, [false, true]);
  }
  for (const s of [1, -1]) {
    skin([[2.3, 2.62, s * 0.42, 0.13, 0.13], [2.5, 2.34, s * 0.5, 0.135, 0.135]], 8, PINK, [false, true]);
    skin([[2.48, 2.36, s * 0.49, 0.105, 0.105], [2.7, 2, s * 0.56, 0.09, 0.09], [2.96, 1.66, s * 0.58, 0.065, 0.065]], 8, IVORY, [false, true]);
    // the eye: a white ball in a socket, blue, a dot
    skin([[1.98, 3.3, s * 0.62, 0.17, 0.17], [2.0, 3.3, s * 0.72, 0.15, 0.15]], 10, DARK, [false, true]);
    skin([[2.02, 3.3, s * 0.71, 0.11, 0.11], [2.04, 3.3, s * 0.745, 0.075, 0.075]], 10, IVORY, [false, true]);
    skin([[2.04, 3.3, s * 0.74, 0.05, 0.05], [2.045, 3.3, s * 0.755, 0.045, 0.045]], 8, lin(0x2f6fb8), [false, true]);
    skin([[2.045, 3.3, s * 0.75, 0.022, 0.022], [2.05, 3.3, s * 0.763, 0.018, 0.018]], 6, lin(0x101010), [false, true]);
    // the ear: a sail from the side of the head, out and a little back, its edge in waves
    const rays = 18;
    const rings = 4;
    for (const back of [false, true]) {
      const at = (i: number, r: number): V3 => {
        const a = -1.5 + (i / rays) * 2.95;
        const reach = (1.22 + 0.16 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(i * 1.9)) * r;
        return [1.62 - 0.42 * r * r + 0.07 * r * Math.sin(i * 1.3) - (back ? 0.07 : 0), 3.14 + Math.sin(a) * reach * 0.86, s * (0.58 + Math.cos(a) * reach)];
      };
      const n: V3 = unit([back ? -1 : 1, 0, s * (back ? -0.45 : 0.45)]);
      const ids = Array.from({ length: rays + 1 }, (_, i) => Array.from({ length: rings + 1 }, (_q, k) => {
        const r = 0.12 + (0.88 * k) / rings;
        const q = unit(cross(sub(at(i + 0.4, r), at(i - 0.4, r)), sub(at(i, r + 0.05), at(i, r - 0.05))));
        return put(at(i, r), dot(q, n) < 0 ? [-q[0], -q[1], -q[2]] : q, back ? DARK : PINK);
      }));
      for (let i = 0; i < rays; i++) for (let k = 0; k < rings; k++) { face(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], n); face(ids[i][k], ids[i + 1][k + 1], ids[i][k + 1], n); }
    }
  }
  skin([[-1.9, 2.5, 0, 0.09, 0.09], [-2.12, 2.1, 0, 0.065, 0.065], [-2.16, 1.6, 0, 0.05, 0.05], [-2.12, 1.4, 0, 0.1, 0.1], [-2.1, 1.12, 0, 0.03, 0.03]], 7, DARK);
}
