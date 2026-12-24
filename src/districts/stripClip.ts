// What the true-size Strip roads draw of the generator's curbs, sidewalks and medians: none of it over a carriageway. Plain geometry (no three, no
// page), so checks/unit can hold every traffic lane to it.
import type { Chunk, District } from '../world/roadGen.ts';
import type { Rect } from './s1Median.ts';
import { allAtOnce } from '../world/steps.ts';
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
/** The two triangles of one step of a swept strip, from its first vertex. */
const QUAD = [0, 2, 1, 1, 2, 3];

/** The district as it is drawn: a street's raised walks, curbs and medians stop where they reach another carriageway, instead of lying across the
 *  Boulevard at every crossing. The generator sweeps each of them as a strip (two vertices a section), so it is cut into pieces
 *  along and across. Only the drawing: the palms, shrubs and curb posts are placed from the uncut parts. */
export const clipAcross = (d: District): District => allAtOnce(clipSteps(d));

/** The same, a part of the street a step. */
export function* clipSteps(d: District): Generator<string, District, void> {
  const inside = (on: (x: number, z: number) => boolean) => (x: number, z: number) =>
    on(x + INSIDE, z + INSIDE) && on(x - INSIDE, z - INSIDE) && on(x + INSIDE, z - INSIDE) && on(x - INSIDE, z + INSIDE);
  const car = roadGrid(d, carriageway);
  const median = roadGrid(d, (m) => m === 'median');
  const onCar = inside(car);
  const onCarOrMedian = inside((x, z) => car(x, z) || median(x, z)); // a walk stops at a median too
  yield 'road clip';
  let quads = 0;
  const parts: District['parts'][number][] = [];
  for (const p of d.parts) {
    if (p.material !== 'sidewalk' && p.material !== 'curb' && p.material !== 'median') {
      parts.push(p);
      continue;
    }
    const gone = p.material === 'sidewalk' ? onCarOrMedian : onCar;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    let cut = false;
    for (let q = 0; q < p.indices.length; q += 6) {
      if (++quads % 400 === 0) yield 'road clip';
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
      const cells = Math.max(1, Math.ceil(width / CUT));
      /** A corner `g` of the way across (0 the section's first vertex, 1 its second) and `f` of the way along. */
      const mix = (g: number, f: number, o: number, size: number, from: Float32Array) => at(0, f, o, size, from) * (1 - g) + at(1, f, o, size, from) * g;
      /** The runs of cells this slice keeps, as [first, past the last] pairs. */
      const kept = (k: number) => {
        const fm = (k + 0.5) / slices;
        const runs: number[] = [];
        let from = 0;
        for (let c = 0; c <= cells; c++) {
          const g = (c + 0.5) / cells;
          if (c < cells && !gone(mix(g, fm, 0, 3, p.positions), mix(g, fm, 2, 3, p.positions))) continue;
          if (c < cells) cut = true;
          if (c > from) runs.push(from, c);
          from = c + 1;
        }
        return runs;
      };
      let first = 0;
      let runs = kept(0);
      for (let k = 1; k <= slices; k++) {
        const next = k < slices ? kept(k) : null;
        if (next && next.join() === runs.join()) continue; // slices alike are drawn as one piece, so an uncut quad stays one quad
        for (let r = 0; r < runs.length; r += 2) {
          // the piece keeps the quad's own winding
          const base = pos.length / 3;
          for (const [v, f] of [[0, first / slices], [1, first / slices], [0, k / slices], [1, k / slices]]) {
            const across = runs[r + v] / cells;
            pos.push(mix(across, f, 0, 3, p.positions), mix(across, f, 1, 3, p.positions), mix(across, f, 2, 3, p.positions));
            uv.push(mix(across, f, 0, 2, p.uvs), mix(across, f, 1, 2, p.uvs));
          }
          for (const i of tris) index.push(base + i - low);
        }
        if (next) [first, runs] = [k, next];
      }
    }
    parts.push(cut ? { ...p, positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: Uint32Array.from(index) } : p);
  }
  return { ...d, parts: parts.filter((p) => p.indices.length) };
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
  /** How far the paving reaches behind this point before another road. */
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
            const w = PAVE.find((q) => !onRoad(x + nx * (q - OUT), z + nz * (q - OUT)) && !onRoad(x + nx * (q / 2), z + nz * (q / 2))) ?? 0.6;
            const post = !keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
            out.push({ x, y: a.y + (c.y - a.y) * f, z, ux, uz, nx, nz, w, post, run: `${p.id}|${side}`, k });
          }
          k++;
        }
        walked += run;
      }
    }
  }
  return out;
}
