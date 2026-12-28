// The ends of a median: where the cutter (stripClip.ts) stops one at a crossing or a turn lane, its edge gets the concrete curb that runs along its sides, top
// and face. Before, the gravel ended in a raw slant. Plain geometry (no three, no page): the tests read it too.
import type { District } from '../world/roadGen.ts';
import { CURB_H, CURB_TOP_M } from '../world/roadgen/consts.ts';

type OnRoad = (x: number, z: number) => boolean;
type P = readonly [number, number, number];

/** An edge is asked about in steps this long, this far outside it and this far inside it. */
const STEP = 0.4;
const OUT = 0.14;
const IN = [CURB_TOP_M, 0.2, 0.1];
/** The curb's top lies this far over the gravel it covers. */
const OVER = 0.006;
const LOW_WALL = 1.2;

/** Where a curb's face ends: under the road, also where the median climbs beside one that does not (up to a low wall's height; higher, it is a bridge's). */
const foot = ([x, y, z]: P): P => [x, y < LOW_WALL ? -0.02 : y - CURB_H - 0.02, z];

/** The curbs that are missing: `car` whether there is asphalt at a point, `raised` whether a median, a curb or a walk is drawn there. */
export function* medianEnds(d: District, car: OnRoad, raised: OnRoad): Generator<string, District, void> {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const quad = (a: P, b: P, c: P, e: P, high: number): void => {
    const n = pos.length / 3;
    pos.push(...a, ...b, ...c, ...e);
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    uv.push(0, 0, long, 0, long, high, 0, high);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  let asked = 0;
  for (const p of d.parts) {
    if (p.material !== 'median') continue;
    const v = p.positions;
    const at = (i: number): P => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]];
    for (let q = 0; q + 5 < p.indices.length; q += 3) {
      const low = p.indices[q];
      if ([2, 1, 1, 2, 3].some((o, i) => p.indices[q + 1 + i] !== low + o)) continue; // half a piece, left by a scrap that went
      q += 3;
      const [a, b, c, e] = [at(low), at(low + 1), at(low + 3), at(low + 2)]; // round the piece
      const [mx, mz] = [(a[0] + b[0] + c[0] + e[0]) / 4, (a[2] + b[2] + c[2] + e[2]) / 4];
      for (const [s, t] of [[a, b], [b, c], [c, e], [e, a]] as const) {
        const [dx, dz] = [t[0] - s[0], t[2] - s[2]];
        const long = Math.hypot(dx, dz);
        if (long < 0.02) continue;
        let [nx, nz] = [dz / long, -dx / long];
        if (nx * (s[0] - mx) + nz * (s[2] - mz) < 0) [nx, nz] = [-nx, -nz];
        const steps = Math.ceil(long / STEP);
        const open = (k: number): boolean => {
          const f = (k + 0.5) / steps;
          const [x, z] = [s[0] + dx * f + nx * OUT, s[2] + dz * f + nz * OUT];
          return car(x, z) && !raised(x, z);
        };
        for (let k = 0; k < steps; k++) {
          if (++asked % 3000 === 0) yield 'median ends';
          if (!open(k)) continue;
          let to = k + 1;
          while (to < steps && open(to)) to++;
          const mix = (f: number): P => [s[0] + dx * f, s[1] + (t[1] - s[1]) * f, s[2] + dz * f];
          let [l, r] = [mix(k / steps), mix(to / steps)];
          // seen from outside, l is on the left (so that both quads face out and up)
          if ((r[0] - l[0]) * nz - (r[2] - l[2]) * nx < 0) [l, r] = [r, l];
          const y = (o: P, up: number): P => [o[0], o[1] + up, o[2]];
          quad(foot(l), foot(r), y(r, OVER), y(l, OVER), CURB_H);
          const wide = IN.find((w) => [l, r].every((o) => raised(o[0] - nx * w, o[2] - nz * w))) ?? 0;
          if (wide) quad(y(l, OVER), y(r, OVER), [r[0] - nx * wide, r[1] + OVER, r[2] - nz * wide], [l[0] - nx * wide, l[1] + OVER, l[2] - nz * wide], wide);
          k = to;
        }
      }
    }
  }
  if (!index.length) return d;
  return { ...d, parts: [...d.parts, { id: 'median-ends/curb', entity: 'median-ends', material: 'curb', positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: Uint32Array.from(index) }] };
}
