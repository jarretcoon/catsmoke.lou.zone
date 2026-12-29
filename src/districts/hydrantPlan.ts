// Where the fire hydrants stand: a step behind the curb, one at a corner of the junctions first (where the real ones mostly are), then along the road, about as far apart as the
// fire code wants them. Plain data: the planner of the roads works it out (roadPlan.ts).
import * as R from '../world/realScale.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import walls from '../../data/street/hydrant-walls.json' with { type: 'json' };
import { CURB_H } from '../world/roadgen/consts.ts';
import type { HydrantSpot } from '../world/hydrants.ts';
import { roadGrid } from './stripClip.ts';

/** From the edge of the asphalt to its middle: or a little nearer the curb where people would walk into it there. */
const BEHIND = [1.15, 0.75];
/** The reflector is this far out on the road, or in the middle of a narrow one. */
const DOT = 3.4;
/** A corner's hydrant is this far from the middle of the junction. */
const CORNER: readonly [number, number] = [11, 34];
/** Not this near the border: the street next door has its own. */
const EDGE = 14;

/** The middles of the junctions: where three or more arms of streets meet, world [x, z]. */
export function junctionsOf(chunks: readonly Chunk[]): [number, number][] {
  const arms = new Map<number, { n: number; at: readonly [number, number] }>();
  for (const w of chunks.flatMap((c) => c.ways)) {
    if (w.k !== 'road') continue;
    w.nodes.forEach((id, i) => {
      const has = arms.get(id) ?? { n: 0, at: w.pts[i] };
      has.n += i === 0 || i === w.nodes.length - 1 ? 1 : 2;
      arms.set(id, has);
    });
  }
  return [...arms.values()].filter((a) => a.n >= 3 && a.at).map((a) => [a.at[0], a.at[1]]);
}

/** Whether a hydrant at (x, z), world metres, would stand in a wall that comes up to the curb (scripts/hydrant-walls.mjs). */
export function inWall(box: readonly [number, number, number, number]): (x: number, z: number) => boolean {
  const near = (walls.boxes as number[][]).map((b) => b.map((v) => v * walls.unit)).filter((b) => b[1] > box[0] - 1 && b[0] < box[2] + 1 && b[3] > box[1] - 1 && b[2] < box[3] + 1);
  return (x, z) => near.some((b) => x > b[0] - 0.4 && x < b[1] + 0.4 && z > b[2] - 0.4 && z < b[3] + 0.4);
}

/** `every`: metres between two of them; `along`: also between the junctions; `free` (x, z), district-local: nothing else stands there and no car drives there. */
export function hydrantSpots(d: District, junctions: ReadonlyArray<readonly [number, number]>, box: readonly [number, number, number, number], { every, along }: { every: number; along: boolean }, free: (x: number, z: number) => boolean): HydrantSpot[] {
  const [ox, oz] = [d.origin.x, d.origin.z];
  const onMedian = roadGrid(d, (m) => m === 'median');
  const onWalk = roadGrid(d, (m) => m === 'sidewalk');
  const all: HydrantSpot[] = [];
  for (const p of d.parts) {
    // (not on a ramp or a freeway: nobody hooks up there)
    if (!p.material.startsWith('road/')) continue;
    const v = p.positions;
    const n = Math.floor(v.length / 6); // sections: the two edges
    for (const side of [0, 1]) {
      let left = 2;
      for (let i = 0; i + 1 < n; i++) {
        const [a, b, c] = [(i * 2 + side) * 3, ((i + 1) * 2 + side) * 3, (i * 2 + 1 - side) * 3];
        const [dx, dz] = [v[b] - v[a], v[b + 2] - v[a + 2]];
        const len = Math.hypot(dx, dz);
        if (len < 0.01) continue;
        // away from the other edge
        let [nx, nz] = [-dz / len, dx / len];
        const over = (v[c] - v[a]) * nx + (v[c + 2] - v[a + 2]) * nz;
        if (over > 0) [nx, nz] = [-nx, -nz];
        const dot = Math.min(DOT, Math.abs(over) / 2);
        for (; left < len; left += 3) {
          const [ex, ez] = [v[a] + (dx * left) / len, v[a + 2] + (dz * left) / len];
          const [qx, qz] = [ex - nx * dot, ez - nz * dot];
          for (const behind of BEHIND) {
            const [x, z] = [ex + nx * behind, ez + nz * behind];
            const [wx, wz] = [x + ox, z + oz];
            if (wx < box[0] + EDGE || wx > box[2] - EDGE || wz < box[1] + EDGE || wz > box[3] - EDGE) continue;
            const ground = R.y(wx, wz);
            if (Math.abs(v[a + 1] + ((v[b + 1] - v[a + 1]) * left) / len - ground) > 0.4 || onMedian(x, z)) continue; // (up on a bridge, or in the middle)
            all.push({ x, y: ground + (onWalk(x, z) ? CURB_H : 0), z, yaw: Math.atan2(-nx, -nz), dot: [qx, R.y(qx + ox, qz + oz), qz] });
          }
        }
        left -= len;
      }
    }
  }
  const out: HydrantSpot[] = [];
  const far = (s: HydrantSpot, m: number): boolean => out.every((o) => (o.x - s.x) ** 2 + (o.z - s.z) ** 2 > m * m);
  for (const [jx, jz] of junctions) {
    const [x, z] = [jx - ox, jz - oz];
    const here = all.map((s) => ({ s, m: Math.hypot(s.x - x, s.z - z) })).filter(({ m }) => m > CORNER[0] && m < CORNER[1]).sort((a, b) => a.m - b.m);
    const one = here.find(({ s }) => far(s, every * 0.6) && free(s.x, s.z));
    if (one) out.push(one.s);
  }
  if (along) for (const s of all) if (far(s, every) && free(s.x, s.z)) out.push(s);
  return out;
}
