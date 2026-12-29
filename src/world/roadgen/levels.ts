// Raised roads that lie side by side are at one height. Every road's height was worked out by itself, along its own line: a ramp left the freeway's side and went down
// (or stayed down) while its lanes were still against the freeway's, the two halves of a street began their climb to one bridge at two places, and there was a step in
// the asphalt between them, up to a man's height: 6 km of it, and 11 km of streets with one half higher than the other (12-28).
//
// Here the places where two such roads lie against each other are tied together, and each lot of them gets one height, between what its roads had: the freeway hardly
// moves and the ramp comes to it, and of two halves the lower one goes up. From there each road goes back to its own height a little at a time. What must not change
// is a limit, and not a wish: a bridge comes no lower, what goes under one no higher, a ramp still ends on the ground, no road gets steeper than STEEPER over its own
// rule. Two that cannot be level within that, or only with a hump in one of them, are left as they were: a ramp that must go up at once has a wall beside it.
//
// (Lifting the lower one until nothing moves any more did not do: a ramp half way up to a bridge took the street with it, and that street the next, up to 9 m.)
// Pure functions, no state. Every tile works it out for its own neighbourhood, and two of them come to the same height at the border between them.
import { DECK_PER_LAYER_M, MEDIAN_MAX_M } from './consts.ts';
import { atT, dist } from './geom.ts';
import { DECK_GRADE, gradeOf, heightsOf, isDeck, isLink, isUnderground, primOf, stationsOf, type Net } from './network.ts';
import { bandsOf, extent, specsOf } from './section.ts';
import { SUNK_TAG } from './sunk.ts';
import type { ChunkWay, XZ } from './types.ts';

/** A place on a road between two of the map's own points where its height is worked out too: beside a point of its neighbour, or where the two part. */
export interface Knot {
  /** A number of its own, below zero (no node of the map has one like that). */
  n: number;
  /** Counted in the way's nodes. */
  t: number;
  p: XZ;
}

/** Two roads side by side whose heights are nearer than this are on one level. */
const ONE_LEVEL_M = 2;
/** Two that part or join there are until they no longer touch, unless one goes over the other. */
const PARTING_M = 3.2;
/** Two roads run along each other when they are this near to parallel (the cosine of 25 degrees). */
const ALONG = Math.cos((25 * Math.PI) / 180);
/** From curb to curb (or shoulder to shoulder) this near, they touch. */
const TOUCH_M = 1;
/** Along a road it is asked this often what lies beside it. */
const STEP_M = 2;
/** So many times over at the most. */
const ROUNDS = 8;
/** Nearer than this to a point whose height is known already, there is no need of another. */
const NEAR_M = 1;
/** No road is lifted or let down by more than this. */
const MOVED_M = 2.6;
/** A step that would still be higher than this if the two came as near as they can is left as it was. */
const KERB_M = 0.5;
/** Over about this many metres a road goes from its neighbour's height back to its own. */
const BEND_M = 40;
/** So far, and so far, from where two roads part each has a place of its own. */
const BACK_M = [20, 45, 80];
/** That is worked over until nothing moves by more than this, and so often at the most. */
const SETTLED_M = 0.002;
const TURNS = 60;
/** A road is not to get a hump or a dip so high, seen over so many metres to both sides. */
const HUMP_H = 0.25;
const HUMP_M = 40;
/** What stood on the ground and would be lifted by less than this stays there, and what stood higher stays if it would move by less than that. */
const GROUND_M = 0.05;
const SAME_M = 0.02;
/** A knot nearer than this to the line between its neighbours is taken out again. */
const THIN_M = 0.04;
/** So much steeper than by its own rule a road may get where it comes to the height of its neighbour or goes back to its own (a ramp 7 percent, a street 6). */
export const STEEPER = 0.01;
/** Further than this from the nearest such place no road is asked. */
const REACH_M = 240;
/** A bridge or a road at least this far over another passes over it. */
const OVER_M = 2;
/** Lower than this a ramp has landed. */
const LANDED_M = 0.3;

type Station = ReturnType<typeof stationsOf>[number];
/** The places of a net's ways, each list as long as its way gets no other knot: they are asked for over and over. */
const listed = new WeakMap<Net, Map<number, { knots: number; at: Station[] }>>();
function placesOf(net: Net, w: ChunkWay): readonly Station[] {
  const lists = listed.get(net) ?? listed.set(net, new Map()).get(net)!;
  const knots = net.knots.get(w.id)?.length ?? 0;
  const had = lists.get(w.id);
  if (had?.knots === knots) return had.at;
  const at = stationsOf(net, w);
  lists.set(w.id, { knots, at });
  return at;
}

