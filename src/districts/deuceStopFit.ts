// Where a Deuce stop's pole and shelter stand on the generated streets: at the map's own point, moved back from the road where the drawn curb lane runs
// closer than the mapped one (up to 3 m), and turned to face its lane. Pure (unit-tested); s1Stops.ts builds them.
import type { DeuceStop } from '../realMap/deuceStops.ts';
import { BENCH, SHELTER, tangentOf } from './s1StopSelect.ts';
import type { Stop } from './s1StopSelect.ts';

/** How far a stop's point stands from the middle of the curb lane at the least: half a lane, the gutter, and a step back from the curb. */
export const FROM_LANE = 3.1;

export interface PlacedStop extends Stop {
  name: string;
}

/** The stops in a tile (`box`: x0, z0, x1, z1, world metres), local to `origin`. A stop with no lane of its direction within 25 m is left out. */
export function curbStops(stops: readonly DeuceStop[], lanes: ReadonlyArray<{ points: ArrayLike<number> }>, origin: { x: number; z: number }, box: readonly [number, number, number, number]): PlacedStop[] {
  const out: PlacedStop[] = [];
  for (const s of stops) {
    if (s.x < box[0] || s.x >= box[2] || s.z < box[1] || s.z >= box[3]) continue;
    let best = 25;
    let at: { x: number; z: number; ux: number; uz: number } | null = null;
    for (const l of lanes) {
      const p = l.points;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i];
        const dz = p[i + 3] - p[i + 1];
        const len = Math.hypot(dx, dz);
        if (len < 0.01 || (dz / len) * -s.side < 0.5) continue; // the lanes of its own direction
        const t = Math.max(0, Math.min(1, ((s.x - p[i]) * dx + (s.z - p[i + 1]) * dz) / (len * len)));
        const d = Math.hypot(s.x - p[i] - dx * t, s.z - p[i + 1] - dz * t);
        if (d < best) {
          best = d;
          at = { x: p[i] + dx * t, z: p[i + 1] + dz * t, ux: dx / len, uz: dz / len };
        }
      }
    }
    if (!at) continue;
    // to the right of the lane, off the road
    const rx = -at.uz;
    const rz = at.ux;
    const back = Math.max(0, FROM_LANE - ((s.x - at.x) * rx + (s.z - at.z) * rz));
    out.push({ x: s.x + rx * back - origin.x, z: s.z + rz * back - origin.z, nx: -rx, nz: -rz, flags: (s.shelter ? SHELTER : 0) | (s.bench ? BENCH : 0), seed: Math.abs(Math.round(s.z)) % 1000, name: s.name });
  }
  return out;
}

/** What a stop fills, world metres: circles for the walkers to go round, and the rectangle nothing else is planted in. */
export function stopFootprint(s: Stop, origin: { x: number; z: number }): { solids: Array<{ x: number; z: number; r: number }>; rect: { x0: number; x1: number; z0: number; z1: number } } {
  const [tx, tz] = tangentOf(s);
  const at = (a: number, b: number): [number, number] => [s.x + tx * a + s.nx * b, s.z + tz * a + s.nz * b];
  const spots: Array<[number, number, number]> = [[2.2, 0.45, 0.2]];
  if (s.flags & SHELTER) for (const a of [-1.2, 0, 1.2]) spots.push([a, -0.6, 0.8]);
  else if (s.flags & BENCH) for (const a of [-0.6, 0.6]) spots.push([a, -0.5, 0.45]);
  const solids = spots.map(([a, b, r]) => ({ x: at(a, b)[0] + origin.x, z: at(a, b)[1] + origin.z, r }));
  const ends = [at(-2.2, -1.8), at(2.6, -1.8), at(2.6, 0.8), at(-2.2, 0.8)];
  const xs = ends.map((e) => e[0]);
  const zs = ends.map((e) => e[1]);
  return { solids, rect: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) } };
}
