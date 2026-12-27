// What the small casinos off the Strip share (the OYO, the Mardi Gras, the Stage Door, the Gold Spike, Dotty's, the Cabana Bar): a door in a straight wall
// with its glass leaves, walls that leave room for it, a mansard roof round a building, painted boards by their middle, umbrellas and loungers.
// World metres; every picture is painted by day and by night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { Faces, once, outward } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import type { Pile } from './heroNynyKit.ts';
import { Sheet, fill } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import type { Place } from './rowGeo.ts';

/** A door in a wall: its middle on the wall's face, the way out of it, half its width, its height. */
export interface Gate {
  readonly x: number;
  readonly z: number;
  readonly out: P;
  readonly half: number;
  readonly h: number;
}

/** A place by a door: `s` metres to the right of its middle for whoever comes in, `out` metres before it (behind it below zero). */
export const by = (d: Gate, s: number, out: number): P => [d.x + d.out[1] * s + d.out[0] * out, d.z - d.out[0] * s + d.out[1] * out];

/** A picture's own run of numbers, the same on every visit. */
export const run = (seed: number) => {
  let s = seed;
  return (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

export type Paint = (g: Ctx, w: number, h: number, dark: boolean) => void;

/** A painted wall of its own, by day and by night, made once in a district. */
export function look(b: DistrictBuilder, name: string, w: number, h: number, paint: Paint, o: { rough?: number; night?: number; metal?: number; repeat?: boolean } = {}): THREE.MeshStandardMaterial {
  return once(b, name, () => {
    const [map, emissiveMap] = [false, true].map((dark) => picture(b, w, h, (g) => {
      paint(g, w, h, dark);
      paintNow(g);
    }, o.repeat ?? true));
    return lit(b, { map, emissiveMap, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0 }, 0, o.night ?? 0.7);
  });
}

const sheets = new WeakMap<DistrictBuilder, Sheet>();
/** One sheet for every painted board of a place; its last piece paints it (`yield* boards(b).build(...)`). */
export function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}

/** Hangs a painted piece upright by its middle, `w` by `h` metres. (ux, uz): to the reader's right (north walls -1,0; south 1,0; east 0,-1; west 0,1). */
export function hang(sheet: Sheet, o: Place, cell: Cell, at: V, ux: number, uz: number, w: number, h: number): void {
  const p = (k: number, y: number): V => [at[0] - o.x + ux * k, at[1] + y, at[2] - o.z + uz * k];
  sheet.quad(cell, p(-w / 2, h / 2), p(w / 2, h / 2), p(w / 2, -h / 2), p(-w / 2, -h / 2));
}

/** A box along the axes, given by its sides. */
export function box(f: Faces, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, tile = 4): void {
  f.bar((x0 + x1) / 2, (z0 + z1) / 2, 1, 0, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1, tile);
}

/** A stretch of wall seen from the right of whoever walks from `a` to `c`, with room left for the doors in it. `u`, `v`: metres its picture covers. */
export function wall(f: Faces, a: P, c: P, y0: number, y1: number, u: number, v: number, gates: readonly Gate[] = []): void {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const on = (s: number): P => [a[0] + ux * s, a[1] + uz * s];
  let from = 0;
  for (const g of [...gates].sort((p, q) => (p.x - q.x) * ux + (p.z - q.z) * uz)) {
    const s = (g.x - a[0]) * ux + (g.z - a[1]) * uz;
    f.band([on(from), on(s - g.half)], y0, y1, u, v);
    if (g.h < y1) f.band([on(s - g.half), on(s + g.half)], g.h, y1, u, v, { from: (g.h - y0) / v });
    from = s + g.half;
  }
  f.band([on(from), c], y0, y1, u, v);
}

/** The outline moved `d` metres in from every side (an outward ring; corners of any angle). */
export function inset(ring: readonly P[], d: number): P[] {
  const n = ring.length;
  return ring.map((p, i) => {
    const [a, c] = [ring[(i + n - 1) % n], ring[(i + 1) % n]];
    const unit = (x: number, z: number): P => {
      const l = Math.hypot(x, z) || 1;
      return [x / l, z / l];
    };
    // (an outward ring has its outside on the right: the inside is to the left of each side)
    const [e, f] = [unit(p[0] - a[0], p[1] - a[1]), unit(c[0] - p[0], c[1] - p[1])];
    const [m, k] = [[e[1] + f[1], -e[0] - f[0]], 1 + e[0] * f[0] + e[1] * f[1]];
    return [p[0] + (m[0] / Math.max(0.3, k)) * d, p[1] + (m[1] / Math.max(0.3, k)) * d];
  });
}

/** A mansard: the slope of a roof all round an outline, from its eaves at y0 to its top at y1, leaning in by `lean`. Returns the ring at the top. */
export function mansard(f: Faces, ring: readonly P[], y0: number, y1: number, lean: number, tile: number): P[] {
  const low = outward(ring);
  const top = inset(low, lean);
  const up = Math.hypot(lean, y1 - y0);
  low.forEach((p, i) => {
    const j = (i + 1) % low.length;
    const w = Math.hypot(low[j][0] - p[0], low[j][1] - p[1]);
    if (w < 0.05) return;
    f.quad([p[0], y0, p[1]], [low[j][0], y0, low[j][1]], [top[j][0], y1, top[j][1]], [top[i][0], y1, top[i][1]], 0, w / tile, 0, up / tile);
  });
  return top;
}

/** Standing-seam metal, four metres of it: a rib every half metre. */
export const seam = (b: DistrictBuilder, name: string, day: string, rib: string, night: string): THREE.MeshStandardMaterial => look(b, name, 256, 256, (g, w, h, dark) => {
  fill(g, dark ? night : day, 0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    fill(g, dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.24)', i * 32, 0, 3, h);
    fill(g, dark ? 'rgba(0,0,0,0.4)' : rib, i * 32 + 3, 0, 4, h);
  }
}, { rough: 0.5, metal: 0.15, night: 0.5 });

/** A plastered wall, 8 metres by 8: joints, a darker foot, lamps on the ground that wash it at night in `wash`. */
export const stucco = (b: DistrictBuilder, name: string, day: string, joint: string, night: string, wash?: string): THREE.MeshStandardMaterial => look(b, name, 256, 256, (g, w, h, dark) => {
  fill(g, dark ? night : day, 0, 0, w, h);
  if (dark && wash) {
    const up = g.createLinearGradient(0, h, 0, 0);
    up.addColorStop(0, wash);
    up.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = up;
    g.fillRect(0, 0, w, h);
  }
  const r = run(77);
  for (let i = 0; i < 260; i++) fill(g, r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)', r() * w, r() * h, 6, 4);
  fill(g, dark ? 'rgba(0,0,0,0.25)' : joint, 0, 0, w, 2);
  fill(g, dark ? 'rgba(0,0,0,0.25)' : joint, 0, h / 2, w, 2);
  fill(g, dark ? 'rgba(0,0,0,0.25)' : joint, 0, 0, 2, h);
});

/** A pair of glass doors, 2.3 metres by the door's height: a lit room behind them at night. */
export const leaves = (b: DistrictBuilder, name: string, frame: string, room: string): THREE.MeshStandardMaterial => look(b, name, 256, 384, (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dark ? room : '#5b717b');
  sky.addColorStop(1, dark ? '#7a5634' : '#243037');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  if (!dark) {
    g.fillStyle = 'rgba(196,220,232,0.28)';
    g.beginPath();
    g.moveTo(0, h * 0.7);
    g.lineTo(w * 0.7, 0);
    g.lineTo(w, 0);
    g.lineTo(w * 0.25, h);
    g.lineTo(0, h);
    g.fill();
  }
  for (const x of [0, w / 2 - 7, w / 2 + 1, w - 7]) fill(g, frame, x, 0, 7, h);
  fill(g, frame, 0, 0, w, 9);
  fill(g, frame, 0, h - 26, w, 26);
  for (const x of [w / 2 - 22, w / 2 + 16]) fill(g, '#d9dcdc', x, h * 0.46, 6, h * 0.26);
}, { rough: 0.2, metal: 0.2, night: 0.8 });