interface Road {
  w: ChunkWay;
  box: number[];
  /** Its height at its own nodes. */
  hs: number[];
  top: number;
  /** How far its asphalt and shoulders reach from its middle line, to its right and to its left. */
  right: number;
  left: number;
}

const lerp = (a: XZ, b: XZ, f: number): XZ => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const pointOf = (w: ChunkWay, t: number): XZ => {
  const i = Math.min(w.pts.length - 2, Math.max(0, Math.floor(t)));
  return lerp(w.pts[i], w.pts[i + 1], t - i);
};

function roadsOf(net: Net): Road[] {
  const out: Road[] = [];
  for (const w of net.ways) {
    if (w.k !== 'road' || w.pts.length < 2 || isUnderground(w) || w.tags[SUNK_TAG] || net.flat.has(w.id) || net.under.has(w.id)) continue;
    const hs = heightsOf(net, w);
    if (hs.some((h) => h < 0)) continue;
    const prim = primOf(w, net);
    const [lo, hi] = extent(bandsOf(prim, specsOf(w, prim, net)[0], w).filter((b) => b.mat !== 'median' && b.mat !== 'curb'));
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of w.pts) [box[0], box[1], box[2], box[3]] = [Math.min(box[0], x), Math.min(box[1], z), Math.max(box[2], x), Math.max(box[3], z)];
    out.push({ w, box, hs, top: Math.max(...hs), right: -lo, left: hi });
  }
  return out;
}

const apart = (a: number[], b: number[], by: number): boolean => a[0] > b[2] + by || a[2] < b[0] - by || a[1] > b[3] + by || a[3] < b[1] - by;

/** The place on `w` nearest to `p`: how far off, where along `w`, which way `w` runs there, and on which hand of it `p` lies (1 its left, -1 its right). */
function nearestOn(w: ChunkWay, p: XZ, within: number): { d: number; t: number; u: XZ; hand: number } | null {
  let best = within * within;
  let out: { d: number; t: number; u: XZ; hand: number } | null = null;
  for (let i = 0; i + 1 < w.pts.length; i++) {
    const [a, b] = [w.pts[i], w.pts[i + 1]];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-9) continue;
    const f = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2;
    const g = Math.max(0, Math.min(1, f));
    const [x, z] = [p[0] - a[0] - dx * g, p[1] - a[1] - dz * g];
    const d2 = x * x + z * z;
    if (d2 >= best) continue;
    best = d2;
    const len = Math.sqrt(l2);
    out = null; // (nearest to its end, and past it: that is not beside it)
    if ((i === 0 && f * len < -0.1) || (i + 2 === w.pts.length && (f - 1) * len > 0.1)) continue;
    out = { d: Math.sqrt(d2), t: i + g, u: [dx / len, dz / len], hand: (p[1] - a[1]) * dx - (p[0] - a[0]) * dz > 0 ? 1 : -1 };
  }
  return out;
}

/** The stretches of `a` along which `b` lies against it on the same level, as [from, to] in a's nodes. `kin`: the roads a shares a node with, and those they do. */
function touching(a: Road, b: Road, halves: boolean, kin: () => ReadonlySet<Road>): [number, number][] {
  const most = Math.max(a.right, a.left) + Math.max(b.right, b.left) + (halves ? MEDIAN_MAX_M : TOUCH_M);
  const runs: [number, number][] = [];
  if (apart(a.box, b.box, most)) return runs;
  const related = halves || kin().has(b);
  const all: { t: number; against: boolean; level: boolean }[] = [];
  for (let i = 0; i + 1 < a.w.pts.length; i++) {
    const [p, q] = [a.w.pts[i], a.w.pts[i + 1]];
    const len = dist(p, q);
    if (len < 1e-6) continue;
    const u: XZ = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const n = Math.max(1, Math.ceil(len / STEP_M));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const at = lerp(p, q, k / n);
      const t = i + k / n;
      const near = nearestOn(b.w, at, most);
      let [against, level] = [false, false];
      if (near) {
        const cos = near.u[0] * u[0] + near.u[1] * u[1];
        // (seen from a, b is on the other hand when they run the same way, and on the same when they do not)
        const mine = near.hand * Math.sign(cos) > 0 ? a.right : a.left;
        const theirs = near.hand > 0 ? b.left : b.right;
        const [ha, hb] = [atT(a.hs, t), atT(b.hs, near.t)];
        against = Math.abs(cos) >= ALONG && near.d <= mine + theirs + (halves ? MEDIAN_MAX_M : TOUCH_M);
        level = Math.abs(ha - hb) < (related ? PARTING_M : ONE_LEVEL_M) && (related ? Math.max(ha, hb) : Math.min(ha, hb)) > 0.05;
      }
      all.push({ t, against, level });
    }
  }
  // (between two places on one level they have not passed over each other, however far apart they come there)
  let run: [number, number] | null = null;
  for (const s of all) {
    if (!s.against) run = null;
    else if (!s.level) continue;
    else if (run) run[1] = s.t;
    else runs.push((run = [s.t, s.t]));
  }
  return runs;
}

