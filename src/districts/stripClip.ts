// What the true-size Strip roads draw of the generator's curbs, sidewalks and medians: none of it over a carriageway. Plain geometry (no three, no
// page), so checks/unit can hold every traffic lane to it.
import type { Chunk, District } from '../world/roadGen.ts';
import type { Rect } from './s1Median.ts';
import { allAtOnce } from '../world/steps.ts';
import { CURB_H, CURB_TOP_M } from '../world/roadgen/consts.ts';
import { medianEnds } from './medianEnds.ts';
import { ontoSidewalks } from '../world/resortFronts.ts';
import type { CrowdWalk } from '../world/resortFronts.ts';

export const carriageway = (m: string) => m === 'shoulder' || m === 'deck' || m === 'corner' || m.startsWith('road/');

/** Whether a district-local point is on one of the surfaces `take` accepts: the generator's own triangles, filed in squares so that a few thousand
 *  questions a tile cost a few milliseconds. */
export const roadGrid = (d: District, take: (material: string) => boolean): OnRoad => gridOf(d, take).at;
type OnRoad = (x: number, z: number) => boolean;

/** Paint and people keep to one road where two lie over each other: the next one up or down is further off than this. */
const LEVEL_M = 1;
/** Metres: nobody passes between two surfaces nearer to each other than this, so only the top one is seen. */
const HEAD_M = 1.9;
/**
 * How high over the ground the carriageway is at a point: the one nearest `want` metres, undefined where none is within a step of it; or, by its number, that
 * of one way alone, whatever its height. A junction up on its ramps had its crosswalks on the sand underneath, and the sidewalk over the airport's tunnel was
 * painted for the road below it (12-28).
 */
export function roadLevels(d: District, ground: (x: number, z: number) => number): {
  near(x: number, z: number, want: number): number | undefined;
  of(x: number, z: number, way: number): number | undefined;
  /** The top of what is paved at about `want` metres: where a street starts to climb in its junction, two surfaces lie one over the other. */
  top(x: number, z: number, want: number): number | undefined;
  /** Whether any carriageway is over or under the point. */
  any(x: number, z: number): boolean;
} {
  const grid = gridOf(d, carriageway);
  const wayOf = new Map(d.entities.map((e) => [e.id, e.way]));
  return {
    near(x, z, want) {
      let best: number | undefined;
      for (const [y] of grid.through(x, z)) {
        const h = y - ground(x, z);
        if (Math.abs(h - want) < LEVEL_M && (best === undefined || Math.abs(h - want) < Math.abs(best - want))) best = h;
      }
      return best;
    },
    of(x, z, way) {
      const own = grid.through(x, z).filter(([, e]) => wayOf.get(e) === way);
      return own.length ? Math.max(...own.map(([y]) => y)) - ground(x, z) : undefined;
    },
    top(x, z, want) {
      let best: number | undefined;
      for (const [y] of grid.through(x, z)) {
        const h = y - ground(x, z);
        if (h > want - LEVEL_M && h < want + HEAD_M && (best === undefined || h > best)) best = h;
      }
      return best;
    },
    any: (x, z) => grid.through(x, z).length > 0,
  };
}

interface Grid {
  at: OnRoad;
  /** Each surface over or under a point: how high it is there and the entity it is of. The undersides of bridges are left out. */
  through(x: number, z: number): [number, string][];
  /** Their corners, [ax, az, bx, bz, cx, cz] each, and where each begins that comes into the squares of a box. */
  t: Float64Array;
  within(x0: number, z0: number, x1: number, z1: number): number[];
}
/** The carriageways of a street's parts are asked for by one step after another of its build. */
const roadways = new WeakMap<District['parts'], Grid>();
const CELL = 6;
const cellKey = (i: number, j: number): number => i * 4096 + j;

function gridOf(d: District, take: (material: string) => boolean): Grid {
  const had = take === carriageway ? roadways.get(d.parts) : undefined;
  if (had) return had;
  const parts = d.parts.filter((p) => take(p.material));
  const size = parts.reduce((n, p) => n + Math.floor(p.indices.length / 3), 0);
  const t = new Float64Array(size * 6);
  // the heights of their corners, and the part each is of
  const high = new Float32Array(size * 3);
  const of = new Int32Array(size);
  const cells = new Map<number, number[]>();
  let k = 0;
  for (const [own, p] of parts.entries()) {
    const v = p.positions;
    const ix = p.indices;
    for (let n = 0; n + 2 < ix.length; n += 3, k += 6) {
      let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
      of[k / 6] = own;
      for (let o = 0; o < 3; o++) {
        high[k / 2 + o] = v[ix[n + o] * 3 + 1];
        const x = (t[k + o * 2] = v[ix[n + o] * 3]);
        const z = (t[k + o * 2 + 1] = v[ix[n + o] * 3 + 2]);
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      const [i1, j0, j1] = [Math.floor(x1 / CELL), Math.floor(z0 / CELL), Math.floor(z1 / CELL)];
      for (let i = Math.floor(x0 / CELL); i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const list = cells.get(cellKey(i, j));
          if (list) list.push(k);
          else cells.set(cellKey(i, j), [k]);
        }
    }
  }
  const grid: Grid = {
    t,
    at(x, z) {
      const list = cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (!list) return false;
      for (let n = 0; n < list.length; n++) {
        const a = list[n]; // (read by number: this is asked hundreds of thousands of times)
        const d1 = (x - t[a + 2]) * (t[a + 1] - t[a + 3]) - (t[a] - t[a + 2]) * (z - t[a + 3]);
        const d2 = (x - t[a + 4]) * (t[a + 3] - t[a + 5]) - (t[a + 2] - t[a + 4]) * (z - t[a + 5]);
        const d3 = (x - t[a]) * (t[a + 5] - t[a + 1]) - (t[a + 4] - t[a]) * (z - t[a + 1]);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
      }
      return false;
    },
    through(x, z) {
      const out: [number, string][] = [];
      for (const a of cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
        const p = parts[of[a / 6]];
        if (p.material === 'deck') continue;
        const [ax, az, bx, bz, cx, cz] = [t[a], t[a + 1], t[a + 2], t[a + 3], t[a + 4], t[a + 5]];
        const all = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(all) < 1e-9) continue;
        const f = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / all;
        const g = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / all;
        if (f < 0 || g < 0 || f + g > 1) continue;
        const h = a / 2;
        out.push([high[h] + (high[h + 1] - high[h]) * f + (high[h + 2] - high[h]) * g, p.entity]);
      }
      return out;
    },
    within(x0, z0, x1, z1) {
      const out: number[] = [];
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
        for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
          const list = cells.get(cellKey(i, j));
          if (list) for (let n = 0; n < list.length; n++) out.push(list[n]);
        }
      return out;
    },
  };
  if (take === carriageway) roadways.set(d.parts, grid);
  return grid;
}

