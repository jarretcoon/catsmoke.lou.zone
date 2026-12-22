// Where the walkers' paths cross the lanes of a tile, so that the traffic (trafficSim.ts) stops for somebody on foot.
//
// Rules of src/streaming/*: plain data and pure functions, sibling imports only, erasable TypeScript.
import type { Foot, TileGraph } from './laneGraph.ts';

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

/** For each path the lanes it crosses, in the order of the path. The feet are added to the graph's segments. */
export function walkCrossings(paths: ReadonlyArray<WalkPath>, graph: TileGraph): WalkCrossing[][] {
  return paths.map((w) => {
    const found: WalkCrossing[] = [];
    let s = 0;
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
      for (const g of graph.segs) {
        if (g.closed || g.minX > x1 || g.maxX < x0 || g.minZ > z1 || g.maxZ < z0 || Math.abs(g.ys[0] - w.y) > 2.5) continue;
        for (let j = 0; j + 1 < g.cum.length; j++) {
          const bx = g.pts[2 * j];
          const bz = g.pts[2 * j + 1];
          const vx = g.pts[2 * j + 2] - bx;
          const vz = g.pts[2 * j + 3] - bz;
          const l = Math.hypot(vx, vz);
          const cross = ux * vz - uz * vx;
          const sine = Math.abs(cross) / (len * l || 1);
          if (sine < MIN_SINE) continue;
          const t = ((bx - ax) * vz - (bz - az) * vx) / cross;
          const q = ((bx - ax) * uz - (bz - az) * ux) / cross;
          if (t < 0 || t >= 1 || q < 0 || q >= 1) continue;
          const foot: Foot = { seg: g, s: g.cum[j] + q * l, half: w.width / 2 / sine, until: -1 };
          g.feet.push(foot);
          found.push({ foot, at: s + t * len, reach: HALF_LANE / sine });
        }
      }
      s += len;
    }
    return found.sort((p, q) => p.at - q.at);
  });
}
