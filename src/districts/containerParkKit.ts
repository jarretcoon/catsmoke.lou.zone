// The building blocks of Downtown Container Park: a corrugated container with an open front, its decks and stairs, and solids that lie askew to the map.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Kit } from '../world/interiorKit.ts';
import { BOARD, WINDOW } from './containerParkArt.ts';
import { DECK_Y, local, type Pt } from './containerParkPlan.ts';
import { spans } from './heroNynyKit.ts';

const PI = Math.PI;
export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export interface Looks {
  /** Painted sheet steel, vertex coloured. */
  paint: THREE.MeshStandardMaterial;
  /** Dull things: timber, cloth, concrete. */
  plain: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  windows: THREE.MeshStandardMaterial;
  boards: THREE.MeshStandardMaterial;
  bulb: THREE.MeshStandardMaterial;
  planks: THREE.MeshStandardMaterial;
}

/** A plane cut from a sheet: `box` is [u0, v0, u1, v1] of the picture. */
export function cut(w: number, h: number, box: readonly [number, number, number, number]): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, box[0] + uv.getX(i) * (box[2] - box[0]), box[1] + uv.getY(i) * (box[3] - box[1]));
  return g;
}
const windowOf = (i: number, share = 1): readonly [number, number, number, number] => [0, 1 - (i + 1) / WINDOW.rows, share, 1 - i / WINDOW.rows];
export const boardOf = (i: number): readonly [number, number, number, number] => {
  const [a, r] = [i % BOARD.columns, Math.floor(i / BOARD.columns)];
  return [a / BOARD.columns, 1 - (r + 1) / BOARD.rows, (a + 1) / BOARD.columns, 1 - r / BOARD.rows];
};

/** A corrugated wall `w` by `h` round the origin, looking at +z. */
export function ribbed(w: number, h: number, deep = 0.042): THREE.BufferGeometry {
  const n = Math.max(2, Math.round(w / 0.3));
  const s = w / n;
  const line: Pt[] = [];
  for (let i = 0; i < n; i++) for (const [t, d] of [[0.06, 0], [0.4, 0], [0.56, -deep], [0.9, -deep]] as const) line.push([-w / 2 + (i + t) * s, d]);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const at = pos.length / 3;
    const [[x0, z0], [x1, z1]] = [line[i], line[i + 1]];
    pos.push(x0, -h / 2, z0, x1, -h / 2, z1, x1, h / 2, z1, x0, h / 2, z0);
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Solid ground or walls over a (u, v) ring, in slices fine enough for something that lies askew. */
export function solidRing(b: DistrictBuilder, ring: readonly Pt[], y0: number, y1: number, wall: boolean, step = 0.6): void {
  const p = ring.map(([u, v]) => local(u, v));
  const [lo, hi] = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
  const n = Math.max(1, Math.ceil((hi - lo) / step));
  const d = (hi - lo) / n;
  for (let i = 0; i < n; i++) for (const [x0, x1] of spans(p, lo + (i + 0.5) * d)) if (x1 - x0 > 0.05) b.collider(x0, x1, lo + i * d, lo + (i + 1) * d, y0, y1, wall);
}

/** A thin solid line from one (u, v) to another: a railing, a fence. */
export function solidLine(b: DistrictBuilder, [u0, v0]: Pt, [u1, v1]: Pt, y0: number, y1: number, half = 0.22): void {
  const n = Math.max(1, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / (half * 2.4)));
  for (let i = 0; i <= n; i++) {
    const [x, z] = local(u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n);
    b.collider(x - half, x + half, z - half, z + half, y0, y1);
  }
}

export interface Box {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  readonly color: number;
  readonly face?: 1 | -1;
}

