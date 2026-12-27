// The middle of a junction has no lane lines: they stop at the stop line and go on beyond the far crosswalk. The generator sweeps one picture along the whole
// of a road, lines and all, so what is drawn of it is cut here: where another street covers the road from side to side, and under a crosswalk's bars, the
// lanes are plain asphalt. Plain geometry (no three, no page). Only the drawing: walks, lanes and curb posts keep the plan.
import type { District } from '../world/roadGen.ts';

/** A street that others cross, a straight piece at a time: [ax, az, bx, bz, half its width, its way's id, its height]. */
export type CrossLine = readonly [number, number, number, number, number, number, number];
type Part = District['parts'][number];

const CELL = 24;
const key = (x: number, z: number): number => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
/** Closer to parallel than this (the sine of the angle between them), two roads run along each other and do not cross. */
const CROSSES = 0.5;
/** A road is cut to this length, metres; a street covers it when it covers its middle and both of these places across. */
const SLICE = 0.8;
const EDGES = [0.06, 0.94];
/** So many slices of line between two open stretches are a scrap. */
const SCRAP = 5;
/** A bridge this far over a road, or under it, does not cross it. */
const LEVEL_M = 1;
/** From the middle of a crosswalk's bar to where the lines stop: half the bar, and the gap to the stop line. */
const BAR_M = 2.5;
/** Lines are left out as well between a street that crosses and the crosswalk beyond it, this far apart at most; between two streets or two crosswalks, half as far. Looked for in steps. */
const GAP_M = 30;
const LOOK_M = 1.6;

/** The two triangles of one step of a swept road, from its first vertex. */
const QUAD = [0, 2, 1, 1, 2, 3];

