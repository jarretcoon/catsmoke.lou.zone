// Marble people for fountains, gates and halls: Augustus with his arm raised, a goddess and a senator in their folds, the Winged Victory that stands at the
// fountains of Caesars Palace, and the sea god with his horses from the front of the Forum Shops. Each is modelled standing on y 0, facing +z, one unit high, then sized. Three.js only for its geometry classes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Figure = 'augustus' | 'goddess' | 'senator' | 'victory' | 'oceanus' | 'seahorse' | 'horse';
type V = readonly [x: number, y: number, z: number];
/** One height of a body: how wide and deep it is there, where its middle is, and how deep the cloth folds. */
type Row = readonly [y: number, rx: number, rz: number, cx: number, cz: number, fold: number];

const TAU = Math.PI * 2;
const bump = (x: number, at: number, w: number): number => Math.exp(-(((x - at) / w) ** 2));
const apart = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const FRONT = Math.PI / 2;

class Stone {
  private readonly parts: THREE.BufferGeometry[] = [];
  private readonly fine: boolean;
  constructor(fine: boolean) {
    this.fine = fine;
  }

  /** A closed skin over rings of points, from the lowest up; each ring runs from x round by z. */
  loft(rings: readonly V[][]): void {
    const n = rings[0].length;
    const pos: number[] = [];
    for (const ring of rings) for (const p of ring) pos.push(p[0], p[1], p[2]);
    const idx: number[] = [];
    for (let i = 0; i + 1 < rings.length; i++) {
      for (let j = 0; j < n; j++) {
        const a = i * n + j;
        const b = i * n + ((j + 1) % n);
        idx.push(a, b + n, b, a, a + n, b + n);
      }
    }
    for (const top of [false, true]) {
      const first = top ? (rings.length - 1) * n : 0;
      const mid = [0, 0, 0];
      for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) mid[k] += pos[(first + j) * 3 + k] / n;
      const m = pos.length / 3;
      pos.push(mid[0], mid[1], mid[2]);
      for (let j = 0; j < n; j++) {
        const p = first + j;
        const q = first + ((j + 1) % n);
        if (top) idx.push(m, q, p);
        else idx.push(m, p, q);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.parts.push(g);
  }

  /** A limb, a strand of cloth or a feather: round (or flattened) along a smooth path. */
  limb(path: readonly V[], r: readonly number[], n = 8, steps = 3, flat = 1): void {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const count = (path.length - 1) * steps;
    const first = curve.getTangent(0);
    const side = Math.abs(first.y) > 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const rings: V[][] = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const p = curve.getPoint(t);
      const along = curve.getTangent(t);
      side.addScaledVector(along, -side.dot(along)).normalize(); // (carried along, so it never twists)
      const other = side.clone().cross(along);
      const k = t * (r.length - 1);
      const lo = Math.min(r.length - 2, Math.floor(k));
      const rad = r[lo] + (r[lo + 1] - r[lo]) * (k - lo);
      rings.push(
        Array.from({ length: n }, (_, j): V => {
          const c = Math.cos((j / n) * TAU) * rad;
          const s = Math.sin((j / n) * TAU) * rad * flat;
          return [p.x + side.x * c + other.x * s, p.y + side.y * c + other.y * s, p.z + side.z * c + other.z * s];
        }),
      );
    }
    this.loft(rings);
  }

  /** A body in cloth: `shape` pushes the surface out (or in) at an angle and height. */
  body(rows: readonly Row[], n: number, folds: number, shape: (a: number, y: number) => number): void {
    this.loft(
      rows.map(([y, rx, rz, cx, cz, fold]) =>
        Array.from({ length: n }, (_, j): V => {
          const a = (j / n) * TAU;
          const f = 1 + fold * (1.25 * Math.cos(folds * a + 1.1 * Math.sin(5 * y)) + 0.5 * Math.cos(5 * a + 2.5 * y));
          const out = shape(a, y);
          return [cx + Math.cos(a) * (rx * f + out), y, cz + Math.sin(a) * (rz * f + out)];
        }),
      ),
    );
  }

