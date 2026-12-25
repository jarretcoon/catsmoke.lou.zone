// What a district drew, kept out of the traffic lanes. The same widths and heights its solids are cut by (world/laneBoxes.ts), so nothing looks
// solid where you can pass and nothing stops you where the way looks open:
// - a triangle that reaches into a lane, below a truck's height, loses the part that is in it;
// - a small thing standing there (a post, a bollard, a column) goes whole, and so does an instance;
// - where that opens a building, the way through is lined (two walls and a soffit), so you do not look into a hollow shell.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { PlatformBox } from '../world/builder.ts';
import { LINING_M, ceilingV, liningMaterial, wallV } from './laneLining.ts';
import { FLOOR, HEADROOM, POST_CLEAR, POST_SIDE } from '../world/laneBoxes.ts';
import type { LaneIndex, LaneSeg } from '../world/laneBoxes.ts';

/** Triangles worked on between two yields: a few milliseconds of them. */
const BATCH = 3000;
/** What a triangle in a lane counts for in a batch: it is looked at corner by corner, the others only passed. */
const IN_LANE = 20;
/** Pieces to a metre where a wall meets the next lane's, so no slit is left between them. */
const FINE = 5;
/** How far a wall runs on past the end of its stretch, in metres, unless that is in a lane. */
const BEND = 0.4;
/** A building, for the lining: solid from the ground to at least this. */
const TALL = 3;
/** How far along a lane from where a wall was cut its lining begins, so a wall met at a slant leaves no gap beside the way in. */
const REACH = 2.5;
/** How far past a lane's edges a building has to go on, to both sides, for the lane to be well inside it (solids overshoot walls by less). */
const DEEP = 3;

/** A corner of a triangle being cut: where it is in the world, and its weights of the triangle's three corners. */
type P = [number, number, number, number, number, number];
type Plane = (p: P) => number;

/** The part of `poly` on the side of `f` where it is not negative. */
function keep(poly: P[], f: Plane): P[] {
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const t = fa / (fa - fb);
      out.push(a.map((v, k) => v + (b[k] - v) * t) as P);
    }
  }
  return out;
}

function area(poly: P[]): number {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let i = 1; i + 1 < poly.length; i++) {
    const [ax, ay, az] = [poly[i][0] - poly[0][0], poly[i][1] - poly[0][1], poly[i][2] - poly[0][2]];
    const [bx, by, bz] = [poly[i + 1][0] - poly[0][0], poly[i + 1][1] - poly[0][1], poly[i + 1][2] - poly[0][2]];
    x += ay * bz - az * by;
    y += az * bx - ax * bz;
    z += ax * by - ay * bx;
  }
  return Math.hypot(x, y, z) / 2;
}

/** `planes`, kept: a stretch of lane is asked about by every triangle near it. */
const made = new WeakMap<LaneSeg, Plane[]>();
const madeDown = new WeakMap<LaneSeg, Plane[]>();

/**
 * The six faces of one stretch of lane's clear space; inside all of them is in the way. Run on a little at both ends, so bends leave no wedge.
 * `down`: for a wall, without the lowest face. Paving and kerbs under FLOOR are the ground and stay, but a wall cut only from there up left a
 * stump a foot high across the road (its solid was already cut to the ground, `band` in laneBoxes.ts). A raised lane keeps the face: what is
 * under it carries it.
 */
function planes(s: LaneSeg, down = false): Plane[] {
  if (down && s.y < 1) {
    let open = madeDown.get(s);
    if (!open) madeDown.set(s, (open = planes(s).slice(1)));
    return open;
  }
  let out = made.get(s);
  if (!out) made.set(s, (out = faces(s)));
  return out;
}

/** Whether a triangle stands up (a wall, a door, a column's side) and does not lie (paving, a step's top, a ramp). */
function upright([a, b, c]: number[][]): boolean {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const y = uz * vx - ux * vz;
  return Math.abs(y) < 0.5 * Math.hypot(uy * vz - uz * vy, y, ux * vy - uy * vx);
}

function faces(s: LaneSeg): Plane[] {
  const ux = (s.bx - s.ax) / (s.len || 1);
  const uz = (s.bz - s.az) / (s.len || 1);
  const along: Plane = (p) => (p[0] - s.ax) * ux + (p[2] - s.az) * uz;
  const across: Plane = (p) => (p[2] - s.az) * ux - (p[0] - s.ax) * uz;
  const run = s.r / 2;
  return [(p) => p[1] - (s.y + FLOOR), (p) => s.y + HEADROOM - p[1], (p) => along(p) + run, (p) => s.len + run - along(p), (p) => s.r - across(p), (p) => s.r + across(p)];
}

