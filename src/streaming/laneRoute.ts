// The way from everywhere to one place at the curb, over the traffic's lanes: what a hailed car follows (trafficSim.ts `send`, `guide`). Pure.
import type { LaneNet, Light, Seg } from './laneGraph.ts';

/** What a lane change counts for, metres: worth it to save a detour, not to save a car length. */
const CHANGE_M = 30;
/** What it takes to get over one lane, metres. A way that needs more lane changes on a stretch than it has room for counts as this much longer: a bus that
 * comes round a corner into the right-hand lane never makes the left turn at the next one, and went round the block at the MGM for ever trying to. */
const CHANGE_RUN_M = 30;
const RUSHED_M = 3000;
/** Off the roads that are loaded the way goes on as the crow flies, a good deal longer, so that a way that is known wins. */
const BEYOND = 1.3;
const BEYOND_M = 200;

export interface Curb {
  seg: Seg;
  s: number;
  d: number;
}

export interface Goal {
  /** Where he wants to be. */
  x: number;
  z: number;
  /** The places at the curb it may stand for that (how far along which segment, and `d`, what the walk from there counts for); none while the road there is not loaded. */
  curbs: Curb[];
  /** Metres to go from the start of each segment. */
  from: Map<Seg, number>;
  /** The direction its curb has to be passed in, if it matters (the airport shuttle's points along its way). */
  hx?: number;
  hz?: number;
}

/** Works out how far it is from the start of every loaded segment to the best of `curbs` (or, without any, toward x, z); no further out than `most` metres. `change`: what a lane change counts for. */
export function routeTo(net: LaneNet, x: number, z: number, curbs: Curb[], most = Infinity, beyond = true, change = CHANGE_M): Goal {
  const from = new Map<Seg, number>();
  /** Lane changes on this stretch that the way from here still needs. */
  const over = new Map<Seg, number>();
  const heap: Array<[number, Seg]> = [];
  const push = (d: number, g: Seg, changes = 0): void => {
    if (d > most || !((from.get(g) ?? Infinity) > d)) return;
    from.set(g, d);
    over.set(g, changes);
    let i = heap.length;
    heap.push([d, g]);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): [number, Seg] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let m = i;
        for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (const c of curbs) push(c.s + c.d, c.seg);
  for (const t of net.tiles.values())
    for (const g of t.segs) {
      if (!beyond || g.next.length || !g.alive || g.closed) continue;
      const e = g.pts.length;
      push(g.len + BEYOND_M + BEYOND * Math.hypot(g.pts[e - 2] - x, g.pts[e - 1] - z), g);
    }
  while (heap.length) {
    const [d, g] = pop();
    if (d > from.get(g)!) continue;
    for (const p of g.prev) if (p.alive && !p.closed) push(d + p.len, p);
    if (g.link || g.inner || !g.lane) continue;
    const stand = curbs.find((c) => c.seg === g);
    // from the lanes beside it, half way along them
    for (const lane of [g.lane.left, g.lane.right]) {
      if (!lane) continue;
      for (const h of lane.segs) {
        if (h.link || h.inner || h.closed || !h.alive || h.len < 30) continue;
        const k = (h.pts.length >> 2) * 2; // a point about half way
        const at = abreast(g, h.pts[k], h.pts[k + 1]);
        if (at < 0 || (stand && at > stand.s - 15)) continue;
        const n = over.get(g)! + 1;
        push(Math.max(d - at + h.cum[k >> 1] + change, d + 1) + (n * CHANGE_RUN_M > h.len ? RUSHED_M : 0), h, n);
      }
    }
  }
  return { x, z, curbs, from };
}

/** How far along `g` the point is beside it, or -1 when it is not. */
export function abreast(g: Seg, x: number, z: number): number {
  if (x < g.minX - 6 || x > g.maxX + 6 || z < g.minZ - 6 || z > g.maxZ + 6) return -1;
  let best = 5.5;
  let at = -1;
  const p = g.pts;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i];
    const dz = p[i + 3] - p[i + 1];
    const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t);
    if (d < best) {
      best = d;
      at = g.cum[i >> 1] + t * (g.cum[(i >> 1) + 1] - g.cum[i >> 1]);
    }
  }
  return at;
}

/** Metres to go from `s` metres into `g` (Infinity: no way that is known). */
export function toGo(goal: Goal, g: Seg, s: number): number {
  if (goal.curbs.some((c) => c.seg === g && s > c.s + 1)) {
    let best = Infinity;
    for (const n of g.next) best = Math.min(best, goal.from.get(n) ?? Infinity);
    return best + g.len - s;
  }
  return Math.max(0, (goal.from.get(g) ?? Infinity) - s);
}

/** Does the way from `from` go over the stretch `by`? */
export function goesOver(goal: Goal, from: Seg, by: Seg): boolean {
  let g: Seg | null = from;
  for (let i = 0; g && i < 80; i++) {
    if (g === by) return true;
    let best: Seg | null = null;
    for (const n of g.next) if ((goal.from.get(n) ?? Infinity) < (best ? goal.from.get(best)! : Infinity)) best = n;
    if (!best || goal.from.get(best)! >= (goal.from.get(g) ?? Infinity)) return false;
    g = best;
  }
  return false;
}

