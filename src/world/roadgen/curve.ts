// A road's centre line with its bends rounded. The map gives a curve as a few straight pieces; a real curb is an arc. Each bend is replaced by
// an arc that starts and ends on the two straights, so the line has no kink and never swings past them. Geometry, paint, curbs and traffic
// lanes all come from this one line. Pure functions, no state.
import { CLIP_EPS, SIDEWALK_M } from './consts.ts';
import { clipPolyline, dir, dist, type Cuts, type Piece } from './geom.ts';
import type { Split } from './splits.ts';
import type { ChunkWay, Rect, XZ } from './types.ts';

/** The most the rounded line may leave a mapped node, metres. */
export const CURVE_DEV_M = 1;
/** One straight step of an arc turns at most this far. */
export const CURVE_STEP_DEG = 8;
/** A bend sharper than this is a corner the map means (a parking aisle, a U-turn), and one gentler than the other is already straight. */
const SHARPEST_DEG = 120;
const GENTLEST_DEG = 3;
/** A road that carries on into a wider one spreads to meet it over this far, by at most this much each side. */
export const FLARE_M = 30;
export const FLARE_MAX_M = 5.5;
/** A street that goes on into one far wider spreads all the way: Sammy Davis Jr Drive and Valley View Boulevard have two lanes between stretches of six, and the
 *  curb stood out up to 9 m in one step where they meet (12-28). The more it spreads the longer it takes. */
const STREET_FLARE_MAX_M = 15;
/** A drive does it over a car's length or two: what stands beside it (a hotel's columns, a hedge) was set out by the width it has. */
export const DRIVE_FLARE_M = 9;
/** A freeway and its ramps take longer: where a lane was added or dropped the shoulder and the barrier jumped aside by half a lane or more at one line, 174 times on the map (12-28). It runs straight there, as a freeway's edge does, so one point where it begins will do. */
export const FREEWAY_FLARE_M = 60;
const FLARE_STEP_M = 5;

/** Points of the drawn line stand at least this far apart: any closer and an edge 10 m out from it folds back on itself. */
const MIN_STEP_M = 0.5;
/** Two ways that end at one node are one road there when one carries on from the other within this angle. */
const CARRIES_ON_DEG = 35;
/** And where no third road comes to the node, within this one: a street that turns a corner there and has another name beyond it. Each of the two ended square, and a wedge of bare sand lay in the
 *  outside of the bend, on 9,669 of them over the whole map (Jurani Street and Falvo Avenue, 01-01). */
const TURNS_DEG = 110;

export interface Curve {
  pts: XZ[];
  /** Fractional original-node index of each point (the middle of node i's arc is i). */
  t: number[];
  /** How far the road's two edges stand out past its own width at each point. */
  wide: number[];
}

/** What a way meets past its ends, where another way carries it on. */
export interface Ends {
  before?: XZ;
  after?: XZ;
  /** Half widths of the way's own asphalt and of the ways it goes on to. */
  half: number;
  beforeHalf?: number;
  afterHalf?: number;
  /** Metres it takes to spread (FLARE_M when not given). */
  over?: number;
  /** The way the road runs just there, half way between the two (geom.ts Cuts). */
  into?: XZ;
  outOf?: XZ;
  intoMost?: number;
  outOfMost?: number;
}

const turnDeg = (u: XZ, v: XZ): number => (Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) * 180) / Math.PI;

/** The arc that rounds the bend a-b-c, from the first straight to the second, as points with `f` = -1 at its start, 0 in the middle, 1 at its end; `reach` is how far along each straight it begins. Null when the bend stays as it is. */
function arc(a: XZ, b: XZ, c: XZ, tightest: number, roomA: number, roomC: number): { pts: XZ[]; f: number[]; reach: number } | null {
  const u = dir(a, b);
  const v = dir(b, c);
  const deg = turnDeg(u, v);
  if (deg < GENTLEST_DEG || deg > SHARPEST_DEG) return null;
  const half = (deg * Math.PI) / 360;
  // the radius that keeps the arc's middle CURVE_DEV_M from the node, or less where the straights are short
  const widest = (CURVE_DEV_M / (1 / Math.cos(half) - 1)) * Math.tan(half);
  const reach = Math.min(widest, dist(a, b) / 2, dist(b, c) / 2, dist(a, b) - roomA, dist(b, c) - roomC);
  if (reach < 0.05) return null;
  const r = reach / Math.tan(half);
  if (r < tightest) return null; // tighter than the road is wide: its inner edge would fold over itself
  const turn = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : -1;
  const p: XZ = [b[0] - u[0] * reach, b[1] - u[1] * reach];
  const centre: XZ = [p[0] - u[1] * r * turn, p[1] + u[0] * r * turn];
  const start = Math.atan2(p[1] - centre[1], p[0] - centre[0]);
  const n = Math.max(2, 2 * Math.ceil(deg / (2 * CURVE_STEP_DEG)));
  const pts: XZ[] = [];
  const f: number[] = [];
  for (let k = 0; k <= n; k++) {
    const at = start + turn * 2 * half * (k / n);
    pts.push([centre[0] + Math.cos(at) * r, centre[1] + Math.sin(at) * r]);
    f.push((2 * k) / n - 1);
  }
  return { pts, f, reach };
}