/** Steel containers side by side as one unit, `h` high from `y`: ribbed on every side but the open front (`face`), which has its posts and its lintel only. */
export function container(k: Kit, m: Looks, c: Box, y: number, h: number, front = true): void {
  const { u0, u1, v0, v1, color, face } = c;
  const [mu, mv, wu, wv] = [(u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0];
  const edge = new THREE.Color(color).multiplyScalar(0.72).getHex();
  const side = (u: number, v: number, w: number, ry: number): void => k.add(ribbed(w - 0.2, h - 0.3), m.paint, color, u, y + h / 2, v, ry);
  side(mu, v0 + 0.03, wu, PI);
  side(mu, v1 - 0.03, wu, 0);
  if (!(front && face === 1)) side(u1 - 0.03, mv, wv, PI / 2);
  if (!(front && face === -1)) side(u0 + 0.03, mv, wv, -PI / 2);
  k.box(m.paint, color, mu, y + h - 0.05, mv, wu - 0.04, 0.06, wv - 0.04);
  k.box(m.paint, edge, mu, y + 0.09, mv, wu - 0.08, 0.1, wv - 0.08);
  for (const yy of [y + 0.08, y + h - 0.08]) {
    for (const v of [v0, v1]) k.box(m.paint, edge, mu, yy, v, wu + 0.02, 0.15, 0.09);
    for (const u of [u0, u1]) k.box(m.paint, edge, u, yy, mv, 0.09, 0.15, wv + 0.02);
  }
  // a post where one container ends and the next begins, with its cast corners
  const n = Math.max(1, Math.round(wv / 2.6));
  for (const u of [u0, u1]) {
    for (let i = 0; i <= n; i++) {
      const v = v0 + (wv * i) / n;
      k.box(m.paint, edge, u, y + h / 2, v, 0.12, h, i % n ? 0.16 : 0.12);
      for (const yy of [y + 0.09, y + h - 0.09]) k.box(m.iron, 0x3a3c3e, u, yy, v, 0.17, 0.17, 0.2);
    }
  }
}

/** A shop's front in the open side: the lit room behind glass, its board over it, a counter or a door. `sheet` is its place on the boards. */
export function shopFront(k: Kit, m: Looks, c: Box & { readonly window: number }, sheet: number, y: number, h: number, night = 0xffffff): void {
  const w = c.v1 - c.v0;
  const at = c.face === 1 ? c.u1 : c.u0;
  k.at(at, y, (c.v0 + c.v1) / 2, c.face === 1 ? PI / 2 : -PI / 2, () => {
    const glass = h - 0.98;
    k.add(cut(w - 0.3, glass, windowOf(c.window, Math.min(1, w / 7.4))), m.windows, night, 0, 0.18 + glass / 2, -0.32);
    // the reveal: floor, head and cheeks
    k.box(m.plain, 0x6a5a48, 0, 0.16, -0.14, w - 0.2, 0.06, 0.4);
    k.box(m.plain, 0x2a2c2f, 0, 0.18 + glass + 0.05, -0.14, w - 0.2, 0.1, 0.4);
    k.box(m.paint, c.color, 0, h - 0.46, -0.02, w - 0.1, 0.62, 0.08);
    const bw = Math.min(w - 0.5, 3.6);
    k.box(m.iron, 0x1c1d1f, 0, h - 0.46, 0.08, bw + 0.1, 0.64, 0.1);
    k.add(cut(bw, 0.56, boardOf(sheet)), m.boards, 0xffffff, 0, h - 0.46, 0.14);
    for (const s of [-1, 1]) {
      // two gooseneck lamps over the board
      k.box(m.iron, 0x1c1d1f, s * bw * 0.3, h - 0.08, 0.2, 0.03, 0.03, 0.34);
      k.cyl(m.iron, 0x1c1d1f, s * bw * 0.3, h - 0.12, 0.36, 0.03, 0.12, 0.1, 10);
      k.cyl(m.bulb, 0xffe2b0, s * bw * 0.3, h - 0.18, 0.36, 0.06, 0.06, 0.03, 10);
    }
    if (c.window === 0) {
      // served over a counter: a shelf, a till, a jar, the awning
      k.box(m.plain, 0x8b5e34, 0, 0.55, 0.02, w - 0.5, 1.02, 0.12);
      k.box(m.plain, 0xd8c7a4, 0, 1.08, 0.12, w - 0.4, 0.07, 0.46);
      k.box(m.iron, 0x22262b, -w * 0.28, 1.24, 0.1, 0.34, 0.26, 0.05, 0, -0.35);
      k.cyl(m.plain, 0xb8d4dc, w * 0.24, 1.22, 0.12, 0.08, 0.08, 0.22, 10);
      for (let i = 0; i < 3; i++) k.cyl(m.plain, [0xc8362a, 0xe8b82a, 0x3f7a3a][i], w * 0.34 + i * 0.1, 1.2, 0.18, 0.018, 0.034, 0.2, 8);
      const n = Math.max(4, Math.round((w - 0.2) / 0.36));
      for (let i = 0; i < n; i++) k.box(m.plain, i % 2 ? 0xf4efe4 : c.color, -(w - 0.2) / 2 + ((i + 0.5) * (w - 0.2)) / n, h - 0.94, 0.42, (w - 0.2) / n, 0.03, 0.92, 0, 0.42);
    } else {
      // a glass door at one end, and what stands by it
      const x = w * 0.3;
      for (const s of [-1, 1]) k.box(m.iron, 0x1c1d1f, x + s * 0.5, 0.18 + glass / 2, -0.24, 0.07, glass, 0.07);
      k.box(m.iron, 0xb8bcc0, x - 0.34, 1.1, -0.17, 0.03, 0.62, 0.05);
      k.box(m.plain, 0x3a342e, x, 0.12, 0.34, 1.1, 0.03, 0.66);
    }
  });
}

/** A walk along the upper fronts on steel posts, planked, with a railing round it but at the stairs (`gaps`: [v or u from, to] along the front and the ends). */
export function deck(b: DistrictBuilder, k: Kit, m: Looks, [u0, u1, v0, v1]: readonly [number, number, number, number], open: 1 | -1, stairs: { u0: number; u1: number; to: number }): void {
  const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
  const floor = new THREE.PlaneGeometry(u1 - u0, v1 - v0).rotateX(-PI / 2);
  const uv = floor.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (u1 - u0)) / 1.2, (uv.getY(i) * (v1 - v0)) / 1.2);
  k.add(floor, m.planks, 0xffffff, mu, DECK_Y + 0.004, mv);
  k.box(m.iron, 0x44484c, mu, DECK_Y - 0.12, mv, u1 - u0, 0.22, v1 - v0);
  solidRing(b, rect(u0, u1, v0, v1), DECK_Y - 0.24, DECK_Y, false);
  const edge = open === 1 ? u1 - 0.06 : u0 + 0.06;
  const n = Math.round((v1 - v0) / 5);
  for (let i = 0; i <= n; i++) {
    const v = v0 + 0.1 + ((v1 - v0 - 0.2) * i) / n;
    k.box(m.iron, 0x3b3f43, edge, (DECK_Y - 0.2) / 2, v, 0.14, DECK_Y - 0.2, 0.14);
    const [x, z] = local(edge, v);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, DECK_Y - 0.3, true);
  }
  rail(b, k, m, [edge, v0], [edge, v1], DECK_Y);
  for (const v of [v0 + 0.05, v1 - 0.05]) {
    if (Math.abs(v - stairs.to) < 0.5) {
      if (stairs.u0 - u0 > 0.5) rail(b, k, m, [u0, v], [stairs.u0, v], DECK_Y);
      if (u1 - stairs.u1 > 0.5) rail(b, k, m, [stairs.u1, v], [u1, v], DECK_Y);
    } else rail(b, k, m, [u0, v], [u1, v], DECK_Y);
  }
}