/** The leaves of a door, a hand behind the wall (the room behind takes them away when it is there: src/gameplay/insides.ts), and the frame round them. */
export function doorOf(d: Gate, glass: Faces, trim: Faces, post = 0.12): void {
  const pairs = Math.max(1, Math.round((d.half * 2) / 2.3));
  glass.band([by(d, -d.half, -0.08), by(d, d.half, -0.08)], 0, d.h, (d.half * 2) / pairs, d.h, { whole: 1 });
  const [ax, az] = [Math.abs(d.out[0]), Math.abs(d.out[1])];
  for (const s of [-d.half - post / 2, d.half + post / 2]) {
    const [x, z] = by(d, s, 0.05);
    trim.bar(x, z, ax, az, 0.1, post / 2, 0, d.h + post);
  }
  const [x, z] = by(d, 0, 0.05);
  trim.bar(x, z, az, ax, d.half + post, 0.1, d.h, d.h + post);
}

/** An umbrella: eight panels in two colours, seen from above and below, on a pole. */
export function umbrella(o: Place, x: number, z: number, y0: number, r: number, one: Faces, two: Faces, poles: Pile): void {
  const pts = Array.from({ length: 8 }, (_, i): P => [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r]);
  for (let i = 0; i < 8; i++) {
    const [p, q] = [pts[i], pts[(i + 1) % 8]];
    const f = i % 2 ? one : two;
    f.tri([p[0], y0 + 2.25, p[1]], [x, y0 + 2.9, z], [q[0], y0 + 2.25, q[1]]);
    f.tri([p[0], y0 + 2.25, p[1]], [q[0], y0 + 2.25, q[1]], [x, y0 + 2.9, z]);
  }
  poles.bar(new THREE.Vector3(x - o.x, y0, z - o.z), new THREE.Vector3(x - o.x, y0 + 2.85, z - o.z), 0.045, 5);
}