/**
 * `pts` with its bends rounded. Past an end another way may carry the road on: the end bend is shared with that way, each drawing its own half.
 * `held` says which points stay as mapped: a node where roads join, so that they still meet exactly there.
 */
export function rounded(pts: XZ[], ends: Ends = { half: 0 }, held: (i: number) => boolean = () => false): Curve {
  const out: Curve = { pts: [], t: [], wide: [] };
  const push = (p: XZ, t: number): void => {
    const last = out.pts[out.pts.length - 1];
    if (last && dist(last, p) < 0.01) return;
    out.pts.push(p);
    out.t.push(t);
    out.wide.push(0);
  };
  const n = pts.length;
  // how much straight a bend left as mapped needs on each side of it, so that the road's inner edge does not fold back there
  const room = (i: number): number => {
    const a = i > 0 ? pts[i - 1] : ends.before;
    const c = i < n - 1 ? pts[i + 1] : ends.after;
    return i < 0 || i >= n || !a || !c ? 0 : ends.half * Math.tan((Math.min(150, turnDeg(dir(a, pts[i]), dir(pts[i], c))) * Math.PI) / 360);
  };
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? pts[i - 1] : ends.before;
    const c = i < n - 1 ? pts[i + 1] : ends.after;
    // no arc so tight that the inner walk would fold onto itself
    const tightest = Math.max(ends.half, (i === 0 ? ends.beforeHalf : i === n - 1 ? ends.afterHalf : 0) ?? 0) + SIDEWALK_M + 0.5;
    const bend = a && c && !held(i) ? arc(a, pts[i], c, tightest, room(i - 1), room(i + 1)) : null;
    if (!bend) {
      push([pts[i][0], pts[i][1]], i);
      continue;
    }
    const la = dist(a!, pts[i]);
    const lc = dist(pts[i], c!);
    const mid = (bend.pts.length - 1) / 2;
    bend.pts.forEach((p, k) => {
      if ((i === 0 && k < mid) || (i === n - 1 && k > mid)) return;
      const f = bend.f[k];
      push(p, i + (f * bend.reach) / (f < 0 ? la : lc));
    });
  }
  return flared(tidy(out), ends);
}

/** Drops arc points that crowd their neighbours. The mapped nodes (whole `t`) always stay: ids and cross-sections are counted from them. */
function tidy(curve: Curve): Curve {
  const node = (i: number): boolean => Math.abs(curve.t[i] - Math.round(curve.t[i])) < 1e-9;
  const keep = [0];
  for (let i = 1; i < curve.pts.length; i++) {
    const last = keep[keep.length - 1];
    if (dist(curve.pts[last], curve.pts[i]) >= MIN_STEP_M) keep.push(i);
    else if (node(i)) {
      if (node(last)) keep.push(i);
      else keep[keep.length - 1] = i;
    }
  }
  return { pts: keep.map((i) => curve.pts[i]), t: keep.map((i) => curve.t[i]), wide: keep.map((i) => curve.wide[i]) };
}