/** Whether every corner is outside one of the faces: then nothing of the polygon is inside, and there is nothing to cut. Most are. */
function apart(poly: P[], faces: Plane[]): boolean {
  return faces.some((f) => poly.every((p) => f(p) <= 0));
}

/** What a lane takes away from a polygon (empty when it does not reach it), and what is left, as polygons. */
function subtract(poly: P[], faces: Plane[]): { gone: P[]; left: P[][] } {
  if (apart(poly, faces)) return { gone: [], left: [poly] };
  let rest = poly;
  const left: P[][] = [];
  for (const f of faces) {
    const out = keep(rest, (p) => -f(p));
    if (area(out) > 1e-4) left.push(out);
    rest = keep(rest, f);
    if (rest.length < 3) return { gone: [], left: [poly] };
  }
  return area(rest) > 1e-4 ? { gone: rest, left } : { gone: [], left: [poly] };
}

/** Where along each lane something was cut away: the side it was on (-1, 1) and the stretch, in metres along the lane. */
type Cuts = Map<number, { from: number; to: number; side: number }[]>;

function note(cuts: Cuts, s: LaneSeg, gone: P[]): void {
  // only a wall makes a way through to line: something upright that stood near the ground, not a canopy, a soffit or a sign
  const ys = gone.map((p) => p[1]);
  if (Math.min(...ys) > s.y + 1.5 || Math.max(...ys) - Math.min(...ys) < 0.5) return;
  const ux = (s.bx - s.ax) / (s.len || 1);
  const uz = (s.bz - s.az) / (s.len || 1);
  const along = gone.map((p) => (p[0] - s.ax) * ux + (p[2] - s.az) * uz);
  const across = gone.map((p) => (p[2] - s.az) * ux - (p[0] - s.ax) * uz);
  const from = s.at + Math.max(0, Math.min(...along));
  const to = s.at + Math.min(s.len, Math.max(...along));
  if (!cuts.has(s.lane)) cuts.set(s.lane, []);
  if (Math.max(...across) > 0.2) cuts.get(s.lane)!.push({ from, to, side: 1 });
  if (Math.min(...across) < -0.2) cuts.get(s.lane)!.push({ from, to, side: -1 });
}

/** The triangles of one mesh, in the world. */
interface Tris {
  count: number;
  at(t: number): number[][];
  /** [x0, x1, z0, z1] */
  plan(t: number): [number, number, number, number];
}

const key = (p: readonly number[]) => `${Math.round(p[0] * 500)},${Math.round(p[1] * 500)},${Math.round(p[2] * 500)}`;
const postSized = ([x0, x1, z0, z1]: readonly number[]) => x1 - x0 <= POST_SIDE && z1 - z0 <= POST_SIDE;

/**
 * The small things standing by the hits (connected pieces, corners at the same place being one, no bigger than a post each way): which
 * triangles are of one (`small`, never cut into), and which of those go whole (`gone`: in a lane by the line a post's solid goes by).
 */
