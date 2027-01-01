// The strips between the sidewalks and what stands behind them (scripts/verges.mjs finds them: data/street/verges.json): a bed of stones with desert plants, or paving where a front is
// close. They lie under everything else a tile lays, so lots, slabs, drives and corners cover what is theirs.
import FILE from '../../data/street/verges.json' with { type: 'json' };
import type { Area, Ring } from '../world/buildingGen.ts';

/** A strip as an area of the map: 'bed' or 'walk'; its line, [x, z] in the middle of it, and where on that something may grow. */
export interface Verge extends Area {
  line: Ring;
  spots: Ring;
}
/** One plant at most every so many metres. */
const PLANT_M = 11;
function spotsOn(line: Ring): Ring {
  const out: Ring = [];
  let left = PLANT_M / 2;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < m; left += PLANT_M) out.push([a[0] + ((b[0] - a[0]) * left) / m, a[1] + ((b[1] - a[1]) * left) / m]);
    left -= m;
  }
  return out;
}

let all: Verge[] | null = null;
export const verges = (): readonly Verge[] => (all ??= vergesOf(FILE));
/** `bare`: the spots people walk over, counted through all the beds, each as the step from the one before. */
export function vergesOf(file: { runs: number[][]; bare: number[] }): Verge[] {
  const all: Verge[] = [];
  const bare = new Set<number>();
  file.bare.reduce((n, step) => (bare.add(n + step), n + step), 0);
  let nth = 0;
  let [lx, lz] = [0, 0];
  for (const [kind, off, deep, ...steps] of file.runs) {
    const pts: Ring = [];
    let [x, z] = [lx, lz];
    for (let i = 0; i < steps.length; i += 2) pts.push([(x += steps[i]) / 10, (z += steps[i + 1]) / 10]);
    [lx, lz] = [pts[0][0] * 10, pts[0][1] * 10].map(Math.round);
    const side = Math.sign(off);
    /** The line moved `d` metres out of the street, each corner on the line between its two sides. */
    const moved = (d: number): Ring => pts.map(([px, pz], i) => {
      const way = (a: number): [number, number] => { const m = Math.hypot(pts[a + 1][0] - pts[a][0], pts[a + 1][1] - pts[a][1]) || 1; return [(pts[a + 1][1] - pts[a][1]) / m, (pts[a][0] - pts[a + 1][0]) / m]; };
      const [p, q] = [way(Math.max(0, i - 1)), way(Math.min(pts.length - 2, i))];
      const k = (side * d) / Math.max(0.5, 1 + p[0] * q[0] + p[1] * q[1]);
      return [px + (p[0] + q[0]) * k, pz + (p[1] + q[1]) * k];
    });
    const near = Math.abs(off) / 10;
    const line = moved(near + deep / 20);
    const spots = kind ? [] : spotsOn(line).filter(() => !bare.has(++nth));
    all.push({ id: `verge/${all.length}`, k: 'verge', cls: kind ? 'walk' : 'bed', tags: {}, line, spots, polys: [{ o: [...moved(near), ...moved(near + deep / 10).reverse()], h: [] }] });
  }
  return all;
}
