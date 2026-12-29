// What stands under and beside a road that has left the ground: concrete sides down to the ground along the climb to a bridge, a guard wall along every
// edge you could drive off, piers that keep out of the lanes below; and the same things as numbers, for whoever drives or walks there
// (world/raisedRoads.ts): the surfaces to stand on and the walls that stop you. Where another road joins at the same height there is no wall on top, and
// the side below them is shut up to the lower of the two.
import { DECK_THICK_M, PARAPET_H, PARAPET_W, PIER_SPACING_M, PIER_W } from './consts.ts';
import { arcLengths, atT, dist, left, pointAt, rowsOf, type Cuts, type Piece, type Row } from './geom.ts';
import { box, capBeam, column, type Mesh, type Out } from './mesh.ts';
import { overhang } from './section.ts';
import type { ChunkWay, Raised, XZ } from './types.ts';

/** Lower than this a road lies on the ground like any other. */
const LOW_M = 0.12;
/** From here on the edge of a road that climbs has a guard wall. */
export const GUARD_M = 1.1;
const SLICE_M = 2;
/** Two surfaces no further apart than this are one place: you can drive from one to the other. */
const LEVEL_M = 0.85;
/** Two roads whose ends are no further apart than this are one road with a bend in it: a car is across the wedge between their lanes before it drops. */
const WEDGE_M = 2.4;
/** A wall further than this into a lane is in the way of its cars. */
const IN_WAY_M = 0.5;
/** A road this far under another passes below it. */
const BELOW_M = 3;

/** One stretch of road surface between two rows. */
interface Slab {
  way: number;
  /** Right and left edge at the first row, left and right at the second. */
  x: number[];
  z: number[];
  y: number[];
  /** The offsets of the edges from the centre line, and half the width of its lanes. */
  lo: number;
  hi: number;
  half: number;
  /** One side of a freeway. */
  free: boolean;
}
/** One side of a freeway: its traffic all goes the way it is mapped. */
const isFree = (w: ChunkWay): boolean => /^(motorway|trunk)$/.test(w.cls) && w.tags.oneway === 'yes';
/** What the generator knows of a way where it is drawn. */
export interface Course {
  w: ChunkWay;
  piece: Piece & Cuts & { t: number[]; wide: number[] };
  hs: number[];
  deck: boolean;
  tilt: number;
  /** Offsets of its edges and half the width of its lanes, by segment. */
  edges: (seg: number) => { lo: number; hi: number; half: number };
}

const CELL = 24;
const keyOf = (i: number, j: number): number => i * 65536 + j;

export class Slabs {
  private readonly cells = new Map<number, Slab[]>();

  add(s: Slab): void {
    for (let i = Math.floor(Math.min(...s.x) / CELL); i <= Math.floor(Math.max(...s.x) / CELL); i++) {
      for (let j = Math.floor(Math.min(...s.z) / CELL); j <= Math.floor(Math.max(...s.z) / CELL); j++) {
        const l = this.cells.get(keyOf(i, j));
        if (l) l.push(s);
        else this.cells.set(keyOf(i, j), [s]);
      }
    }
  }