/** Two roads that lie against each other, from where to where along the first (in its nodes), and how far apart their middles can be there. */
interface Beside {
  a: Road;
  b: Road;
  runs: [number, number][];
  within: number;
  halves: boolean;
}
/** A drive or a parking aisle that lies on the ground all the way: it stays there, for there is a door on it, or a lot. */
const grounded = (r: Road): boolean => r.w.cls === 'service' && r.top < 0.05;

/** (`levelSteps` hands the frame back after so many roads.) */
const A_STEP = 24;
function* besides(net: Net, roads: Road[]): Generator<string, Beside[], void> {
  const byNode = new Map<number, Road[]>();
  for (const r of roads) for (const n of new Set(r.w.nodes)) (byNode.get(n) ?? byNode.set(n, []).get(n)!).push(r);
  /** The roads a road shares a node with; and with them those they do. */
  const meets = new Map<Road, Set<Road>>();
  const met = (r: Road): Set<Road> => meets.get(r) ?? meets.set(r, new Set(r.w.nodes.flatMap((n) => byNode.get(n)!))).get(r)!;
  const kinOf = (r: Road): Set<Road> => {
    const out = new Set(met(r));
    for (const o of met(r)) for (const q of met(o)) out.add(q);
    return out;
  };
  const out: Beside[] = [];
  const up = roads.filter((r) => r.top > 0.05);
  const is = new Set(up);
  let n = 0;
  for (const a of up) {
    if (n++ % A_STEP === A_STEP - 1) yield 'side by side';
    let known: Set<Road> | undefined;
    const kin = (): Set<Road> => (known ??= kinOf(a));
    for (const b of roads) {
      if (a === b || (is.has(b) && b.w.id < a.w.id) || grounded(b) || apart(a.box, b.box, 30)) continue;
      const pair = net.pair.get(a.w.id);
      // (the two halves of a freeway may be at two heights, as they are in many places, but where they touch)
      const halves = !!pair && !/^(motorway|trunk)/.test(a.w.cls) && (pair.id === b.w.id || pair.facing.includes(b.w.id));
      const runs = touching(a, b, halves, kin);
      if (runs.length) out.push({ a, b, runs, within: Math.max(a.right, a.left) + Math.max(b.right, b.left) + (halves ? MEDIAN_MAX_M : TOUCH_M) + 1, halves });
    }
  }
  return out;
}

/** The number of the place `t` along a way: a point it has there, or a new knot. */
function placeAt(net: Net, w: ChunkWay, t: number): number {
  const p = pointOf(w, t);
  const knots = net.knots.get(w.id) ?? net.knots.set(w.id, []).get(w.id)!;
  let [best, n] = [NEAR_M, 0];
  const i = Math.min(w.pts.length - 2, Math.floor(t));
  for (const k of [i, i + 1]) if (dist(w.pts[k], p) < best) [best, n] = [dist(w.pts[k], p), w.nodes[k]];
  for (const k of knots) if (dist(k.p, p) < best) [best, n] = [dist(k.p, p), k.n];
  if (n) return n;
  const made = -(w.id * 1000 + knots.length + 1);
  knots.push({ n: made, t, p });
  return made;
}

/** Two places that are to be at one height (node or knot numbers). `halves`: on the two halves of one street. */
type Link = [p: number, q: number, halves: boolean];
/** Which places are to be at one height. Puts the knots it needs into `net.knots`. */
function* linked(net: Net, beside: readonly Beside[]): Generator<string, Link[], void> {
  const links: Link[] = [];
  // Of three roads side by side each has the places of the other two, so it is done again until there are no more. `met`: a place has its fellow on that road.
  const met = new Set<string>();
  for (let round = 0, more = true; more && round < ROUNDS; round++) {
    if (round) yield 'side by side';
    more = false;
    for (const { a, b, runs, within, halves } of beside) {
      const link = (ta: number, tb: number): void => {
        const [p, q] = [placeAt(net, a.w, ta), placeAt(net, b.w, tb)];
        const known = met.has(`${p}/${b.w.id}`) && met.has(`${q}/${a.w.id}`);
        met.add(`${p}/${b.w.id}`).add(`${q}/${a.w.id}`);
        if (known || p === q) return;
        links.push([p, q, halves]);
        more = true;
      };
      for (const [from, to] of runs) {
        for (const s of [{ n: 0, t: from }, { n: 0, t: to }, ...placesOf(net, a.w).filter((s) => s.t > from && s.t < to)]) {
          if (met.has(`${s.n}/${b.w.id}`)) continue;
          const near = nearestOn(b.w, pointOf(a.w, s.t), within);
          if (near) link(s.t, near.t);
        }
        for (const s of placesOf(net, b.w)) {
          if (met.has(`${s.n}/${a.w.id}`)) continue;
          const near = nearestOn(a.w, s.p, within);
          if (near && near.t > from && near.t < to) link(near.t, s.t);
        }
      }
    }
  }
  return links;
}

