// Cutting a room's space out of a building that is already drawn: every triangle and every solid box is split at the faces of the space into the part that
// stays and the part that was in the way. The part in the way is kept too: it is what stands there while the room is not loaded (openings.ts).
// Three.js only for its geometry classes, so node can run it (checks/unit/gameplay-carve.test.mjs). Erasable TypeScript only.
import * as THREE from 'three';

/** A space along the axes, world metres. */
export interface Space {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
  /** Only solids are taken out of it (the way up to a door: its paving stays). */
  readonly solids?: boolean;
}

export interface SolidBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  topY: number;
}

/** Slivers thinner than this (metres) are not kept as solids. */
const THIN = 0.02;

/** The parts of `c` outside every space (at most six a space), and the parts inside one. `out` is null when no space touches it: the box stays as it is. */
export function splitSolid<T extends SolidBox>(c: T, spaces: readonly Space[]): { out: T[]; inside: T[] } | null {
  let out: T[] = [c];
  const inside: T[] = [];
  let touched = false;
  for (const s of spaces) {
    const next: T[] = [];
    for (const b of out) {
      const x0 = Math.max(b.minX, s.x0);
      const x1 = Math.min(b.maxX, s.x1);
      const y0 = Math.max(b.minY, s.y0);
      const y1 = Math.min(b.topY, s.y1);
      const z0 = Math.max(b.minZ, s.z0);
      const z1 = Math.min(b.maxZ, s.z1);
      if (x1 - x0 <= THIN || y1 - y0 <= THIN || z1 - z0 <= THIN) {
        next.push(b);
        continue;
      }
      touched = true;
      const put = (p: Partial<SolidBox>): void => {
        const n = { ...b, ...p };
        if (n.maxX - n.minX > THIN && n.maxZ - n.minZ > THIN && n.topY - n.minY > THIN) next.push(n);
      };
      put({ maxX: x0 });
      put({ minX: x1 });
      put({ minX: x0, maxX: x1, maxZ: z0 });
      put({ minX: x0, maxX: x1, minZ: z1 });
      put({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, topY: y0 });
      put({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, minY: y1 });
      inside.push({ ...b, minX: x0, maxX: x1, minZ: z0, maxZ: z1, minY: y0, topY: y1 });
    }
    out = next;
  }
  return touched ? { out, inside } : null;
}

/** One corner while it is being cut: where it is in the world, then every attribute's numbers in a row. */
type Corner = number[];

const EPS = 1e-6;

/** Splits a flat polygon at the faces of `s`: what is outside goes to `out`, what is inside is the answer (null when nothing is). */
function cutPolygon(poly: Corner[], s: Space, out: Corner[][]): Corner[] | null {
  let rest = poly;
  const faces: Array<[axis: 0 | 1 | 2, at: number, side: 1 | -1]> = [[0, s.x0, -1], [0, s.x1, 1], [1, s.y0, -1], [1, s.y1, 1], [2, s.z0, -1], [2, s.z1, 1]];
  const parts: Corner[][] = [];
  for (const [axis, at, side] of faces) {
    const a: Corner[] = []; // beyond this face
    const b: Corner[] = []; // still in
    let beyond = false;
    let within = false;
    for (let i = 0; i < rest.length; i++) {
      const p = rest[i];
      const q = rest[(i + 1) % rest.length];
      const dp = (p[axis] - at) * side;
      const dq = (q[axis] - at) * side;
      if (dp > EPS) beyond = true;
      else if (dp < -EPS) within = true;
      if (dp >= -EPS) a.push(p);
      if (dp <= EPS) b.push(p);
      if ((dp > EPS && dq < -EPS) || (dp < -EPS && dq > EPS)) {
        const t = dp / (dp - dq);
        const m = p.map((v, k) => v + (q[k] - v) * t);
        a.push(m);
        b.push(m);
      }
    }
    if (!beyond) {
      if (!within) return null; // it lies in the face itself: it bounds the space and is not in it
      continue;
    }
    if (!within) return null; // all of it is beyond this face
    if (a.length >= 3) parts.push(a);
    rest = b;
    if (rest.length < 3) return null;
  }
  out.push(...parts);
  return rest;
}