  /** A head `s` high from chin to crown, its chin at (x, y, z). */
  head(x: number, y: number, z: number, s: number, hair: 'curls' | 'bun' | 'beard', fine: boolean): void {
    const n = fine ? 32 : 16;
    const rows = fine ? 20 : 10;
    const rings: V[][] = [];
    for (let i = 0; i <= rows; i++) {
      const t = 0.004 + 0.992 * (1 - Math.cos((Math.PI * i) / rows)) * 0.5;
      const low = clamp((0.55 - t) / 0.55);
      const high = clamp((t - 0.55) / 0.45);
      const w = 0.35 * Math.sqrt(Math.max(0.004, 1 - low ** 2.6)) * (1 - 0.2 * low) * Math.sqrt(Math.max(0.004, 1 - high * high));
      const nose = t < 0.36 ? 0 : t < 0.42 ? (t - 0.36) / 0.06 : clamp((0.66 - t) / 0.24);
      rings.push(
        Array.from({ length: n }, (_, j): V => {
          const a = (j / n) * TAU;
          const d = Math.abs(apart(a, FRONT));
          let out = 0.1 * nose * bump(d, 0, 0.17) + 0.022 * bump(t, 0.65, 0.035) * bump(d, 0, 0.6) + 0.026 * bump(t, 0.24, 0.035) * bump(d, 0, 0.26);
          out += 0.03 * bump(t, 0.06, 0.06) * bump(d, 0, 0.32) - 0.05 * bump(t, 0.565, 0.045) * bump(d, 0.42, 0.2) - 0.012 * bump(t, 0.32, 0.03) * bump(d, 0, 0.2);
          const cover = Math.max(clamp((d - 1.02) / 0.22) * clamp((t - 0.24) / 0.1), clamp((t - 0.8 + 0.04 * Math.cos(7 * a)) / 0.05));
          out += cover * (0.05 + 0.02 * Math.sin(10 * a + 3 * Math.sin(16 * t)) * Math.cos(21 * t + 2 * a));
          if (hair === 'beard') out += (0.07 + 0.02 * Math.sin(12 * a + 15 * t)) * clamp((0.3 - t) / 0.12) * clamp((1.5 - d) / 0.4) * clamp(t / 0.05);
          const deep = Math.sin(a) > 0 ? 1.18 : 1.34;
          return [x + Math.cos(a) * s * (w + out), y + t * s, z + Math.sin(a) * s * (w * deep + out)];
        }),
      );
    }
    this.loft(rings);
    if (hair === 'bun') this.limb([[x, y + s * 0.62, z - s * 0.42], [x, y + s * 0.6, z - s * 0.6], [x, y + s * 0.56, z - s * 0.74]], [s * 0.1, s * 0.2, s * 0.08], 10, 3);
    // a laurel wreath
    const leaves = fine ? 16 : 7;
    for (let i = 0; i < leaves; i++) {
      const a = FRONT + 0.22 + ((TAU - 0.44) * i) / (leaves - 1);
      const at = (q: number, up: number): V => [x + Math.cos(q) * s * 0.365, y + s * (0.77 + up), z + Math.sin(q) * s * (Math.sin(q) > 0 ? 0.41 : 0.45)];
      this.limb([at(a, i % 2 ? 0.05 : -0.04), at(a + 0.13, i % 2 ? 0.08 : -0.02), at(a + 0.27, i % 2 ? 0.07 : 0.01)], [s * 0.012, s * (fine ? 0.055 : 0.09), s * 0.006], fine ? 5 : 4, 1, 0.45);
    }
  }

