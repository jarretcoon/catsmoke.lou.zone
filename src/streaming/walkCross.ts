// Where the walkers' paths cross the lanes of a tile, so that the traffic (trafficSim.ts) stops for somebody on foot.
//
// Rules of src/streaming/*: plain data and pure functions, sibling imports only, erasable TypeScript.
import type { Foot, Seg, TileGraph } from './laneGraph.ts';

export interface WalkPath {
  points: ReadonlyArray<number>;
  width: number;
  y: number;
}

/** One lane a walkers' path crosses. */
export interface WalkCrossing {
  foot: Foot;
  /** Metres along the walkers' path, and how far to each side of it the lane reaches along the path. */
  at: number;
  reach: number;
}

/** A path that runs nearly along a lane does not cross it. */
const MIN_SINE = 0.35;
const HALF_LANE = 1.5;
/** Somebody this close to the lane, and walking toward it, is about to be in it. */
const STEP_OUT_M = 1.6;

/** Whether the traffic waits for somebody `to` metres short of the middle of a crossing (negative: past it). Somebody held at the curb is not about to step out; held in the lane they still are in it. */
export const inTheWay = (to: number, reach: number, held: boolean): boolean => to < reach + (held ? 0 : STEP_OUT_M) && to > -reach;

interface Cross {
  seg: Seg;
  s: number;
  half: number;
  at: number;
  reach: number;
}

/** The lanes one path crosses, in the order of the path. */
function crossed(w: { points: ReadonlyArray<number>; width: number; y?: number }, graph: TileGraph): Cross[] {
  const found: Cross[] = [];
  let s = 0;
  // the lanes that come anywhere near the whole path: a few of the tile's hundreds
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i + 1 < w.points.length; i += 2) {
    box[0] = Math.min(box[0], w.points[i]);
    box[1] = Math.max(box[1], w.points[i]);
    box[2] = Math.min(box[2], w.points[i + 1]);
    box[3] = Math.max(box[3], w.points[i + 1]);
  }
  const segs = graph.segs.filter((g) => !g.closed && g.minX <= box[1] && g.maxX >= box[0] && g.minZ <= box[3] && g.maxZ >= box[2]);
  for (let i = 0; i + 3 < w.points.length; i += 2) {
    const ax = w.points[i];
    const az = w.points[i + 1];
    const ux = w.points[i + 2] - ax;
    const uz = w.points[i + 3] - az;
    const len = Math.hypot(ux, uz);
    if (len < 1e-6) continue;
    const x0 = Math.min(ax, ax + ux);
    const x1 = Math.max(ax, ax + ux);
    const z0 = Math.min(az, az + uz);
    const z1 = Math.max(az, az + uz);
    for (const g of segs) {
      if (g.minX > x1 || g.maxX < x0 || g.minZ > z1 || g.maxZ < z0 || Math.abs(g.ys[0] - (w.y ?? g.ys[0])) > 2.5) continue;
      for (let j = 0; j + 1 < g.cum.length; j++) {
        const bx = g.pts[2 * j];
        const bz = g.pts[2 * j + 1];
        const vx = g.pts[2 * j + 2] - bx;
        const vz = g.pts[2 * j + 3] - bz;
        // this piece of the lane is nowhere near: nearly always
        if (Math.max(bx, bx + vx) < x0 - 0.01 || Math.min(bx, bx + vx) > x1 + 0.01 || Math.max(bz, bz + vz) < z0 - 0.01 || Math.min(bz, bz + vz) > z1 + 0.01) continue;
        const l = Math.hypot(vx, vz);
        const cross = ux * vz - uz * vx;
        const sine = Math.abs(cross) / (len * l || 1);
        if (sine < MIN_SINE) continue;
        const t = ((bx - ax) * vz - (bz - az) * vx) / cross;
        const q = ((bx - ax) * uz - (bz - az) * ux) / cross;
        if (t < 0 || t >= 1 || q < 0 || q >= 1) continue;
        found.push({ seg: g, s: g.cum[j] + q * l, half: w.width / 2 / sine, at: s + t * len, reach: HALF_LANE / sine });
      }
    }
    s += len;
  }
  return found.sort((p, q) => p.at - q.at);
}

/** For each path the lanes it crosses, in the order of the path. The feet are added to the graph's segments. */
export function walkCrossings(paths: ReadonlyArray<WalkPath>, graph: TileGraph): WalkCrossing[][] {
  return paths.map((w) =>
    crossed(w, graph).map(({ seg, s, half, at, reach }) => {
      const foot: Foot = { seg, s, half, until: -1 };
      seg.feet.push(foot);
      return { foot, at, reach };
    }),
  );
}

/** Nobody comes or goes nearer to a lane than this (m), and a path shorter than `SHORT_M` is none. */
const FOOTING_M = 1;
const SHORT_M = 6;

