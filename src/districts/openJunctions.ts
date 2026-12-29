// The middle of a junction has no lane lines: they stop at the stop line and go on beyond the far crosswalk. The generator sweeps one picture along the whole
// of a road, lines and all, so what is drawn of it is cut here: where another street covers the road from side to side, and under a crosswalk's bars, the
// lanes are plain asphalt. Plain geometry (no three, no page). Only the drawing: walks, lanes and curb posts keep the plan.
import type { District } from '../world/roadGen.ts';
import { CYCLE_M, DASH_M } from '../world/roadgen/consts.ts';
import { endAtFreeway } from './rampMerges.ts';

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
/** Less than this of a dash left standing beside an open stretch is a speck, metres: the dash goes whole. */
const SPECK_M = 1.6;
/** A bridge this far over a road, or under it, does not cross it. */
const LEVEL_M = 1;
/** From the middle of a crosswalk's bar to where the lines stop: half the bar, and the gap to the stop line. */
const BAR_M = 2.5;
/** Lines are left out as well between a street that crosses and the crosswalk beyond it, this far apart at most; between two streets or two crosswalks, half as far. Looked for in steps. */
const GAP_M = 30;
const LOOK_M = 1.6;

/** The two triangles of one step of a swept road, from its first vertex. */
const QUAD = [0, 2, 1, 1, 2, 3];