/** The curve with its edges spread toward a wider road at either end, with points added so the spread is a smooth one. */
function flared(curve: Curve, ends: Ends): Curve {
  const by = (other: number | undefined): number => Math.max(0, Math.min(ends.over === DRIVE_FLARE_M ? FLARE_MAX_M : STREET_FLARE_MAX_M, (other ?? 0) - ends.half));
  const start = by(ends.beforeHalf);
  const end = by(ends.afterHalf);
  if (start < 0.3 && end < 0.3) return curve;
  const s = [0];
  for (let i = 1; i < curve.pts.length; i++) s.push(s[i - 1] + dist(curve.pts[i - 1], curve.pts[i]));
  const len = s[s.length - 1];
  const over = Math.min(ends.over ?? FLARE_M * Math.max(1, Math.max(start, end) / FLARE_MAX_M), len * 0.6);
  const straight = ends.over === FREEWAY_FLARE_M;
  const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : straight ? x : x * x * (3 - 2 * x));
  const wideAt = (at: number): number => Math.max(start * ease(1 - at / over), end * ease(1 - (len - at) / over));
  const marks = straight ? [...(start >= 0.3 ? [over] : []), ...(end >= 0.3 ? [len - over] : [])].sort((a, b) => a - b) : null;
  const next = (from: number): number => (marks ? (marks.find((m) => m > from + 0.01) ?? Infinity) : (Math.floor(from / FLARE_STEP_M + 1e-9) + 1) * FLARE_STEP_M);
  const out: Curve = { pts: [], t: [], wide: [] };
  for (let i = 0; i < curve.pts.length; i++) {
    out.pts.push(curve.pts[i]);
    out.t.push(curve.t[i]);
    out.wide.push(wideAt(s[i]));
    if (i === curve.pts.length - 1) break;
    const [a, b] = [curve.pts[i], curve.pts[i + 1]];
    for (let at = next(s[i]); at < s[i + 1] - 0.01; at = next(at)) {
      if (at - s[i] < MIN_STEP_M * 3 || s[i + 1] - at < MIN_STEP_M * 3 || !(marks || (start >= 0.3 && at < over) || (end >= 0.3 && at > len - over))) continue;
      const f = (at - s[i]) / (s[i + 1] - s[i]);
      out.pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      out.t.push(curve.t[i] + (curve.t[i + 1] - curve.t[i]) * f);
      out.wide.push(wideAt(at));
    }
  }
  return out;
}

/** The curve with a point at each of these places too (counted in the way's nodes), but for those a point is near already. */
export function knotted(curve: Curve, knots: readonly { t: number }[] = []): Curve {
  if (!knots.length) return curve;
  const out: Curve = { pts: [], t: [], wide: [] };
  let k = 0;
  for (let i = 0; i < curve.pts.length; i++) {
    out.pts.push(curve.pts[i]);
    out.t.push(curve.t[i]);
    out.wide.push(curve.wide[i]);
    if (i === curve.pts.length - 1) break;
    const [a, b] = [curve.pts[i], curve.pts[i + 1]];
    const [from, to] = [curve.t[i], curve.t[i + 1]];
    for (; k < knots.length && knots[k].t < to; k++) {
      const f = (knots[k].t - from) / (to - from);
      const p: XZ = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      if (f <= 0 || dist(p, out.pts[out.pts.length - 1]) < MIN_STEP_M || dist(p, b) < MIN_STEP_M) continue;
      out.pts.push(p);
      out.t.push(knots[k].t);
      out.wide.push(curve.wide[i] + (curve.wide[i + 1] - curve.wide[i]) * f);
    }
  }
  return out;
}