  /** Every surface over or under (x, z) that is not `way`'s own: its height there, how far that place is inside its lanes, and whose it is. */
  at(x: number, z: number, way: number): { y: number; deep: number; of: Slab }[] {
    const out: { y: number; deep: number; of: Slab }[] = [];
    for (const s of this.cells.get(keyOf(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      if (s.way === way) continue;
      const on = within(s.x, s.z, x, z);
      if (!on) continue;
      const y = s.y[0] * on[0] + s.y[1] * on[1] + s.y[2] * on[2] + s.y[3] * on[3];
      const u = on[1] + on[2];
      out.push({ y, deep: s.half - Math.abs(s.lo + (s.hi - s.lo) * u), of: s });
    }
    return out;
  }
}

/**
 * Where (x, z) is on a stretch with these four corners (right, left, then left, right further on): the shares of the four in it. Null beside it. Two
 * triangles, as it is drawn: on the inside of a tight bend a short stretch is twisted over itself.
 */
export function within(xs: ArrayLike<number>, zs: ArrayLike<number>, x: number, z: number): [number, number, number, number] | null {
  for (const [b, c] of [[1, 2], [2, 3]]) {
    const all = (xs[b] - xs[0]) * (zs[c] - zs[0]) - (zs[b] - zs[0]) * (xs[c] - xs[0]);
    if (Math.abs(all) < 1e-9) continue;
    const v = ((x - xs[0]) * (zs[c] - zs[0]) - (z - zs[0]) * (xs[c] - xs[0])) / all;
    const w = ((xs[b] - xs[0]) * (z - zs[0]) - (zs[b] - zs[0]) * (x - xs[0])) / all;
    if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
    const out: [number, number, number, number] = [1 - v - w, 0, 0, 0];
    out[b] = v;
    out[c] = w;
    return out;
  }
  return null;
}

/** The two edges of a course at each of its rows, segment by segment, and the height of the surface there. */
function edgesOf(c: Course, ground: (x: number, z: number) => number): { seg: number; rows: Row[]; right: number[][]; left: number[][]; lo: number; hi: number; half: number }[] {
  const rows = rowsOf(c.piece.pts, undefined, c.piece);
  return rows.map((seg) => {
    const { lo, hi, half } = c.edges(seg[0].seg);
    const at = (r: Row, o: number): number[] => {
      const wide = atT(c.piece.wide, r.t);
      const out = Math.abs(o) >= half - 1e-6 ? o + Math.sign(o) * wide : o;
      const [x, z] = [r.x + r.mx * out, r.z + r.mz * out];
      return [x, z, ground(x, z) + atT(c.hs, r.t) + c.tilt * out];
    };
    return { seg: seg[0].seg, rows: seg, right: seg.map((r) => at(r, lo)), left: seg.map((r) => at(r, hi)), lo, hi, half };
  });
}

/** The surfaces of `courses`, filed: what a road next to them asks. */
export function slabsOf(courses: Iterable<Course>, ground: (x: number, z: number) => number): Slabs {
  const slabs = new Slabs();
  for (const c of courses) {
    for (const s of edgesOf(c, ground)) {
      for (let k = 0; k + 1 < s.rows.length; k++) {
        const [a, b, d, e] = [s.right[k], s.left[k], s.left[k + 1], s.right[k + 1]];
        slabs.add({ way: c.w.id, x: [a[0], b[0], d[0], e[0]], z: [a[1], b[1], d[1], e[1]], y: [a[2], b[2], d[2], e[2]], lo: s.lo, hi: s.hi, half: s.half, free: isFree(c.w) });
      }
    }
  }
  return slabs;
}

const mix = (a: number[], b: number[], f: number): number[] => a.map((v, i) => v + (b[i] - v) * f);

/** Draws and lists what `c` needs where it is off the ground. `id` is the piece's own. */
export function raise(out: Out, id: string, c: Course, slabs: Slabs, into: Raised): void {
  const ground = (x: number, z: number): number => out.ground.y(x, z);
  if (!c.hs.some((h) => h > LOW_M)) return;
  const way = c.w.id;
  const free = isFree(c.w);
  let sides = false;
  let guards = false;
  /** One straight edge from a to b with the open on its left hand; `na` and `nb` point out over it. `own`: the way whose surface is not a neighbour. `middle`: the edge toward the other side of a freeway. */
  const edge = (a: number[], b: number[], na: XZ, nb: XZ, slice: number, own: number, middle = false): void => {
    const long = dist([a[0], a[1]], [b[0], b[1]]);
    if (long < 1e-3) return;
    const parts = Math.max(1, Math.ceil(long / slice));
    // Where the two sides of a freeway lie side by side at one height there is a wall between them all the same. One of the two has it: the one that goes this way.
    const divides = middle && free && (b[0] - a[0]) * 0.42 + (b[1] - a[1]) * 0.91 > 0;
    const oncoming = (o: { deep: number; of: Slab }): boolean => o.of.free && o.deep < 0 && (o.of.x[3] - o.of.x[0]) * (b[0] - a[0]) + (o.of.z[3] - o.of.z[0]) * (b[1] - a[1]) < 0;
    const side: boolean[] = [];
    const guard: boolean[] = [];
    const stops: boolean[] = [];
    /** Where a side goes down from a place that two roads share: how high the lower of them is. */
    const under: number[] = [];
    for (let i = 0; i < parts; i++) {
      const f = (i + 0.5) / parts;
      const p = mix(a, b, f);
      const n = mix(na, nb, f);
      const h = p[2] - ground(p[0], p[1]);
      const beyond = slabs.at(p[0] + n[0] * 0.4, p[1] + n[1] * 0.4, own);
      const here = slabs.at(p[0] - n[0] * 0.2, p[1] - n[1] * 0.2, way);
      const level = (o: { y: number }): boolean => Math.abs(o.y - p[2]) < LEVEL_M;
      const driven = own < 0 && slabs.at(p[0] - n[0] * 0.2, p[1] - n[1] * 0.2, own).some((o) => o.deep > IN_WAY_M && level(o));
      const across = driven ? [1.2, WEDGE_M].flatMap((d) => slabs.at(p[0] + n[0] * d, p[1] + n[1] * d, own).filter(level)) : [];
      const met = [...across, ...beyond.filter(level), ...here.filter((o) => o.deep > IN_WAY_M && level(o))];
      const joins = met.length > 0;
      const passes = [...beyond, ...here].some((o) => o.deep > -1 && o.y < p[2] - 0.3 && (o.y < p[2] - BELOW_M || !joins));
      side.push(!c.deck && h > LOW_M && !passes && !beyond.some((o) => o.y > p[2] - 0.3 && level(o)));
      guard.push((c.deck || h > GUARD_M) && (!joins || (divides && met.every(oncoming))));
      stops.push(side[i] && !joins);
      under.push(side[i] && joins ? Math.min(p[2], ...met.map((o) => o.y)) : -Infinity);
    }
    for (const [from, to] of runs(side)) {
      const [p, q] = [mix(a, b, from / parts), mix(a, b, to / parts)];
      const [gp, gq] = [ground(p[0], p[1]), ground(q[0], q[1])];
      const m = out.mesh(`${id}/side`, 'wall');
      const [u0, u1] = [(long * from) / parts, (long * to) / parts];
      m.quad(m.v(p[0], gp, p[1], u0, 0), m.v(p[0], p[2], p[1], u0, p[2] - gp), m.v(q[0], q[2], q[1], u1, q[2] - gq), m.v(q[0], gq, q[1], u1, 0));
      sides = true;
    }
    for (const [from, to] of runs(stops)) {
      const [p, q] = [mix(a, b, from / parts), mix(a, b, to / parts)];
      into.walls.push(p[0], p[1], q[0], q[1], 0.05, ground(p[0], p[1]), p[2], ground(q[0], q[1]), q[2]);
    }
    // whoever is on either of the two is over the top of it (he is asked about from a step above his feet)
    under.forEach((top, i) => {
      const [p, q] = [mix(a, b, i / parts), mix(a, b, (i + 1) / parts)];
      const [gp, gq] = [ground(p[0], p[1]), ground(q[0], q[1])];
      if (top - Math.min(gp, gq) > LOW_M) into.walls.push(p[0], p[1], q[0], q[1], 0.05, gp, top, gq, top);
    });
    for (const [from, to] of runs(guard)) {
      const inward = (e: number[], n: XZ, d: number): number[] => [e[0] - n[0] * d, e[1] - n[1] * d, e[2]];
      const [f0, f1] = [from / parts, to / parts];
      const [np, nq] = [mix(na, nb, f0) as XZ, mix(na, nb, f1) as XZ];
      const [p, q] = [mix(a, b, f0), mix(a, b, f1)];
      const [pi, qi] = [inward(p, np, PARAPET_W), inward(q, nq, PARAPET_W)];
      const m = out.mesh(`${id}/parapet`, 'parapet');
      const [u0, u1] = [(long * from) / parts, (long * to) / parts];
      const v = (e: number[], up: number, u: number, w: number): number => m.v(e[0], e[2] + up, e[1], u, w);
      m.quad(v(p, 0, u0, 0), v(p, PARAPET_H, u0, PARAPET_H), v(q, PARAPET_H, u1, PARAPET_H), v(q, 0, u1, 0));
      m.quad(v(p, PARAPET_H, u0, 0), v(pi, PARAPET_H, u0, PARAPET_W), v(qi, PARAPET_H, u1, PARAPET_W), v(q, PARAPET_H, u1, 0));
      m.quad(v(pi, PARAPET_H, u0, PARAPET_H), v(pi, 0, u0, 0), v(qi, 0, u1, 0), v(qi, PARAPET_H, u1, PARAPET_H));
      // its two ends, where it stops for a road that joins
      if (from > 0) m.quad(v(p, 0, 0, 0), v(pi, 0, PARAPET_W, 0), v(pi, PARAPET_H, PARAPET_W, PARAPET_H), v(p, PARAPET_H, 0, PARAPET_H));
      if (to < parts) m.quad(v(q, 0, 0, 0), v(q, PARAPET_H, 0, PARAPET_H), v(qi, PARAPET_H, PARAPET_W, PARAPET_H), v(qi, 0, PARAPET_W, 0));
      const [mp, mq] = [inward(p, np, PARAPET_W / 2), inward(q, nq, PARAPET_W / 2)];
      into.walls.push(mp[0], mp[1], mq[0], mq[1], PARAPET_W / 2, p[2] - 0.2, p[2] + PARAPET_H, q[2] - 0.2, q[2] + PARAPET_H);
      guards = true;
    }
  };
  const toward = (p: number[], q: number[]): XZ => {
    const d = dist([p[0], p[1]], [q[0], q[1]]) || 1;
    return [(p[0] - q[0]) / d, (p[1] - q[1]) / d];
  };
  const all = edgesOf(c, ground);
  all.forEach((s, i) => {
    for (let k = 0; k + 1 < s.rows.length; k++) {
      const [ra, la, lb, rb] = [s.right[k], s.left[k], s.left[k + 1], s.right[k + 1]];
      if (Math.max(atT(c.hs, s.rows[k].t), atT(c.hs, s.rows[k + 1].t)) <= 0.02) continue;
      into.floors.push(...ra, ...la, ...lb, ...rb);
      // the left edge runs with the road and the right one against it, so that both have the open on the same hand
      edge(la, lb, toward(la, ra), toward(lb, rb), SLICE_M, way, true);
      edge(rb, ra, toward(rb, lb), toward(ra, la), SLICE_M, way);
    }
    // where it ends, or goes on narrower than it was, the part of its width that goes on nowhere
    const same = (o: typeof s | undefined): boolean => !!o && o.lo === s.lo && o.hi === s.hi;
    const last = s.rows.length - 1;
    if (last < 1) return;
    if (!same(all[i - 1])) {
      const back = toward(mix(s.right[0], s.left[0], 0.5), mix(s.right[1], s.left[1], 0.5));
      edge(s.right[0], s.left[0], back, back, 1, -1);
    }
    if (!same(all[i + 1])) {
      const on = toward(mix(s.right[last], s.left[last], 0.5), mix(s.right[last - 1], s.left[last - 1], 0.5));
      edge(s.left[last], s.right[last], on, on, 1, -1);
    }
  });
  if (sides) {
    out.entity({ id: `${id}/side`, kind: 'side', prim: 'P2', role: 'solid', way });
    out.collide(`${id}/side`, 'wall', 0);
  }
  if (guards) {
    out.entity({ id: `${id}/parapet`, kind: 'parapet', prim: 'P17', role: 'solid', way });
    out.collide(`${id}/parapet`, 'parapet', 0);
  }
}

/** The stretches of true, as [from, to). */
function runs(on: boolean[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < on.length; i++) {
    if (!on[i]) continue;
    const from = i;
    while (i < on.length && on[i]) i++;
    out.push([from, i]);
  }
  return out;
}

/** What a deck comes to at an end: a road on its own bank, another deck, or another deck that has the pier there already. */
export type End = 'bank' | 'pier' | 'none';
/** How far a pier may stand from its even place along the deck, to be out of the lanes below. */
const SHIFT_M = 12;

/** Whether something round of radius `r`, as high as `top`, would stand in a lane of any road but `id` that passes under there. */
export function standsInLane(slabs: Slabs, id: number, x: number, z: number, top: number, r: number): boolean {
  return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => slabs.at(x + dx, z + dz, id).some((o) => o.deep > 0 && o.y < top - 1));
}

/** A beam across the columns is this deep, and leaves this much room over a road below it (16 ft); under a deck lower than that there is none. */
const CAP_M = 1.05;
const CAP_CLEAR_M = 4.9;
const CAP_FROM_M = 3.3;
/** How thick the columns of a deck `wide` metres across are, as a radius. */
export const columnOf = (wide: number): number => Math.min(PIER_W / 2 - 0.05, Math.max(0.35, wide * 0.08));

/**
 * The columns under a deck and the beam across their heads. `q`: the middle of the deck there, across it, the ground and the girder's underside; `feet`: how far across
 * from the middle each column stands. Where the beam would hang into a road below there is none, and the columns go up into the girder.
 */
export function pier(m: Mesh, q: { x: number; z: number; lat: readonly [number, number] | XZ; y: number; top: number }, wide: number, tilt: number, feet: readonly number[], blocked: (x: number, z: number, y: number) => boolean): void {
  const r = columnOf(wide);
  const half = Math.max(wide / 2 - overhang(wide)[0], Math.max(...feet.map(Math.abs)) + r + 0.1);
  const steps = Math.ceil((half * 2) / 1.2);
  const low = q.y + q.top - CAP_M;
  const beam = q.top > CAP_FROM_M && Array.from({ length: steps + 1 }, (_, i) => (i / steps - 0.5) * 2 * half).every((o) => !blocked(q.x + q.lat[0] * o, q.z + q.lat[1] * o, low - CAP_CLEAR_M));
  for (const o of feet) column(m, q.x + q.lat[0] * o, q.y, q.z + q.lat[1] * o, r, q.top + tilt * o + (beam ? 0.1 - CAP_M : 0.06));
  if (beam) capBeam(m, q.x, q.z, [q.lat[0], q.lat[1]], half, Math.min(half, Math.max(...feet.map(Math.abs)) + r + 0.15), 2 * r + 0.3, CAP_M + 0.06, q.y + q.top + 0.06, tilt);
}

/**
 * What holds a deck up: piers no further apart than PIER_SPACING_M, and an abutment at an end that goes on as a road on its own bank of earth. An end
 * that goes on as another deck has a pier like any other, or none when the other deck has it. None of them stands in the lanes of a road underneath: it moves along the deck, and where
 * there is no room at all the deck does without.
 */
export function support(out: Out, id: string, c: Course, lo: number, hi: number, ends: readonly [End, End], slabs: Slabs, into: Raised): void {
  const pts = c.piece.pts;
  const s = arcLengths(pts);
  const len = s[s.length - 1];
  const interior = Math.max(0, Math.ceil(len / PIER_SPACING_M) - 1);
  const at: number[] = [0, len];
  for (let k = 1; k <= interior; k++) at.push((len * k) / (interior + 1));
  at.sort((a, b) => a - b);
  const mid = (lo + hi) / 2;
  const place = (sa: number) => {
    const p = pointAt(pts, s, sa);
    const t = p.seg + (s[p.seg + 1] > s[p.seg] ? (sa - s[p.seg]) / (s[p.seg + 1] - s[p.seg]) : 0);
    const lat = left(p.d);
    const y = out.ground.y(p.p[0], p.p[1]);
    return { p, lat, y, top: Math.max(0.5, atT(c.hs, t) - DECK_THICK_M), x: p.p[0] + lat[0] * mid, z: p.p[1] + lat[1] * mid, yaw: Math.atan2(p.d[1], p.d[0]) };
  };
  const inLane = (x: number, z: number, top: number, r: number): boolean => standsInLane(slabs, c.w.id, x, z, top, r);
  at.forEach((sa, k) => {
    const end = k === 0 || k === at.length - 1;
    const kind = end ? ends[k === 0 ? 0 : 1] : 'pier';
    if (kind === 'none') return;
    const e = place(sa);
    const wide = hi - lo + 0.6;
    if (kind === 'bank') {
      const parts = Math.ceil(wide / 1.5);
      const clear = Array.from({ length: parts + 1 }, (_, i) => ((i / parts) * 2 - 1) * (wide / 2)).every((o) => !inLane(e.x + e.lat[0] * o, e.z + e.lat[1] * o, e.top, 0.8));
      if (clear) {
        const eid = `${id}/abutment#${k}`;
        box(out.mesh(eid, 'abutment'), e.x, e.y, e.z, 1.6, e.top, wide, e.yaw, true);
        out.entity({ id: eid, kind: 'abutment', prim: 'P2', role: 'solid', at: [e.p.p[0], e.y, e.p.p[1]] });
        out.collide(eid, 'abutment', 0);
        const w = wide / 2;
        into.walls.push(e.x - e.lat[0] * w, e.z - e.lat[1] * w, e.x + e.lat[0] * w, e.z + e.lat[1] * w, 0.8, e.y, e.y + e.top, e.y, e.y + e.top);
        return;
      }
    }
    // the first spot, nearest its even place, with both columns clear; or else with one
    const feet = [-0.3, 0.3].map((f) => (hi - lo) * f);
    let best: { q: ReturnType<typeof place>; feet: number[] } | null = null;
    for (let d = 0; d <= SHIFT_M && best?.feet.length !== 2; d += 1.5) {
      for (const sign of d ? [1, -1] : [1]) {
        const to = sa + d * sign;
        if (to < 0 || to > len) continue;
        const q = place(to);
        const free = feet.filter((o) => !inLane(q.x + q.lat[0] * o, q.z + q.lat[1] * o, q.top, PIER_W / 2 + 0.3));
        if (free.length > (best?.feet.length ?? 0)) best = { q, feet: free };
      }
    }
    if (!best) return;
    const eid = `${id}/pier#${k}`;
    const m = out.mesh(eid, 'pier');
    const q = best.q;
    pier(m, q, hi - lo, c.tilt, best.feet, (x, z, y) => slabs.at(x, z, c.w.id).some((o) => o.deep > -0.5 && o.y > y && o.y < q.y + q.top - 1));
    const r = columnOf(hi - lo);
    for (const o of best.feet) {
      const [x, z] = [q.x + q.lat[0] * o, q.z + q.lat[1] * o];
      const [dx, dz] = [q.p.d[0] * 0.1, q.p.d[1] * 0.1];
      into.walls.push(x - dx, z - dz, x + dx, z + dz, r, q.y, q.y + q.top, q.y, q.y + q.top);
    }
    out.entity({ id: eid, kind: 'pier', prim: 'P2', role: 'solid', at: [best.q.p.p[0], best.q.y, best.q.p.p[1]] });
    out.collide(eid, 'pier', 0);
  });
}
