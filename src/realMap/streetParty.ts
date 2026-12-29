/**
 * New Year's Eve on the Boulevard: from Russell Road to Sahara Avenue the lanes belong to the people. The cars of the traffic never enter a lane that is shut (streaming/trafficSim.ts), cross
 * streets go on crossing, and each shut lane is a walkway of its own (world/districtLife.ts), so everybody in the street is one of the game's people: they walk, stop, look at Lou and fall over.
 */
import type { TileGraph } from '../streaming/laneGraph.ts';
import type { MetaWalkwayInput } from '../streaming/paths.ts';
import { CLOSED_Z } from './newYearClock.ts';

/** People per 100 m of lane, late in the evening. */
const PACKED = 24;
/** They keep this far from the crossings, where the cross streets' cars go. */
const CLEAR = 3;

/** Shuts the Boulevard's lanes in a tile's traffic (before it is planted), and says who walks there instead. */
export function closeBoulevard(traffic: TileGraph | undefined): MetaWalkwayInput[] {
  if (!traffic) return [];
  const out: MetaWalkwayInput[] = [];
  for (const s of traffic.segs) {
    if (!s.lane?.main || s.link) continue;
    const p = s.pts, z0 = p[1], z1 = p[p.length - 1];
    if (Math.max(z0, z1) > CLOSED_Z[1] || Math.min(z0, z1) < CLOSED_Z[0]) continue;
    s.closed = true;
    if (s.inner || s.len < 2 * CLEAR + 8) continue;
    const pts = inside(p, s.cum, CLEAR, s.len - CLEAR);
    if (pts.length < 4) continue;
    out.push({ id: `party/${s.id}`, kind: 'plaza', points: pts, width: Math.max(1.6, s.width - 0.5), y: s.ys[0], density: PACKED, flow: 0 });
  }
  return out;
}

/** Where a shut lane begins at Russell Road or at Sahara Avenue: the barriers stand across it there (districts/partyEnds.ts). */
export interface Gate {
  x: number;
  y: number;
  z: number;
  /** Out of the party, along the road. */
  dx: number;
  dz: number;
  width: number;
}
/** The barriers stand this far inside the shut lane, clear of the crossing before it. */
const BACK = 1.6;
/** How far from the end of the closed stretch a lane's end still counts as it, metres. */
const NEAR_END = 60;
export function partyGates(traffic: TileGraph | undefined): Gate[] {
  const best = new Map<string, Gate & { off: number }>();
  for (const s of traffic?.segs ?? []) {
    if (!s.closed || !s.lane?.main || s.link || s.inner) continue;
    const p = s.pts, n = p.length;
    for (const [x, z, qx, qz] of [[p[0], p[1], p[2], p[3]], [p[n - 2], p[n - 1], p[n - 4], p[n - 3]]]) {
      const north = Math.abs(z - CLOSED_Z[0]) < Math.abs(z - CLOSED_Z[1]), off = Math.abs(z - CLOSED_Z[north ? 0 : 1]), out = north ? z < qz : z > qz;
      if (off > NEAR_END || !out) continue;
      // one across each lane: the lane's outermost end
      const key = `${north}/${Math.round((x + z * (qx - x) / (qz - z || 1)) / 2)}`, was = best.get(key), long = Math.hypot(x - qx, z - qz) || 1;
      const dx = (x - qx) / long, dz = (z - qz) / long, back = Math.min(BACK, long / 2);
      if (!was || off < was.off) best.set(key, { x: x - dx * back, y: s.ys[0], z: z - dz * back, dx, dz, width: s.width, off });
    }
  }
  // (two that ended up side by side in one lane are one)
  const list = [...best.values()].sort((a, b) => a.off - b.off), kept: Gate[] = [];
  for (const g of list) if (!kept.some((k) => Math.abs(k.z - g.z) < NEAR_END && Math.sign(k.dz) === Math.sign(g.dz) && Math.abs((g.x - k.x) * k.dz - (g.z - k.z) * k.dx) < 2)) kept.push({ x: g.x, y: g.y, z: g.z, dx: g.dx, dz: g.dz, width: g.width });
  return kept;
}

/** The part of a line between `from` and `to` metres along it. */
function inside(p: ArrayLike<number>, cum: ArrayLike<number>, from: number, to: number): number[] {
  const out: number[] = [];
  const at = (d: number, i: number): void => {
    const u = (d - cum[i]) / (cum[i + 1] - cum[i] || 1);
    out.push(p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * u, p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * u);
  };
  for (let i = 0; i + 1 < cum.length; i++) {
    if (cum[i + 1] <= from || cum[i] >= to) continue;
    if (cum[i] <= from) at(from, i);
    else out.push(p[i * 2], p[i * 2 + 1]);
    if (cum[i + 1] >= to) at(to, i);
  }
  return out;
}