export function* openJunctions(d: District, streets: readonly CrossLine[], bars: ReadonlyArray<{ x: number; z: number; len?: number; w?: number; yaw?: number }>, ox: number, oz: number): Generator<string, District, void> {
  /** The streets, and which of them come into each square. */
  const lines: CrossLine[] = [];
  const near = new Map<number, number[]>();
  for (const s of streets) {
    const [ax, az, bx, bz, half] = [s[0] - ox, s[1] - oz, s[2] - ox, s[3] - oz, s[4]];
    const local = lines.push([ax, az, bx, bz, half, s[5], s[6]]) - 1;
    for (let i = Math.floor((Math.min(ax, bx) - half) / CELL); i <= Math.floor((Math.max(ax, bx) + half) / CELL); i++)
      for (let j = Math.floor((Math.min(az, bz) - half) / CELL); j <= Math.floor((Math.max(az, bz) + half) / CELL); j++) {
        const k = i * 65536 + j;
        const list = near.get(k);
        if (list) list.push(local);
        else near.set(k, [local]);
      }
  }
  const striped = new Map<number, [number, number][]>();
  // past a stop line the lanes go on without lines, as under a crosswalk's bars: the same is asked of a row of places just beyond it
  const past = bars.flatMap((b) => {
    if (b.len === undefined) return [b];
    if (b.w === undefined || b.yaw === undefined) return [];
    const [ux, uz, n] = [Math.sin(b.yaw), Math.cos(b.yaw), Math.max(1, Math.round(b.w / 1.8))];
    return Array.from({ length: n }, (_, i) => {
      const s = ((i + 0.5) / n - 0.5) * (b.w ?? 0);
      return { x: b.x + ux * (BAR_M + 0.4) + uz * s, z: b.z + uz * (BAR_M + 0.4) - ux * s };
    });
  });
  for (const b of past) {
    for (const dx of [-BAR_M, BAR_M]) for (const dz of [-BAR_M, BAR_M]) {
      const k = key(b.x + dx, b.z + dz);
      const list = striped.get(k);
      if (!list) striped.set(k, [[b.x, b.z]]);
      else if (list[list.length - 1][0] !== b.x || list[list.length - 1][1] !== b.z) list.push([b.x, b.z]);
    }
  }
  // One stretch of road asks thousands of times, and nearly always of open road: what could cross it at all is picked out once for it, and most have nothing.
  let cross: CrossLine[] = [];
  /** From where to where along the stretch's middle, in metres from its start, each of them can cover it (a little more, never less). */
  let spans: number[] = [];
  let anyBars = false;
  const lastAsked = new Int32Array(lines.length);
  let turn = 0;
  /** From here on `crossed` and `underBar` are asked no further than `GAP_M` from the box. */
  const pick = (ax: number, az: number, bx: number, bz: number, ux: number, uz: number, way: number, sx: number, sz: number): void => {
    const [x0, z0, x1, z1] = [ax - GAP_M - LOOK_M, az - GAP_M - LOOK_M, bx + GAP_M + LOOK_M, bz + GAP_M + LOOK_M];
    cross = [];
    spans = [];
    anyBars = false;
    turn++;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const k = i * 65536 + j;
        anyBars ||= striped.has(k);
        const list = near.get(k);
        if (!list) continue;
        for (const n of list) {
          if (lastAsked[n] === turn) continue;
          lastAsked[n] = turn;
          const l = lines[n];
          const [dx, dz] = [l[2] - l[0], l[3] - l[1]];
          if (l[5] === way || Math.abs(ux * dz - uz * dx) < CROSSES * (Math.hypot(dx, dz) || 1)) continue;
          if (Math.min(l[0], l[2]) - l[4] <= x1 && Math.max(l[0], l[2]) + l[4] >= x0 && Math.min(l[1], l[3]) - l[4] <= z1 && Math.max(l[1], l[3]) + l[4] >= z0) {
            let [lo, hi] = [-Infinity, Infinity];
            for (const [s, u, from, to] of [[sx, ux, Math.min(l[0], l[2]) - l[4] - 0.1, Math.max(l[0], l[2]) + l[4] + 0.1], [sz, uz, Math.min(l[1], l[3]) - l[4] - 0.1, Math.max(l[1], l[3]) + l[4] + 0.1]]) {
              if (Math.abs(u) < 1e-6) {
                if (s < from || s > to) lo = Infinity;
                continue;
              }
              const [p, q] = [(from - s) / u, (to - s) / u];
              lo = Math.max(lo, Math.min(p, q));
              hi = Math.min(hi, Math.max(p, q));
            }
            cross.push(l);
            spans.push(lo, hi);
          }
        }
      }
  };
  /** Whether a street that crosses covers the point. `along`: how far along the stretch's middle it lies, if it is on it. */
  const crossed = (x: number, y: number, z: number, along?: number): boolean => {
    for (let n = 0; n < cross.length; n++) {
      if (along !== undefined && (along < spans[n * 2] || along > spans[n * 2 + 1])) continue;
      const l = cross[n];
      if (Math.abs(l[6] - y) > LEVEL_M) continue;
      const dx = l[2] - l[0];
      const dz = l[3] - l[1];
      const len = Math.hypot(dx, dz) || 1;
      const t = Math.max(0, Math.min(1, ((x - l[0]) * dx + (z - l[1]) * dz) / (len * len)));
      if (Math.hypot(x - l[0] - dx * t, z - l[1] - dz * t) < l[4]) return true;
    }
    return false;
  };
  const underBar = (x: number, z: number): boolean => anyBars && !!striped.get(key(x, z))?.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < BAR_M);
  /** (A row at a slant is reached by the lanes of one side before the other's: the lines stop short of its near end and begin past its far one.) */
  const LANES = [0.5, 0.25, 0.75];
  /** Whether the road's middle is open here, or lies between two places where it is: over a street, or under a bar. */
  const free = (x: number, y: number, z: number, along: number): boolean => underBar(x, z) || crossed(x, y, z, along);
  const between = (x: number, y: number, z: number, ux: number, uz: number, along: number): boolean => {
    if (!anyBars && !cross.length) return false;
    let seen = 0;
    let bar = 0;
    for (const s of [1, -1]) {
      let k = LOOK_M;
      while (k <= GAP_M - seen && !free(x + ux * s * k, y, z + uz * s * k, along + s * k)) k += LOOK_M;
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
    const m = /^road\/(P\d+)\/(?:one|two|two-turn)\/(\d+)(?:\/f\d+)?(\/concrete)?$/.exec(p.material);
    if (!m) {
      parts.push(p);
      continue;
    }
    const way = Number.parseInt(p.id.split('/')[1], 10);
    const lined: { pos: number[]; uv: number[]; index: number[] } = { pos: [], uv: [], index: [] };
    const plain: typeof lined = { pos: [], uv: [], index: [] };
    /** Every slice of the road in turn, open or not, where it is in the picture along the road, and what draws a stretch of one step once they are all known. */
    const is: boolean[] = [];
    const along: number[] = [];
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
      const [px, pz] = [0, 2].map((o) => [0, 1, 2, 3].map((v) => p.positions[(low + v) * 3 + o]));
      pick(Math.min(...px), Math.min(...pz), Math.max(...px), Math.max(...pz), ux, uz, way, a[0], a[2]);
      const open = (k: number): boolean => {
        const f = (k + 0.5) / n;
        const [x, y, z] = middle(f, 0.5);
        if (anyBars && LANES.some((g) => { const q = middle(f, g); return underBar(q[0], q[2]); })) return true;
        const side = (g: number): boolean => {
          const at = middle(f, g);
          return crossed(at[0], at[1], at[2]);
        };
        return (crossed(x, y, z, f * len) && EDGES.every(side)) || between(x, y, z, ux, uz, f * len);
      };
      const first = is.length;
      for (let k = 0; k < n; k++) {
        is.push(open(k));
        along.push(at(0, 0, (k + 0.5) / n, 2, p.uvs));
      }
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
    // and the end of a dash that is cut there, where a speck of it would be left
    const dash = (k: number): boolean => ((along[k] % CYCLE_M) + CYCLE_M) % CYCLE_M < DASH_M;
    const was = [...is];
    for (let k = 0; k < is.length; k++) {
      if (!was[k]) continue;
      for (const s of [1, -1]) {
        let end = k + s;
        while (end >= 0 && end < is.length && !was[end] && dash(end) && Math.abs(along[end] - along[k + s]) < DASH_M) end += s;
        const left = Math.abs(end - k) - 1;
        if (left > 0 && left * SLICE < SPECK_M) for (let q = k + s; q !== end; q += s) is[q] = true;
      }
    }
    for (const step of steps) step(is);
    if (!plain.index.length) {
      parts.push(p);
      continue;
    }
    for (const [to, material] of [[lined, p.material], [plain, `road/${m[1]}/plain/${m[2]}${m[3] ?? ''}`]] as const)
      if (to.index.length) parts.push({ ...p, material, positions: new Float32Array(to.pos), uvs: new Float32Array(to.uv), indices: Uint32Array.from(to.index) });
  }
  return yield* endAtFreeway({ ...d, parts });
}
