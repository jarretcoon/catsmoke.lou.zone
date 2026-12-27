// What the true-size Strip roads draw of the generator's curbs, sidewalks and medians: none of it over a carriageway. Plain geometry (no three, no
// page), so checks/unit can hold every traffic lane to it.
import type { Chunk, District } from '../world/roadGen.ts';
import type { Rect } from './s1Median.ts';
import { allAtOnce } from '../world/steps.ts';
import { CURB_H, CURB_TOP_M } from '../world/roadgen/consts.ts';
import { ontoSidewalks } from '../world/resortFronts.ts';
import type { CrowdWalk } from '../world/resortFronts.ts';

export const carriageway = (m: string) => m === 'shoulder' || m === 'deck' || m === 'corner' || m.startsWith('road/');

/** Whether a district-local point is on one of the surfaces `take` accepts: the generator's own triangles, filed in squares so that a few thousand
 *  questions a tile cost a few milliseconds. */
export function roadGrid(d: District, take: (material: string) => boolean): (x: number, z: number) => boolean {
  const CELL = 6;
  const cells = new Map<number, number[][]>();
  const key = (i: number, j: number) => i * 4096 + j;
  for (const p of d.parts) {
    if (!take(p.material)) continue;
    const v = p.positions;
    const ix = p.indices;
    for (let n = 0; n + 2 < ix.length; n += 3) {
      const [a, b, c] = [ix[n] * 3, ix[n + 1] * 3, ix[n + 2] * 3];
      const t = [v[a], v[a + 2], v[b], v[b + 2], v[c], v[c + 2]];
      for (let i = Math.floor(Math.min(t[0], t[2], t[4]) / CELL); i <= Math.floor(Math.max(t[0], t[2], t[4]) / CELL); i++)
        for (let j = Math.floor(Math.min(t[1], t[3], t[5]) / CELL); j <= Math.floor(Math.max(t[1], t[3], t[5]) / CELL); j++) {
          const list = cells.get(key(i, j));
          if (list) list.push(t);
          else cells.set(key(i, j), [t]);
        }
    }
  }
  return (x, z) => {
    const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return false;
    for (let n = 0; n < list.length; n++) {
      const t = list[n]; // [ax, az, bx, bz, cx, cz] (read by number: this is asked hundreds of thousands of times)
      const d1 = (x - t[2]) * (t[1] - t[3]) - (t[0] - t[2]) * (z - t[3]);
      const d2 = (x - t[4]) * (t[3] - t[5]) - (t[2] - t[4]) * (z - t[5]);
      const d3 = (x - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (z - t[1]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };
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
type OnRoad = (x: number, z: number) => boolean;

/** The same, a part of the street a step. */
export function* clipSteps(d: District, nextDoor?: OnRoad): Generator<string, District, void> {
  const inside = (on: (x: number, z: number) => boolean) => (x: number, z: number) =>
    on(x + INSIDE, z + INSIDE) && on(x - INSIDE, z - INSIDE) && on(x + INSIDE, z - INSIDE) && on(x - INSIDE, z + INSIDE);
  const own = roadGrid(d, carriageway);
  yield 'road clip';
  const car: OnRoad = nextDoor ? (x, z) => own(x, z) || nextDoor(x, z) : own;
  const median = roadGrid(d, (m) => m === 'median');
  const onCar = inside(car);
  const onCarOrMedian = inside((x, z) => car(x, z) || median(x, z)); // a walk stops at a median too
  // each side of a divided road lays its half of the median, a little past the middle: where the two run close that would lie on the other side's curb
  const curb = roadGrid(d, (m) => m === 'curb');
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
          // the strip divides, begins or ends in this slice: what its middle keeps
          if (k - 1 > start) piece(start / slices, a, (k - 1) / slices, at0[k - 1]);
          const mid = kept((k - 0.5) / slices);
          piece((k - 1) / slices, mid, k / slices, mid);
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
  return { ...d, parts: (yield* withoutScraps(d, medians, car, 'sidewalk', SCRAP_WALK_M, SCRAP_ROUND)).filter((p) => p.indices.length) };
}

/** A piece of median no longer than this, with asphalt all round it, is what two crossing streets left of one in the middle of their junction. */
const SCRAP_M = 14;
/** Of a sidewalk, no longer than this and with asphalt round so much of it: what two streets that meet at a slant leave of a walk between them (a real island is longer). */
const SCRAP_WALK_M = 5;
const SCRAP_ROUND = 0.8;
/** The asphalt that takes a scrap's place lies this far under the roads round it, so their paint shows. */
const UNDER_ROAD_M = 0.016;
/** The squares they are looked for in, metres: wider than a curb. */
const SCRAP_CELL = 0.8;

/** Without the scraps of `material` (and their curbs) no longer than `long` that lie in the middle of a junction, where the cars turn, with asphalt round
 *  at least `round` of them. One that a post stands on is an island and stays. */
function* withoutScraps(d: District, parts: District['parts'][number][], car: OnRoad, material: 'median' | 'sidewalk', long: number, round: number): Generator<string, District['parts'][number][], void> {
  const ROW = 4e4;
  const key = (x: number, z: number): number => Math.floor(x / SCRAP_CELL + 1e4) * ROW + Math.floor(z / SCRAP_CELL + 1e4);
  /** The squares with some of it in them, and which piece each belongs to. */
  const cells = new Map<number, number>();
  let worked = 0; // (a break every few milliseconds of it)
  for (const p of parts) {
    if (p.material !== material) continue;
    const v = p.positions;
    for (let n = 0; n + 2 < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const steps = (q: number, r: number): number => Math.max(1, Math.ceil(Math.hypot(v[q] - v[r], v[q + 2] - v[r + 2]) / SCRAP_CELL));
      const [along, across] = [Math.max(steps(b, a), steps(b, c)), steps(c, a)];
      for (let i = 0; i <= along; i++) {
        const s = i / along;
        const wide = Math.ceil(across * (1 - s));
        for (let j = 0; j <= wide; j++) {
          const r = wide ? (j / wide) * (1 - s) : 0;
          cells.set(key(v[a] + (v[b] - v[a]) * s + (v[c] - v[a]) * r, v[a + 2] + (v[b + 2] - v[a + 2]) * s + (v[c + 2] - v[a + 2]) * r), 0);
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
  for (const [first, had] of cells) {
    if (had) continue;
    name++;
    const all = [first];
    cells.set(first, name);
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let n = 0; n < all.length; n++) {
      if (++worked % 12000 === 0) yield 'road scraps';
      const i = Math.floor(all[n] / ROW);
      const j = all[n] - i * ROW;
      [x0, x1, z0, z1] = [Math.min(x0, i), Math.max(x1, i), Math.min(z0, j), Math.max(z1, j)];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const k = (i + a) * ROW + j + b;
        if (cells.get(k) !== 0) continue;
        cells.set(k, name);
        all.push(k);
      }
    }
    if (Math.hypot(x1 - x0, z1 - z0) * SCRAP_CELL > long) continue;
    // asphalt all round, two squares out (its curb is in the first)
    const rim = new Set<number>();
    let asphalt = 0;
    for (const k of all) {
      const i = Math.floor(k / ROW);
      const j = k - i * ROW;
      for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) {
        const q = (i + a) * ROW + j + b;
        if (cells.has(q) || rim.has(q)) continue;
        rim.add(q);
        if (car((i + a + 0.5 - 1e4) * SCRAP_CELL, (j + b + 0.5 - 1e4) * SCRAP_CELL)) asphalt++;
      }
    }
    if (asphalt >= rim.size * round) scraps.add(name);
  }
  for (const e of d.entities) {
    if (e.kind !== 'pole' && e.kind !== 'signal') continue;
    const at = e.at as [number, number, number];
    const c = cells.get(key(at[0] - d.origin.x, at[2] - d.origin.z));
    if (c) scraps.delete(c);
  }
  if (!scraps.size) return parts;
  yield 'road scraps';
  const gone = new Set<number>();
  for (const [k, c] of cells) if (scraps.has(c)) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) gone.add(k + a * ROW + b);
  return parts.flatMap((p) => {
    if (p.material !== material && p.material !== 'curb') return [p];
    const v = p.positions;
    const kept: number[] = [];
    const paved: number[] = []; // asphalt where it lay: there is only the bare ground under it
    for (let n = 0; n + 2 < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      if (!gone.has(key((v[a] + v[b] + v[c]) / 3, (v[a + 2] + v[b + 2] + v[c + 2]) / 3))) kept.push(p.indices[n], p.indices[n + 1], p.indices[n + 2]);
      else if (p.material === material) for (const i of [a, b, c]) paved.push(v[i], v[i + 1] - CURB_H - UNDER_ROAD_M, v[i + 2]);
    }
    if (kept.length === p.indices.length) return [p];
    const rest = { ...p, indices: Uint32Array.from(kept) };
    if (!paved.length) return [rest];
    const count = paved.length / 3;
    return [rest, { ...p, id: `${p.id}|filled`, material: 'corner', positions: new Float32Array(paved), uvs: Float32Array.from({ length: count * 2 }, (_, k) => paved[(k >> 1) * 3 + (k % 2) * 2]), indices: Uint32Array.from({ length: count }, (_, k) => k) }];
  });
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
        while (k * CURB_STEP <= walked + run && run > 0) {
          const f = Math.max(0, (k * CURB_STEP - walked) / run);
          const x = a.x + (c.x - a.x) * f + (a.nx + (c.nx - a.nx) * f) * OUT;
          const z = a.z + (c.z - a.z) * f + (a.nz + (c.nz - a.nz) * f) * OUT;
          const clear = !onRoad(x, z) && !onRoad(x + ux * MOUTH, z + uz * MOUTH) && !onRoad(x - ux * MOUTH, z - uz * MOUTH);
          if (clear) {
            const nx = a.nx + (c.nx - a.nx) * f;
            const nz = a.nz + (c.nz - a.nz) * f;
            // a cross street has its raised sidewalk from the map: the posts stand on that, and no second one is laid over it
            const raised = !BOULEVARD.test(name) && (onWalk ??= roadGrid(d, (m) => m === 'sidewalk'))(x, z);
            const w = raised ? 0 : PAVE.find((q) => !onRoad(x + nx * (q - OUT), z + nz * (q - OUT)) && !onRoad(x + nx * (q / 2), z + nz * (q / 2))) ?? 0.6;
            const post = !keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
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