/** The paths without the bits at their ends that lie in a lane (a turning car's corner, mostly): people would come and go in front of the cars there. */
export function clearEnds<T extends { points: ReadonlyArray<number>; width: number; y?: number }>(paths: ReadonlyArray<T>, graph: TileGraph): T[] {
  const out: T[] = [];
  for (const w of paths) {
    const p = w.points;
    let len = 0;
    for (let i = 2; i + 1 < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    const over = crossed(w, graph);
    let from = 0;
    let to = len;
    for (const c of over) if (c.at - c.reach < from + FOOTING_M) from = Math.max(from, c.at + c.reach);
    for (let i = over.length - 1; i >= 0; i--) if (over[i].at + over[i].reach > to - FOOTING_M) to = Math.min(to, over[i].at - over[i].reach);
    if (from === 0 && to === len) {
      out.push(w);
      continue;
    }
    if (to - from < SHORT_M) continue;
    const points: number[] = [];
    let s = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
      const a = Math.max(0, from - s);
      const b = Math.min(l, to - s);
      if (b - a > 0.01) {
        const put = (d: number): void => void points.push(p[i] + ((p[i + 2] - p[i]) * d) / l, p[i + 1] + ((p[i + 3] - p[i + 1]) * d) / l);
        if (!points.length) put(a);
        put(b);
      }
      s += l;
    }
    out.push({ ...w, points });
  }
  return out;
}

/** One road (or one side of a divided road) a walkers' path crosses, from curb to curb. */
export interface WalkRoad {
  /** Metres along the path of the two edges. */
  readonly from: number;
  readonly to: number;
  /** Which street's green sends cars across here, or -1: no light, the cars stop for whoever steps out. */
  readonly phase: -1 | 0 | 1;
  readonly lanes: WalkCrossing[];
}

/** Room for somebody to wait between two lanes (m). */
const REFUGE_M = 2.6;
/** The light that lets the cars of a lane onto a crossing is this close before it, or a step behind it (m). */
const LIT_M = 45;

/** The light that decides when cars come over this crossing straight on; -1 for a turning lane (it gives way) and for one without a light. */
function lightOf(c: WalkCrossing): -1 | 0 | 1 {
  const g = c.foot.seg;
  if (g.turn !== 0) return -1;
  for (let i = g.lights.length - 1; i >= 0; i--) if (g.lights[i].s <= c.foot.s + 3 && c.foot.s - g.lights[i].s < LIT_M) return g.lights[i].phase;
  return g.phase;
}

/** The lanes of `crossings` (one path's) by the road they belong to: a gap to stand in parts two roads. */
export function walkRoads(crossings: ReadonlyArray<WalkCrossing>): WalkRoad[] {
  const byEdge = [...crossings].sort((p, q) => p.at - p.reach - (q.at - q.reach));
  const out: { from: number; to: number; phase: -1 | 0 | 1; lanes: WalkCrossing[] }[] = [];
  for (const c of byEdge) {
    const last = out[out.length - 1];
    if (last && c.at - c.reach - last.to < REFUGE_M) {
      last.to = Math.max(last.to, c.at + c.reach);
      last.lanes.push(c);
    } else out.push({ from: c.at - c.reach, to: c.at + c.reach, phase: -1, lanes: [c] });
  }
  for (const r of out) {
    const n = [0, 0];
    for (const c of r.lanes) {
      const p = lightOf(c);
      if (p >= 0) n[p]++;
    }
    r.phase = n[0] + n[1] === 0 ? -1 : n[0] > n[1] ? 0 : 1;
  }
  return out;
}

/** How much faster somebody goes who is still in the road when its cars are about to get their green. */
export const HURRY = 1.7;
/** Nobody waits nearer to the first lane than this (m), and the last of a group stands `WAIT_SPREAD_M` further back. */
export const WAIT_M = 0.8;
export const WAIT_SPREAD_M = 2;

type Signal = (phase: 0 | 1, t: number, stage: 0) => 'g' | 'y' | 'r';

/** Do the cars of street `phase` stand for the whole of the next `need` seconds? */
const standsFor = (signal: Signal, phase: 0 | 1, now: number, need: number): boolean =>
  signal(phase, now, 0) === 'r' && signal(phase, now + need / 2, 0) === 'r' && signal(phase, now + need, 0) === 'r';

/**
 * How fast somebody walks now, as a share of their own pace: 0 while they wait at the curb for the light, HURRY when they are caught in the road, 1
 * otherwise. `s` metres along the path, walking `dir` at `pace` m/s; `stand`: how far from the first lane this one waits. They set off only
 * when they can be over before the cars get their green.
 */
export function walkRate(roads: ReadonlyArray<WalkRoad>, s: number, dir: 1 | -1, pace: number, stand: number, length: number, now: number, signal: Signal): number {
  for (const r of roads) {
    const phase = r.phase;
    if (phase === -1) continue;
    const to = dir > 0 ? r.from - s : s - r.to; // metres to the first lane
    const out = dir > 0 ? r.to - s : s - r.from; // metres to be over
    if (out <= 0) continue;
    const gone = dir > 0 ? s : length - s; // a path can start at the very edge of the road: they wait there, not shown yet
    if (to > stand || (to < WAIT_M - 0.4 && gone > 0.5)) {
      if (to <= 0) return standsFor(signal, phase, now, out / pace) ? 1 : HURRY;
      continue;
    }
    return standsFor(signal, phase, now, Math.min(38, out / pace)) ? 1 : 0;
  }
  return 1;
}

/** The asphalt goes on this far past the edge of the last lane, and the curb's ramp is this long (m). */
const GUTTER_M = 0.7;
const RAMP_M = 0.4;

/** How far down from the sidewalk somebody `s` metres along is: 0 on it, 1 on the road. */
export function offCurb(roads: ReadonlyArray<WalkRoad>, s: number): number {
  let down = 0;
  for (const r of roads) down = Math.max(down, Math.min(1, Math.min(s - (r.from - GUTTER_M), r.to + GUTTER_M - s) / RAMP_M + 1));
  return down;
}