/** An iron railing between two (u, v), a metre high. */
export function rail(b: DistrictBuilder, k: Kit, m: Looks, p: Pt, q: Pt, y: number, solid = true): void {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
  k.at((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, ry, () => {
    k.box(m.iron, 0x26282b, 0, 1.02, 0, long, 0.05, 0.06);
    k.box(m.iron, 0x26282b, 0, 0.12, 0, long, 0.04, 0.04);
    const n = Math.max(2, Math.round(long / 0.17));
    for (let i = 0; i <= n; i++) k.box(m.iron, 0x26282b, -long / 2 + (long * i) / n, i % 9 ? 0.57 : 0.52, 0, i % 9 ? 0.018 : 0.05, i % 9 ? 0.9 : 1.04, i % 9 ? 0.018 : 0.05);
  });
  if (solid) solidLine(b, p, q, y, y + 1.05);
}

/** Open steel stairs along v, `from` its foot `to` its top at the deck. */
export function stairs(b: DistrictBuilder, k: Kit, m: Looks, s: { u0: number; u1: number; from: number; to: number }): void {
  const n = 16;
  const run = (s.to - s.from) / n;
  const mu = (s.u0 + s.u1) / 2;
  for (let i = 0; i < n; i++) {
    const y = ((i + 1) * DECK_Y) / n;
    const [a, c] = [s.from + i * run, s.from + (i + 1) * run];
    k.box(m.planks, 0xffffff, mu, y - 0.03, (a + c) / 2, s.u1 - s.u0 - 0.1, 0.05, Math.abs(run) + 0.03);
    solidRing(b, rect(s.u0, s.u1, Math.min(a, c), Math.max(a, c)), i < 6 ? 0 : y - 0.35, y, false, 0.4);
  }
  const long = Math.hypot(s.to - s.from, DECK_Y);
  const slope = Math.atan2(DECK_Y, Math.abs(s.to - s.from)) * Math.sign(s.to - s.from);
  for (const u of [s.u0 + 0.02, s.u1 - 0.02]) {
    k.box(m.iron, 0x3b3f43, u, DECK_Y / 2 - 0.12, (s.from + s.to) / 2, 0.05, 0.26, long, 0, -slope);
    k.box(m.iron, 0x26282b, u, DECK_Y / 2 + 0.95, (s.from + s.to) / 2, 0.05, 0.05, long, 0, -slope);
    for (let i = 0; i <= 8; i++) k.box(m.iron, 0x26282b, u, (i * DECK_Y) / 8 + 0.46, s.from + ((s.to - s.from) * i) / 8, 0.025, 0.98, 0.025);
  }
}