/** The four edges of `Corners`, from and to. */
const EDGE = [0, 4, 2, 6, 0, 2, 4, 6];
/** The corners of a quad of a strip, [x, z] four times: its first section's two, then its second's. */
type Corners = readonly [number, number, number, number, number, number, number, number];

/** The widest circle `clipSteps` asks its `noneNear` about. */
export const ROUND_M = 1.9;
/** Whether `noneNear` holds for circles that cover all of the quad, with `INSIDE` to spare. */
function allRound(q: Corners, noneNear: (x: number, z: number, r: number) => boolean): boolean {
  const long = Math.max(Math.hypot(q[4] - q[0], q[5] - q[1]), Math.hypot(q[6] - q[2], q[7] - q[3]));
  const wide = Math.max(Math.hypot(q[2] - q[0], q[3] - q[1]), Math.hypot(q[6] - q[4], q[7] - q[5]));
  const [n, m] = [Math.max(1, Math.ceil(long / 1.8)), Math.max(1, Math.ceil(wide / 1.8))];
  const r = long / n / 2 + wide / m / 2 + INSIDE * 2; // (from a cell's middle to any of it: half its length one way and half its width the other, however it slants)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const [f, g] = [(i + 0.5) / n, (j + 0.5) / m];
      const at = (o: number): number => (q[o] * (1 - g) + q[2 + o] * g) * (1 - f) + (q[4 + o] * (1 - g) + q[6 + o] * g) * f;
      if (!noneNear(at(0), at(1), r)) return false;
    }
  return true;
}

/**
 * Whether it is certain that no point inside `q` is on the triangles `grids` hold, asked for as `inside` does (all four points `INSIDE` off it to the corners
 * of the compass) or, with `plain`, for the point itself. Nearly all of a street's walks and curbs lie along their own road and cross no other, and this
 * settles one of them at once instead of slice by slice. Only ever "certain" or "ask": a triangle counts as clear when one side of the quad has it wholly
 * beyond. For the four points: far enough beyond that none of them reaches it, or beyond the one same side as all the others, when the point of the four
 * furthest from that side is clear of them all.
 */
function clearOf(grids: readonly Grid[], q: Corners, plain: boolean): boolean {
  const near = grids.map((g) => g.within(Math.min(q[0], q[2], q[4], q[6]) - INSIDE, Math.min(q[1], q[3], q[5], q[7]) - INSIDE, Math.max(q[0], q[2], q[4], q[6]) + INSIDE, Math.max(q[1], q[3], q[5], q[7]) + INSIDE));
  if (near.every((n) => !n.length)) return true;
  // straight away from each of its edges, to either side: [nx, nz, how far the quad goes that way]. (The upright face of a curb has two edges and no width.)
  const sides: number[] = [];
  let thin = false;
  for (let e = 0; e < 4; e++) {
    const [a, b] = [EDGE[e * 2], EDGE[e * 2 + 1]];
    const [dx, dz] = [q[b] - q[a], q[b + 1] - q[a + 1]];
    const len = Math.hypot(dx, dz);
    if (len < 0.05) {
      thin = true;
      continue;
    }
    for (const s of [1 / len, -1 / len]) {
      const [nx, nz] = [dz * s, -dx * s];
      sides.push(nx, nz, Math.max(q[0] * nx + q[1] * nz, q[2] * nx + q[3] * nz, q[4] * nx + q[5] * nz, q[6] * nx + q[7] * nz));
    }
  }
  const clear = !plain ? INSIDE * 1.5 : thin ? 1e-3 : 0;
  let same = 255; // (the sides that have every triangle so far beyond them)
  for (let g = 0; g < grids.length; g++) for (const k of near[g]) {
    const { t } = grids[g];
    let beyond = 0;
    let far = false;
    for (let s = 0; s * 3 < sides.length && !far; s++) {
      const [nx, nz, most] = [sides[s * 3], sides[s * 3 + 1], sides[s * 3 + 2]];
      const gap = Math.min(t[k] * nx + t[k + 1] * nz, t[k + 2] * nx + t[k + 3] * nz, t[k + 4] * nx + t[k + 5] * nz) - most;
      if (gap >= clear) far = true;
      else if (gap > -INSIDE * 0.8) beyond |= 1 << s;
    }
    if (far) continue;
    if (plain) return false;
    same &= beyond;
    if (!same) return false;
  }
  return true;
}

