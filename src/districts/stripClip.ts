// What the true-size Strip roads draw of the generator's curbs, sidewalks and medians: none of it over a carriageway. Plain geometry (no three, no
// page), so checks/unit can hold every traffic lane to it.
import type { District } from '../world/roadGen.ts';

export const carriageway = (m: string) => m === 'shoulder' || m === 'deck' || m.startsWith('road/');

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
      const t = [0, 1, 2].flatMap((c) => [v[ix[n + c] * 3], v[ix[n + c] * 3 + 2]]);
      for (let i = Math.floor(Math.min(t[0], t[2], t[4]) / CELL); i <= Math.floor(Math.max(t[0], t[2], t[4]) / CELL); i++)
        for (let j = Math.floor(Math.min(t[1], t[3], t[5]) / CELL); j <= Math.floor(Math.max(t[1], t[3], t[5]) / CELL); j++) {
          const list = cells.get(key(i, j));
          if (list) list.push(t);
          else cells.set(key(i, j), [t]);
        }
    }
  }
  return (x, z) =>
    !!cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some(([ax, az, bx, bz, cx, cz]) => {
      const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
      const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
      const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    });
}

/** A strip is cut into slices this long, and how far inside a carriageway a point must be to count (an edge's own curb does not). */
const CUT = 0.6;
const INSIDE = 0.05;
/** The two triangles of one step of a swept strip, from its first vertex. */
const QUAD = [0, 2, 1, 1, 2, 3];

/** The district as it is drawn: a street's raised walks, curbs and medians stop where they reach another carriageway, instead of lying across the
 *  Boulevard at every crossing. The generator sweeps each of them as a strip (two vertices a section), so it is cut into pieces
 *  along and across. Only the drawing: the palms, shrubs and curb posts are placed from the uncut parts. */
export function clipAcross(d: District): District {
  const inside = (on: (x: number, z: number) => boolean) => (x: number, z: number) =>
    on(x + INSIDE, z + INSIDE) && on(x - INSIDE, z - INSIDE) && on(x + INSIDE, z - INSIDE) && on(x - INSIDE, z + INSIDE);
  const onCar = inside(roadGrid(d, carriageway));
  const onCarOrMedian = inside(roadGrid(d, (m) => m === 'median' || carriageway(m))); // a walk stops at a median too
  const parts = d.parts.map((p) => {
    if (p.material !== 'sidewalk' && p.material !== 'curb' && p.material !== 'median') return p;
    const gone = p.material === 'sidewalk' ? onCarOrMedian : onCar;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    let cut = false;
    for (let q = 0; q < p.indices.length; q += 6) {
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
    return cut ? { ...p, positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: Uint32Array.from(index) } : p;
  });
  return { ...d, parts: parts.filter((p) => p.indices.length) };
}
