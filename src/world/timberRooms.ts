import * as THREE from 'three';
import { glowMat, vcMat, type Kit } from './interiorKit';

/*
 * Rooms of logs and stone (silvertonInterior.ts, samsTownInterior.ts): a round log between two points, a truss across a room, a pillar of river stones, a wall of ledgestone, a
 * bare tree that reaches under the ceiling, a square bowl of amber glass on rods, a lantern. The ones outside are metro/places/timberKit.ts.
 */

type V3 = readonly [number, number, number];
/** The same number for the same three, 0 to 1. */
export const pick = (i: number, j: number, s: number): number => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

/** A round log from `a` to `b`, `r` thick at its foot and `r1` at its end. */
export function log(k: Kit, a: V3, b: V3, r: number, c: number, n = 7, r1 = r, rough = 0.7): void {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = d.length();
  const g = new THREE.CylinderGeometry(r1, r, l, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.multiplyScalar(1 / l)));
  k.add(g, vcMat(rough), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** A truss of logs across a room, in the frame it is drawn in: from -half to half along x, its lower log at y0, its top at y1. */
export function roomTruss(k: Kit, half: number, y0: number, y1: number, r: number, c: number, bays = 6): void {
  log(k, [-half, y0, 0], [half, y0, 0], r, c);
  log(k, [-half, y1, 0], [half, y1, 0], r * 0.85, c);
  for (let i = 0; i < bays; i++) {
    const [u0, u1] = [-half + (i * 2 * half) / bays, -half + ((i + 1) * 2 * half) / bays];
    log(k, i % 2 ? [u0, y0, 0] : [u0, y1, 0], i % 2 ? [u1, y1, 0] : [u1, y0, 0], r * 0.6, c, 6);
    if (i) log(k, [u0, y0, 0], [u0, y1, 0], r * 0.6, c, 6);
    if (i) k.box(vcMat(0.5, 0.5), 0x2a241e, u0, y0, 0, 0.34, r * 2.4, r * 2.3);
  }
}

/** A round pillar of river stones, `r` thick, `h` high. */
export function riverStones(k: Kit, x: number, z: number, r: number, h: number, cols: readonly number[], seed = 1): void {
  k.cyl(vcMat(0.95), 0x5a5048, x, h / 2, z, r * 0.9, r * 0.94, h, 12);
  const rows = Math.round(h / 0.27);
  for (let j = 0; j < rows; j++) {
    const n = Math.round((r * 6.28) / 0.34);
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5 + pick(i, j, seed) * 0.3) / n) * Math.PI * 2;
      const s = 0.8 + pick(j, i, seed + 3) * 0.4;
      k.add(new THREE.IcosahedronGeometry(0.17 * s, 0).scale(1.05, 0.82, 0.62), vcMat(0.9), cols[Math.floor(pick(i, j, seed + 7) * cols.length)], x + Math.sin(a) * r * 0.92, (j + 0.5) * (h / rows), z + Math.cos(a) * r * 0.92, a, 0, pick(i, j, seed + 9) * 0.6);
    }
  }
  k.cyl(vcMat(0.8), 0x8a8074, x, h + 0.05, z, r + 0.1, r + 0.12, 0.1, 14);
}

/** Flat stones stacked against a wall that looks to +z of the frame it is drawn in. */
export function ledgeWall(k: Kit, u0: number, u1: number, y0: number, y1: number, d: number, cols: readonly number[], seed = 1): void {
  let y = y0;
  for (let j = 0; y < y1 - 0.05; j++) {
    const h = Math.min(y1 - y, 0.13 + pick(j, 1, seed) * 0.1);
    let u = u0;
    for (let i = 0; u < u1 - 0.02; i++) {
      const w = Math.min(u1 - u, 0.26 + pick(i, j, seed + 2) * 0.5);
      const out = d * (0.65 + pick(i, j, seed + 5) * 0.35);
      k.box(vcMat(0.92), cols[Math.floor(pick(i, j, seed + 8) * cols.length)], u + w / 2, y + h / 2, out / 2, w - 0.012, h - 0.012, out);
      u += w;
    }
    y += h;
  }
}