  /** An arm from the shoulder (`s` 1 = his left) through elbow and wrist to the fingertips. */
  arm(s: 1 | -1, wide: number, elbow: V, wrist: V, tip: V, thick = 1): void {
    this.limb([[s * wide * 0.45, 0.785, 0], [s * wide * 0.97, 0.762, 0], elbow, wrist], [0.024 * thick, 0.035 * thick, 0.027 * thick, 0.017 * thick], this.fine ? 10 : 6, this.fine ? 4 : 2);
    const at = (t: number, up: number, out: number): V => [wrist[0] + (tip[0] - wrist[0]) * t + s * out, wrist[1] + (tip[1] - wrist[1]) * t + up, wrist[2] + (tip[2] - wrist[2]) * t];
    if (!this.fine) return this.limb([wrist, at(0.4, 0, 0), at(1, 0, 0)], [0.015, 0.021, 0.008], 5, 1, 0.6);
    this.limb([wrist, at(0.35, 0, 0), at(0.62, 0, 0)], [0.015, 0.021, 0.017], 8, 2, 0.6);
    for (const f of [-1, 0, 1]) this.limb([at(0.5, f * 0.011, 0), at(0.8, f * 0.013, 0), at(1 - Math.abs(f) * 0.08, f * 0.012, 0)], [0.007, 0.0065, 0.004], 5, 1);
    this.limb([at(0.2, 0.012, -0.008), at(0.45, 0.03, -0.012), at(0.62, 0.036, -0.012)], [0.008, 0.008, 0.005], 5, 1);
  }

  /** Cloth gathered into a few strands side by side. */
  drape(path: readonly V[], r: number, strands: number, dx: number, dy: number, dz: number, fine: boolean): void {
    const n = fine ? strands : Math.min(2, strands);
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      this.limb(path.map((p): V => [p[0] + dx * k, p[1] + dy * k, p[2] + dz * k]), [r * 0.7, r, r * 1.05, r, r * 0.6], fine ? 8 : 5, fine ? 3 : 2);
    }
  }

  take(h: number): THREE.BufferGeometry {
    const all = mergeGeometries(this.parts, false);
    for (const g of this.parts) g.dispose();
    all.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(all.getAttribute('position').count * 2), 2));
    return all.scale(h, h, h);
  }
}

const DRAPED: readonly Row[] = [
  [0, 0.128, 0.108, 0, 0, 0.15], [0.012, 0.142, 0.12, 0, 0, 0.17], [0.06, 0.13, 0.108, 0, 0, 0.16], [0.16, 0.117, 0.096, 0.004, 0, 0.13], [0.28, 0.109, 0.089, 0.01, 0.006, 0.1],
  [0.4, 0.108, 0.084, 0.014, 0.004, 0.07], [0.49, 0.11, 0.08, 0.014, 0, 0.045], [0.56, 0.096, 0.068, 0.006, 0, 0.035], [0.615, 0.08, 0.057, 0, 0.002, 0.045], [0.665, 0.088, 0.064, -0.002, 0.005, 0.03],
  [0.715, 0.096, 0.069, -0.002, 0.005, 0.02], [0.765, 0.102, 0.061, 0, 0, 0.015], [0.8, 0.094, 0.05, 0, -0.004, 0.008], [0.82, 0.062, 0.044, 0, -0.005, 0], [0.838, 0.036, 0.036, 0, -0.003, 0], [0.88, 0.033, 0.033, 0, 0.004, 0],
];
const CUIRASS: readonly Row[] = [
  [0.5, 0.098, 0.074, 0, 0, 0], [0.55, 0.092, 0.069, 0, 0, 0], [0.575, 0.09, 0.067, 0, 0, 0], [0.6, 0.089, 0.066, 0, 0.002, 0], [0.625, 0.091, 0.067, 0, 0.002, 0], [0.65, 0.096, 0.069, 0, 0.004, 0], [0.675, 0.102, 0.071, 0, 0.004, 0], [0.7, 0.109, 0.074, 0, 0.004, 0], [0.722, 0.114, 0.075, 0, 0.004, 0], [0.745, 0.118, 0.074, 0, 0.002, 0],
  [0.78, 0.116, 0.062, 0, -0.002, 0], [0.806, 0.094, 0.05, 0, -0.004, 0], [0.824, 0.064, 0.046, 0, -0.004, 0], [0.84, 0.041, 0.04, 0, -0.002, 0], [0.88, 0.038, 0.037, 0, 0.004, 0],
];
const TUNIC: readonly Row[] = [[0.35, 0.112, 0.094, 0, 0.004, 0.13], [0.36, 0.118, 0.099, 0, 0.004, 0.13], [0.43, 0.112, 0.09, 0, 0.002, 0.1], [0.5, 0.104, 0.08, 0, 0, 0.06], [0.55, 0.095, 0.07, 0, 0, 0.02]];
const WINDBLOWN: readonly Row[] = [
  [0, 0.1, 0.15, 0, -0.08, 0.2], [0.02, 0.112, 0.162, 0, -0.08, 0.24], [0.1, 0.106, 0.142, 0, -0.056, 0.22], [0.21, 0.102, 0.116, 0, -0.024, 0.17], [0.33, 0.106, 0.095, 0.004, 0.006, 0.12], [0.44, 0.108, 0.084, 0.006, 0.02, 0.075],
  [0.53, 0.096, 0.071, 0.002, 0.028, 0.06], [0.6, 0.081, 0.06, 0, 0.034, 0.05], [0.66, 0.088, 0.066, 0, 0.04, 0.03], [0.72, 0.096, 0.071, 0, 0.044, 0.02], [0.77, 0.098, 0.06, 0, 0.044, 0.01], [0.81, 0.07, 0.046, 0, 0.042, 0], [0.832, 0.034, 0.03, 0, 0.044, 0],
];

