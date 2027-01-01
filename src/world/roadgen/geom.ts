// Polyline geometry in doubles (world metres). Pure functions, no state.
import { CLIP_EPS, MITER_LIMIT, MITER_SHARPEST, RIBBON_STEP_M, WIDEST_HALF_M } from './consts.ts';
import type { Rect, XZ } from './types.ts';

export const dist = (a: XZ, b: XZ): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Unit direction a to b ([1, 0] when the points coincide). */
export function dir(a: XZ, b: XZ): XZ {
  const l = dist(a, b);
  return l < 1e-12 ? [1, 0] : [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
}

/** Left of travel. x grows east and z grows south, so heading east (+x) the left hand is north (-z). */
export const left = (d: XZ): XZ => [d[1], -d[0]];

export function arcLengths(pts: XZ[]): number[] {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + dist(pts[i - 1], pts[i]));
  return s;
}

export const length = (pts: XZ[]): number => arcLengths(pts)[pts.length - 1];

/** Turning angle at node i in degrees (0 for the end nodes). */
export function bendDeg(pts: XZ[], i: number): number {
  if (i <= 0 || i >= pts.length - 1) return 0;
  const a = dir(pts[i - 1], pts[i]);
  const b = dir(pts[i], pts[i + 1]);
  return (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * 180) / Math.PI;
}

/**
 * The miter vector of node i: add `offset * miter` to the node to move it `offset` metres to the left. Up to MITER_CAP_DEG
 * the offset stays exactly `offset` away from both neighbouring segments; sharper bends are capped at MITER_LIMIT times the
 * offset, so the ribbon stays joined (no gap, no spike) and gets narrower at that one node. Where the straights on both sides
 * are long enough for the inner edge not to fold back, a sharper bend keeps its full width as well: a street pinched there left a
 * strip of sand between it and the corner laid along its edge (12-31).
 */
export function miter(pts: XZ[], i: number): XZ {
  const nb = i < pts.length - 1 ? left(dir(pts[i], pts[i + 1])) : null;
  const na = i > 0 ? left(dir(pts[i - 1], pts[i])) : null;
  if (!na) return nb as XZ;
  if (!nb) return na;
  const mx = na[0] + nb[0];
  const mz = na[1] + nb[1];
  const ml = Math.hypot(mx, mz);
  if (ml < 1e-9) return nb;
  const ux = mx / ml;
  const uz = mz / ml;
  const cos = ux * na[0] + uz * na[1];
  const straight = Math.min(dist(pts[i - 1], pts[i]), dist(pts[i], pts[i + 1]), RIBBON_STEP_M) / 2;
  const roomy = cos > MITER_SHARPEST && straight * cos >= WIDEST_HALF_M * Math.sqrt(1 - cos * cos);
  const scale = roomy ? 1 / cos : Math.min(1 / Math.max(cos, 1e-6), MITER_LIMIT);
  return [ux * scale, uz * scale];
}

/** A row of a ribbon: a point on the centre line with its miter vector, arc length and the original segment it lies in. */
export interface Row {
  x: number;
  z: number;
  s: number;
  mx: number;
  mz: number;
  /** Fractional original-node index (node i = i, halfway to node i+1 = i + 0.5). */
  t: number;
  seg: number;
  /** How far the road's edges stand out past its own width here (curve.ts). */
  wide?: number;
}

/** The way a line runs at its two ends, where something else carries it on: the two are cut along one line there, so no slit opens between them on the outside of the bend. */
export interface Cuts {
  into?: XZ;
  outOf?: XZ;
  /** How much longer than its offset the cut may be there, so that a bent road keeps its full width through the joint (1 when not given). */
  intoMost?: number;
  outOfMost?: number;
}

/** The left normals of a line's points, mitred at its bends and cut at its ends as `cuts` says. */
export function normalsOf(pts: XZ[], cuts: Cuts = {}): XZ[] {
  const ms = pts.map((_, i) => miter(pts, i));
  // as long as the slant makes it: the edge stays as far from the line as it is all along
  const cut = (line: XZ, along: XZ, most = 1): XZ => {
    const n = left(line), long = Math.max(1, Math.min(most, 1 / Math.max(line[0] * along[0] + line[1] * along[1], 1e-6)));
    return [n[0] * long, n[1] * long];
  };
  const last = pts.length - 1;
  if (cuts.into) ms[0] = cut(cuts.into, dir(pts[0], pts[1]), cuts.intoMost);
  if (cuts.outOf) ms[last] = cut(cuts.outOf, dir(pts[last - 1], pts[last]), cuts.outOfMost);
  return ms;
}