/** A road that passes under another (or a railroad): the place on each. */
interface Under {
  low: Road;
  t: number;
  /** How far the bridge reaches to either side of that place, along the road below. */
  half: number;
  /** The same of the bridge. */
  over: Road;
  s: number;
  wide: number;
}
function passing(net: Net, roads: Road[]): Under[] {
  const out: Under[] = [];
  const rails = net.ways.filter((w) => w.k === 'rail' && w.pts.length > 1 && !isUnderground(w)).map((w): Road => {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of w.pts) [box[0], box[1], box[2], box[3]] = [Math.min(box[0], x), Math.min(box[1], z), Math.max(box[2], x), Math.max(box[3], z)];
    const hs = heightsOf(net, w);
    return { w, box, hs, top: Math.max(...hs), right: 2.5, left: 2.5 };
  });
  for (const o of [...roads, ...rails]) {
    if (o.top < OVER_M) continue;
    for (const u of roads) {
      if (u === o || apart(o.box, u.box, 0)) continue;
      for (let i = 0; i + 1 < o.w.pts.length; i++) for (let j = 0; j + 1 < u.w.pts.length; j++) {
        const [p, q, r, s] = [o.w.pts[i], o.w.pts[i + 1], u.w.pts[j], u.w.pts[j + 1]];
        const D = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
        if (Math.abs(D) < 1e-9) continue;
        const f = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / D;
        const g = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / D;
        if (f < 0 || f > 1 || g < 0 || g > 1 || atT(o.hs, i + f) - atT(u.hs, j + g) < OVER_M) continue;
        const sin = Math.max(0.3, Math.abs(D) / (dist(p, q) * dist(r, s)));
        out.push({ low: u, t: j + g, half: Math.max(o.right, o.left) / sin, over: o, s: i + f, wide: Math.max(u.right, u.left) / sin });
      }
    }
  }
  return out;
}

/** The places of `w` `by` metres before and after `t`. */
function bothSides(w: ChunkWay, t: number, by: number): number[] {
  return [-1, 1].map((way) => {
    let [i, f, left] = [Math.min(w.pts.length - 2, Math.floor(t)), 0, by];
    f = t - i;
    for (;;) {
      const len = dist(w.pts[i], w.pts[i + 1]);
      const room = way > 0 ? (1 - f) * len : f * len;
      if (left <= room) return i + f + (way * left) / (len || 1);
      left -= room;
      if (way > 0 ? i + 2 >= w.pts.length : i === 0) return way > 0 ? w.pts.length - 1 : 0;
      i += way;
      f = way > 0 ? 0 : 1;
    }
  });
}

/** How firmly a road keeps its own height and grade: what lies beside a freeway comes to the freeway rather than the other way round. */
const firmness = (w: ChunkWay): number => (isLink(w) ? 1 : /^(motorway|trunk)/.test(w.cls) ? 6 : w.cls === 'service' ? 0.5 : 2);

/** The steepest a road gets by it. */
const steepest = (w: ChunkWay): number => (isDeck(w) ? DECK_GRADE : gradeOf(w) + STEEPER);

/** From one place to the next: the second is no more than `out` lower than the first, and the first no more than `back` lower than the second. */
interface Way {
  to: number;
  out: number;
  back: number;
}
/** Heights that keep to that. `up`: raises what lies too far below one of `from`, and so on; or else lowers what stands too far above. */
function settle(ways: readonly Way[][], h: Float64Array, from: number[], up: boolean): void {
  const open = [...from];
  for (let i = 0; i < open.length; i++) {
    const n = open[i];
    for (const w of ways[n]) {
      const far = up ? h[n] - w.out : h[n] + w.back;
      if (up ? far <= h[w.to] + 1e-7 : far >= h[w.to] - 1e-7) continue;
      h[w.to] = far;
      open.push(w.to);
    }
  }
}