/** The chest and belly, on a breastplate or bare. */
const muscles = (a: number, y: number): number => {
  const d = Math.abs(apart(a, FRONT));
  return 0.02 * bump(y, 0.725, 0.026) * bump(d, 0.44, 0.3) - 0.01 * bump(d, 0, 0.1) * bump(y, 0.66, 0.1) + 0.008 * bump(d, 0.24, 0.17) * Math.max(0, Math.cos((y - 0.6) * 130)) * bump(y, 0.61, 0.05);
};

/** A horse rearing out of the water, its hind part a fish's: one unit from the water to its ears. */
function seaHorse(g: Stone, fine: boolean): Stone {
  const n = fine ? 14 : 8;
  const k = fine ? 3 : 2;
  g.limb([[0, -0.1, -0.4], [0, 0.2, -0.2], [0, 0.44, 0.03], [0, 0.66, 0.13], [0, 0.86, 0.2], [0, 0.96, 0.3]], [0.2, 0.235, 0.215, 0.15, 0.105, 0.085], n, k);
  g.limb([[0, 0.955, 0.22], [0, 0.95, 0.34], [0, 0.87, 0.47], [0, 0.79, 0.57], [0, 0.765, 0.6]], [0.07, 0.092, 0.07, 0.052, 0.035], n, k, 1.15);
  for (const s of [-1, 1] as const) {
    g.limb([[s * 0.045, 0.99, 0.24], [s * 0.055, 1.05, 0.23], [s * 0.05, 1.1, 0.25]], [0.022, 0.024, 0.004], 6, 2, 0.6); // ears
    const up = s > 0 ? 0.1 : 0;
    g.limb([[s * 0.13, 0.4, 0.06], [s * 0.15, 0.46 + up, 0.28], [s * 0.15, 0.49 + up, 0.43], [s * 0.15, 0.34 + up, 0.52], [s * 0.15, 0.2 + up, 0.47]], [0.1, 0.075, 0.05, 0.038, 0.034], fine ? 10 : 6, k);
    g.limb([[s * 0.15, 0.22 + up, 0.475], [s * 0.15, 0.17 + up, 0.46], [s * 0.15, 0.12 + up, 0.455]], [0.034, 0.045, 0.05], 8, 1);
    g.limb([[s * 0.03, 0.42, -1.12], [s * 0.16, 0.54, -1.2], [s * 0.3, 0.56, -1.36]], [0.03, 0.1, 0.01], 8, 3, 0.25); // the fluke
    for (let i = 0; i < (fine ? 7 : 3); i++) g.limb([[s * 0.12, 0.3 - i * 0.03, -0.08 - i * 0.07], [s * 0.24, 0.36 - i * 0.03, -0.24 - i * 0.07], [s * 0.3, 0.44 - i * 0.05, -0.44 - i * 0.07]], [0.02, 0.05, 0.006], 6, 2, 0.3); // fins
  }
  g.limb([[0, -0.02, -0.34], [0, -0.04, -0.68], [0, 0.1, -0.95], [0, 0.34, -1.06], [0, 0.46, -1.14]], [0.21, 0.17, 0.115, 0.07, 0.03], n, k);
  const locks = fine ? 13 : 6;
  for (let i = 0; i < locks; i++) {
    const t = i / (locks - 1); // the mane
    const y = 1.0 - 0.5 * t;
    const z = 0.2 - 0.2 * t;
    const s = i % 2 ? 1 : -1;
    g.limb([[0, y, z], [s * 0.05, y + 0.01, z - 0.1], [s * 0.09, y - 0.08, z - 0.18], [s * 0.07, y - 0.15, z - 0.25]], [0.03, 0.04, 0.032, 0.006], 6, 2, 0.6);
  }
  return g;
}