export interface CutGeometry {
  /** The geometry without what is inside the spaces: the same corners in the same order, new ones after them. */
  keep: THREE.BufferGeometry;
  /** What was inside. */
  cut: THREE.BufferGeometry;
}

/**
 * Cuts the spaces out of a mesh's triangles. `world` places the geometry in the world. Null when no triangle is inside one (the geometry can stay).
 * Throws on what it cannot cut (interleaved corners, one mesh with several materials): the caller decides what to do with such a mesh.
 */
export function cutGeometry(g: THREE.BufferGeometry, world: THREE.Matrix4, spaces: readonly Space[]): CutGeometry | null {
  const pos = g.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!pos) return null;
  const names = Object.keys(g.attributes);
  for (const n of names) if (!(g.getAttribute(n) as THREE.BufferAttribute).isBufferAttribute) throw new Error(`carve: the ${n} of this geometry is interleaved`);
  if (g.groups.length > 1) throw new Error('carve: a geometry with several materials');
  const attrs = names.map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  const e = world.elements;
  const n = pos.count;
  const wp = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    wp[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    wp[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    wp[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  const count = g.index ? g.index.count : n;
  const at = (k: number): number => (g.index ? g.index.getX(k) : k);
  const corner = (i: number): Corner => {
    const c: Corner = [wp[i * 3], wp[i * 3 + 1], wp[i * 3 + 2]];
    for (const a of attrs) for (let k = 0; k < a.itemSize; k++) c.push(a.array[i * a.itemSize + k]);
    return c;
  };
  const stay: number[] = [];
  const kept: Corner[] = [];
  const gone: Corner[] = [];
  const fan = (poly: Corner[], into: Corner[]): void => {
    for (let i = 1; i + 1 < poly.length; i++) into.push(poly[0], poly[i], poly[i + 1]);
  };
  for (let t = 0; t + 2 < count; t += 3) {
    const ia = at(t);
    const ib = at(t + 1);
    const ic = at(t + 2);
    let near = false;
    for (const s of spaces) {
      const lo = (k: number): number => Math.min(wp[ia * 3 + k], wp[ib * 3 + k], wp[ic * 3 + k]);
      const hi = (k: number): number => Math.max(wp[ia * 3 + k], wp[ib * 3 + k], wp[ic * 3 + k]);
      if (lo(0) < s.x1 && hi(0) > s.x0 && lo(1) < s.y1 && hi(1) > s.y0 && lo(2) < s.z1 && hi(2) > s.z0) near = true;
    }
    if (!near) {
      stay.push(ia, ib, ic);
      continue;
    }
    let pieces: Corner[][] = [[corner(ia), corner(ib), corner(ic)]];
    let hit = false;
    for (const s of spaces) {
      const next: Corner[][] = [];
      for (const p of pieces) {
        const inside = cutPolygon(p, s, next);
        if (inside) {
          hit = true;
          fan(inside, gone);
        } else next.push(p);
      }
      pieces = next;
    }
    if (!hit) stay.push(ia, ib, ic);
    else for (const p of pieces) fan(p, kept);
  }
  if (!gone.length) return null;

  const make = (base: boolean, extra: Corner[]): THREE.BufferGeometry => {
    const out = new THREE.BufferGeometry();
    let off = 3;
    const first = base ? n : 0;
    attrs.forEach((a, k) => {
      const size = a.itemSize;
      const Kind = a.array.constructor as new (len: number) => THREE.TypedArray;
      const arr = new Kind((first + extra.length) * size);
      if (base) arr.set(a.array.subarray(0, n * size) as never);
      const whole = !(arr instanceof Float32Array || arr instanceof Float64Array);
      for (let i = 0; i < extra.length; i++) for (let j = 0; j < size; j++) arr[(first + i) * size + j] = whole ? Math.round(extra[i][off + j]) : extra[i][off + j];
      out.setAttribute(names[k], new THREE.BufferAttribute(arr, size, a.normalized));
      off += size;
    });
    const index = base ? stay.slice() : [];
    for (let i = 0; i < extra.length; i++) index.push(first + i);
    out.setIndex(index);
    out.computeBoundingSphere();
    return out;
  };
  return { keep: make(true, kept), cut: make(false, gone) };
}