/** Metres a second a car makes in traffic between two lights, and the seconds it loses pulling away from one or up to the curb. */
const FLOW = 8.5;
const PULL_S = 4;
/** What every car ahead of it in the line at a light costs, seconds: a line on the Strip moves up a few cars at a green, and the next light holds it again. */
const LINE_S = 7;
/** The same for one that stands where there is no light. */
const SLOW_S = 2.5;

/**
 * Seconds until a car `s` metres into `g` stands there, without changing lanes: the road, the lights as they will be when it gets to them, and the cars
 * in its way (`ahead(seg, from, to, still)`: how many, or how many of them stand; `waits(seg)`: how long the first at its end has been waiting to cross).
 * Infinity: it does not get there like that.
 */
export function timeTo(goal: Goal, g: Seg, s: number, green: (l: Light, after: number) => boolean, ahead: (g: Seg, from: number, to: number, still: boolean) => number, waits: (g: Seg) => number = () => 0): number {
  let at = s;
  let t = PULL_S;
  for (let i = 0; i < 60; i++) {
    const curb = goal.curbs.find((c) => c.seg === g && c.s > at);
    const end = curb ? curb.s : g.len;
    for (const l of g.lights) {
      if (l.s <= at || l.s > end) continue;
      const line = ahead(g, at, l.s, false) * LINE_S;
      t += (l.s - at) / FLOW;
      at = l.s;
      t += line;
      if (green(l, t)) continue;
      for (let w = 0; w < 120 && !green(l, t); w++) t++;
      t += PULL_S;
    }
    t += (end - at) / FLOW + ahead(g, at, end, true) * SLOW_S;
    if (curb) return t;
    // whoever has waited there for half a minute may well wait another
    if (!g.lights.length) t += Math.min(90, waits(g));
    let best: Seg | null = null;
    for (const n of g.next) if ((goal.from.get(n) ?? Infinity) < (best ? goal.from.get(best)! : Infinity)) best = n;
    if (!best || Math.abs(goal.from.get(best)! + g.len - goal.from.get(g)!) > 0.01) return Infinity;
    g = best;
    at = 0;
  }
  return Infinity;
}

/** How far (x, z) is from the middle of the nearest lane, metres; Infinity where there is none close by. */
export function laneOff(net: LaneNet, x: number, z: number): number {
  const near: Seg[] = [];
  let best = Infinity;
  for (let i = 0, n = net.near(x, z, 6, near); i < n; i++) {
    const { pts, alive, closed } = near[i];
    if (!alive || closed) continue;
    for (let k = 0; k + 3 < pts.length; k += 2) {
      const dx = pts[k + 2] - pts[k], dz = pts[k + 3] - pts[k + 1], t = Math.max(0, Math.min(1, ((x - pts[k]) * dx + (z - pts[k + 1]) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - pts[k] - dx * t, z - pts[k + 1] - dz * t));
    }
  }
  return best;
}

/**
 * Places at the curb near (x, z) where a car can stand: the right-hand lane, clear of the lights, the crossings and the ends of the road. The nearest of
 * each direction, nearest first.
 */
export function curbsNear(net: LaneNet, x: number, z: number, r: number): Curb[] {
  const near: Seg[] = [];
  const n = net.near(x, z, r, near);
  const best = new Map<string, Curb>();
  for (let i = 0; i < n; i++) {
    const g = near[i];
    if (g.link || g.inner || g.closed || !g.alive || g.turns || !g.lane || g.lane.k !== 0 || g.len < 24) continue;
    let lo = 6;
    const hi = g.len - Math.max(8, g.hold + 6);
    for (const f of g.feet) if (f.s < 12) lo = Math.max(lo, f.s + 8);
    if (hi < lo) continue;
    for (let k = 0; k * 2 + 3 < g.pts.length; k++) {
      const ax = g.pts[k * 2];
      const az = g.pts[k * 2 + 1];
      const dx = g.pts[k * 2 + 2] - ax;
      const dz = g.pts[k * 2 + 3] - az;
      const L = Math.hypot(dx, dz) || 1;
      let s = Math.max(lo, Math.min(hi, g.cum[k] + ((x - ax) * dx + (z - az) * dz) / L));
      // not on a crosswalk nor in the line before its light: back to where that line ends, or on past the light, whichever is nearer
      for (const l of g.lights) if (s > l.s - 14 && s < l.s + 9) s = (s < l.s || l.s + 9 > hi) && l.s - 14 >= lo ? l.s - 14 : l.s + 9;
      if (s > hi) continue;
      if (s < g.cum[k] || s > g.cum[k + 1] || g.feet.some((f) => Math.abs(f.s - s) < 7)) continue;
      const t = (s - g.cum[k]) / L;
      const px = ax + dx * t;
      const pz = az + dz * t;
      let d = Math.hypot(px - x, pz - z);
      if (d > r) continue;
      if ((x - px) * -dz + (z - pz) * dx < 0) d += 25; // he is on its left: across the road from it
      if (!g.lane.main) d += 10;
      const key = `${g.lane.main}${Math.abs(dz) > Math.abs(dx) ? Math.sign(dz) : 2 * Math.sign(dx)}`;
      if (!(d >= (best.get(key)?.d ?? Infinity))) best.set(key, { seg: g, s, d });
    }
  }
  return [...best.values()].sort((a, b) => a.d - b.d);
}
