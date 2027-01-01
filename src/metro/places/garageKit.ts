// A parking garage as the casinos of the north side have them (Santa Fe Station, Aliante): open decks of plain concrete, rows of parked cars behind the parapets, more cars on the
// topmost deck, lamps on masts up there, shafts for the stairs on its corners, bent ramps; and the posters of the cinemas that stand beside them.
import { shade } from '../../districts/civicKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import { Frame, box, hangCell, solid } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { fill, type } from '../../districts/placeKit.ts';
import { inside, once, sides } from './valleyKit.ts';
import type { Works } from './valleyKit.ts';

export interface Garage {
  /** Its outline in the district's numbers. */
  readonly ring: readonly P2[];
  /** How many decks lie over the ground, and how far apart they are. */
  readonly decks: number;
  readonly pitch: number;
  readonly wall: number;
  readonly edge: number;
  /** Metres between two piers. */
  readonly step?: number;
  /** A side of it that another house leans on (the middle of it): plain wall, no openings. */
  readonly shut?: (x: number, z: number) => boolean;
  /** A place on the topmost deck that is no stall: a ramp, a shaft. */
  readonly out?: (x: number, z: number) => boolean;
  /** Masts with two lamps, in the district's numbers. */
  readonly masts?: readonly P2[];
}

const PAINT = [0x8d2f2a, 0xc9ccd0, 0x34455a, 0xe4e2dc, 0x2b2c2e, 0x9a8a6a, 0x56636b] as const;

/** A parked car seen from a street away: body, cabin, roof. */
export function parked(f: Faces, x: number, z: number, y: number, yaw: number, i: number): void {
  const C = new Frame(x, z, yaw);
  const c = PAINT[(i * 5) % PAINT.length];
  box(f, C, -0.88, 0.88, y + 0.22, y + 0.88, -2.15, 2.15, c, false);
  box(f, C, -0.76, 0.76, y + 0.88, y + 1.38, -1.35, 0.95, shade(c, 0.45), false);
  box(f, C, -0.72, 0.72, y + 1.38, y + 1.44, -1.15, 0.7, c, false);
}