/** Every place on the roads that have a part in it: its own height, between what it may lie, how much it holds to its own, and what it is joined to along its roads. */
interface Places {
  own: number[];
  lo: number[];
  hi: number[];
  keep: number[];
  bends: { to: number; stiff: number }[][];
  ways: Way[][];
}
/** The heights they get when these pairs are to be level (the first ones first). */
function solved(q: Places, pairs: readonly number[][]): Float64Array {
  const { own, lo, hi, keep, bends } = q;
  // what each would have best: its own height. Of two halves the lower one goes up to the other: a street goes over a bridge, or up to it, with both.
  const aim = own.slice();
  for (const [i, j, , , halves] of pairs) if (halves) [aim[i], aim[j]] = [Math.max(aim[i], own[j]), Math.max(aim[j], own[i])];
  const ways = q.ways.slice();
  const every = own.map((_, i) => i);
  // (and none moves further than MOVED_M: a ramp half way up between a bridge and a street would have brought the one down to the other)
  const [low, high] = [Float64Array.from(lo, (v, i) => Math.max(v, own[i] - MOVED_M)), Float64Array.from(hi, (v, i) => Math.min(v, Math.max(aim[i], own[i] + MOVED_M)))];
  settle(ways, low, every, true);
  settle(ways, high, every, false);
  // (two that cannot be at one height come as near as they can)
  const one = every.map((i) => i);
  const rootOf = (i: number): number => (one[i] === i ? i : (one[i] = rootOf(one[i])));
  for (const [i, j] of pairs) {
    const step = Math.max(0, low[i] - high[j], low[j] - high[i]);
    if (step > KERB_M) continue; // (a wall stays a wall, and neither gains by going half way)
    ways[i] = [...ways[i], { to: j, out: step, back: step }];
    ways[j] = [...ways[j], { to: i, out: step, back: step }];
    for (const v of [low, high]) settle(ways, v, [i, j], v === low);
    if (step < 0.02) one[rootOf(j)] = rootOf(i);
  }
  // All that are one level have one height, as near to what each would have best as may be (`keep`), and what they moved by runs out along the roads instead of
  // stopping dead: the asphalt bends no more than it must.
  const roots = every.filter((i) => rootOf(i) === i);
  const at = new Map(roots.map((r, k) => [r, k]));
  const group = Int32Array.from(every, (i) => at.get(rootOf(i))!);
  const n = roots.length;
  const height = Float64Array.from(roots, (r) => aim[r]);
  const [sum, weight, least, most] = [new Float64Array(n), new Float64Array(n), new Float64Array(n).fill(-Infinity), new Float64Array(n).fill(Infinity)];
  const beside: number[][] = roots.map(() => []); // (which, how stiff, which, how stiff)
  for (const i of every) {
    const k = group[i];
    sum[k] += keep[i] * aim[i];
    weight[k] += keep[i];
    [least[k], most[k]] = [Math.max(least[k], low[i]), Math.min(most[k], high[i])];
    for (const e of bends[i]) if (group[e.to] !== k) {
      sum[k] += e.stiff * (aim[i] - aim[e.to]);
      weight[k] += e.stiff;
      beside[k].push(group[e.to], e.stiff);
    }
  }
  const from = new Int32Array(n + 1);
  for (let k = 0; k < n; k++) from[k + 1] = from[k] + beside[k].length / 2;
  const [to, stiff] = [new Int32Array(from[n]), new Float64Array(from[n])];
  beside.forEach((l, k) => l.forEach((v, m) => ((m % 2 ? stiff : to)[from[k] + (m >> 1)] = v)));
  for (let turn = 0, off = 1; off > SETTLED_M && turn < TURNS; turn++) {
    off = 0;
    for (let m = 0; m < n; m++) {
      const k = turn % 2 ? m : n - 1 - m;
      if (!weight[k]) continue;
      let v = sum[k];
      for (let e = from[k]; e < from[k + 1]; e++) v += stiff[e] * height[to[e]];
      v = Math.max(least[k], Math.min(most[k], v / weight[k]));
      off = Math.max(off, Math.abs(v - height[k]));
      height[k] = v;
    }
  }
  const mean = every.map((i) => height[group[i]]);
  const [over, under] = [Float64Array.from(mean), Float64Array.from(mean)];
  settle(ways, over, every, true);
  settle(ways, under, every, false);
  return over.map((o, i) => Math.min(high[i], Math.max(low[i], (o + under[i]) / 2)));
}

interface Place {
  i: number;
  p: XZ;
}
/** The roads' places in their order, each road with the first HUMP_M of those that go straight on from its two ends. */
function onward(lines: readonly Place[][]): Place[][] {
  const ends = new Map<number, Place[][]>();
  for (const l of lines) for (const e of [l, [...l].reverse()]) (ends.get(e[0].i) ?? ends.set(e[0].i, []).get(e[0].i)!).push(e);
  const beyond = (line: Place[]): Place[] => {
    const out: Place[] = [];
    for (let [at, gone, here] = [line, 0, line]; gone < HUMP_M && out.length < 40; ) {
      const [p, q] = [here[here.length - 2].p, here[here.length - 1].p];
      const straight = (l: Place[]): number => ((q[0] - p[0]) * (l[1].p[0] - q[0]) + (q[1] - p[1]) * (l[1].p[1] - q[1])) / (dist(p, q) * dist(q, l[1].p) || 1);
      const next = (ends.get(here[here.length - 1].i) ?? []).filter((l) => l[l.length - 1].i !== here[0].i && straight(l) > ALONG).sort((a, b) => straight(b) - straight(a))[0];
      if (!next || next === at) break;
      for (let k = 1; k < next.length && gone < HUMP_M; k++) {
        gone += dist(next[k - 1].p, next[k].p);
        out.push(next[k]);
      }
      [at, here] = [here, next];
    }
    return out;
  };
  return lines.map((l) => [...beyond([...l].reverse()).reverse(), ...l, ...beyond(l)]);
}

