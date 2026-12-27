// What the aircraft are made of (airportAircraft.ts, airportPlanes.ts): a smooth hull through a row of ovals, patches of its skin (paint, glass, a stripe, a
// strip to write on) that lie on it exactly, tapered wings, and round things turned about the way it flies. Every piece is a plain list of triangles with its
// own colour in the vertices, so that one aircraft is one or two draw calls. The nose points to +z and its left hand is +x.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** An oval of the hull: where along it, the height of its middle, half its width and half its height; `n` 2 is round, more is squarer. */
export interface Oval {
  readonly z: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  readonly n?: number;
}

const colour = new THREE.Color();
/** The same triangles in one colour, with nothing else in them. */
export function tint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g;
  if (n !== g) g.dispose();
  for (const name of Object.keys(n.attributes)) if (name !== 'position' && name !== 'normal') n.deleteAttribute(name);
  colour.setHex(hex);
  const c = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set([colour.r, colour.g, colour.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return n;
}
export function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = mergeGeometries(list, false)!;
  for (const g of list) g.dispose();
  return out;
}

type Along = number | ((z: number) => number);
const at = (v: Along, z: number): number => (typeof v === 'number' ? v : v(z));

export class Hull {
  private readonly rows: Oval[];
  private readonly slopes: Array<[number, number, number, number]> = [];

  /** `rows` from the nose to the tail. */
  constructor(rows: readonly Oval[]) {
    this.rows = [...rows].sort((a, b) => a.z - b.z);
    const keys = ['y', 'rx', 'ry', 'n'] as const;
    const r = this.rows;
    const value = (i: number, k: (typeof keys)[number]): number => r[i][k] ?? 2;
    for (let i = 0; i < r.length; i++) {
      this.slopes.push(
        keys.map((k) => {
          if (i === 0 || i === r.length - 1) return 0;
          const [a, b] = [(value(i, k) - value(i - 1, k)) / (r[i].z - r[i - 1].z), (value(i + 1, k) - value(i, k)) / (r[i + 1].z - r[i].z)];
          return a * b <= 0 ? 0 : (2 * a * b) / (a + b); // (never past the ovals on either side)
        }) as [number, number, number, number]
      );
    }
  }