/** For each road way's two ends, the point the road goes on to there, when another way carries it straight enough. Ways meeting at one node are paired off straightest first (a street with a street before either with a drive), so both sides of a join agree. */
export function carriedOn(ways: ChunkWay[], halfOf: (w: ChunkWay) => number, splits: readonly Split[] = []): Map<number, Ends> {
  interface End {
    way: ChunkWay;
    last: boolean;
    /** The way's next point in from this end. */
    next: XZ;
    out: XZ;
  }
  const ends = new Map<number, End[]>();
  /** Nodes a road goes through. */
  const through = new Set<number>();
  for (const w of ways) {
    if (w.k !== 'road' || w.pts.length < 2) continue;
    const n = w.pts.length;
    for (let i = 1; i < n - 1; i++) through.add(w.nodes[i]);
    for (const last of [false, true]) {
      const node = w.nodes[last ? n - 1 : 0];
      const here = w.pts[last ? n - 1 : 0];
      const next = w.pts[last ? n - 2 : 1];
      (ends.get(node) ?? ends.set(node, []).get(node)!).push({ way: w, last, next, out: dir(here, next) });
    }
  }
  const found = new Map<number, Ends>();
  const endsOf = (w: ChunkWay): Ends => found.get(w.id) ?? found.set(w.id, { half: halfOf(w) }).get(w.id)!;
  // where a street splits, its halves start beside its middle: both are cut square to it, and it spreads to their outer curbs
  const split = new Set<string>();
  if (splits.length) {
    const byId = new Map(ways.map((w) => [w.id, w]));
    for (const s of splits) {
      const road = endsOf(byId.get(s.road)!);
      if (s.roadLast) road.afterHalf = s.out;
      else road.beforeHalf = s.out;
      split.add(`${s.road}/${s.roadLast}`);
      for (const h of s.halves) {
        const half = endsOf(byId.get(h.way)!);
        // (a half that comes in runs the other way)
        if (h.last) half.outOf = [-s.along[0], -s.along[1]];
        else half.into = s.along;
        split.add(`${h.way}/${h.last}`);
      }
    }
  }
  const link = (w: ChunkWay): boolean => w.cls.endsWith('_link');
  for (const [node, all] of ends) {
    const at = split.size ? all.filter((e) => !split.has(`${e.way.id}/${e.last}`)) : all;
    if (at.length < 2) continue;
    const most = all.length === 2 && !through.has(node) ? TURNS_DEG : CARRIES_ON_DEG;
    const pairs: { a: End; b: End; off: number; unlike: number }[] = [];
    for (let i = 0; i < at.length; i++)
      for (let j = i + 1; j < at.length; j++) {
        const a = at[i];
        const b = at[j];
        if (a.way === b.way || link(a.way) !== link(b.way)) continue;
        // to a hundredth of a degree, so the last bits of a coordinate never decide which pair is the straighter
        const off = Math.round((180 - turnDeg(a.out, b.out)) * 100) / 100;
        if (off <= most) pairs.push({ a, b, off, unlike: Number((a.way.cls === 'service') !== (b.way.cls === 'service')) });
      }
    pairs.sort((p, q) => p.unlike - q.unlike || p.off - q.off || p.a.way.id - q.a.way.id || p.b.way.id - q.b.way.id);
    const used = new Set<End>();
    for (const { a, b, off } of pairs) {
      if (used.has(a) || used.has(b)) continue;
      used.add(a).add(b);
      // how long the cut may be before the inner edge folds back on itself, with half of each straight for it
      const slant = (off * Math.PI) / 360;
      const straight = Math.min(dist(a.way.pts[a.last ? a.way.pts.length - 1 : 0], a.next), dist(b.way.pts[b.last ? b.way.pts.length - 1 : 0], b.next)) / 2;
      const long = Math.min(1 / Math.cos(slant), Math.max(1, straight / ((Math.max(halfOf(a.way), halfOf(b.way)) + SIDEWALK_M + 0.5) * Math.max(Math.sin(slant), 1e-6))));
      for (const [me, other] of [[a, b], [b, a]]) {
        const e = endsOf(me.way);
        const on = dir(me.out, other.out); // from this road into the other
        if (me.last) [e.after, e.afterHalf, e.outOf, e.outOfMost] = [other.next, halfOf(other.way), on, long];
        else [e.before, e.beforeHalf, e.into, e.intoMost] = [other.next, halfOf(other.way), [-on[0], -on[1]], long];
      }
    }
  }
  return found;
}

/** A piece of a rounded line: `clipPolyline`'s, with `t` and `first` counted in the way's own nodes, and the edges' spread at each point. */
export interface CurvePiece extends Piece, Cuts {
  wide: number[];
  /** The whole node index at or before the start of the mapped line's own piece: names count from it. */
  from: number;
}

/**
 * The rounded line cut at a rectangle (all of it when there is none). Each piece is named after the piece of the `mapped` line it stands for,
 * so a tile's parts and lanes keep their names however finely a bend at its edge is drawn.
 */
export function clipCurve(curve: Curve, rect: Rect | undefined, mapped: XZ[]): CurvePiece[] {
  if (!rect) return [{ first: 0, from: 0, t: curve.t, pts: curve.pts, whole: true, wide: curve.wide }];
  const plain = clipPolyline(mapped, rect);
  const taken = new Set<Piece>();
  return clipPolyline(curve.pts, rect).map((p) => {
    const at = (values: number[], j: number): number => {
      const i = Math.min(values.length - 2, Math.max(0, Math.floor(j)));
      return values[i] + (values[i + 1] - values[i]) * (j - i);
    };
    const t = p.t.map((j) => at(curve.t, j));
    const shared = (o: Piece): number => Math.min(o.t[o.t.length - 1], t[t.length - 1]) - Math.max(o.t[0], t[0]);
    const own = plain.filter((o) => !taken.has(o) && shared(o) > 0).sort((a, b) => shared(b) - shared(a))[0];
    if (own) taken.add(own);
    const first = own ? own.first : Math.max(0, Math.ceil(t[0] - CLIP_EPS));
    return { first, from: Math.floor((own ? own.t[0] : t[0]) + 1e-6), t, pts: p.pts, whole: p.whole, wide: p.t.map((j) => at(curve.wide, j)) };
  });
}
