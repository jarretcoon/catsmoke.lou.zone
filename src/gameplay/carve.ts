// Cutting a room's space out of a building that is already drawn: every triangle and every solid box is split at the faces of the space into the part that
// stays and the part that was in the way. The part in the way is kept too: it is what stands there while the room is not loaded (openings.ts).
// Three.js only for its geometry classes, so node can run it (checks/unit/gameplay-carve.test.mjs). Erasable TypeScript only.
import * as THREE from 'three';
import { allAtOnce } from '../world/steps.ts';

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

/**
 * What is left of upright walls (nine numbers each, world/raisedRoads.ts `Raised.walls`) outside every space. A tunnel's lining that crosses a hall is cut
 * where it is drawn, and has to let him through there too. The same list comes back when nothing is cut.
 */
export function cutWalls(walls: readonly number[], spaces: readonly Space[]): readonly number[] {
  const out: number[] = [];
  let hit = false;
  for (let i = 0; i + 8 < walls.length; i += 9) {
    const [ax, az, bx, bz, half, loA, hiA, loB, hiB] = walls.slice(i, i + 9);
    const [dx, dz] = [bx - ax, bz - az];
    let left: [number, number][] = [[0, 1]];
    for (const s of spaces) {
      if (Math.min(loA, loB) >= s.y1 - THIN || Math.max(hiA, hiB) <= s.y0 + THIN) continue;
      let from = 0;
      let to = 1;
      for (const [p, d, lo, hi] of [[ax, dx, s.x0 - half, s.x1 + half], [az, dz, s.z0 - half, s.z1 + half]]) {
        if (Math.abs(d) < 1e-9) {
          if (p <= lo || p >= hi) to = -1;
          continue;
        }
        const [t0, t1] = [(lo - p) / d, (hi - p) / d];
        from = Math.max(from, Math.min(t0, t1));
        to = Math.min(to, Math.max(t0, t1));
      }
      if (to <= from) continue;
      hit = true;
      left = left.flatMap(([a, b]) => ([[a, Math.min(b, from)], [Math.max(a, to), b]] as [number, number][]).filter(([a, b]) => b - a > 1e-6));
    }
    const len = Math.hypot(dx, dz);
    const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
    for (const [a, b] of left) {
      if (a === 0 && b === 1) out.push(ax, az, bx, bz, half, loA, hiA, loB, hiB);
      else if ((b - a) * len > 0.05) out.push(ax + dx * a, az + dz * a, ax + dx * b, az + dz * b, half, mix(loA, loB, a), mix(hiA, hiB, a), mix(loA, loB, b), mix(hiA, hiB, b));
    }
  }
  return hit ? out : walls;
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
export const cutGeometry = (g: THREE.BufferGeometry, world: THREE.Matrix4, spaces: readonly Space[]): CutGeometry | null => allAtOnce(cutSteps(g, world, spaces));

/** The same, a few thousand triangles a step. */
export function* cutSteps(g: THREE.BufferGeometry, world: THREE.Matrix4, spaces: readonly Space[]): Generator<string, CutGeometry | null, void> {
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
  yield 'opening';
  const count = g.index ? g.index.count : n;
  const at = (k: number): number => (g.index ? g.index.getX(k) : k);
  const corner = (i: number): Corner => {
    const c: Corner = [wp[i * 3], wp[i * 3 + 1], wp[i * 3 + 2]];
    for (const a of attrs) for (let k = 0; k < a.itemSize; k++) c.push(a.array[i * a.itemSize + k]);
    return c;
  };
  const stay = new Uint32Array(count);
  let staying = 0;
  const keepWhole = (ia: number, ib: number, ic: number): void => {
    stay[staying] = ia;
    stay[staying + 1] = ib;
    stay[staying + 2] = ic;
    staying += 3;
  };
  const kept: Corner[] = [];
  const gone: Corner[] = [];
  const fan = (poly: Corner[], into: Corner[]): void => {
    for (let i = 1; i + 1 < poly.length; i++) into.push(poly[0], poly[i], poly[i + 1]);
  };
  let work = 0;
  for (let t = 0; t + 2 < count; t += 3) {
    if (++work >= 6000) {
      work = 0;
      yield 'opening';
    }
    const ia = at(t);
    const ib = at(t + 1);
    const ic = at(t + 2);
    // (plain numbers, no lists: a building has hundreds of thousands of triangles, and nearly all of them are nowhere near a room)
    const a = ia * 3;
    const c = ib * 3;
    const d = ic * 3;
    const x0 = Math.min(wp[a], wp[c], wp[d]);
    const x1 = Math.max(wp[a], wp[c], wp[d]);
    const y0 = Math.min(wp[a + 1], wp[c + 1], wp[d + 1]);
    const y1 = Math.max(wp[a + 1], wp[c + 1], wp[d + 1]);
    const z0 = Math.min(wp[a + 2], wp[c + 2], wp[d + 2]);
    const z1 = Math.max(wp[a + 2], wp[c + 2], wp[d + 2]);
    let near = false;
    for (let k = 0; k < spaces.length && !near; k++) {
      const s = spaces[k];
      near = x0 < s.x1 && x1 > s.x0 && y0 < s.y1 && y1 > s.y0 && z0 < s.z1 && z1 > s.z0;
    }
    if (!near) {
      keepWhole(ia, ib, ic);
      continue;
    }
    work += 30;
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
    if (!hit) keepWhole(ia, ib, ic);
    else for (const p of pieces) fan(p, kept);
  }
  if (!gone.length) return null;
  yield 'opening';

  const make = function* (base: boolean, extra: Corner[]): Generator<string, THREE.BufferGeometry, void> {
    const out = new THREE.BufferGeometry();
    let off = 3;
    const first = base ? n : 0;
    for (const [k, a] of attrs.entries()) {
      yield 'opening';
      const size = a.itemSize;
      const Kind = a.array.constructor as new (len: number) => THREE.TypedArray;
      const arr = new Kind((first + extra.length) * size);
      if (base) arr.set(a.array.subarray(0, n * size) as never);
      const whole = !(arr instanceof Float32Array || arr instanceof Float64Array);
      for (let i = 0; i < extra.length; i++) for (let j = 0; j < size; j++) arr[(first + i) * size + j] = whole ? Math.round(extra[i][off + j]) : extra[i][off + j];
      out.setAttribute(names[k], new THREE.BufferAttribute(arr, size, a.normalized));
      off += size;
    }
    yield 'opening';
    const old = base ? staying : 0;
    const Index = first + extra.length > 65535 ? Uint32Array : Uint16Array;
    const index = new Index(old + extra.length);
    if (base) index.set(stay.subarray(0, staying));
    for (let i = 0; i < extra.length; i++) index[old + i] = first + i;
    out.setIndex(new THREE.BufferAttribute(index, 1));
    yield 'opening';
    out.computeBoundingSphere();
    return out;
  };
  return { keep: yield* make(true, kept), cut: yield* make(false, gone) };
}
