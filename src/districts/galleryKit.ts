// The open galleries of the old motels: three floors of doors behind thin posts, black iron rails and flat arches. One side of a house at a time, walked
// with the outside on the right. World metres.
import { Faces } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import type { Cell, Sheet } from './placeKit.ts';
import type { Place } from './rowGeo.ts';

/** The outline with every side moved inward by its own distance, `d[i]` from corner i to the next; its corners must be corners, not points on a line. */
export function indent(ring: readonly P[], d: readonly number[]): P[] {
  const n = ring.length;
  let area = 0;
  ring.forEach((p, i) => (area += p[0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * p[1]));
  const s = Math.sign(area);
  const line = ring.map((p, i) => {
    const q = ring[(i + 1) % n];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    return { x: p[0] - uz * s * d[i], z: p[1] + ux * s * d[i], ux, uz };
  });
  return line.map((b, i) => {
    const a = line[(i + n - 1) % n];
    const k = a.ux * b.uz - a.uz * b.ux;
    const t = ((b.x - a.x) * b.uz - (b.z - a.z) * b.ux) / k;
    return [a.x + a.ux * t, a.z + a.uz * t];
  });
}

export interface Gallery {
  readonly wall: Faces;
  readonly slab: Faces;
  readonly post: Faces;
  readonly under: Faces;
  readonly sheet: Sheet;
  readonly rail: Cell;
  readonly o: Place;
}
export interface GalleryPlan {
  readonly deep: number;
  readonly bay: number;
  readonly floors: readonly number[];
  readonly eaves: number;
  /** Which floors have arches between their posts. */
  readonly arched: readonly number[];
  readonly rise: number;
  /** Metres left out at the start and the end of the side, for the wall that ends it. */
  readonly ends?: readonly [number, number];
  /** Where it starts, on top of a floor without one. */
  readonly from?: number;
  /** How many bays the picture of the wall covers. */
  readonly rooms?: number;
  /** Bays whose rail is left out, where a stair comes up. */
  readonly gaps?: readonly number[];
}

/** Draws one side; returns where its posts stand. */
export function gallery(g: Gallery, a: P, c: P, p: GalleryPlan): P[] {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const [nx, nz] = [-uz, ux];
  const [e0, e1] = p.ends ?? [0, 0];
  const from = p.from ?? 0;
  const rooms = p.rooms ?? 1;
  const above = p.floors.filter((y) => y > 0.1);
  const at = (s: number, out: number): P => [a[0] + ux * s + nx * out, a[1] + uz * s + nz * out];
  const v = (s: number, y: number, out: number): V => {
    const q = at(s, out);
    return [q[0], y, q[1]];
  };
  const n = Math.max(1, Math.round((l - e0 - e1) / p.bay));
  const w = (l - e0 - e1) / n;
  const T = 0.24;
  // the wall behind, with its doors and windows, and the two short walls that end the gallery
  g.wall.band([at(e0, -p.deep), at(l - e1, -p.deep)], from, p.eaves, w * rooms, p.eaves, { whole: rooms, from: from / p.eaves });
  g.post.band([at(e0, 0), at(e0, -p.deep)], from, p.eaves, 4, 4, { flip: true });
  g.post.band([at(l - e1, -p.deep), at(l - e1, 0)], from, p.eaves, 4, 4, { flip: true });
  for (const y of [...above, p.eaves]) {
    const top = y === p.eaves ? y + 0.3 : y;
    g.slab.band([at(e0, 0.06), at(l - e1, 0.06)], top - 0.3, top, 4, 4);
    const ring = [at(e0, 0.06), at(l - e1, 0.06), at(l - e1, -p.deep), at(e0, -p.deep)];
    g.under.deck(ring, top - 0.3, 4, true);
    if (y !== p.eaves) g.slab.deck(ring, top, 4);
  }
  const posts: P[] = [];
  for (let i = 0; i <= n; i++) {
    const s = e0 + i * w;
    const q = at(Math.min(l - e1 - T / 2, Math.max(e0 + T / 2, s)), -T / 2);
    g.post.bar(q[0], q[1], ux, uz, T / 2, T / 2, from, p.eaves);
    posts.push(q);
  }
  const K = 7;
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [e0 + i * w + T / 2, e0 + (i + 1) * w - T / 2];
    const [mid, half] = [(s0 + s1) / 2, (s1 - s0) / 2];
    for (const f of p.arched) {
      const top = (p.floors[f + 1] ?? p.eaves + 0.3) - 0.3;
      const arc = Array.from({ length: K + 1 }, (_, k): readonly [number, number] => {
        const t = (k / K) * Math.PI;
        return [mid - Math.cos(t) * half, top - 0.12 - p.rise + Math.sin(t) * p.rise];
      });
      for (let k = 0; k < K; k++) {
        const [[m0, y0], [m1, y1]] = [arc[k], arc[k + 1]];
        g.slab.quad(v(m0, y0, 0), v(m1, y1, 0), v(m1, top, 0), v(m0, top, 0));
        g.slab.quad(v(m1, y1, -T), v(m0, y0, -T), v(m0, top, -T), v(m1, top, -T));
        g.under.quad(v(m0, y0, -T), v(m1, y1, -T), v(m1, y1, 0), v(m0, y0, 0));
      }
    }
    if (!p.gaps?.includes(i)) for (const y of above) for (const back of [false, true]) {
      const [b0, b1] = back ? [s1, s0] : [s0, s1];
      const q = (s: number, h: number): V => {
        const r = v(s, h, -T / 2);
        return [r[0] - g.o.x, r[1], r[2] - g.o.z];
      };
      g.sheet.quad(g.rail, q(b0, y + 1.05), q(b1, y + 1.05), q(b1, y + 0.02), q(b0, y + 0.02));
    }
  }
  return posts;
}

/** A tall front of ribbed metal that leans back over a side: `out` before it at the foot, `lean` further back at the top, closed at its ends and behind. */
export function leanTo(f: Faces, close: Faces, a: P, c: P, o: { y0: number; y1: number; out: number; lean: number; back: number; tile: number }): void {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const v = (s: number, y: number, out: number): V => [a[0] + ux * s - uz * out, y, a[1] + uz * s + ux * out];
  const [y0, y1, near, far] = [o.y0, o.y1, o.out, o.out - o.lean];
  f.quad(v(0, y0, near), v(l, y0, near), v(l, y1, far), v(0, y1, far), 0, l / o.tile, 0, Math.hypot(o.lean, y1 - y0) / o.tile);
  close.quad(v(0, y0, -o.back), v(0, y0, near), v(0, y1, far), v(0, y1, -o.back));
  close.quad(v(l, y0, near), v(l, y0, -o.back), v(l, y1, -o.back), v(l, y1, far));
  close.quad(v(l, y0, -o.back), v(0, y0, -o.back), v(0, y1, -o.back), v(l, y1, -o.back));
  close.quad(v(0, y1, far), v(l, y1, far), v(l, y1, -o.back), v(0, y1, -o.back));
  close.quad(v(l, y0, near), v(0, y0, near), v(0, y0, -o.back), v(l, y0, -o.back));
}