/** A horse rearing on its hind legs, a rock under its belly: one unit from the hoofs to the ears. */
function horse(g: Stone, fine: boolean): Stone {
  const n = fine ? 14 : 8;
  const k = fine ? 4 : 2;
  g.limb([[0, 0.38, -0.4], [0, 0.42, -0.26], [0, 0.5, -0.04], [0, 0.6, 0.12], [0, 0.78, 0.18], [0, 0.92, 0.25]], [0.09, 0.165, 0.155, 0.14, 0.088, 0.064], n, k);
  g.limb([[0, 0.93, 0.19], [0, 0.925, 0.28], [0, 0.86, 0.38], [0, 0.8, 0.455], [0, 0.78, 0.48]], [0.05, 0.069, 0.052, 0.038, 0.026], n, k, 1.15);
  for (const s of [-1, 1] as const) {
    g.limb([[s * 0.033, 0.955, 0.2], [s * 0.04, 0.99, 0.195], [s * 0.036, 1.02, 0.21]], [0.016, 0.018, 0.004], 6, 2, 0.6); // ears
    const up = s > 0 ? 0.09 : 0;
    g.limb([[s * 0.09, 0.54, 0.1], [s * 0.11, 0.54 + up, 0.25], [s * 0.11, 0.57 + up, 0.37], [s * 0.11, 0.45 + up, 0.42], [s * 0.11, 0.35 + up, 0.38]], [0.075, 0.058, 0.038, 0.028, 0.024], fine ? 10 : 6, 3);
    g.limb([[s * 0.11, 0.36 + up, 0.383], [s * 0.11, 0.325 + up, 0.37], [s * 0.11, 0.29 + up, 0.365]], [0.025, 0.032, 0.036], 8, 1);
    const back = s > 0 ? -0.05 : 0.03; // the hind legs, one before the other
    g.limb([[s * 0.09, 0.4, -0.3], [s * 0.115, 0.27, -0.22 + back], [s * 0.115, 0.205, -0.33 + back], [s * 0.115, 0.11, -0.37 + back], [s * 0.115, 0.045, -0.34 + back]], [0.115, 0.082, 0.046, 0.029, 0.03], fine ? 10 : 6, 3);
    g.limb([[s * 0.115, 0.05, -0.34 + back], [s * 0.115, 0.022, -0.325 + back], [s * 0.115, 0, -0.32 + back]], [0.03, 0.038, 0.043], 8, 1);
  }
  g.limb([[0, 0.43, -0.42], [0, 0.47, -0.5], [0, 0.36, -0.6], [0.02, 0.18, -0.62], [0.01, 0.03, -0.56]], [0.028, 0.045, 0.058, 0.05, 0.012], 8, 3);
  g.limb([[0.02, 0, 0.02], [-0.02, 0.14, 0.03], [0.01, 0.3, 0.0], [0, 0.42, -0.02]], [0.15, 0.1, 0.075, 0.07], 9, 2); // what carries him
  const locks = fine ? 13 : 6;
  for (let i = 0; i < locks; i++) {
    const t = i / (locks - 1); // the mane, thrown back
    const [y, z, s] = [0.965 - 0.34 * t, 0.17 - 0.12 * t, i % 2 ? 1 : -1];
    g.limb([[0, y, z], [s * 0.04, y + 0.012, z - 0.075], [s * 0.07, y - 0.05, z - 0.14], [s * 0.055, y - 0.11, z - 0.2]], [0.023, 0.032, 0.026, 0.005], 6, 2, 0.6);
  }
  return g;
}