/** The walks of a district moved back onto its drawn sidewalks where the road is wider than their own way (resortFronts.ts), a few a step.
 *  `drawn` is district-local, the walks are in world metres round (cx, cz). */
export function* onSidewalkSteps(walks: readonly CrowdWalk[], drawn: District, cx: number, cz: number): Generator<string, CrowdWalk[], void> {
  const asphalt = roadGrid(drawn, carriageway);
  yield 'walks: road';
  const sidewalk = roadGrid(drawn, (m) => m === 'sidewalk');
  yield 'walks: sidewalk';
  const out: CrowdWalk[] = [];
  for (let i = 0; i < walks.length; i += 24) {
    out.push(...ontoSidewalks(walks.slice(i, i + 24), (x, z) => asphalt(x - cx, z - cz), (x, z) => sidewalk(x - cx, z - cz)));
    yield 'walks: moved';
  }
  return out;
}

/** A strip is cut into slices this long, and how far inside a carriageway a point must be to count (an edge's own curb does not). */
const CUT = 0.6;
const INSIDE = 0.05;
/** An edge this near to a straight line is one, in metres; and how far from the very end of a quad (0 to 1) its end is asked for, so that the next quad's road is not. */
const SAME = 0.03;
const END = 0.002;
/** Where a strip begins or ends inside a slice, the slice is halved this often to find the place: to 7 cm, a walk's to 15 (finer, its shards in the junctions stay). By whole slices the noses of the medians were little stairs. */
const HALVES = 3;
const HALVES_WALK = 2;
/** No piece with a cut edge is longer than this many slices. */
const LONGEST = 24;
/** So many squares of a strip are tried in one step, or one quad's. */
const ASKED = 6000;
/** The two triangles of one step of a swept strip, from its first vertex. */
const QUAD = [0, 2, 1, 1, 2, 3];

/** The district as it is drawn: a street's raised walks, curbs and medians stop where they reach another carriageway, instead of lying across the
 *  Boulevard at every crossing. The generator sweeps each of them as a strip (two vertices a section), so it is cut into pieces
 *  along and across. Only the drawing: the palms, shrubs and curb posts are placed from the uncut parts. `nextDoor`: asphalt that other districts draw
 *  (district-local points): at a border the median of the one lay over the lanes of the other. */
export const clipAcross = (d: District, nextDoor?: OnRoad): District => allAtOnce(clipSteps(d, nextDoor));

/** The same, a part of the street a step. `noneNear`: whether it is certain that `nextDoor` says no all round
 *  a point, as far as `r` (at most `ROUND_M`). */
