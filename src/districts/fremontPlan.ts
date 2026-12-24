// The Fremont Street Experience on the true-size map: where the pedestrian mall is, and what keeps cars off it. Plain data and geometry (no three.js).
//
// The mall's own frame: s runs east along the street from Main St, t across it (+ is south). The canopy's outline in OpenStreetMap
// (way/1428180251) is 422 m long in this frame, and the casinos' walls stand 11.5 to 13.5 m from the middle on both sides.
import type { Chunk, ChunkWay, XZ } from '../world/roadgen/types.ts';

export const MALL = {
  o: [2388.5, -6290.9] as const,
  u: [0.8838, 0.4678] as const,
  v: [-0.4678, 0.8838] as const,
  length: 422,
  /** Half the canopy's width, and the walls' distance from the middle. */
  half: 13.5,
  north: -13.3,
  south: 11.6,
};

/** World [x, z] of a place on the mall. */
export function mallAt(s: number, t: number): [number, number] {
  return [MALL.o[0] + MALL.u[0] * s + MALL.v[0] * t, MALL.o[1] + MALL.u[1] * s + MALL.v[1] * t];
}

/** A world place as [s, t] on the mall. */
export function mallST(x: number, z: number): [number, number] {
  const dx = x - MALL.o[0];
  const dz = z - MALL.o[1];
  return [dx * MALL.u[0] + dz * MALL.u[1], dx * MALL.v[0] + dz * MALL.v[1]];
}

/** The yaw (0 = south) of someone on the mall who faces across it: toward the south wall (+1) or the north wall (-1). */
export function mallYaw(toSouth: 1 | -1): number {
  return Math.atan2(MALL.v[0] * toSouth, MALL.v[1] * toSouth);
}

/** No road crosses this: the paving from wall to wall, Main St's side to the canopy's east end. [s0, s1, t0, t1] */
const NO_CARS = [-2, 424, -13, 12] as const;

/** The part [from, to] of the segment a..b that lies inside NO_CARS, as shares of the segment; null when none of it does. */
function inside(a: XZ, b: XZ): [number, number] | null {
  const p = mallST(...a);
  const q = mallST(...b);
  let from = 0;
  let to = 1;
  for (const [axis, lo, hi] of [[0, NO_CARS[0], NO_CARS[1]], [1, NO_CARS[2], NO_CARS[3]]] as const) {
    const d = q[axis] - p[axis];
    if (Math.abs(d) < 1e-9) {
      if (p[axis] <= lo || p[axis] >= hi) return null;
      continue;
    }
    const u = (lo - p[axis]) / d;
    const w = (hi - p[axis]) / d;
    from = Math.max(from, Math.min(u, w));
    to = Math.min(to, Math.max(u, w));
  }
  return to - from > 1e-6 ? [from, to] : null;
}

/** A road way with what lies on the mall cut out: the pieces that remain, or the way itself when it never comes onto it. */
function cutWay(way: ChunkWay): ChunkWay[] {
  if (way.k !== 'road' || !way.pts.some((_, i) => i > 0 && inside(way.pts[i - 1], way.pts[i]))) return [way];
  const runs: { nodes: number[]; pts: XZ[] }[] = [];
  let run: { nodes: number[]; pts: XZ[] } = { nodes: [], pts: [] };
  let made = 0;
  const end = (): void => {
    if (run.pts.length > 1) runs.push(run);
    run = { nodes: [], pts: [] };
  };
  const add = (node: number, p: XZ): void => {
    const last = run.pts[run.pts.length - 1];
    if (last && Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.05) return;
    run.nodes.push(node);
    run.pts.push(p);
  };
  for (let i = 1; i < way.pts.length; i++) {
    const a = way.pts[i - 1];
    const b = way.pts[i];
    const cut = inside(a, b);
    const at = (u: number): XZ => [Math.round((a[0] + (b[0] - a[0]) * u) * 100) / 100, Math.round((a[1] + (b[1] - a[1]) * u) * 100) / 100];
    if (!cut) {
      add(way.nodes[i - 1], a);
      add(way.nodes[i], b);
      continue;
    }
    if (cut[0] > 0) {
      add(way.nodes[i - 1], a);
      add(-(way.id * 10 + ++made), at(cut[0]));
    }
    end();
    if (cut[1] < 1) {
      add(-(way.id * 10 + ++made), at(cut[1]));
      add(way.nodes[i], b);
    }
  }
  end();
  return runs.map((r, i) => ({ ...way, id: i ? -(way.id * 10 + i) : way.id, nodes: r.nodes, pts: r.pts }));
}

/** Downtown's road chunks as they are built: nothing drives or is paved for cars on the mall (Casino Center Blvd stops at it from both sides). */
export function carFree(chunks: readonly Chunk[]): Chunk[] {
  return chunks.map((c) => ({ ...c, ways: c.ways.flatMap(cutWay) }));
}

/** Who stands on the mall's two walls, west to east: [from s, to s]. */
export const FRONTS = {
  goldenGate: { side: 1, s0: -8, s1: 33 },
  pioneer: { side: 1, s0: 38, s1: 81 },
  goldenNugget: { side: 1, s0: 108, s1: 198 },
  fourQueens: { side: 1, s0: 222, s1: 314 },
  theD: { side: 1, s0: 340, s1: 420 },
  circa: { side: -1, s0: 0, s1: 84 },
  binions: { side: -1, s0: 108, s1: 198 },
  fremont: { side: -1, s0: 224, s1: 314 },
  eastShops: { side: -1, s0: 340, s1: 430 },
} as const;