function smallThings(tris: Tris, hit: ReadonlyMap<number, LaneSeg[]>): { small: Set<number>; gone: Set<number> } {
  const none = { small: new Set<number>(), gone: new Set<number>() };
  // only a post-sized triangle can belong to a post: walls, which are most hits, end it here
  const seeds = [...hit.keys()].map((t) => tris.plan(t)).filter(postSized);
  if (!seeds.length) return none;
  const squares = new Set<number>();
  const square = (i: number, j: number) => i * 65536 + j;
  for (const [x0, x1, z0, z1] of seeds) for (let i = Math.floor(x0 / 2) - 1; i <= Math.floor(x1 / 2) + 1; i++) for (let j = Math.floor(z0 / 2) - 1; j <= Math.floor(z1 / 2) + 1; j++) squares.add(square(i, j));
  const by = ([x0, , z0]: readonly number[], [, x1, , z1]: readonly number[]) => {
    for (let i = Math.floor(x0 / 2); i <= Math.floor(x1 / 2); i++) for (let j = Math.floor(z0 / 2); j <= Math.floor(z1 / 2); j++) if (squares.has(square(i, j))) return true;
    return false;
  };
  const parent: number[] = [];
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const corners = new Map<string, number>();
  const near: { t: number; id: number }[] = [];
  const wide: number[] = [];
  for (let t = 0; t < tris.count; t++) {
    const plan = tris.plan(t);
    if (!by([plan[0], 0, plan[2]], plan)) continue;
    if (!postSized(plan)) {
      wide.push(t);
      continue;
    }
    const ids = tris.at(t).map((p) => {
      const k = key(p);
      let id = corners.get(k);
      if (id === undefined) {
        corners.set(k, (id = parent.length));
        parent.push(id);
      }
      return id;
    });
    for (const id of ids) parent[find(id)] = find(ids[0]);
    near.push({ t, id: ids[0] });
  }
  // a piece joined to anything wider than a post is part of that, not a post
  const big = new Set<number>();
  for (const t of wide) {
    for (const p of tris.at(t)) {
      const id = corners.get(key(p));
      if (id !== undefined) big.add(find(id));
    }
  }
  const boxes = new Map<number, [number, number, number, number]>();
  for (const { t, id } of near) {
    const root = find(id);
    const box = boxes.get(root) ?? [Infinity, -Infinity, Infinity, -Infinity];
    const [x0, x1, z0, z1] = tris.plan(t);
    boxes.set(root, [Math.min(box[0], x0), Math.max(box[1], x1), Math.min(box[2], z0), Math.max(box[3], z1)]);
  }
  const small = (root: number) => !big.has(root) && postSized(boxes.get(root)!);
  const bad = new Set<number>();
  for (const { t, id } of near) {
    const segs = hit.get(t);
    if (segs && small(find(id)) && segs.some((s) => subtract(whole(tris.at(t)), planes({ ...s, r: Math.min(s.r, POST_CLEAR) })).gone.length > 0)) bad.add(find(id));
  }
  return { small: new Set(near.filter(({ id }) => small(find(id))).map(({ t }) => t)), gone: new Set(near.filter(({ id }) => bad.has(find(id))).map(({ t }) => t)) };
}

/** The stretches of lane whose clear space (`faces`: it runs on by half its width at the ends) can meet a box. */
function reached(index: LaneIndex, x0: number, x1: number, low: number, high: number, z0: number, z1: number): LaneSeg[] {
  return index.segments(x0, x1, z0, z1).filter((s) => {
    if (high <= s.y + FLOOR || low >= s.y + HEADROOM) return false;
    const r = s.r * 1.2;
    return Math.min(s.ax, s.bx) - r < x1 && Math.max(s.ax, s.bx) + r > x0 && Math.min(s.az, s.bz) - r < z1 && Math.max(s.az, s.bz) + r > z0;
  });
}

type Numbers = Float32Array | Uint8Array | Uint16Array | Uint32Array;
/** One attribute of the new geometry as it is written: its numbers go in as they are stored, so an untouched triangle is a plain copy. */
interface Column {
  from: THREE.BufferAttribute;
  /** The stored numbers of `from`, or null where they are not in a row of their own (interleaved). */
  raw: ArrayLike<number> | null;
  size: number;
  to: Numbers;
  length: number;
}

const whole = (tri: number[][]): P[] => tri.map(([x, y, z], k) => [x, y, z, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0]);