/** A tree without leaves, grey as driftwood: from `y0` it forks and reaches out under a ceiling at `top`. */
export function bareTree(k: Kit, x: number, y0: number, z: number, top: number, r: number, c: number, seed: number, reach = 2.4): void {
  const rise = top - y0;
  const limb = (p: V3, a: number, up: number, l: number, w: number, depth: number, s: number): void => {
    const q: V3 = [p[0] + Math.cos(a) * Math.cos(up) * l, Math.min(top - 0.1, p[1] + Math.sin(up) * l), p[2] + Math.sin(a) * Math.cos(up) * l];
    log(k, p, q, w, c, depth > 1 ? 7 : 5, w * 0.62, 0.85);
    if (!depth) return;
    for (let i = 0; i < 2 + (depth > 1 ? 1 : 0); i++) limb(q, a + (i - (depth > 1 ? 1 : 0.5)) * 0.95 + (pick(i, depth, s) - 0.5) * 0.5, Math.max(0.12, up * (0.5 + pick(depth, i, s + 2) * 0.55)), l * (0.62 + pick(i, s, 4) * 0.2), w * 0.58, depth - 1, s + i * 3 + 1);
  };
  const crook: V3 = [x + (pick(seed, 1, 1) - 0.5) * 0.3, y0 + rise * 0.42, z + (pick(seed, 2, 1) - 0.5) * 0.3];
  log(k, [x, y0 - 0.05, z], crook, r, c, 9, r * 0.78, 0.85);
  for (let i = 0; i < 4; i++) limb(crook, (i / 4) * Math.PI * 2 + seed, 0.95 - pick(i, seed, 6) * 0.3, rise * 0.3 + reach * 0.16, r * 0.55, 2, seed * 7 + i);
}

/** A shallow bowl of amber glass, square, in a frame of dark iron, on four rods. */
export function amberBowl(k: Kit, x: number, y: number, z: number, s: number, cy: number, glow = 0xf0a040): void {
  const iron = vcMat(0.5, 0.5);
  k.add(new THREE.CylinderGeometry(s, s * 0.16, s * 0.42, 4, 1, true).rotateY(Math.PI / 4), glowMat(), glow, x, y, z);
  k.add(new THREE.CylinderGeometry(s * 0.98, s * 0.98, 0.02, 4).rotateY(Math.PI / 4), glowMat(), 0xffe0a4, x, y + s * 0.2, z);
  const w = s * Math.SQRT1_2;
  for (const q of [-1, 1]) { k.box(iron, 0x2c1e14, x, y + s * 0.21, z + q * w, w * 2 + 0.06, 0.05, 0.06); k.box(iron, 0x2c1e14, x + q * w, y + s * 0.21, z, 0.06, 0.05, w * 2 + 0.06); }
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    log(k, [x + a * w, y + s * 0.21, z + c * w], [x + a * w * 0.16, y - s * 0.21, z + c * w * 0.16], 0.018, 0x2c1e14, 4);
    log(k, [x + a * w, y + s * 0.21, z + c * w], [x + a * 0.05, Math.min(cy, y + s * 1.3), z + c * 0.05], 0.012, 0x2c1e14, 4);
  }
  for (const t of [0.35, 0.68]) for (const q of [-1, 1]) { const [e, yy] = [w * (0.16 + 0.84 * t) + 0.004, y - s * 0.21 + s * 0.42 * t]; k.box(iron, 0x3a2614, x, yy, z + q * e, e * 2, 0.018, 0.012); k.box(iron, 0x3a2614, x + q * e, yy, z, 0.012, 0.018, e * 2); }
  k.box(iron, 0x2c1e14, x, y - s * 0.23, z, s * 0.22, 0.05, s * 0.22);
  if (cy > y + s * 1.3) k.cyl(iron, 0x2c1e14, x, (cy + y + s * 1.3) / 2, z, 0.018, 0.018, cy - y - s * 1.3, 5);
}

/** An iron lantern that hangs from a log or stands on a post. */
export function lamp(k: Kit, x: number, y: number, z: number, s = 1, glow = 0xffc878): void {
  k.box(glowMat(), glow, x, y, z, 0.16 * s, 0.26 * s, 0.16 * s);
  for (const a of [-1, 1]) for (const c of [-1, 1]) k.box(vcMat(0.5, 0.5), 0x241c16, x + a * 0.09 * s, y, z + c * 0.09 * s, 0.025 * s, 0.3 * s, 0.025 * s);
  k.box(vcMat(0.5, 0.5), 0x241c16, x, y - 0.16 * s, z, 0.24 * s, 0.03 * s, 0.24 * s);
  k.add(new THREE.ConeGeometry(0.2 * s, 0.14 * s, 4).rotateY(Math.PI / 4), vcMat(0.5, 0.5), 0x241c16, x, y + 0.22 * s, z);
}