/** Rows along a polyline: every original node, plus extra rows so no segment is longer than RIBBON_STEP_M. */
export function rowsOf(pts: XZ[], step = RIBBON_STEP_M, cuts: Cuts = {}): Row[][] {
  const s = arcLengths(pts);
  const ms = normalsOf(pts, cuts);
  const segs: Row[][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const len = s[i + 1] - s[i];
    const n = Math.max(1, Math.ceil(len / step - 1e-6)); // a length of exactly one step stays one, wherever on the map it is
    const rows: Row[] = [];
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      const interior = k > 0 && k < n;
      // Interior rows lie on a straight segment: their miter is the plain left normal.
      const m = k === 0 ? ms[i] : k === n ? ms[i + 1] : left(dir(pts[i], pts[i + 1]));
      rows.push({ x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, z: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, s: s[i] + len * f, mx: m[0], mz: m[1], t: i + f, seg: i });
      void interior;
    }
    segs.push(rows);
  }
  return segs;
}

/** Point at arc length s along the polyline, with the segment index. */
export function pointAt(pts: XZ[], s: number[], at: number): { p: XZ; d: XZ; seg: number } {
  let i = 0;
  while (i < pts.length - 2 && s[i + 1] < at) i++;
  const f = s[i + 1] > s[i] ? Math.max(0, Math.min(1, (at - s[i]) / (s[i + 1] - s[i]))) : 0;
  return { p: [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f], d: dir(pts[i], pts[i + 1]), seg: i };
}

// ---------------------------------------------------------------- clipping to a district rectangle

const inside = (p: XZ, r: Rect): boolean => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];

/** Where segment a to b crosses the rectangle edge, as a fraction along it (the one nearest `from`); null when it does not. */
function edgeCross(a: XZ, b: XZ, r: Rect, enter: boolean): number | null {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < CLIP_EPS) return q >= 0;
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  if (!(clip(-dx, a[0] - r[0]) && clip(dx, r[2] - a[0]) && clip(-dz, a[1] - r[1]) && clip(dz, r[3] - a[1]))) return null;
  return enter ? t0 : t1;
}

/** A run of a polyline inside a rectangle: `first` is the original index of the first original node in the run. */
export interface Piece {
  /** Original node index of the first original node of this piece (the k of `way/<id>#<k>`). */
  first: number;
  /** Fractional original-node index of each point of the piece (original nodes are whole numbers). */
  t: number[];
  pts: XZ[];
  whole: boolean;
}

/** Cuts a polyline at a rectangle. Returns one whole piece when everything is inside; nothing when nothing is. */
export function clipPolyline(pts: XZ[], r: Rect): Piece[] {
  if (pts.every((p) => inside(p, r))) return [{ first: 0, t: pts.map((_, i) => i), pts: pts.map((p) => [p[0], p[1]] as XZ), whole: true }];
  const out: Piece[] = [];
  let cur: { t: number[]; pts: XZ[]; first: number } | null = null;
  const close = (): void => {
    if (cur && cur.pts.length >= 2) out.push({ first: cur.first, t: cur.t, pts: cur.pts, whole: false });
    cur = null;
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const ai = inside(a, r);
    const bi = inside(b, r);
    if (ai && !cur) cur = { t: [i], pts: [[a[0], a[1]]], first: i };
    if (ai && bi) {
      cur!.t.push(i + 1);
      cur!.pts.push([b[0], b[1]]);
      continue;
    }
    // The segment crosses the rectangle edge, enters it, leaves it, or passes through it.
    const tin = ai ? 0 : edgeCross(a, b, r, true);
    const tout = bi ? 1 : edgeCross(a, b, r, false);
    if (tin === null || tout === null || tout - tin < CLIP_EPS) {
      if (ai) close();
      continue;
    }
    if (!ai) {
      close();
      const p: XZ = [a[0] + (b[0] - a[0]) * tin, a[1] + (b[1] - a[1]) * tin];
      cur = { t: [i + tin], pts: [p], first: i + 1 };
    }
    if (!bi) {
      cur!.t.push(i + tout);
      cur!.pts.push([a[0] + (b[0] - a[0]) * tout, a[1] + (b[1] - a[1]) * tout]);
      close();
    } else {
      cur!.t.push(i + 1);
      cur!.pts.push([b[0], b[1]]);
    }
  }
  close();
  return out;
}

/** Linear interpolation of a per-original-node array at fractional node index t. */
export function atT(values: number[], t: number): number {
  const i = Math.min(values.length - 2, Math.max(0, Math.floor(t)));
  const f = t - i;
  return values[i] + (values[i + 1] - values[i]) * f;
}