export function* clipSteps(d: District, nextDoor?: OnRoad, noneNear?: (x: number, z: number, r: number) => boolean): Generator<string, District, void> {
  const inside = (on: (x: number, z: number) => boolean) => (x: number, z: number) =>
    on(x + INSIDE, z + INSIDE) && on(x - INSIDE, z - INSIDE) && on(x + INSIDE, z - INSIDE) && on(x - INSIDE, z + INSIDE);
  const cars = gridOf(d, carriageway);
  const own = cars.at;
  yield 'road clip';
  const car: OnRoad = nextDoor ? (x, z) => own(x, z) || nextDoor(x, z) : own;
  const medianGrid = gridOf(d, (m) => m === 'median');
  const median = medianGrid.at;
  const onCar = inside(car);
  const onCarOrMedian = inside((x, z) => car(x, z) || median(x, z)); // a walk stops at a median too
  // each side of a divided road lays its half of the median, a little past the middle: where the two run close that would lie on the other side's curb
  const curbGrid = gridOf(d, (m) => m === 'curb');
  const curb = curbGrid.at;
  const onCarOrCurb = (x: number, z: number) => onCar(x, z) || curb(x, z);
  yield 'road clip';
  let quads = 0;
  let asked = 0; // (one quad of a long straight street is as much work as a hundred of a bend)
  const parts: District['parts'][number][] = [];
  for (const p of d.parts) {
    if (p.material !== 'sidewalk' && p.material !== 'curb' && p.material !== 'median') {
      parts.push(p);
      continue;
    }
    const gone = p.material === 'sidewalk' ? onCarOrMedian : p.material === 'median' ? onCarOrCurb : onCar;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    let cut = false;
    for (let q = 0; q < p.indices.length; q += 6) {
      if (++quads % 100 === 0) yield 'road clip';
      const tris = Array.from(p.indices.subarray(q, q + 6));
      const low = tris[0]; // the quad's first vertex: two of one section, two of the next
      // a part is many strips end to end (mesh.ts sweep), each quad laid out the same way; anything else in it is drawn as it is
      if (tris.length !== 6 || QUAD.some((o, k) => tris[k] !== low + o)) {
        for (const i of tris) {
          index.push(pos.length / 3);
          pos.push(...p.positions.subarray(i * 3, i * 3 + 3));
          uv.push(...p.uvs.subarray(i * 2, i * 2 + 2));
        }
        continue;
      }
      const at = (v: number, f: number, o: number, size: number, from: Float32Array) => from[(low + v) * size + o] * (1 - f) + from[(low + v + 2) * size + o] * f;
      const len = Math.hypot(at(0, 1, 0, 3, p.positions) - at(0, 0, 0, 3, p.positions), at(0, 1, 2, 3, p.positions) - at(0, 0, 2, 3, p.positions));
      const quad = [0, 1, 2, 3].flatMap((v) => [p.positions[(low + v) * 3], p.positions[(low + v) * 3 + 2]]) as unknown as Corners;
      if (clearOf(p.material === 'sidewalk' ? [cars, medianGrid] : [cars], quad, false) && (p.material !== 'median' || clearOf([curbGrid], quad, true)) && (!nextDoor || (!!noneNear && allRound(quad, noneNear)))) {
        // nothing crosses it: the quad as it is
        const base = pos.length / 3;
        for (let v = 0; v < 4; v++) {
          for (let o = 0; o < 3; o++) pos.push(p.positions[(low + v) * 3 + o]);
          for (let o = 0; o < 2; o++) uv.push(p.uvs[(low + v) * 2 + o]);
        }
        for (const i of tris) index.push(base + i - low);
        continue;
      }
      const slices = Math.max(1, Math.ceil(len / CUT));
      // and across: a wide median can reach over a whole other road while its own middle stays off it
      const width = Math.max(...[0, 1].map((f) => Math.hypot(at(1, f, 0, 3, p.positions) - at(0, f, 0, 3, p.positions), at(1, f, 2, 3, p.positions) - at(0, f, 2, 3, p.positions))));
      const cells = Math.max(1, Math.ceil(width / (p.material === 'median' ? CURB_TOP_M * 0.9 : CUT))); // (fine enough that no curb slips between two of a median's)
      if ((asked += slices * cells) > ASKED) {
        asked = 0;
        yield 'road clip';
      }
      /** A corner `g` of the way across (0 the section's first vertex, 1 its second) and `f` of the way along. */
      const mix = (g: number, f: number, o: number, size: number, from: Float32Array) => at(0, f, o, size, from) * (1 - g) + at(1, f, o, size, from) * g;
      const off = (g: number, f: number) => gone(mix(g, f, 0, 3, p.positions), mix(g, f, 2, 3, p.positions));
      /** Where, between a point across that stays and one that goes, the edge is (to a couple of centimetres). */
      const edge = (stays: number, goes: number, f: number) => {
        let [a, b] = [stays, goes];
        for (let n = 0; n < 5; n++) {
          const g = (a + b) / 2;
          if (off(g, f)) b = g;
          else a = g;
        }
        return a;
      };
      const rim = Math.min(0.2, 0.01 / Math.max(width, 0.01));
      /** What stays of the strip `f` of the way along it: from and to, across, one pair after another. */
      const kept = (f: number) => {
        const runs: number[] = [];
        let last = -1; // the cell before, when it stays
        for (let c = 0; c <= cells; c++) {
          const g = (c + 0.5) / cells;
          const stays = c < cells && !off(g, f);
          // (at the strip's own rims too: a lap of less than half a cell has no cell of its own)
          if (stays && last < 0) runs.push(c === 0 && !off(rim, f) ? 0 : edge(g, c === 0 ? rim : g - 1 / cells, f));
          if (!stays && last >= 0) runs.push(c === cells && !off(1 - rim, f) ? 1 : edge(last, c === cells ? 1 - rim : g, f));
          last = stays ? g : -1;
        }
        if (runs.length !== 2 || runs[0] !== 0 || runs[1] !== 1) cut = true;
        return runs;
      };
      const piece = (f0: number, r0: readonly number[], f1: number, r1: readonly number[]) => {
        for (let r = 0; r < r0.length; r += 2) {
          // the piece keeps the quad's own winding
          const base = pos.length / 3;
          for (const [across, f] of [[r0[r], f0], [r0[r + 1], f0], [r1[r], f1], [r1[r + 1], f1]]) {
            pos.push(mix(across, f, 0, 3, p.positions), mix(across, f, 1, 3, p.positions), mix(across, f, 2, 3, p.positions));
            uv.push(mix(across, f, 0, 2, p.uvs), mix(across, f, 1, 2, p.uvs));
          }
          for (const i of tris) index.push(base + i - low);
        }
      };
      /** The slice in which the strip divides, begins or ends: what its halves keep, and of the last of them what its middle does. */
      const turn = (f0: number, r0: readonly number[], f1: number, r1: readonly number[], halves: number): void => {
        if (r0.length === r1.length) return piece(f0, r0, f1, r1);
        const f = (f0 + f1) / 2;
        const mid = kept(f);
        if (!halves) return piece(f0, mid, f1, mid);
        turn(f0, r0, f, mid, halves - 1);
        turn(f, mid, f1, r1, halves - 1);
      };
      // slice after slice, from the edges at its one end to those at its other, so a slanting cut is a straight line and not a stair. Slices that go
      // on along the same lines are drawn as one piece, so an uncut quad stays one quad.
      const near = SAME / Math.max(width, SAME);
      let start = 0;
      const at0: number[][] = [];
      let whole = true;
      for (let k = 0; k <= slices; k++) {
        const m = kept(Math.min(1 - END, Math.max(END, k / slices)));
        at0.push(m);
        whole &&= m.length === 2 && m[0] === 0 && m[1] === 1;
      }
      if (whole) {
        piece(0, at0[0], 1, at0[0]);
        continue;
      }
      for (let k = 1; k <= slices; k++) {
        const [a, b] = [at0[start], at0[k]];
        if (a.length !== b.length) {
          if (k - 1 > start) piece(start / slices, a, (k - 1) / slices, at0[k - 1]);
          turn((k - 1) / slices, at0[k - 1], k / slices, b, p.material === 'sidewalk' ? HALVES_WALK : HALVES);
          start = k;
          continue;
        }
        const next = at0[k + 1];
        let on = next?.length === a.length && k - start < LONGEST;
        for (let n = start + 1; on && n <= k; n++) for (let r = 0; on && r < a.length; r++) on = Math.abs(at0[n][r] - (a[r] + ((next[r] - a[r]) * (n - start)) / (k + 1 - start))) < near;
        if (on) continue;
        piece(start / slices, a, k / slices, b);
        start = k;
      }
    }
    parts.push(cut ? { ...p, positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: Uint32Array.from(index) } : p);
  }
  yield 'road clip';
  const medians = yield* withoutScraps(d, parts, car, 'median', SCRAP_M, 1);
  // (a median beside it counts as well, if both lie on the ground or both are up on a bridge: the end of a walk that was left lay as a grey shard against the median's nose)
  const onGround = (p: District['parts'][number], i: number): boolean => [0, 1, 2].every((c) => p.positions[p.indices[i - (i % 3) + c] * 3 + 1] < KERB_TOP_M);
  const bricks = (ground: boolean): OnRoad => roadGrid({ ...d, parts: medians.filter((p) => p.material === 'median').map((p) => ({ ...p, indices: p.indices.filter((_, i) => onGround(p, i) === ground) })) }, () => true);
  const [brick, above] = [bricks(true), bricks(false)];
  yield 'road scraps';
  const walks = yield* withoutScraps(d, medians, (x, z, y) => car(x, z) || (y < KERB_TOP_M ? brick : above)(x, z), 'sidewalk', SCRAP_WALK_M, SCRAP_ROUND);
  const left: District = { ...d, parts: walks.map((p) => (p.id.endsWith('|filled') ? notUnder(p, brick) : p)).filter((p) => p.indices.length) };
  yield 'road scraps';
  const filled = left.parts.filter((p) => p.id.endsWith('|filled')); // (asphalt too, where a scrap went)
  const there = filled.length ? roadGrid({ ...left, parts: filled }, () => true) : null;
  return yield* medianEnds(left, there ? (x, z) => car(x, z) || there(x, z) : car, roadGrid(left, (m) => m === 'median' || m === 'curb' || m === 'sidewalk'));
}

