// Mesh accumulation and the ribbon (swept cross-section) builder. Plain arrays in, typed arrays out; no three.js.
import { atT, type Row } from './geom.ts';
import type { Collider, Entity, Ground, MeshPart, Raised } from './types.ts';

/** One strip of a cross-section, from (o0, y0) to (o1, y1): o = metres left of the centre line, y = metres above the road surface. */
export interface Band {
  o0: number;
  y0: number;
  o1: number;
  y1: number;
  mat: string;
  /** Top of a wall that reaches the ground: y1 is replaced by minus the road's height above ground at each row. */
  toGround?: boolean;
  /** UV v is the height instead of the lateral offset (vertical faces). */
  wall?: boolean;
}

export class Mesh {
  id: string;
  entity: string;
  material: string;
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  ox: number;
  oz: number;

  constructor(id: string, entity: string, material: string, ox: number, oz: number) {
    this.id = id;
    this.entity = entity;
    this.material = material;
    this.ox = ox;
    this.oz = oz;
  }

  /** Adds a vertex at world (x, y, z), stored relative to the district origin. Returns its index. */
  v(x: number, y: number, z: number, u: number, w: number): number {
    this.pos.push(x - this.ox, y, z - this.oz);
    this.uv.push(u, w);
    return this.pos.length / 3 - 1;
  }

  tri(a: number, b: number, c: number): void {
    this.idx.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.idx.push(a, b, c, a, c, d);
  }

  get vertices(): number {
    return this.pos.length / 3;
  }

  toPart(): MeshPart {
    return { id: this.id, entity: this.entity, material: this.material, positions: new Float32Array(this.pos), uvs: new Float32Array(this.uv), indices: new Uint32Array(this.idx) };
  }
}

/** Everything one district build accumulates. */
export class Out {
  ox: number;
  oz: number;
  ground: Ground;
  meshes = new Map<string, Mesh>();
  entities: Entity[] = [];
  colliders: Collider[] = [];
  dressing: Record<string, number[]> = {};
  raised: Raised = { floors: [], walls: [] };

  constructor(ox: number, oz: number, ground: Ground) {
    this.ox = ox;
    this.oz = oz;
    this.ground = ground;
  }

  mesh(entity: string, material: string): Mesh {
    const id = `${entity}/${material}`;
    let m = this.meshes.get(id);
    if (!m) {
      m = new Mesh(id, entity, material, this.ox, this.oz);
      this.meshes.set(id, m);
    }
    return m;
  }

  /** A collider for a part that is drawn. */
  collide(entity: string, material: string, n: number, shape: 'mesh' | 'box' = 'mesh', box?: [number, number, number, number, number, number]): void {
    const id = `${entity}/${material}`;
    const c: Collider = { id: `${id}#${n}`, entity, part: id, shape };
    if (box) c.box = box;
    this.colliders.push(c);
  }

  entity(e: Entity): void {
    this.entities.push(e);
  }
}

/**
 * Sweeps a cross-section along rows. `segRows[i]` are the rows of original segment i, `bandsOf(i)` its cross-section, `hs` the
 * heights above ground at the original nodes. y = ground at the vertex + height + band height + tilt * offset (tilt is the
 * banking of loop ramps), so every vertex is the ground function plus an authored offset (test A5). `medianTo`: how far a median reaches at a row at least.
 */