/** `geometry` (placed by `world`) without what is in a lane, or null when nothing is. Yields between batches of a big one. */
function* cutGeometry(geometry: THREE.BufferGeometry, world: THREE.Matrix4, index: LaneIndex, cuts: Cuts): Generator<string, THREE.BufferGeometry | null, void> {
  const position = geometry.getAttribute('position');
  const corner = (i: number) => (geometry.index ? geometry.index.getX(i) : i);
  const total = geometry.index ? geometry.index.count : position.count;
  const count = Math.floor(total / 3);
  // every corner's place in the world, once
  const placed = new Float64Array(position.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) v.fromBufferAttribute(position, i).applyMatrix4(world).toArray(placed, i * 3);
  const tris: Tris = {
    count,
    at: (t) => [0, 1, 2].map((k) => {
      const i = corner(t * 3 + k) * 3;
      return [placed[i], placed[i + 1], placed[i + 2]];
    }),
    plan: (t) => {
      const a = corner(t * 3) * 3;
      const b = corner(t * 3 + 1) * 3;
      const c = corner(t * 3 + 2) * 3;
      return [Math.min(placed[a], placed[b], placed[c]), Math.max(placed[a], placed[b], placed[c]), Math.min(placed[a + 2], placed[b + 2], placed[c + 2]), Math.max(placed[a + 2], placed[b + 2], placed[c + 2])];
    },
  };
  const hit = new Map<number, LaneSeg[]>();
  let work = 0;
  for (let t = 0; t < count; t++) {
    if (++work >= BATCH) {
      work = 0;
      yield 'lane openings';
    }
    const a = corner(t * 3) * 3;
    const b = corner(t * 3 + 1) * 3;
    const c = corner(t * 3 + 2) * 3;
    const x0 = Math.min(placed[a], placed[b], placed[c]);
    const x1 = Math.max(placed[a], placed[b], placed[c]);
    const z0 = Math.min(placed[a + 2], placed[b + 2], placed[c + 2]);
    const z1 = Math.max(placed[a + 2], placed[b + 2], placed[c + 2]);
    if (!index.touches(x0, x1, z0, z1)) continue;
    const reach = reached(index, x0, x1, Math.min(placed[a + 1], placed[b + 1], placed[c + 1]), Math.max(placed[a + 1], placed[b + 1], placed[c + 1]), z0, z1);
    work++;
    if (!reach.length) continue;
    work += IN_LANE;
    const tri = tris.at(t);
    const corners = whole(tri);
    const down = upright(tri);
    const near = reach.filter((s) => !apart(corners, planes(s, down)));
    if (near.some((s) => subtract(corners, planes(s, down)).gone.length > 0)) hit.set(t, near);
  }
  if (!hit.size) return null;
  const { small, gone: out } = smallThings(tris, hit);
  if ([...hit.keys()].every((t) => small.has(t) && !out.has(t))) return null;
  yield 'lane openings';

  const names = Object.keys(geometry.attributes);
  const columns = names.map((name): Column => {
    const from = geometry.getAttribute(name) as THREE.BufferAttribute;
    const Type = from.array.constructor as Float32ArrayConstructor;
    // room for the mesh as it is and some cut pieces; `room` makes more
    return { from, raw: (from as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute ? null : from.array, size: from.itemSize, to: new Type((total + 300) * from.itemSize), length: 0 };
  });
  const room = (c: Column) => {
    if (c.length + c.size * 3 <= c.to.length) return;
    const more = new (c.to.constructor as Float32ArrayConstructor)(c.to.length * 2);
    more.set(c.to);
    c.to = more;
  };
  const put = (c: Column, value: number) => {
    c.to[c.length++] = c.from.normalized ? THREE.MathUtils.normalize(value, c.to) : value;
  };
  /** A triangle as it was. */
  const copy = (t: number) => {
    for (const c of columns) {
      room(c);
      for (let k = 0; k < 3; k++) {
        const i = corner(t * 3 + k);
        if (c.raw) for (let j = 0, at = i * c.size; j < c.size; j++) c.to[c.length++] = c.raw[at + j];
        else for (let j = 0; j < c.size; j++) put(c, c.from.getComponent(i, j));
      }
    }
  };
  /** A corner of what is left of a cut one, by its weights of the triangle's three (they are from its fourth number on). */
  const emit = (t: number, p: P) => {
    for (const c of columns) {
      room(c);
      for (let j = 0; j < c.size; j++) put(c, p[3] * c.from.getComponent(corner(t * 3), j) + p[4] * c.from.getComponent(corner(t * 3 + 1), j) + p[5] * c.from.getComponent(corner(t * 3 + 2), j));
    }
  };
  const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
  const next = new THREE.BufferGeometry();
  let written = 0;
  let done = 0;
  for (const group of groups) {
    const start = written;
    for (let t = group.start / 3; t < Math.min(total, group.start + group.count) / 3 && t < count; t++) {
      if (++done % 8000 === 0) yield 'lane openings';
      if (out.has(t)) continue;
      const segs = small.has(t) ? undefined : hit.get(t);
      if (!segs) {
        copy(t);
        written += 3;
        continue;
      }
      const tri = tris.at(t);
      const down = upright(tri);
      let polys: P[][] = [whole(tri)];
      for (const s of segs) {
        const faces = planes(s, down);
        polys = polys.flatMap((poly) => {
          const { gone, left } = subtract(poly, faces);
          if (gone.length) note(cuts, s, gone);
          return left;
        });
      }
      for (const poly of polys) {
        for (let i = 1; i + 1 < poly.length; i++) {
          for (const p of [poly[0], poly[i], poly[i + 1]]) emit(t, p);
          written += 3;
        }
      }
    }
    if (geometry.groups.length) next.addGroup(start, written - start, group.materialIndex);
  }
  yield 'lane openings';
  columns.forEach((c, n) => next.setAttribute(names[n], new THREE.BufferAttribute(c.to.slice(0, c.length), c.size, c.from.normalized)));
  next.computeBoundingSphere();
  return next;
}

/** The two walls and the soffit of every stretch of lane inside a building: where the cuts opened a way in, and deep inside, cut or not; and a wall across the end of a lane that stops in one. */
function* linings(b: DistrictBuilder, index: LaneIndex, cuts: Cuts, lanes: Map<number, LaneSeg[]>, buildings: readonly PlatformBox[]): Generator<string, void, void> {
  const squares = new Map<number, PlatformBox[]>();
  const square = (i: number, j: number) => i * 65536 + j;
  for (const c of buildings) {
    for (let i = Math.floor(c.minX / 16); i <= Math.floor(c.maxX / 16); i++) {
      for (let j = Math.floor(c.minZ / 16); j <= Math.floor(c.maxZ / 16); j++) {
        const list = squares.get(square(i, j));
        if (list) list.push(c);
        else squares.set(square(i, j), [c]);
      }
    }
  }
  const behind = (x: number, z: number) => {
    let top = 0;
    const list = squares.get(square(Math.floor(x / 16), Math.floor(z / 16)));
    if (list) for (const c of list) if (c.topY > top && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) top = c.topY;
    return top;
  };
  const positions: number[] = [];
  const uvs: number[] = [];
  const origin = b.mount.position;
  /**
   * The lining's walls stop him themselves (world/raisedRoads.ts, `Raised.walls`): the building behind is hollow in places. One that goes on where the
   * last on its side ended is the same wall.
   */
  const solid: number[] = [];
  const stops = (p: number[], q: number[], top: number): void => {
    for (let i = solid.length - 9; i >= Math.max(0, solid.length - 36); i -= 9) {
      const [ax, az, bx, bz] = solid.slice(i, i + 4);
      if (Math.hypot(bx - p[0], bz - p[2]) > 0.02 || Math.abs(solid[i + 6] - top) > 0.02) continue;
      if (Math.abs((bx - ax) * (q[2] - p[2]) - (bz - az) * (q[0] - p[0])) > 0.01 * Math.hypot(bx - ax, bz - az) * Math.hypot(q[0] - p[0], q[2] - p[2])) continue;
      solid[i + 2] = q[0];
      solid[i + 3] = q[2];
      solid[i + 7] = q[1];
      return;
    }
    solid.push(p[0], p[2], q[0], q[2], 0.05, p[1], top, q[1], top);
  };
  /** Corners at the way's start, end, end, start; the picture runs with the way, `v0` at the first two and `v1` at the others. */
  const quad = (p: number[][], at: number, long: number, v0: number, v1: number) => {
    const u0 = (at / LINING_M) % 1;
    const u1 = u0 + long / LINING_M;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(p[i][0] - origin.x, p[i][1] - origin.y, p[i][2] - origin.z);
      uvs.push(i === 1 || i === 2 ? u1 : u0, i > 1 ? v1 : v0);
    }
    if (p[3][1] - p[0][1] > 1) stops(p[0], p[1], p[3][1]);
  };
  let walked = 0;
  for (const [lane, stretches] of lanes) {
    if (++walked % 3 === 0) yield 'lane openings';
    const list = cuts.get(lane) ?? [];
    const segs = stretches.sort((p, q) => p.at - q.at);
    // a lane that begins or ends under a building is through its wall there already
    const [head, tail] = [segs[0], segs[segs.length - 1]];
    const begins = behind(head.ax, head.az) - head.y >= TALL;
    const ends = behind(tail.bx, tail.bz) - tail.y >= TALL;
    const first = begins ? 0 : Math.min(...list.map((c) => c.from));
    const last = ends ? Infinity : Math.max(...list.map((c) => c.to));
    // a lane that stops in a building (a wide road that goes on as one narrow drive) gets a wall at its end, or you would look into the hollow beside the drive
    for (const [s, way] of [[head, -1], [tail, 1]] as const) {
      if (s.len < 1e-3) continue;
      const ux = ((s.bx - s.ax) / s.len) * way;
      const uz = ((s.bz - s.az) / s.len) * way;
      const past = s.r + 0.03; // (its solids are cut away that far)
      const [ex, ez] = way > 0 ? [s.bx, s.bz] : [s.ax, s.az];
      const at = (along: number, side: number): [number, number] => [ex + ux * along - uz * side, ez + uz * along + ux * side];
      const corner = (along: number, side: number, y: number): number[] => {
        const [x, z] = at(along, side);
        return [x, s.y + y, z];
      };
      const parts = Math.ceil(s.r * 2 * FINE);
      for (let i = 0; i < parts; i++) {
        const [w0, w1] = [i, i + 1].map((k) => ((s.r + 0.03) * (2 * k - parts)) / parts);
        const top = behind(...at(past + 0.6, (w0 + w1) / 2)) - s.y;
        if (top < TALL || [w0, w1].some((w) => index.inside(...at(past, w), 0.02))) continue;
        const h = Math.min(top, HEADROOM);
        quad([corner(past, w0, 0), corner(past, w1, 0), corner(past, w1, h), corner(past, w0, h)], w0 + LINING_M, w1 - w0, wallV(0), wallV(h / HEADROOM));
        if (top > HEADROOM) quad([corner(0, w0, HEADROOM), corner(0, w1, HEADROOM), corner(past, w1, HEADROOM), corner(past, w0, HEADROOM)], w0 + LINING_M, w1 - w0, ceilingV(0), ceilingV(0.2));
      }
      for (const w of [-past, past]) {
        const top = behind(...at(past / 2, w + Math.sign(w) * 0.6)) - s.y;
        if (top < TALL || behind(...at(past + 0.6, 0)) - s.y < TALL || [0.1, past / 2, past - 0.1].some((a) => index.inside(...at(a, w), 0.02))) continue;
        const h = Math.min(top, HEADROOM);
        quad([corner(0, w, 0), corner(past, w, 0), corner(past, w, h), corner(0, w, h)], 0, past, wallV(0), wallV(h / HEADROOM));
      }
    }
    for (const s of segs) {
      if (s.len < 1e-3) continue;
      const ux = (s.bx - s.ax) / s.len;
      const uz = (s.bz - s.az) / s.len;
      const steps = Math.ceil(s.len);
      for (let i = 0; i < steps; i++) {
        const a0 = (s.len * i) / steps;
        const a1 = (s.len * (i + 1)) / steps;
        const mid = s.at + (a0 + a1) / 2;
        const cx = s.ax + ux * ((a0 + a1) / 2);
        const cz = s.az + uz * ((a0 + a1) / 2);
        // inside a building: under its roof, at one of the walls the lane goes through or between two of them
        const under = behind(cx, cz) - s.y;
        if (under < TALL && (mid < first - REACH || mid > last + REACH)) continue;
        // well inside: solid to both sides too, so an aisle that meets no wall of its own (in a garage) is not walled by nothing
        const deep = [-1, 1].every((side) => behind(cx - uz * side * (s.r + DEEP), cz + ux * side * (s.r + DEEP)) - s.y >= TALL);
        // under the building from one edge of the lane to the other: no solid overshoots its wall by a lane's width, so this is indoors, lined where there is something beside it
        const indoors = under >= TALL && [-1, 1].every((side) => behind(cx - uz * side * s.r, cz + ux * side * s.r) - s.y >= TALL);
        const here = list.filter((c) => mid >= c.from - REACH && mid <= c.to + REACH);
        const through = under >= TALL && (deep || indoors || here.length > 0 || (list.length > 0 && (begins || list.some((c) => c.to <= mid)) && (ends || list.some((c) => c.from >= mid))));
        const point = (along: number, side: number, y: number) => [s.ax + ux * along - uz * side, s.y + y, s.az + uz * along + ux * side];
        let walls = 0;
        for (const side of [-1, 1]) {
          const off = side * (s.r + 0.03);
          // (indoors a little further too: a round building's solid is a staircase, with steps up to its grid)
          const top = Math.max(...(indoors ? [0.6, DEEP] : [0.6]).map((d) => behind(cx - uz * side * (s.r + d), cz + ux * side * (s.r + d)))) - s.y;
          const open = through || here.some((c) => c.side === side);
          if (!open || top < TALL) continue;
          const h = Math.min(top, HEADROOM);
          const taken = (a: number): boolean => index.inside(s.ax + ux * a - uz * off, s.az + uz * a + ux * off, 0.02);
          const stand = (p: number, q: number) => quad([point(p, off, 0), point(q, off, 0), point(q, off, h), point(p, off, h)], s.at + p, q - p, wallV(0), wallV(h / HEADROOM));
          const ats = [a0, (a0 + a1) / 2, a1].map(taken);
          if (!ats.includes(true)) {
            // on past a bend's outer corner, where the next stretch's wall begins further on
            stand(i === 0 && !taken(-BEND) ? -BEND : a0, i === steps - 1 && !taken(s.len + BEND) ? s.len + BEND : a1);
            walls++;
          } else if (ats.includes(false)) {
            // another lane comes in here: up to its edge
            for (let k = 0; k < FINE; k++) {
              const [p, q] = [k, k + 1].map((j) => a0 + ((a1 - a0) * j) / FINE);
              if (!taken(p) && !taken(q)) stand(p, q);
            }
          }
        }
        if (under > HEADROOM && (through || walls === 2)) {
          const w = s.r + 0.03;
          quad([point(a0, -w, HEADROOM), point(a1, -w, HEADROOM), point(a1, w, HEADROOM), point(a0, w, HEADROOM)], s.at + a0, a1 - a0, ceilingV(0), ceilingV(1));
        }
      }
    }
  }
  if (!positions.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, liningMaterial(b));
  mesh.name = 'lane-lining';
  b.add(mesh);
  b.raised.push({ floors: [], walls: solid });
}