/** A piece of median no longer than this, with asphalt all round it, is what two crossing streets left of one in the middle of their junction. */
const SCRAP_M = 14;
/** Of a sidewalk or of a median, no longer than this and with asphalt round so much of it: what two streets that meet at a slant leave of a walk between them
 *  (a real island is longer). */
const SCRAP_WALK_M = 5;
const SCRAP_ROUND = 0.8;
/** A short piece of median with less brick than this is a sliver in a narrow divider and not an island. */
const ISLAND_M2 = 1.2;
/** A median that is nowhere higher than this lies on the ground. */
const KERB_TOP_M = 0.6;
/** The asphalt that takes a scrap's place lies this far under the roads round it, so their paint shows. */
const UNDER_ROAD_M = 0.016;
/** The squares they are looked for in, metres: wider than a curb. */
const SCRAP_CELL = 0.8;
/** How far that asphalt reaches on under the roads, a little lower: cut along the scrap's own edge it left a slit of sand round itself in the middle of the junction (Las Vegas Boulevard at Bellagio Drive, 12-28). */
const SKIRT_M = 0.4;
const SKIRT_SUNK_M = 0.003;

/** The same triangles (three corners each), with a strip outside every edge that only one of them has and that `car`, a road, lies beyond. */
function withSkirt(tris: number[], car: OnRoad): number[] {
  const point = (i: number): string => `${Math.round(tris[i] * 100)},${Math.round(tris[i + 2] * 100)}`;
  const edges = new Map<string, [number, number, number] | null>();
  for (let n = 0; n + 8 < tris.length; n += 9) for (let e = 0; e < 3; e++) {
    const [a, b, c] = [n + e * 3, n + ((e + 1) % 3) * 3, n + ((e + 2) % 3) * 3];
    const [p, q] = [point(a), point(b)];
    if (p === q) continue;
    const key = p < q ? `${p}|${q}` : `${q}|${p}`;
    edges.set(key, edges.has(key) ? null : [a, b, c]);
  }
  const out = [...tris];
  for (const edge of edges.values()) {
    if (!edge) continue;
    const [a, b, c] = edge;
    const [dx, dz] = [tris[b] - tris[a], tris[b + 2] - tris[a + 2]];
    const len = Math.hypot(dx, dz);
    const side = Math.sign(dx * (tris[c + 2] - tris[a + 2]) - dz * (tris[c] - tris[a])) || 1;
    const s = SKIRT_M / len;
    // outward, and as far on past both its ends, so that the corners are shut too
    const [nx, nz] = [dz * side * s, -dx * side * s];
    if (!car((tris[a] + tris[b]) / 2 + nx * 1.25, (tris[a + 2] + tris[b + 2]) / 2 + nz * 1.25)) continue;
    const y = [tris[a + 1] - SKIRT_SUNK_M, tris[b + 1] - SKIRT_SUNK_M];
    const from = [tris[a] + nx - dx * s, y[0], tris[a + 2] + nz - dz * s];
    const to = [tris[b] + nx + dx * s, y[1], tris[b + 2] + nz + dz * s];
    const [A, B] = [[tris[a], y[0], tris[a + 2]], [tris[b], y[1], tris[b + 2]]];
    out.push(...B, ...A, ...from, ...B, ...from, ...to);
  }
  return out;
}