export function sweep(out: Out, entity: string, segRows: Row[][], bandsOf: (seg: number) => Band[], hs: number[], tilt = 0, collide = false, halfOf?: (seg: number) => number, medianTo?: (r: Row) => number): void {
  let n = 0;
  for (const rows of segRows) {
    const seg = rows[0].seg;
    for (const b of bandsOf(seg)) {
      const m = out.mesh(entity, b.mat);
      const lo: number[] = [];
      const hi: number[] = [];
      const a = halfOf ? halfOf(seg) : Infinity;
      // where the road spreads, everything from its edge outwards moves out with it; a median keeps its far side
      const spread = (o: number, wide: number): number => (Math.abs(o) >= a - 1e-6 ? o + Math.sign(o) * wide : o);
      for (const r of rows) {
        const h = atT(hs, r.t);
        const wide = r.wide ?? 0;
        const o1 = b.mat === 'median' ? Math.max(b.o1, medianTo?.(r) ?? 0) : spread(b.o1, wide);
        const o0 = b.mat === 'median' ? Math.min(spread(b.o0, wide), o1) : spread(b.o0, wide);
        const x0 = r.x + r.mx * o0;
        const z0 = r.z + r.mz * o0;
        const x1 = r.x + r.mx * o1;
        const z1 = r.z + r.mz * o1;
        const y0 = out.ground.y(x0, z0) + h + b.y0 + tilt * o0;
        const y1 = b.toGround ? out.ground.y(x1, z1) + tilt * o1 : out.ground.y(x1, z1) + h + b.y1 + tilt * o1;
        lo.push(m.v(x0, y0, z0, r.s, b.wall ? b.y0 : o0));
        hi.push(m.v(x1, y1, z1, r.s, b.wall ? (b.toGround ? y1 - y0 : b.y1) : o1));
      }
      for (let k = 0; k < rows.length - 1; k++) {
        m.tri(lo[k], lo[k + 1], hi[k]);
        m.tri(hi[k], lo[k + 1], hi[k + 1]);
      }
      if (collide) out.collide(entity, b.mat, n++);
    }
  }
}

/** An upright box (for piers, abutments, poles, gate posts). yaw in radians about +y; (cx, cz) at the centre of the base. */
export function box(m: Mesh, cx: number, y0: number, cz: number, w: number, h: number, d: number, yaw: number, metres = false): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const hw = w / 2;
  const hd = d / 2;
  const corner = (a: number, b: number): [number, number] => [cx + a * c - b * s, cz + a * s + b * c];
  const p = [corner(-hw, -hd), corner(hw, -hd), corner(hw, hd), corner(-hw, hd)];
  const y1 = y0 + h;
  // Four side faces (outward), then the top.
  for (let i = 0; i < 4; i++) {
    const a = p[i];
    const b = p[(i + 1) % 4];
    const u = metres ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 1;
    const i0 = m.v(a[0], y0, a[1], 0, 0);
    const i1 = m.v(b[0], y0, b[1], u, 0);
    const i2 = m.v(b[0], y1, b[1], u, h);
    const i3 = m.v(a[0], y1, a[1], 0, h);
    m.quad(i0, i3, i2, i1);
  }
  const t = p.map((q) => m.v(q[0], y1, q[1], 0, 0));
  m.quad(t[0], t[3], t[2], t[1]);
}

/**
 * An upright tapered round post: an eight-sided frustum from radius `r0` at the base to `r1` at the top, capped, base centre (cx, y0, cz). Eight sides read round at street
 * distance for 16 vertices and 22 triangles (the box it replaces was 20 and 10); a street lamp pole is steel tube, not a square column.
 */
export function post(m: Mesh, cx: number, y0: number, cz: number, r0: number, r1: number, h: number): void {
  const N = 8;
  const y1 = y0 + h;
  const lo: number[] = [];
  const hi: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    lo.push(m.v(cx + r0 * c, y0, cz + r0 * s, i / N, 0));
    hi.push(m.v(cx + r1 * c, y1, cz + r1 * s, i / N, h));
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    m.quad(lo[i], hi[i], hi[j], lo[j]);
  }
  for (let i = 1; i < N - 1; i++) m.tri(hi[0], hi[i + 1], hi[i]); // the cap shares the ring's vertices: 16 vertices a post, not 24
}

/** A round concrete column, open at both ends (it stands on the ground and goes up into what it holds); u and v are metres. */
export function column(m: Mesh, cx: number, y0: number, cz: number, r: number, h: number): void {
  const N = 12;
  let was = [0, 0];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const [x, z, u] = [cx + r * Math.cos(a), cz + r * Math.sin(a), a * r];
    const now = [m.v(x, y0, z, u, 0), m.v(x, y0 + h, z, u, h)];
    if (i) m.quad(was[0], was[1], now[1], now[0]);
    was = now;
  }
}