export function garage(w: Works, o: Garage): void {
  const { b, k, lit } = w;
  const { ring, decks, pitch, step: want = 9 } = o;
  const top = decks * pitch;
  footprintColliders(b, ring, 0, top + 1);
  // two bays: the noses of parked cars over the parapet, strips of light under the slab
  const bays = [0, 1].map((v) => once(k, `deck${v}`, 150, 66, (g, x, y, dark) => {
    const s = g.createLinearGradient(0, 0, 0, y);
    s.addColorStop(0, dark ? '#d2ac70' : '#54504a'); s.addColorStop(0.5, dark ? '#7f6746' : '#36332f'); s.addColorStop(1, '#201e1c');
    g.fillStyle = s; g.fillRect(0, 0, x, y);
    for (let j = 0; j < 2; j++) fill(g, dark ? '#fff0cc' : '#8f8a7e', x * (0.2 + j * 0.5), y * 0.1, x * 0.12, 3);
    for (let j = 0; j < 3; j++) {
      if ((j + v) % 3 === 2) continue;
      const [c, p, q, r] = [x * (0.18 + j * 0.32), y * 0.46, y * 0.7, x * 0.125];
      g.fillStyle = ['#7d2c28', '#a9adb2', '#33435a', '#d6d2c8', '#2a2b2d'][(j * 2 + v * 3) % 5];
      g.beginPath(); g.moveTo(c - r * 0.7, p + 4); g.quadraticCurveTo(c, p - 4, c + r * 0.7, p + 4); g.lineTo(c + r, q); g.lineTo(c + r * 1.1, y); g.lineTo(c - r * 1.1, y); g.lineTo(c - r, q); g.closePath(); g.fill();
      g.fillStyle = dark ? '#3a3226' : '#1c2228';
      g.beginPath(); g.moveTo(c - r * 0.6, p + 6); g.quadraticCurveTo(c, p, c + r * 0.6, p + 6); g.lineTo(c + r * 0.8, q - 1); g.lineTo(c - r * 0.8, q - 1); g.closePath(); g.fill();
      for (const t of [-1, 1]) fill(g, '#e8e2d0', c + t * r * 0.8 - r * 0.17, q + y * 0.1, r * 0.34, y * 0.06);
    }
  }));
  for (const { F, l } of sides(ring)) {
    const a = l / 2;
    if (o.shut?.(F.x, F.z)) { box(lit, F, -a, a, 0, top + 1, -0.3, 0.02, o.wall, false); continue; }
    const n = Math.max(1, Math.round(l / want));
    const step = l / n;
    const seen = l > 5;
    for (let r = 0; r < decks; r++) {
      const y = r * pitch;
      if (seen) for (let j = 0; j < n; j++) hangCell(k.art, bays[(j + r) % 2], F, -a + (j + 0.5) * step, y + 1, step, pitch - 1.3, 0.02);
      // (the slab and its parapet are one band; a groove runs along it)
      box(lit, F, -a, a, y ? y - 0.4 : 0, y + 1.05, -0.2, 0.3, o.wall);
      if (y) box(w.plain, F, -a, a, y + 0.28, y + 0.38, 0.3, 0.32, o.edge, false);
    }
    if (seen) for (let j = 0; j <= n; j++) box(lit, F, Math.max(-a, -a + j * step - 0.36), Math.min(a, -a + j * step + 0.36), 0, top, 0.02, 0.42, o.wall, false);
    box(lit, F, -a, a, top - 0.4, top + 0.86, -0.25, 0.3, o.wall); box(lit, F, -a, a, top + 0.86, top + 1, -0.3, 0.36, o.edge);
  }
  w.plain.flat(ring, top, true, 0xa9a49b);
  // stalls and cars under the sky
  const cars = new Faces();
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  const [x0, x1, z0, z1] = [Math.min(...xs) + 5, Math.max(...xs) - 5, Math.min(...zs) + 4, Math.max(...zs) - 4];
  const rows = Math.max(1, Math.round((z1 - z0) / 9.4));
  for (let r = 0; r <= rows; r++) for (let i = 0; x0 + i * 2.8 < x1; i++) {
    const [x, z] = [x0 + i * 2.8, z0 + (r * (z1 - z0)) / rows];
    if (![[-1.6, -3], [1.6, -3], [1.6, 3], [-1.6, 3]].every(([p, q]) => inside(x + p, z + q, ring)) || o.out?.(x, z)) continue;
    cars.flat([[x - 1.45, z - 2.5], [x - 1.35, z - 2.5], [x - 1.35, z + 2.5], [x - 1.45, z + 2.5]], top + 0.02, true, 0xd8d4c8);
    if ((i * 7 + r * 5) % 11 < 2) parked(cars, x, z, top, r % 2 ? 0 : Math.PI, i + r * 3);
  }
  cars.mesh(b, forecourt(b), false);
  for (const [x, z] of o.masts ?? []) {
    k.metal.post(x, z, 0.2, top, top + 0.6, 0x8a857c, 8);
    k.metal.post(x, z, 0.07, top + 0.6, top + 6.6, 0x4a4540, 6);
    const M = new Frame(x, z, 0);
    box(k.metal, M, -1.1, 1.1, top + 6.6, top + 6.7, -0.06, 0.06, 0x4a4540, false);
    for (const s of [-1, 1]) { box(k.metal, M, s * 1.1 - 0.4, s * 1.1 + 0.4, top + 6.62, top + 6.8, -0.2, 0.2, 0x4a4540, false); box(k.lamp, M, s * 1.1 - 0.34, s * 1.1 + 0.34, top + 6.56, top + 6.62, -0.16, 0.16, 0xfff0cf); }
  }
}

/** A shaft with stairs or a lift on a garage's corner. */
export function shaft(w: Works, F: Frame, a: number, c: number, high: number, wall: number, edge: number): void {
  box(w.lit, F, -a, a, 0, high - 0.3, -c, c, wall, false);
  box(w.lit, F, -a - 0.12, a + 0.12, high - 0.3, high, -c - 0.12, c + 0.12, edge);
  for (let q = 0; q < 4; q++) { const [m, v] = q % 2 ? [c, a] : [a, c]; const S = F.turn(0, 0, q); for (let y = 3; y < high - 2; y += 3) box(w.k.lamp, S, -m * 0.3, m * 0.3, y, y + 0.16, v, v + 0.05, 0xffe2b0, false); }
  solid(w.b, F, -a, a, -c, c, 0, high, true);
}