/** A marble figure `h` metres high. `fine` false is for one that stands high up or far away (a fifth of the corners). */
export function marbleFigure(kind: Figure, h: number, fine = true): THREE.BufferGeometry {
  const g = new Stone(fine);
  if (kind === 'seahorse') return seaHorse(g, fine).take(h);
  if (kind === 'horse') return horse(g, fine).take(h);
  const n = fine ? 48 : 20;
  const folds = fine ? 12 : 5;
  if (kind === 'augustus') {
    for (const s of [-1, 1] as const) {
      const z = s < 0 ? 0.02 : -0.03; // he stands on his right leg
      g.limb([[s * 0.048, 0.5, 0], [s * 0.05, 0.4, 0.006], [s * 0.05, 0.285, z + 0.012], [s * 0.05, 0.2, z - 0.012], [s * 0.05, 0.1, z - 0.012], [s * 0.05, 0.035, z - 0.012]], [0.054, 0.05, 0.034, 0.038, 0.024, 0.02], fine ? 12 : 7, fine ? 3 : 1);
      g.limb([[s * 0.05, 0.022, z - 0.034], [s * 0.052, 0.024, z + 0.01], [s * 0.058, 0.014, z + 0.075]], [0.02, 0.025, 0.013], 8, 3);
    }
    g.limb([[-0.085, 0, -0.06], [-0.08, 0.14, -0.05], [-0.066, 0.3, -0.03]], [0.044, 0.032, 0.026], 9, 3); // the stump that carries him
    g.body(TUNIC, fine ? 60 : 24, fine ? 15 : 6, () => 0);
    g.body(CUIRASS, n, 1, muscles);
    for (let i = 0; i < (fine ? 22 : 0); i++) {
      const a = (i / 22) * TAU; // leather straps under the breastplate
      g.limb([[Math.cos(a) * 0.1, 0.515, Math.sin(a) * 0.077], [Math.cos(a) * 0.112, 0.47, Math.sin(a) * 0.088], [Math.cos(a) * 0.116, 0.43, Math.sin(a) * 0.093]], [0.01, 0.0125, 0.01], 5, 1, 0.4);
    }
    g.drape([[-0.11, 0.545, 0.02], [-0.02, 0.5, 0.1], [0.1, 0.515, 0.075], [0.16, 0.6, 0.04], [0.172, 0.6, 0.0]], 0.02, 3, 0, 0.024, 0.004, fine);
    g.drape([[0.176, 0.61, 0.02], [0.182, 0.5, 0.02], [0.18, 0.37, 0.018], [0.186, 0.25, 0.02]], 0.017, 3, 0.012, 0, 0.022, fine);
    g.arm(-1, 0.112, [-0.196, 0.852, 0.03], [-0.236, 0.96, 0.07], [-0.246, 1.05, 0.1], 1.08);
    g.arm(1, 0.112, [0.158, 0.64, -0.02], [0.166, 0.612, 0.1], [0.16, 0.604, 0.17], 1.08);
    g.limb([[0.176, 0.2, 0.15], [0.17, 0.6, 0.145], [0.16, 1.02, 0.14]], [0.008, 0.008, 0.008], 6, 2);
    g.head(0, 0.85, 0.008, 0.15, 'curls', fine);
  } else if (kind === 'oceanus') {
    // bare to the hips, his cloth slung round them, one arm out over the water
    g.body([...DRAPED.slice(0, 8).map(([y, rx, rz, cx, cz, f]): Row => [y, rx * 1.1, rz * 1.12, cx, cz, f * 1.1])], n, folds, (a, y) => 0.05 * bump(y, 0.27, 0.09) * bump(apart(a, FRONT), 0.45, 0.36));
    g.body(CUIRASS.map(([y, rx, rz, cx, cz, f]): Row => [y, rx * 1.05, rz * 1.04, cx, cz, f]), n, 1, muscles);
    g.drape([[0.13, 0.56, -0.02], [0.06, 0.52, 0.09], [-0.06, 0.55, 0.1], [-0.13, 0.57, 0.01], [-0.05, 0.55, -0.095], [0.06, 0.55, -0.09], [0.135, 0.56, -0.02]], 0.024, 3, 0, 0.024, 0, fine);
    g.drape([[0.13, 0.56, 0], [0.2, 0.62, -0.04], [0.24, 0.5, -0.05], [0.25, 0.3, -0.03]], 0.02, 3, 0.012, 0, 0.022, fine);
    g.arm(-1, 0.118, [-0.19, 0.67, 0.05], [-0.25, 0.71, 0.15], [-0.28, 0.73, 0.21], 1.15);
    g.arm(1, 0.118, [0.2, 0.68, -0.02], [0.225, 0.78, 0.07], [0.23, 0.85, 0.09], 1.15);
    g.limb([[0.235, 0.05, 0.1], [0.235, 0.55, 0.1], [0.235, 1.12, 0.1]], [0.0095, 0.0095, 0.0095], 7, 2);
    for (const s of [-1, 0, 1]) g.limb([[0.235, 1.1, 0.1], [0.235 + s * 0.05, 1.13, 0.1], [0.235 + s * 0.052, 1.24, 0.1]], [0.008, 0.009, 0.003], 5, 2);
    g.head(0, 0.85, 0.01, 0.152, 'beard', fine);
  } else if (kind === 'victory') {
    g.body(WINDBLOWN, n, folds, (a, y) => {
      const d = apart(a, FRONT);
      return 0.018 * bump(y, 0.715, 0.032) * bump(Math.abs(d), 0.45, 0.28) + 0.045 * bump(y, 0.3, 0.12) * bump(d, 0.3, 0.38);
    });
    for (const [x, y0, back] of [[-0.06, 0.5, 0.3], [0.02, 0.52, 0.36], [0.07, 0.46, 0.28], [-0.01, 0.4, 0.33]]) g.limb([[x, y0, -0.03], [x * 1.3, y0 - 0.12, -0.03 - back * 0.4], [x * 1.1, y0 - 0.26, -0.03 - back * 0.75], [x * 0.8, y0 - 0.36, -0.03 - back]], [0.024, 0.036, 0.03, 0.006], 8, 3, 0.6);
    g.drape([[0.09, 0.6, 0.06], [0.0, 0.52, 0.12], [-0.09, 0.44, 0.09], [-0.1, 0.4, 0.0]], 0.018, 3, 0, 0.022, 0, fine);
    for (const s of [-1, 1] as const) {
      const bone = (t: number): V => [s * (0.045 + 0.13 * t), 0.77 + 0.2 * Math.sin(t * 1.9), 0 - 0.16 * t];
      g.limb([bone(0), bone(0.33), bone(0.66), bone(1)], [0.03, 0.034, 0.026, 0.012], 8, 3);
      for (const [row, count, len, wide] of fine ? ([[0, 13, 0.4, 0.024], [1, 11, 0.25, 0.025], [2, 9, 0.13, 0.024]] as const) : ([[0, 8, 0.4, 0.036]] as const)) {
        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const p = bone(0.08 + 0.92 * t);
          const long = len * (0.62 + 0.38 * Math.sin(0.5 + t * 1.6));
          const up = -0.35 + 0.95 * t; // the lowest feathers hang, the outermost point up and back
          const k = long / Math.hypot(0.22, up, 1);
          const at = (q: number, lift: number): V => [p[0] + s * (0.22 * k * q + 0.007 * row), p[1] + up * k * q + lift, p[2] - k * q];
          g.limb([at(0, 0), at(0.45, 0.012), at(1, 0.004)], [wide * 0.6, wide, wide * 0.25], 6, 2, 0.28);
        }
      }
    }
  } else {
    const man = kind === 'senator';
    g.body(man ? DRAPED.map(([y, rx, rz, cx, cz, f]): Row => [y, rx * (y > 0.6 && y < 0.83 ? 1.16 : 1.04), rz * 1.06, cx, cz, f]) : DRAPED, n, folds, (a, y) => {
      const d = apart(a, FRONT);
      return (man ? 0.004 : 0.02) * bump(y, 0.715, 0.03) * bump(Math.abs(d), 0.46, 0.28) + 0.03 * bump(y, 0.29, 0.07) * bump(d, 0.4, 0.34);
    });
    for (const s of [-1, 1]) g.limb([[s * 0.042, 0.014, 0.08], [s * 0.044, 0.016, 0.12], [s * 0.048, 0.009, 0.15]], [0.018, 0.018, 0.009], 7, 2);
    if (!man) g.drape([[0.082, 0.632, 0], [0, 0.632, 0.066], [-0.082, 0.632, 0], [0, 0.632, -0.062], [0.082, 0.632, 0]], 0.009, 2, 0, 0.012, 0, fine); // her girdle
    // the mantle: over the left shoulder, down across the front, round the hips and up over the arm
    g.drape([[0.07, 0.81, -0.03], [0.075, 0.775, 0.045], [0.02, 0.68, 0.08], [-0.07, 0.57, 0.082], [-0.128, 0.5, 0.01], [-0.06, 0.49, -0.085], [0.06, 0.55, -0.085], [0.13, 0.63, -0.02], [0.156, 0.625, 0.05]], man ? 0.026 : 0.02, man ? 4 : 3, 0.006, 0.022, 0.004, fine);
    g.drape([[0.16, 0.635, 0.04], [0.168, 0.5, 0.045], [0.165, 0.34, 0.042], [0.172, 0.2, 0.044]], 0.018, 3, 0.01, 0, 0.024, fine);
    g.arm(1, man ? 0.114 : 0.098, [0.146, 0.645, -0.01], [0.152, 0.63, 0.1], [0.146, 0.64, 0.17], man ? 1.05 : 0.9);
    if (man) {
      g.arm(-1, 0.114, [-0.17, 0.68, 0.06], [-0.1, 0.71, 0.14], [-0.05, 0.75, 0.17], 1.05);
      g.limb([[0.13, 0.66, 0.155], [0.15, 0.645, 0.155], [0.18, 0.63, 0.155]], [0.016, 0.016, 0.016], 8, 2); // a scroll in his hand
    } else {
      g.arm(-1, 0.098, [-0.176, 0.7, 0.05], [-0.206, 0.82, 0.1], [-0.2, 0.9, 0.12], 0.9);
      const ring = fine ? 14 : 8;
      for (let i = 0; i < ring; i++) {
        const a = (i / ring) * TAU; // the wreath she holds up
        const at = (q: number, r: number): V => [-0.2 + Math.cos(q) * r, 0.94 + Math.sin(q) * r, 0.125];
        g.limb([at(a, 0.05), at(a + 2.1 / ring, 0.056), at(a + 8.4 / ring, 0.052)], [0.004, 0.012, 0.003], fine ? 5 : 4, 1, 0.6);
      }
    }
    g.head(0, man ? 0.85 : 0.853, 0.01, man ? 0.148 : 0.142, man ? 'beard' : 'bun', fine);
  }
  return g.take(h);
}