/** Without the scraps of `material` (and their curbs) no longer than `long` that lie in the middle of a junction, where the cars turn, with asphalt round
 *  at least `round` of them. One that a post stands on is an island and stays. */
function* withoutScraps(d: District, parts: District['parts'][number][], car: (x: number, z: number, y: number) => boolean, material: 'median' | 'sidewalk', long: number, round: number): Generator<string, District['parts'][number][], void> {
  // the squares its corners lie in, and three more all round (what is asked for goes two out)
  let [i0, i1, j0, j1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of parts) if (p.material === material) for (let n = 0; n < p.positions.length; n += 3) {
    const [x, z] = [p.positions[n] / SCRAP_CELL, p.positions[n + 2] / SCRAP_CELL];
    if (x < i0) i0 = x;
    if (x > i1) i1 = x;
    if (z < j0) j0 = z;
    if (z > j1) j1 = z;
  }
  if (i1 < i0) return parts;
  [i0, i1, j0, j1] = [Math.floor(i0) - 3, Math.floor(i1) + 3, Math.floor(j0) - 3, Math.floor(j1) + 3];
  const ROW = j1 - j0 + 1;
  const key = (x: number, z: number): number => (Math.floor(x / SCRAP_CELL) - i0) * ROW + Math.floor(z / SCRAP_CELL) - j0;
  const outside = (x: number, z: number): boolean => x < i0 * SCRAP_CELL || x > i1 * SCRAP_CELL || z < j0 * SCRAP_CELL || z > j1 * SCRAP_CELL;
  /** The squares with some of it in them (-1), and once it is known which piece each belongs to (1 and up). */
  const cells = new Int32Array((i1 - i0 + 1) * ROW);
  /** How high it lies there. */
  const heights = new Float32Array(cells.length);
  /** How many square metres of it, counted where a triangle's middle lies. */
  const areas = new Float32Array(cells.length);
  let worked = 0; // (a break every few milliseconds of it)
  for (const p of parts) {
    if (p.material !== material) continue;
    const v = p.positions;
    for (let n = 0; n + 2 < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const steps = (q: number, r: number): number => Math.max(1, Math.ceil(Math.hypot(v[q] - v[r], v[q + 2] - v[r + 2]) / SCRAP_CELL));
      const [along, across] = [Math.max(steps(b, a), steps(b, c)), steps(c, a)];
      areas[key((v[a] + v[b] + v[c]) / 3, (v[a + 2] + v[b + 2] + v[c + 2]) / 3)] += Math.abs((v[b] - v[a]) * (v[c + 2] - v[a + 2]) - (v[c] - v[a]) * (v[b + 2] - v[a + 2])) / 2;
      for (let i = 0; i <= along; i++) {
        const s = i / along;
        const wide = Math.ceil(across * (1 - s));
        for (let j = 0; j <= wide; j++) {
          const r = wide ? (j / wide) * (1 - s) : 0;
          const k = key(v[a] + (v[b] - v[a]) * s + (v[c] - v[a]) * r, v[a + 2] + (v[b + 2] - v[a + 2]) * s + (v[c + 2] - v[a + 2]) * r);
          cells[k] = -1;
          heights[k] = v[a + 1];
        }
      }
      if ((worked += along * across) > 4e4) {
        worked = 0;
        yield 'road scraps';
      }
    }
  }
  const scraps = new Set<number>();
  let name = 0;
  for (let first = 0; first < cells.length; first++) {
    if (cells[first] !== -1) continue;
    name++;
    const all = [first];
    cells[first] = name;
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let n = 0; n < all.length; n++) {
      if (++worked % 12000 === 0) yield 'road scraps';
      const i = Math.floor(all[n] / ROW);
      const j = all[n] - i * ROW;
      [x0, x1, z0, z1] = [Math.min(x0, i), Math.max(x1, i), Math.min(z0, j), Math.max(z1, j)];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const k = (i + a) * ROW + j + b;
        if (cells[k] !== -1) continue;
        cells[k] = name;
        all.push(k);
      }
    }
    const across = Math.hypot(x1 - x0, z1 - z0) * SCRAP_CELL;
    if (across > long) continue;
    // asphalt all round, two squares out (its curb is in the first)
    const rim = new Set<number>();
    let asphalt = 0;
    for (const k of all) {
      const i = Math.floor(k / ROW);
      const j = k - i * ROW;
      for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) {
        const q = (i + a) * ROW + j + b;
        if (cells[q] || rim.has(q)) continue;
        rim.add(q);
        if (car((i + i0 + a + 0.5) * SCRAP_CELL, (j + j0 + b + 0.5) * SCRAP_CELL, heights[k])) asphalt++;
      }
    }
    // (cut off at the border of the district it goes on next door, and is no scrap)
    const over = (edge: number, low: number, high: number): boolean => (low - 1) * SCRAP_CELL < edge && (high + 2) * SCRAP_CELL > edge;
    const goesOn = !!d.cut && [d.cut[0], d.cut[2]].some((edge) => over(edge - d.origin.x, x0 + i0, x1 + i0)) || !!d.cut && [d.cut[1], d.cut[3]].some((edge) => over(edge - d.origin.z, z0 + j0, z1 + j0));
    // (a divider too narrow for brick has slivers of it between its two curbs: they are no island, and without them the divider had gaps)
    const island = across <= SCRAP_WALK_M && all.reduce((sum, k) => sum + areas[k], 0) > ISLAND_M2;
    if (asphalt >= rim.size * (island && !goesOn ? Math.min(round, SCRAP_ROUND) : round)) scraps.add(name);
  }
  for (const e of d.entities) {
    if (e.kind !== 'pole' && e.kind !== 'signal') continue;
    const at = e.at as [number, number, number];
    if (outside(at[0] - d.origin.x, at[2] - d.origin.z)) continue;
    scraps.delete(cells[key(at[0] - d.origin.x, at[2] - d.origin.z)]);
  }
  if (!scraps.size) return parts;
  yield 'road scraps';
  const gone = new Set<number>();
  // (what lies next to a piece that stays is that one's curb)
  const stays = (k: number): boolean => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => cells[k + a * ROW + b] > 0 && !scraps.has(cells[k + a * ROW + b])));
  for (let k = 0; k < cells.length; k++) if (cells[k] > 0 && scraps.has(cells[k])) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((!a && !b) || !stays(k + a * ROW + b)) gone.add(k + a * ROW + b);
  return parts.flatMap((p) => {
    if (p.material !== material && p.material !== 'curb') return [p];
    const v = p.positions;
    const kept: number[] = [];
    const paved: number[] = []; // asphalt where it lay: there is only the bare ground under it
    for (let n = 0; n + 2 < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const [x, z] = [(v[a] + v[b] + v[c]) / 3, (v[a + 2] + v[b + 2] + v[c + 2]) / 3];
      // (of a curb only what lies by the scrap from end to end: one long triangle of it went on for 11 m past it, and the median there lost its edge)
      const stay = (q: number, r: number): boolean => outside(q, r) || !gone.has(key(q, r));
      if (stay(x, z) || (p.material === 'curb' && [a, b, c].some((q) => stay(v[q], v[q + 2])))) kept.push(p.indices[n], p.indices[n + 1], p.indices[n + 2]);
      // (the top of its curb too: left out, the ground showed as a light ring in the middle of the junction)
      else if (p.material === material || (Math.abs(v[a + 1] - v[b + 1]) < 0.03 && Math.abs(v[a + 1] - v[c + 1]) < 0.03)) for (const i of [a, b, c]) paved.push(v[i], v[i + 1] - CURB_H - UNDER_ROAD_M, v[i + 2]);
    }
    if (kept.length === p.indices.length) return [p];
    const rest = { ...p, indices: Uint32Array.from(kept) };
    if (!paved.length) return [rest];
    return [rest, asphaltFill(p, withSkirt(paved, (x, z) => car(x, z, paved[1])))];
  });
}