/**
 * The beam across the heads of a bridge's columns: `deep` metres along the bridge, from `-half` to `half` across it (`across` is the unit vector that way), its
 * foot `foot` half as wide where the ends lean in; `top` is its upper side at the middle and `lean` what that rises by a metre across. No top: the deck lies on it.
 */
export function capBeam(m: Mesh, cx: number, cz: number, across: readonly [number, number], half: number, foot: number, deep: number, h: number, top: number, lean: number): void {
  const [ax, az] = across;
  const at = (o: number, d: number, y: number, u: number, w: number): number => m.v(cx + ax * o - az * d, y + lean * o, cz + az * o + ax * d, u, w);
  const e = deep / 2;
  for (const s of [1, -1]) {
    // a long side, and the end on its left hand
    m.quad(at(-foot * s, e * s, top - h, half - foot, 0), at(foot * s, e * s, top - h, half + foot, 0), at(half * s, e * s, top, 2 * half, h), at(-half * s, e * s, top, 0, h));
    m.quad(at(foot * s, e * s, top - h, 0, 0), at(foot * s, -e * s, top - h, deep, 0), at(half * s, -e * s, top, deep, h), at(half * s, e * s, top, 0, h));
  }
  m.quad(at(-foot, -e, top - h, 0, 0), at(foot, -e, top - h, 2 * foot, 0), at(foot, e, top - h, 2 * foot, deep), at(-foot, e, top - h, 0, deep));
}

/** A square bar of thickness `t` from one point to another, at any slant (a gate arm, a board of a crossbuck), `t2` thick the other way: level and square to the bar. */
export function bar(m: Mesh, a: readonly [number, number, number], b: readonly [number, number, number], t: number, t2 = t): void {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(dx, dy, dz) || 1;
  const flat = Math.hypot(dx, dz);
  const n: [number, number, number] = flat > 1e-6 ? [-dz / flat, 0, dx / flat] : [1, 0, 0];
  const d = [dx / len, dy / len, dz / len];
  const u = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
  const at = (p: readonly number[], i: number, j: number): [number, number, number] => [0, 1, 2].map((k) => p[k] + (u[k] * i * t + n[k] * j * t2) / 2) as [number, number, number];
  const face = (q: Array<[number, number, number]>, out: readonly number[]): void => {
    const [e, f] = [q[1].map((v, k) => v - q[0][k]), q[2].map((v, k) => v - q[0][k])];
    const c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (c[0] * out[0] + c[1] * out[1] + c[2] * out[2] < 0) q.reverse();
    const [i0, i1, i2, i3] = q.map((p) => m.v(p[0], p[1], p[2], 0, 0));
    m.quad(i0, i1, i2, i3);
  };
  const ring = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  ring.forEach(([i, j], k) => {
    const [i2, j2] = ring[(k + 1) % 4];
    face([at(a, i, j), at(b, i, j), at(b, i2, j2), at(a, i2, j2)], [0, 1, 2].map((c) => u[c] * (i + i2) + n[c] * (j + j2)));
  });
  face(ring.map(([i, j]) => at(a, i, j)), d.map((v) => -v));
  face(ring.map(([i, j]) => at(b, i, j)), d);
}

/** A flat panel facing +normal side, centred at (cx, cy, cz), width along the panel's own x, height along y, with a UV rectangle. */
export function panel(m: Mesh, cx: number, cy: number, cz: number, w: number, h: number, yaw: number, uv: [number, number, number, number], flip = false): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const hx = (w / 2) * c;
  const hz = (w / 2) * s;
  const a = m.v(cx - hx, cy - h / 2, cz - hz, uv[0], uv[1]);
  const b = m.v(cx + hx, cy - h / 2, cz + hz, uv[2], uv[1]);
  const d = m.v(cx + hx, cy + h / 2, cz + hz, uv[2], uv[3]);
  const e = m.v(cx - hx, cy + h / 2, cz - hz, uv[0], uv[3]);
  if (flip) m.quad(a, b, d, e);
  else m.quad(a, e, d, b);
}