/** How far a place `k` stands over the lowest on both sides of it, or (`sign` -1) under the highest. `s`: how far along the line each place is. */
function hump(line: readonly Place[], s: readonly number[], of: ArrayLike<number>, k: number, sign: number): number {
  const side = (way: number): number => {
    let most = 0;
    for (let m = k + way; m >= 0 && m < line.length && Math.abs(s[m] - s[k]) <= HUMP_M; m += way) most = Math.max(most, sign * (of[line[k].i] - of[line[m].i]));
    return most;
  };
  return Math.min(side(1), side(-1));
}
/** The lines with how far along them each place is, and the humps and dips the roads have by themselves, by place. */
interface Lines {
  lines: readonly Place[][];
  along: number[][];
  first: Map<number, Float64Array>;
}
function measured(lines: readonly Place[][], own: readonly number[]): Lines {
  const along = lines.map((line) => {
    const s = [0];
    for (let k = 1; k < line.length; k++) s.push(s[k - 1] + dist(line[k - 1].p, line[k].p));
    return s;
  });
  const first = new Map([1, -1].map((sign) => {
    const of = new Float64Array(own.length);
    lines.forEach((line, l) => line.forEach((q, k) => (of[q.i] = Math.max(of[q.i], hump(line, along[l], own, k, sign)))));
    return [sign, of];
  }));
  return { lines, along, first };
}

/** The pairs without those that gave a road a hump or a dip (null if none has). Those with one much higher than the other go first, then the rest. */
function withoutHumps({ lines, along, first }: Lines, pairs: readonly number[][], own: readonly number[], h: Float64Array, turn: number): number[][] | null {
  const drop = new Map<number, [number, number]>();
  const both = own.slice();
  for (const [i, j, , , halves] of pairs) if (halves) [both[i], both[j]] = [Math.max(both[i], own[j]), Math.max(both[j], own[i])];
  // what it had, or the other half of the street: a hill that both go over is one
  const had = new Map([1, -1].map((sign) => {
    const own1 = first.get(sign)!;
    const all = own1.slice();
    for (const [i, j, , , halves] of pairs) if (halves) [all[i], all[j]] = [Math.max(all[i], own1[j]), Math.max(all[j], own1[i])];
    return [sign, all];
  }));
  lines.forEach((line, l) => {
    const s = along[l];
    for (let k = 1; k + 1 < line.length; k++) for (const sign of [1, -1]) {
      const now = hump(line, s, h, k, sign);
      if (now < HUMP_H) continue;
      const before = Math.max(...line.map((q, m) => (Math.abs(s[m] - s[k]) <= HUMP_M / 2 ? had.get(sign)![q.i] : 0)));
      if (now < before + Math.max(HUMP_H / 2, before / 3) || (sign > 0 && before > HUMP_H && h[line[k].i] < both[line[k].i] + 0.1)) continue;
      const moved = (m: number): number => sign * (h[line[m].i] - own[line[m].i]);
      const much = turn > 3 ? -Infinity : Math.max(0.1, now / 2 ** turn);
      for (const way of [1, -1]) for (let m = k; m >= 0 && m < line.length && Math.abs(s[m] - s[k]) <= HUMP_M && moved(m) >= moved(k) / 2; m += way) {
        const it = drop.get(line[m].i);
        if (!it || it[1] > much) drop.set(line[m].i, [sign, much]);
      }
    }
  });
  if (!drop.size) return null;
  return pairs.filter(([i, j]) => [[i, j], [j, i]].every(([a, b]) => {
    const it = drop.get(a);
    return !it || it[0] * (own[b] - own[a]) < it[1];
  }));
}

/**
 * Brings what lies side by side to one height (see the head of this file): changes `net.h`, and gives the roads the knots it needs. A piece at a time: over a few square miles
 * it is a quarter of a second, and the page does it too, in the middle of the game.
 */