/** Asphalt where a scrap of `p` lay: `flat` has nine numbers for each triangle. */
function asphaltFill(p: District['parts'][number], flat: readonly number[]): District['parts'][number] {
  const count = flat.length / 3;
  return { ...p, id: p.id.endsWith('|filled') ? p.id : `${p.id}|filled`, material: 'corner', positions: new Float32Array(flat), uvs: Float32Array.from({ length: count * 2 }, (_, k) => flat[(k >> 1) * 3 + (k % 2) * 2]), indices: Uint32Array.from({ length: count }, (_, k) => k) };
}

/** The fill without what of it lies under a median that stays; a triangle that is half under it is halved until its pieces are not. */
function notUnder(p: District['parts'][number], covered: OnRoad): District['parts'][number] {
  /** What stays of a triangle: itself if all its pieces do. */
  const open = (t: number[]): number[][] => {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = t;
    const under = [covered((ax + bx + cx) / 3, (az + bz + cz) / 3), covered(ax, az), covered(bx, bz), covered(cx, cz)];
    if (under.every(Boolean)) return [];
    const long = [Math.hypot(ax - bx, az - bz), Math.hypot(bx - cx, bz - cz), Math.hypot(cx - ax, cz - az)];
    const most = Math.max(...long);
    if (most < 0.3 || !under.some(Boolean)) return [t];
    const [a, b, c] = long[0] === most ? [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] : long[1] === most ? [[bx, by, bz], [cx, cy, cz], [ax, ay, az]] : [[cx, cy, cz], [ax, ay, az], [bx, by, bz]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const halves = [[...a, ...m, ...c], [...m, ...b, ...c]];
    const kept = halves.map(open);
    return kept.every((k, i) => k.length === 1 && k[0] === halves[i]) ? [t] : kept.flat();
  };
  const out: number[] = [];
  for (let n = 0; n + 2 < p.indices.length; n += 3) for (const t of open([0, 1, 2].flatMap((c) => [...p.positions.subarray(p.indices[n + c] * 3, p.indices[n + c] * 3 + 3)]))) out.push(...t);
  return asphaltFill(p, out);
}

/** A point on a curb, just off the carriageway, with the road's direction there. */
export interface CurbSpot {
  x: number;
  y: number;
  z: number;
  ux: number;
  uz: number;
  /** Unit vector away from the road. */
  nx: number;
  nz: number;
  /** How far the paving reaches behind this point before another road (none where the generator's own raised sidewalk is). */
  w: number;
  /** A post or a rail stands here (not under a stair, where only the paving goes on). */
  post: boolean;
  /** Which curb run it belongs to and its place in it: rail panels join neighbours of one run. */
  run: string;
  k: number;
}

/** Curb points are taken this far apart; a bollard stands at every second one. */
export const CURB_STEP = 1.2;
/** From the carriageway's edge to the post's middle. */
export const OUT = 0.45;
/** Nothing stands where the curb point, or the curb this far before or after it, is on a road: that leaves the mouths of side streets and the corners open. */
const MOUTH = 2.5;
/** Widths of paving behind a curb, widest first: the Boulevard's walks are broad. */
const PAVE = [4.2, 2.8, 1.6];
const BOULEVARD = /las vegas boulevard/i;
const CROSS = /(tropicana|harmon|flamingo|spring mountain|sands|desert inn|d\.i\.|park) /i;

/** The curbs of the Boulevard and its big cross streets: the right-hand edge of a one-way carriageway, both edges of a two-way road. */
export function curbSpots(d: District, sets: Chunk[], keepOut: readonly Rect[]): CurbSpot[] {
  const ways = new Map(sets.flatMap((c) => c.ways).map((w) => [w.id, w]));
  const onRoad = roadGrid(d, (m) => m === 'median' || carriageway(m));
  let onWalk: ((x: number, z: number) => boolean) | null = null;
  const out: CurbSpot[] = [];
  for (const p of d.parts) {
    if (!p.material.startsWith('road/')) continue;
    const way = ways.get(Number.parseInt(p.id.split('/')[1], 10)) // a cut piece's id is like 964588220#3;
    const name = String((way?.tags as Record<string, string> | undefined)?.name ?? '');
    if (!way || !(BOULEVARD.test(name) || CROSS.test(name))) continue;
    const v = p.positions;
    const n = Math.floor(v.length / 6); // sections: the two edges
    const oneway = (way.tags as Record<string, string>).oneway === 'yes';
    for (const side of oneway ? [1] : [1, -1]) {
      let walked = 0;
      let k = 0;
      for (let i = 0; i + 1 < n; i++) {
        // this side's edge of the two sections: the vertex to the right (or left) of the way the road runs
        const tx0 = (v[(i + 1) * 6] + v[(i + 1) * 6 + 3] - v[i * 6] - v[i * 6 + 3]) / 2;
        const tz0 = (v[(i + 1) * 6 + 2] + v[(i + 1) * 6 + 5] - v[i * 6 + 2] - v[i * 6 + 5]) / 2;
        const len = Math.hypot(tx0, tz0);
        if (len < 1e-3) continue;
        const ux = tx0 / len;
        const uz = tz0 / len;
        const edge = (j: number) => {
          const first = ((v[j * 6] - v[j * 6 + 3]) * -uz + (v[j * 6 + 2] - v[j * 6 + 5]) * ux) * side > 0;
          const a = j * 6 + (first ? 0 : 3);
          const o = j * 6 + (first ? 3 : 0);
          const w = Math.hypot(v[a] - v[o], v[a + 2] - v[o + 2]) || 1;
          return { x: v[a], y: v[a + 1], z: v[a + 2], nx: (v[a] - v[o]) / w, nz: (v[a + 2] - v[o + 2]) / w };
        };
        const a = edge(i);
        const c = edge(i + 1);
        const run = Math.hypot(c.x - a.x, c.z - a.z);
        // and one at its very end, for the paving only: it stopped at the last whole step, and a strip of sand lay across the walk where the next road or the next tile goes on (by the Strat, 01-01)
        const stop = walked + run;
        while (run > 0 && (k * CURB_STEP <= stop || (i + 2 === n && (k - 1) * CURB_STEP < stop - 0.02))) {
          const last = k * CURB_STEP > stop;
          const f = last ? 1 : Math.max(0, (k * CURB_STEP - walked) / run);
          const x = a.x + (c.x - a.x) * f + (a.nx + (c.nx - a.nx) * f) * OUT;
          const z = a.z + (c.z - a.z) * f + (a.nz + (c.nz - a.nz) * f) * OUT;
          const clear = !onRoad(x, z) && !onRoad(x + ux * MOUTH, z + uz * MOUTH) && !onRoad(x - ux * MOUTH, z - uz * MOUTH);
          if (clear) {
            const nx = a.nx + (c.nx - a.nx) * f;
            const nz = a.nz + (c.nz - a.nz) * f;
            // a cross street has its raised sidewalk from the map: the posts stand on that, and no second one is laid over it
            const raised = !BOULEVARD.test(name) && (onWalk ??= roadGrid(d, (m) => m === 'sidewalk'))(x, z);
            const w = raised ? 0 : PAVE.find((q) => !onRoad(x + nx * (q - OUT), z + nz * (q - OUT)) && !onRoad(x + nx * (q / 2), z + nz * (q / 2))) ?? 0.6;
            const post = !last && !keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
            out.push({ x, y: a.y + (c.y - a.y) * f + (raised ? CURB_H : 0), z, ux, uz, nx, nz, w, post, run: `${p.id}|${side}`, k });
          }
          k++;
        }
        walked += run;
      }
    }
  }
  return out;
}
