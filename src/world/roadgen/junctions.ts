// Where signalised junctions are: circles over the crossing of the roads. Inside them there are no lane lines (build.ts), and the stop lines and
// turn arrows are placed just outside them (districts/stripPaint.ts). Pure data.
import { LANE_M } from './consts.ts';
import { dir } from './geom.ts';
import type { ChunkNode, ChunkWay, XZ } from './types.ts';

export interface Junction {
  x: number;
  z: number;
  r: number;
}

/** A signal this near a crossing of roads signals it: the map puts them on the approaches as often as on the crossing itself. */
const SIGNAL_REACH_M = 32;
/** Two ways meeting at less than this angle carry one road on: no crossing. */
const CROSSING_DEG = 35;

const halfOf = (w: ChunkWay): number => (w.cls === 'service' ? 2.5 : ((Number(w.tags.lanes) || 2) * LANE_M) / 2);

export function signalJunctions(ways: readonly ChunkWay[], feats: readonly ChunkNode[]): Junction[] {
  const signals = feats.filter((f) => f.tags?.highway === 'traffic_signals');
  if (!signals.length) return [];
  const at = new Map<number, { p: XZ; arms: Array<{ w: ChunkWay; d: XZ }> }>();
  for (const w of ways) {
    if (w.k !== 'road' || w.tags.tunnel === 'yes' || w.pts.length < 2) continue;
    for (let i = 0; i < w.nodes.length; i++) {
      const here = at.get(w.nodes[i]) ?? at.set(w.nodes[i], { p: w.pts[i], arms: [] }).get(w.nodes[i])!;
      here.arms.push({ w, d: dir(w.pts[Math.max(0, i - 1)], w.pts[Math.min(w.pts.length - 1, i + 1)]) });
    }
  }
  const limit = Math.cos((CROSSING_DEG * Math.PI) / 180);
  const out: Junction[] = [];
  for (const [, n] of [...at].sort((a, b) => a[0] - b[0])) {
    // the crossing road counts only if it is more than a driveway, and so does the road it crosses
    const roads = n.arms.filter((a) => a.w.cls !== 'service');
    if (!roads.some((a) => roads.some((b) => a.w !== b.w && Math.abs(a.d[0] * b.d[0] + a.d[1] * b.d[1]) < limit))) continue;
    if (!signals.some((s) => Math.hypot(s.x - n.p[0], s.z - n.p[1]) <= SIGNAL_REACH_M)) continue;
    out.push({ x: n.p[0], z: n.p[1], r: Math.max(...n.arms.map((a) => halfOf(a.w))) + 1.5 });
  }
  return out;
}

export const inJunction = (junctions: readonly Junction[], x: number, z: number): boolean => junctions.some((j) => (x - j.x) ** 2 + (z - j.z) ** 2 < j.r * j.r);

/** The fractions of the way from a to b at which the line passes in or out of a junction, in order. */
export function junctionCuts(junctions: readonly Junction[], a: XZ, b: XZ): number[] {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-9) return [];
  const out: number[] = [];
  for (const j of junctions) {
    const fx = a[0] - j.x;
    const fz = a[1] - j.z;
    const half = (fx * dx + fz * dz) / l2;
    const disc = half * half - (fx * fx + fz * fz - j.r * j.r) / l2;
    if (disc <= 0) continue;
    for (const f of [-half - Math.sqrt(disc), -half + Math.sqrt(disc)]) if (f > 0.001 && f < 0.999) out.push(f);
  }
  return out.sort((x, y) => x - y);
}