export function* levelSteps(net: Net): Generator<string, void, void> {
  const roads = roadsOf(net);
  yield 'roads';
  if (!roads.some((r) => r.top > 0.05)) return;
  const beside = yield* besides(net, roads);
  if (!beside.length) return;
  yield 'side by side';
  // under a bridge a road has places of its own, and so has the bridge
  const crossings = passing(net, roads);
  yield 'bridges';
  const spans = (of: ReadonlySet<Road>): void => {
    for (const c of crossings) for (const [r, t, by] of [[c.low, c.t, c.half], [c.over, c.s, c.wide]] as const) if (of.has(r)) for (const e of bothSides(r.w, t, by)) placeAt(net, r.w, e);
  };
  const first = new Set(beside.flatMap(({ a, b }) => [a, b]));
  spans(first);
  // and on a long straight piece both have some past the end of where they touch, to come back to their own heights by
  const back = (w: ChunkWay, t: number): void => {
    for (const by of BACK_M) for (const e of bothSides(w, t, by)) {
      const p = pointOf(w, e);
      if (placesOf(net, w).every((s) => dist(s.p, p) > BACK_M[0] / 2)) placeAt(net, w, e);
    }
  };
  for (const { a, b, runs, within } of beside) for (const t of runs.flat()) {
    const there = nearestOn(b.w, pointOf(a.w, t), within);
    back(a.w, t);
    if (there) back(b.w, there.t);
  }
  yield 'places';
  const links = yield* linked(net, beside);
  yield 'links';
  // the roads that have a part in it, and what they reach
  const lists = new Map<Road, { of: readonly Station[]; at: Station[] }>();
  const known = (r: Road): readonly Station[] => {
    const of = placesOf(net, r.w);
    const had = lists.get(r);
    if (had?.of === of) return had.at;
    const at = of.map((s) => ({ ...s, h: atT(r.hs, s.t) }));
    lists.set(r, { of, at });
    return at;
  };
  const far = new Map<number, number>(links.flatMap(([p, q]) => [[p, 0], [q, 0]]));
  const next = new Map<number, [number, number][]>();
  const to = (n: number): [number, number][] => next.get(n) ?? next.set(n, []).get(n)!;
  for (const r of roads) {
    const at = known(r);
    for (let i = 0; i + 1 < at.length; i++) {
      const len = dist(at[i].p, at[i + 1].p);
      to(at[i].n).push([at[i + 1].n, len]);
      to(at[i + 1].n).push([at[i].n, len]);
    }
  }
  const open = [...far.keys()];
  for (let i = 0; i < open.length; i++) {
    const d = far.get(open[i])!;
    for (const [m, len] of next.get(open[i]) ?? []) if (d < REACH_M && d + len < (far.get(m) ?? Infinity)) {
      far.set(m, d + len);
      open.push(m);
    }
  }
  const taking = roads.filter((r) => known(r).some((s) => far.has(s.n)));
  spans(new Set(taking.filter((r) => !first.has(r))));
  for (const l of net.knots.values()) l.sort((p, q) => p.t - q.t);
  yield 'reach';
  // a bridge comes no lower over what it crosses, and that goes no higher than leaves the bridge the room every bridge has (or what it had)
  const most = new Map<number, number>();
  const least = new Map<number, number>();
  const takes = new Set(taking);
  for (const r of roads) if (!takes.has(r)) net.knots.delete(r.w.id);
  for (const c of crossings) {
    const along = (r: Road, t: number, by: number): Station[] => {
      const [from, to] = bothSides(r.w, t, by).map((e) => placeAt(net, r.w, e));
      const at = known(r);
      return at.slice(at.findIndex((s) => s.n === from), at.findIndex((s) => s.n === to) + 1);
    };
    const over = takes.has(c.over) ? along(c.over, c.s, c.wide) : [];
    for (const s of over) least.set(s.n, Math.max(least.get(s.n) ?? 0, s.h));
    const room = Math.min(...[c.s, ...bothSides(c.over.w, c.s, c.wide)].map((t) => atT(c.over.hs, t)), ...over.map((s) => s.h)) - DECK_PER_LAYER_M;
    if (takes.has(c.low)) for (const s of along(c.low, c.t, c.half)) most.set(s.n, Math.min(most.get(s.n) ?? Infinity, Math.max(s.h, room)));
  }
  for (const r of taking) if (grounded(r)) for (const s of known(r)) most.set(s.n, Math.min(most.get(s.n) ?? Infinity, s.h));
  // where a ramp comes down to a street, that street stays on the ground
  for (const r of taking) if (isLink(r.w)) for (const n of [r.w.nodes[0], r.w.nodes[r.w.nodes.length - 1]]) {
    const street = (net.nodeWays.get(n) ?? []).some((id) => {
      const o = net.byId.get(id)!;
      return o.k === 'road' && !isLink(o) && !/^(motorway|trunk)/.test(o.cls);
    });
    const h = net.h.get(n) ?? 0;
    if (street && h < LANDED_M) most.set(n, Math.min(most.get(n) ?? Infinity, h));
  }
  yield 'room';
  // every such place by its number, its own height, and between what it may lie
  const ids = new Map<number, number>();
  const own: number[] = [];
  const lo: number[] = [];
  const hi: number[] = [];
  const keep: number[] = [];
  const bends: { to: number; stiff: number }[][] = [];
  const ways: Way[][] = [];
  const add = (n: number, h: number): number => {
    const had = ids.get(n);
    if (had !== undefined) {
      own[had] = Math.max(own[had], h);
      return had;
    }
    ids.set(n, own.length);
    lo.push(least.get(n) ?? 0);
    hi.push(most.get(n) ?? Infinity);
    keep.push(0);
    bends.push([]);
    ways.push([]);
    return own.push(h) - 1;
  };
  for (const r of taking) for (const s of known(r)) add(s.n, s.h);
  for (const r of taking) {
    const deck = isDeck(r.w);
    const grade = steepest(r.w);
    const at = known(r).map((s) => ({ i: ids.get(s.n)!, p: s.p }));
    at.forEach(({ i }, k) => {
      if (deck) lo[i] = Math.max(lo[i], own[i]);
      if (!k) return;
      const j = at[k - 1].i;
      const len = Math.max(0.1, dist(at[k - 1].p, at[k].p));
      for (const [from, to] of [[i, j], [j, i]]) {
        keep[from] += (firmness(r.w) * len) / (2 * BEND_M * BEND_M);
        bends[from].push({ to, stiff: firmness(r.w) / len });
      }
      const most = grade * len;
      const [out, back] = [Math.max(most, own[j] - own[i]), Math.max(most, own[i] - own[j])];
      ways[j].push({ to: i, out, back });
      ways[i].push({ to: j, out: back, back: out });
    });
  }
  // the nearest in height first
  let pairs = links.flatMap(([p, q, halves]) => (ids.has(p) && ids.has(q) ? [[ids.get(p)!, ids.get(q)!, p, q, Number(halves)]] : []));
  pairs.sort((a, b) => Math.abs(own[a[0]] - own[a[1]]) - Math.abs(own[b[0]] - own[b[1]]) || a[2] - b[2] || a[3] - b[3]);
  const places: Places = { own, lo, hi, keep, bends, ways };
  yield 'limits';
  let h = solved(places, pairs);
  yield 'heights';
  // Where a road would get a hump (or a dip) of it that it had not, the two are left as they were there: a wall between a ramp and a street is no fault, a hump in the street is.
  const lines = measured(onward(taking.map((r) => known(r).map((s) => ({ i: ids.get(s.n)!, p: s.p })))), own);
  for (let turn = 0; turn < ROUNDS; turn++) {
    const less = withoutHumps(lines, pairs, own, h, turn);
    if (!less) break;
    if (less.length < pairs.length) h = solved(places, less);
    pairs = less;
    yield 'heights';
  }
  // (what hardly moved goes back to where it was, but where that would make a road too steep)
  const fits = (i: number, at: number): boolean => ways[i].every((w) => at - h[w.to] <= Math.max(w.out, h[i] - h[w.to]) + 1e-9 && h[w.to] - at <= Math.max(w.back, h[w.to] - h[i]) + 1e-9);
  for (const i of ids.values()) if (Math.abs(h[i] - own[i]) < (own[i] < 1e-3 ? GROUND_M : SAME_M) && fits(i, own[i])) h[i] = own[i];
  for (const [n, i] of ids) if (h[i] || net.h.has(n)) net.h.set(n, h[i]);
  for (const r of taking) {
    net.alone.set(r.w.id, r.hs);
    thinned(net, r.w);
  }
}

/** Takes out the knots that lie on the line between their neighbours anyway: each is one more row of the road's surface. */
function thinned(net: Net, w: ChunkWay): void {
  const at = stationsOf(net, w);
  const s = [0];
  for (let i = 1; i < at.length; i++) s.push(s[i - 1] + dist(at[i - 1].p, at[i].p));
  const kept = new Set<number>();
  const between = (from: number, to: number): void => {
    let [most, far] = [THIN_M, 0];
    for (let i = from + 1; i < to; i++) {
      const off = Math.abs(at[i].h - at[from].h - (at[to].h - at[from].h) * ((s[i] - s[from]) / (s[to] - s[from] || 1)));
      if (off > most) [most, far] = [off, i];
    }
    if (!far) return;
    kept.add(at[far].n);
    between(from, far);
    between(far, to);
  };
  const nodes = at.flatMap((q, i) => (q.n > 0 ? [i] : []));
  for (let i = 1; i < nodes.length; i++) between(nodes[i - 1], nodes[i]);
  net.knots.set(w.id, (net.knots.get(w.id) ?? []).filter((k) => kept.has(k.n)));
}