/** The stone it stands on, `h` high and `w` wide: a stepped foot, a moulded cap and a sunk panel on each side. */
export function plinth(w: number, h: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const slab = (wide: number, y0: number, y1: number): void => void parts.push(new THREE.BoxGeometry(wide, y1 - y0, wide).translate(0, (y0 + y1) / 2, 0).toNonIndexed());
  slab(w * 1.32, 0, h * 0.09);
  slab(w * 1.18, h * 0.09, h * 0.16);
  slab(w * 1.08, h * 0.16, h * 0.2);
  slab(w * 0.94, h * 0.2, h * 0.84);
  slab(w * 1.06, h * 0.84, h * 0.88);
  slab(w * 1.2, h * 0.88, h * 0.95);
  slab(w * 1.08, h * 0.95, h);
  for (let i = 0; i < 4; i++) {
    // a frame round each panel
    const a = (i * Math.PI) / 2;
    const out = w * 0.47;
    for (const [x, y, wide, high] of [[0, 0.28, 0.74, 0.03], [0, 0.76, 0.74, 0.03], [-0.355, 0.52, 0.03, 0.45], [0.355, 0.52, 0.03, 0.45]]) parts.push(new THREE.BoxGeometry(w * wide, h * high, w * 0.05).translate(w * x, h * y, out).rotateY(a).toNonIndexed());
  }
  const all = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return all;
}