  /** The oval at z: middle's height, half width, half height, squareness. */
  oval(z: number): [number, number, number, number] {
    const r = this.rows;
    let i = 0;
    while (i < r.length - 2 && r[i + 1].z < z) i++;
    const [a, b] = [r[i], r[i + 1]];
    const h = b.z - a.z;
    const t = Math.min(1, Math.max(0, (z - a.z) / h));
    const [t2, t3] = [t * t, t * t * t];
    const mix = (p: number, q: number, mp: number, mq: number): number => (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * mp + (-2 * t3 + 3 * t2) * q + (t3 - t2) * h * mq;
    const [sa, sb] = [this.slopes[i], this.slopes[i + 1]];
    return [mix(a.y, b.y, sa[0], sb[0]), mix(a.rx, b.rx, sa[1], sb[1]), mix(a.ry, b.ry, sa[2], sb[2]), mix(a.n ?? 2, b.n ?? 2, sa[3], sb[3])];
  }

  /** A point of the skin: `deg` from the top, to the left (+x) when positive; `out` metres off it. */
  point(z: number, deg: number, out: THREE.Vector3, off = 0): THREE.Vector3 {
    const [y, rx, ry, n] = this.oval(z);
    const a = (deg * Math.PI) / 180;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const p = 2 / n;
    const x = Math.sign(s) * Math.abs(s) ** p;
    const u = Math.sign(c) * Math.abs(c) ** p;
    return out.set(x * (rx + off), y + u * (ry + off), z);
  }

  /** The degrees at which the skin is at height `h` (its left side). */
  degAt(z: number, h: number): number {
    const p = new THREE.Vector3();
    let [lo, hi] = [0, 180];
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      if (this.point(z, m, p).y > h) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }

  /**
   * The skin from z0 to z1 (z0 nearer the tail) between two lines given in degrees from the top (each may change along the hull). `side` -1 is the right
   * hand's. A patch that reaches the nose has its rows closer together towards it. With `uv` it is a strip to write on: u runs the way one reads it from outside.
   */
  patch(z0: number, z1: number, a0: Along, a1: Along, nz: number, na: number, hex: number, o: { off?: number; side?: 1 | -1; uv?: readonly [number, number, number, number] } = {}): THREE.BufferGeometry {
    const side = o.side ?? 1;
    const off = o.off ?? 0;
    const pos: number[] = [];
    const nor: number[] = [];
    const uvs: number[] = [];
    const p = new THREE.Vector3();
    const [e, f, g, h] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const nose = nz > 2 && z1 === this.rows[this.rows.length - 1].z;
    const grid: Array<{ p: [number, number, number]; n: [number, number, number]; uv: [number, number] }> = [];
    for (let i = 0; i <= nz; i++) {
      const z = z0 + (z1 - z0) * (nose ? 1 - (1 - i / nz) ** 2 : i / nz);
      for (let j = 0; j <= na; j++) {
        const [lo, hi] = [at(a0, z), at(a1, z)];
        const deg = lo + ((hi - lo) * j) / na;
        this.point(z, deg, p, off);
        this.point(z, deg + 0.5, e);
        this.point(z, deg - 0.5, f);
        this.point(z + 0.01, deg, g);
        this.point(z - 0.01, deg, h);
        e.sub(f);
        g.sub(h);
        e.crossVectors(g, f.copy(e)).normalize(); // forward, then round from the top: outward
        if (!Number.isFinite(e.x) || e.lengthSq() < 0.5) e.set(0, 0, Math.sign(z) || 1);
        const u = side > 0 ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0);
        const v = 1 - j / na;
        const t = o.uv ?? [0, 0, 1, 1];
        grid.push({ p: [side * p.x, p.y, p.z], n: [side * e.x, e.y, e.z], uv: [t[0] + (t[2] - t[0]) * u, t[1] + (t[3] - t[1]) * v] });
      }
    }
    const w = na + 1;
    const put = (k: number): void => {
      pos.push(...grid[k].p);
      nor.push(...grid[k].n);
      uvs.push(...grid[k].uv);
    };
    for (let i = 0; i < nz; i++) {
      for (let j = 0; j < na; j++) {
        const [a, b, c, d] = [i * w + j, i * w + j + 1, (i + 1) * w + j, (i + 1) * w + j + 1];
        for (const k of side > 0 ? [a, d, b, a, c, d] : [a, b, d, a, d, c]) put(k);
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (o.uv) {
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      return out;
    }
    return tint(out, hex);
  }

  /** The same patch on both sides. */
  both(z0: number, z1: number, a0: Along, a1: Along, nz: number, na: number, hex: number, off = 0): THREE.BufferGeometry[] {
    return [this.patch(z0, z1, a0, a1, nz, na, hex, { off }), this.patch(z0, z1, a0, a1, nz, na, hex, { off, side: -1 })];
  }
}

/** The outline of a wing's rib: along the chord from the leading edge, and up, for a wing 1 long and 1 thick. */
const RIB: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.03, 0.24], [0.12, 0.42], [0.32, 0.52], [0.62, 0.36], [1, 0.02], [0.62, -0.26], [0.32, -0.42], [0.12, -0.34], [0.03, -0.18]];
export interface Rib {
  /** Its leading edge. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly chord: number;
  readonly thick: number;
  /** Turned about the way it flies: 0 lies flat, 90 stands up (a winglet, a fin). */
  readonly lean?: number;
}
/** A wing through its ribs, from the root to the tip; `side` -1 is the right one. */
export function wing(ribs: readonly Rib[], side: 1 | -1, hex: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const n = RIB.length;
  for (const r of ribs) {
    const a = ((r.lean ?? 0) * Math.PI) / 180;
    for (const [c, u] of RIB) pos.push(side * (r.x - Math.sin(a) * u * r.thick), r.y + Math.cos(a) * u * r.thick, r.z - c * r.chord);
  }
  const index: number[] = [];
  const tri = (a: number, b: number, c: number): void => void (side > 0 ? index.push(a, c, b) : index.push(a, b, c));
  for (let i = 0; i < ribs.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const [a, b, c, d] = [i * n + j, i * n + k, (i + 1) * n + j, (i + 1) * n + k];
      tri(a, b, d);
      tri(a, d, c);
    }
  }
  const last = (ribs.length - 1) * n;
  for (let j = 1; j < n - 1; j++) tri(last, last + j, last + j + 1); // the tip
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return tint(g, hex);
}

/** Something turned about the way it flies (an engine): `line` from front to back as (radius, z). */
export function turned(line: ReadonlyArray<readonly [number, number]>, x: number, y: number, seg: number, hex: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry([...line].reverse().map(([r, z]) => new THREE.Vector2(Math.max(0.001, r), z)), seg);
  return tint(g.rotateX(Math.PI / 2).translate(x, y, 0), hex);
}

/** A bent tube. */
export function tube(points: ReadonlyArray<readonly [number, number, number]>, r: number, hex: number, seg = 14, round = 7): THREE.BufferGeometry {
  return tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), seg, r, round), hex);
}
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, turn?: (g: THREE.BufferGeometry) => void): THREE.BufferGeometry => {
  const g = new THREE.BoxGeometry(w, h, d);
  turn?.(g);
  return tint(g.translate(x, y, z), hex);
};
/** A wheel on its axle, `r` round. */
export const wheel = (r: number, w: number, x: number, z: number): THREE.BufferGeometry[] => [
  tint(new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2).translate(x, r, z), 0x17181a),
  tint(new THREE.CylinderGeometry(r * 0.52, r * 0.52, w * 1.06, 12).rotateZ(Math.PI / 2).translate(x, r, z), 0xb4b8bd),
];
/** A flat shape standing up along the way it flies, given as (z, y), `t` thick about x. */
export function upright(points: ReadonlyArray<readonly [number, number]>, t: number, x: number, hex: number, cut?: (s: THREE.Shape) => void, round = 0): THREE.BufferGeometry {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  cut?.(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: round > 0, bevelSize: round, bevelThickness: round, bevelSegments: 2, curveSegments: 14 });
  return tint(g.rotateY(-Math.PI / 2).translate(x + t / 2, 0, 0), hex);
}