/** Cuts what the district drew out of the lanes, and lines the ways through it opened. Run before the solids are cut: they say where a building is. */
export function* openLanes(b: DistrictBuilder, index: LaneIndex): Generator<string, void, void> {
  const meshes: THREE.Mesh[] = [];
  b.mount.traverse((o) => {
    const m = o as THREE.Mesh;
    // the district's own road surfaces and street furniture are the road: they are not cut out of it
    if (m.isMesh && !m.userData.road && !(m as THREE.SkinnedMesh).isSkinnedMesh && m.geometry.getAttribute('position')) meshes.push(m);
  });
  const cuts: Cuts = new Map();
  let looked = 0;
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    geometry.computeBoundingBox();
    const triangles = (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
    const bounds = new THREE.Box3();
    const inLane = (world: THREE.Matrix4) => {
      bounds.copy(geometry.boundingBox!).applyMatrix4(world);
      return reached(index, bounds.min.x, bounds.max.x, bounds.min.y, bounds.max.y, bounds.min.z, bounds.max.z).length > 0;
    };
    const instanced = mesh as THREE.InstancedMesh;
    if (instanced.isInstancedMesh) {
      const own = new THREE.Matrix4();
      const world = new THREE.Matrix4();
      const gone = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < instanced.count; i++) {
        instanced.getMatrixAt(i, own);
        world.multiplyMatrices(mesh.matrixWorld, own);
        if (!inLane(world)) continue;
        looked += triangles;
        if (!(yield* cutGeometry(geometry, world, index, new Map()))) continue;
        instanced.setMatrixAt(i, gone);
        instanced.instanceMatrix.needsUpdate = true;
      }
    } else if (inLane(mesh.matrixWorld)) {
      const next = yield* cutGeometry(geometry, mesh.matrixWorld, index, cuts);
      if (next) mesh.geometry = next;
      looked += triangles;
    }
    if (looked > BATCH) {
      looked = 0;
      yield 'lane openings';
    }
  }
  const lanes = new Map<number, LaneSeg[]>();
  const drawn = new THREE.Box3().setFromObject(b.mount);
  for (const s of index.segments(drawn.min.x, drawn.max.x, drawn.min.z, drawn.max.z)) {
    const list = lanes.get(s.lane);
    if (list) list.push(s);
    else lanes.set(s.lane, [s]);
  }
  yield* linings(
    b,
    index,
    cuts,
    lanes,
    b.colliders.filter((c) => c.isWall && c.minY < TALL && c.topY >= TALL && (c.maxX - c.minX > POST_SIDE || c.maxZ - c.minZ > POST_SIDE)),
  );
}