/** A ramp along a bent line, its parapets, solid up to its deck. */
export function ramp(w: Works, line: readonly P2[], wide: number, high: number, wall: number, trim: number): void {
  const { b, lit } = w;
  const n = line.length - 1;
  const edge = (i: number, d: number): P2 => { const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [line[i][0] - ((q[1] - p[1]) / l) * d, line[i][1] + ((q[0] - p[0]) / l) * d]; };
  for (let i = 1; i <= n; i++) {
    const [y0, y1] = [((i - 1) / n) * high, (i / n) * high];
    const P = (j: number, d: number, y: number): P3 => { const [x, z] = edge(j, d); return [x, y, z]; };
    for (const s of [-1, 1]) {
      const d = (s * wide) / 2;
      const o = d + s * 0.3;
      const face = (e: number, lo0: number, lo1: number, flip: boolean): void => { const q: P3[] = [P(i - 1, e, lo0), P(i, e, lo1), P(i, e, y1 + 1), P(i - 1, e, y0 + 1)]; const [A, B, C, D] = flip ? [q[1], q[0], q[3], q[2]] : q; lit.quad(A, B, C, D, wall, 0, 1, 0, 1); };
      face(o, 0, 0, s < 0); face(d, y0, y1, s > 0);
      const t: P3[] = [P(i - 1, d, y0 + 1), P(i, d, y1 + 1), P(i, o, y1 + 1), P(i - 1, o, y0 + 1)];
      const [A, B, C, D] = s > 0 ? [t[3], t[2], t[1], t[0]] : t;
      lit.quad(A, B, C, D, trim, 0, 1, 0, 1); lit.quad(D, C, B, A, trim, 0, 1, 0, 1);
    }
    w.plain.quad(P(i - 1, wide / 2, y0), P(i, wide / 2, y1), P(i, -wide / 2, y1), P(i - 1, -wide / 2, y0), 0x8f8a82, 0, 1, 0, 1);
    w.plain.quad(P(i - 1, -wide / 2, y0), P(i, -wide / 2, y1), P(i, wide / 2, y1), P(i - 1, wide / 2, y0), 0x8f8a82, 0, 1, 0, 1);
    const pts = [edge(i - 1, wide / 2), edge(i, wide / 2), edge(i, -wide / 2), edge(i - 1, -wide / 2)];
    footprintColliders(b, pts, 0, y1 + 2.4);
  }
}

// ---- the cinemas beside them

/** One of four films that are on, in a gold frame, lit after dark. */
export const poster = (k: Kit, i: number) => once(k, `film${i % 4}`, 80, 118, (g, x, y, dark) => {
  const [bg, fg, top, low] = [['#2a3f68', '#ffd98a', 'NINE', 'RETAKES'], ['#6a1f2c', '#ffe9c8', 'THE GOOD', 'THE FAT'], ['#1f5a52', '#e8f4b0', 'LANE', 'SEVEN'], ['#553069', '#ffc4e0', 'GONE WITH', 'THE TUNA']][i % 4];
  fill(g, '#c9a24a', 0, 0, x, y); fill(g, bg, 4, 4, x - 8, y - 8);
  if (dark) { const s = g.createRadialGradient(x / 2, y * 0.42, 4, x / 2, y * 0.42, y * 0.6); s.addColorStop(0, 'rgba(255,240,200,0.55)'); s.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = s; g.fillRect(4, 4, x - 8, y - 8); }
  g.fillStyle = fg; g.beginPath(); g.arc(x / 2, y * 0.42, x * 0.28, 0, 7); g.fill();
  g.fillStyle = '#17120f'; g.beginPath(); g.ellipse(x / 2, y * 0.53, x * 0.2, x * 0.17, 0, 0, 7); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x / 2 + s * x * 0.19, y * 0.5); g.lineTo(x / 2 + s * x * 0.17, y * 0.34); g.lineTo(x / 2 + s * x * 0.03, y * 0.43); g.fill(); }
  type(g, top, x / 2, y * 0.11, x * 0.8, y * 0.09, { color: fg }); type(g, low, x / 2, y * 0.79, x * 0.84, y * 0.12, { color: fg }); type(g, 'NOW SHOWING, BARELY', x / 2, y * 0.92, x * 0.76, y * 0.05, { color: fg });
});