/** A lounger anybody can lie on, its head toward (hx, hz), one of the four winds. */
export function lounger(b: DistrictBuilder, o: Place, x: number, z: number, hx: number, hz: number, cloth: Faces): void {
  cloth.bar(x - hx * 0.25, z - hz * 0.25, Math.abs(hx), Math.abs(hz), 0.72, 0.34, 0.24, 0.38, 4);
  const s = 0.34;
  const [a, c] = [0.47, 0.95];
  const at = (n: number, k: number, y: number): V => [x + hx * n + hz * k, y, z + hz * n - hx * k];
  cloth.quad(at(a, -s, 0.38), at(a, s, 0.38), at(c, s, 0.84), at(c, -s, 0.84));
  cloth.quad(at(a, s, 0.38), at(a, -s, 0.38), at(c, -s, 0.84), at(c, s, 0.84));
  const [ex, ez] = [Math.abs(hx) * 0.95 + Math.abs(hz) * s, Math.abs(hz) * 0.95 + Math.abs(hx) * s];
  b.collider(x - o.x - ex, x - o.x + ex, z - o.z - ez, z - o.z + ez, 0, 0.38, true);
  b.seat({ kind: 'lounger', x: x - o.x - hx * 0.1, y: 0, z: z - o.z - hz * 0.1, h: 0.4, yaw: Math.atan2(-hx, -hz), furniture: true, reach: 1.5 });
}

/** The black shape of a palm, painted: its foot at (x, y), `h` pixels tall, leaning over by `lean`. */
export function palmShape(g: Ctx, x: number, y: number, h: number, lean: number, color: string): void {
  g.strokeStyle = g.fillStyle = color;
  g.lineCap = 'round';
  const [tx, ty] = [x + lean, y - h];
  g.lineWidth = h * 0.045;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + lean * 0.15, y - h * 0.6, tx, ty);
  g.stroke();
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 0.5 + ((i - (n - 1) / 2) / n) * Math.PI * 1.75;
    const r = h * (0.36 + ((i * 7) % 5) * 0.02);
    const [ex, ey] = [tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.7 + r * 0.32];
    const [mx, my] = [tx + Math.cos(a) * r * 0.55, ty + Math.sin(a) * r * 0.7 - r * 0.08];
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(mx, my - r * 0.14, ex, ey);
    g.quadraticCurveTo(mx, my + r * 0.2, tx, ty);
    g.fill();
  }
}

/** An outline with a hole in it as one ring, so that a deck can be cut from it (a pool in its terrace). */
export function keyhole(outer: readonly P[], hole: readonly P[]): P[] {
  const area = (r: readonly P[]): number => r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0);
  const h = Math.sign(area(outer)) === Math.sign(area(hole)) ? [...hole].reverse() : [...hole];
  let [i0, j0, best] = [0, 0, Infinity];
  outer.forEach((p, i) => h.forEach((q, j) => {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < best) [i0, j0, best] = [i, j, d];
  }));
  return [...outer.slice(0, i0 + 1), ...h.slice(j0), ...h.slice(0, j0 + 1), ...outer.slice(i0)];
}

/** A ring of `n` points about a middle, its radius going from `r` to `r2` and back (a star when they differ). */
export const round = (x: number, z: number, r: number, n = 20, r2 = r): P[] => Array.from({ length: n }, (_, i): P => {
  const [a, d] = [(i / n) * Math.PI * 2, i % 2 ? r2 : r];
  return [x + Math.cos(a) * d, z + Math.sin(a) * d];
});

/** A garden table under an umbrella with four plastic chairs anybody can sit on; the table itself is solid. */
export function gardenTable(b: DistrictBuilder, O: Place, x: number, z: number, one: Faces, two: Faces, plastic: Faces, poles: Pile, turn = 0.4): void {
  umbrella(O, x, z, 0, 1.5, one, two, poles);
  plastic.deck(round(x, z, 0.55, 14), 0.72, 4);
  plastic.band(round(x, z, 0.55, 14), 0.67, 0.72, 4, 4, { closed: true });
  b.collider(x - O.x - 0.42, x - O.x + 0.42, z - O.z - 0.42, z - O.z + 0.42, 0, 0.72, true);
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    const [cx, cz] = [x + ux * 1.05, z + uz * 1.05];
    plastic.bar(cx, cz, ux, uz, 0.23, 0.23, 0.4, 0.45, 4);
    plastic.bar(cx + ux * 0.23, cz + uz * 0.23, ux, uz, 0.03, 0.23, 0.45, 0.86, 4);
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) poles.bar(new THREE.Vector3(cx - O.x + (ux * s - uz * t) * 0.2, 0, cz - O.z + (uz * s + ux * t) * 0.2), new THREE.Vector3(cx - O.x + (ux * s - uz * t) * 0.19, 0.42, cz - O.z + (uz * s + ux * t) * 0.19), 0.02, 4);
    b.seat({ kind: 'chair', x: cx - O.x, y: 0, z: cz - O.z, h: 0.46, yaw: Math.atan2(-ux, -uz), furniture: true, reach: 1.4 });
  }
}