export function* openJunctions(d: District, streets: readonly CrossLine[], bars: ReadonlyArray<{ x: number; z: number; len?: number }>, ox: number, oz: number): Generator<string, District, void> {
  const near = new Map<number, CrossLine[]>();
  for (const s of streets) {
    const [ax, az, bx, bz, half] = [s[0] - ox, s[1] - oz, s[2] - ox, s[3] - oz, s[4]];
    const local: CrossLine = [ax, az, bx, bz, half, s[5], s[6]];
    for (let i = Math.floor((Math.min(ax, bx) - half) / CELL); i <= Math.floor((Math.max(ax, bx) + half) / CELL); i++)
      for (let j = Math.floor((Math.min(az, bz) - half) / CELL); j <= Math.floor((Math.max(az, bz) + half) / CELL); j++) {
        const k = i * 65536 + j;
        const list = near.get(k);
        if (list) list.push(local);
        else near.set(k, [local]);
      }
  }
  const striped = new Map<number, [number, number][]>();
  for (const b of bars) {
    if (b.len !== undefined) continue; // a stop line: the lanes run up to it
    for (const dx of [-BAR_M, BAR_M]) for (const dz of [-BAR_M, BAR_M]) {
      const k = key(b.x + dx, b.z + dz);
      const list = striped.get(k);
      if (!list) striped.set(k, [[b.x, b.z]]);
      else if (list[list.length - 1][0] !== b.x || list[list.length - 1][1] !== b.z) list.push([b.x, b.z]);
    }
  }
  const crossed = (x: number, y: number, z: number, ux: number, uz: number, way: number): boolean =>
    !!near.get(key(x, z))?.some(([ax, az, bx, bz, half, id, h]) => {
      if (id === way || Math.abs(h - y) > LEVEL_M) return false;
      const [dx, dz] = [bx - ax, bz - az];
      const len = Math.hypot(dx, dz) || 1;
      if (Math.abs(ux * dz - uz * dx) < CROSSES * len) return false;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t) < half;
    });
  const underBar = (x: number, z: number): boolean => !!striped.get(key(x, z))?.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < BAR_M);
  /** Whether the road's middle is open here, or lies between two places where it is: over a street, or under a bar. */
  const free = (x: number, y: number, z: number, ux: number, uz: number, way: number): boolean => underBar(x, z) || crossed(x, y, z, ux, uz, way);
  const between = (x: number, y: number, z: number, ux: number, uz: number, way: number): boolean => {
    let seen = 0;
    let bar = 0;
    for (const s of [1, -1]) {
      let k = LOOK_M;
      while (k <= GAP_M - seen && !free(x + ux * s * k, y, z + uz * s * k, ux, uz, way)) k += LOOK_M;
      if (k > GAP_M - seen) return false;
      if (underBar(x + ux * s * k, z + uz * s * k)) bar++;
      seen += k;
    }
    return bar === 1 || seen <= GAP_M / 2;
  };
  yield 'junctions';

  const parts: Part[] = [];
  let asked = 0;
  for (const p of d.parts) {
    const m = /^road\/(P\d+)\/(?:one|two|two-turn)\/(\d+(?:\/concrete)?)$/.exec(p.material);
    if (!m) {
      parts.push(p);
      continue;
    }
    const way = Number.parseInt(p.id.split('/')[1], 10);
    const lined: { pos: number[]; uv: number[]; index: number[] } = { pos: [], uv: [], index: [] };
    const plain: typeof lined = { pos: [], uv: [], index: [] };
    /** Every slice of the road in turn, open or not, and what draws a stretch of one step once they are all known. */
    const is: boolean[] = [];
    const steps: Array<(open: readonly boolean[]) => void> = [];
    for (let q = 0; q < p.indices.length; q += 6) {
      if (++asked % 120 === 0) yield 'junctions';
      const tris = Array.from(p.indices.subarray(q, q + 6));
      const low = tris[0];
      const swept = tris.length === 6 && QUAD.every((o, k) => tris[k] === low + o);
      const at = (v: number, o: number, f: number, size: number, from: Float32Array): number => from[(low + v) * size + o] * (1 - f) + from[(low + v + 2) * size + o] * f;
      const put = (to: typeof lined, f0: number, f1: number): void => {
        const base = to.pos.length / 3;
        for (const [v, f] of [[0, f0], [1, f0], [0, f1], [1, f1]]) {
          for (let o = 0; o < 3; o++) to.pos.push(at(v, o, f, 3, p.positions));
          for (let o = 0; o < 2; o++) to.uv.push(at(v, o, f, 2, p.uvs));
        }
        for (const o of QUAD) to.index.push(base + o);
      };
      if (!swept) {
        for (const i of tris) {
          lined.index.push(lined.pos.length / 3);
          lined.pos.push(...p.positions.subarray(i * 3, i * 3 + 3));
          lined.uv.push(...p.uvs.subarray(i * 2, i * 2 + 2));
        }
        continue;
      }
      const middle = (f: number, g: number): [number, number, number] => [0, 1, 2].map((o) => at(0, o, f, 3, p.positions) * (1 - g) + at(1, o, f, 3, p.positions) * g) as [number, number, number];
      const [a, b] = [middle(0, 0.5), middle(1, 0.5)];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const [ux, uz] = [(b[0] - a[0]) / (len || 1), (b[2] - a[2]) / (len || 1)];
      const n = Math.max(1, Math.round(len / SLICE));
      const open = (k: number): boolean => {
        const f = (k + 0.5) / n;
        const [x, y, z] = middle(f, 0.5);
        if (underBar(x, z)) return true;
        const side = (g: number): boolean => {
          const at = middle(f, g);
          return crossed(at[0], at[1], at[2], ux, uz, way);
        };
        return (crossed(x, y, z, ux, uz, way) && EDGES.every(side)) || between(x, y, z, ux, uz, way);
      };
      const first = is.length;
      for (let k = 0; k < n; k++) is.push(open(k));
      steps.push((all) => {
        let from = 0;
        let was = all[first];
        for (let k = 1; k <= n; k++) {
          const now = k < n ? all[first + k] : !was;
          if (now === was) continue;
          put(was ? plain : lined, from / n, k / n);
          [from, was] = [k, now];
        }
      });
    }
    // a scrap of line left alone between two open stretches, or between one and the end of the piece (a tile's border), goes too
    for (let k = 0; k < is.length; ) {
      let end = k;
      while (end < is.length && !is[end]) end++;
      if ((k > 0 || end < is.length) && end - k <= SCRAP) is.fill(true, k, end);
      k = end + 1;
    }
    for (const step of steps) step(is);
    if (!plain.index.length) {
      parts.push(p);
      continue;
    }
    for (const [to, material] of [[lined, p.material], [plain, `road/${m[1]}/plain/${m[2]}`]] as const)
      if (to.index.length) parts.push({ ...p, material, positions: new Float32Array(to.pos), uvs: new Float32Array(to.uv), indices: Uint32Array.from(to.index) });
  }
  return { ...d, parts };
}
