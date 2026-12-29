// Where a ramp joins a freeway, the map runs it on, at a slant, to the freeway's own middle: its yellow line, its white one and its asphalt lay across the
// freeway's lanes for as much as 70 yards. The freeway lies a few millimetres higher, enough for somebody on the street but not for Lou in the air: from a
// hundred yards up the two took turns, line by line, and flickered. So a ramp's surface ends at the edge of the freeway's lanes. Plain geometry (no three,
// no page). Only the drawing: walks and lanes keep the plan.
import type { District } from '../world/roadGen.ts';

type Part = District['parts'][number];
/** x, y, z, u, v */
type Corner = readonly [number, number, number, number, number];

const CELL = 24;
/** A freeway this far over a ramp, or under it, does not hide it, metres. */
const LEVEL_M = 0.3;
/** Less than this is not worth a triangle, square metres. */
const SCRAP_M2 = 0.004;
const FREEWAY = /^road\/P[12]\//;
const RAMP = /^road\/P[4-8]\//;

const areaOf = (q: readonly Corner[]): number => {
  let sum = 0;
  for (let i = 0; i < q.length; i++) {
    const [a, b] = [q[i], q[(i + 1) % q.length]];
    sum += a[0] * b[2] - b[0] * a[2];
  }
  return sum / 2;
};

/** The two parts of a convex polygon on the left and on the right of the line from a to b. */
function split(q: readonly Corner[], a: Corner, b: Corner): [Corner[], Corner[]] {
  const [left, right]: [Corner[], Corner[]] = [[], []];
  const side = q.map((c) => (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]));
  for (let i = 0; i < q.length; i++) {
    const j = (i + 1) % q.length;
    if (side[i] >= 0) left.push(q[i]);
    if (side[i] <= 0) right.push(q[i]);
    if (side[i] * side[j] >= 0) continue;
    const f = side[i] / (side[i] - side[j]);
    const cut = q[i].map((v, k) => v + (q[j][k] - v) * f) as unknown as Corner;
    left.push(cut);
    right.push(cut);
  }
  return [left, right];
}

/** The ramps of a district without what of them lies on a freeway's lanes. */
export function* endAtFreeway(d: District): Generator<string, District, void> {
  /** The lanes of the freeways, three corners each, and which of them come into each square. */
  const lanes: [Corner, Corner, Corner][] = [];
  const near = new Map<number, number[]>();
  const corner = (p: Part, i: number): Corner => [p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2], p.uvs[i * 2], p.uvs[i * 2 + 1]];
  const ramps = d.parts.filter((p) => RAMP.test(p.material));
  if (!ramps.length) return d;
  const squares = function* (q: readonly Corner[]): Generator<number, void, void> {
    const [xs, zs] = [q.map((c) => c[0]), q.map((c) => c[2])];
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++)
      for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) yield i * 65536 + j;
  };
  for (const p of d.parts) {
    if (!FREEWAY.test(p.material)) continue;
    for (let n = 0; n < p.indices.length; n += 3) {
      const q = [corner(p, p.indices[n]), corner(p, p.indices[n + 1]), corner(p, p.indices[n + 2])] as [Corner, Corner, Corner];
      const area = areaOf(q);
      if (Math.abs(area) < SCRAP_M2) continue;
      const id = lanes.push(area > 0 ? q : [q[0], q[2], q[1]]) - 1;
      for (const k of squares(q)) (near.get(k) ?? near.set(k, []).get(k)!).push(id);
    }
  }
  if (!lanes.length) return d;
  yield 'ramps';
  const cut = new Map<Part, Part>();
  let asked = 0;
  for (const p of ramps) {
    const [pos, uv, index]: [number[], number[], number[]] = [[], [], []];
    let changed = false;
    for (let n = 0; n < p.indices.length; n += 3) {
      if (++asked % 400 === 0) yield 'ramps';
      const tri = [corner(p, p.indices[n]), corner(p, p.indices[n + 1]), corner(p, p.indices[n + 2])];
      const up = areaOf(tri) > 0;
      let left: Corner[][] = [up ? tri : [tri[0], tri[2], tri[1]]];
      const over = new Set<number>();
      for (const k of squares(tri)) for (const id of near.get(k) ?? []) over.add(id);
      for (const id of over) {
        const lane = lanes[id];
        const next: Corner[][] = [];
        for (const q of left) {
          const outside: Corner[][] = [];
          let inside: Corner[] = q;
          for (let e = 0; e < 3 && inside.length > 2; e++) {
            const [a, b] = split(inside, lane[e], lane[(e + 1) % 3]);
            if (b.length > 2 && areaOf(b) > SCRAP_M2) outside.push(b);
            inside = a;
          }
          if (inside.length < 3 || areaOf(inside) < SCRAP_M2 || Math.abs(heightAt(lane, inside) - meanY(inside)) > LEVEL_M) next.push(q);
          else {
            next.push(...outside);
            changed = true;
          }
        }
        left = next;
        if (!left.length) break;
      }
      for (const q of left) {
        const base = pos.length / 3;
        for (const c of q) {
          pos.push(c[0], c[1], c[2]);
          uv.push(c[3], c[4]);
        }
        for (let i = 1; i + 1 < q.length; i++) index.push(base, base + (up ? i : i + 1), base + (up ? i + 1 : i));
      }
    }
    if (changed) cut.set(p, { ...p, positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: Uint32Array.from(index) });
  }
  return { ...d, parts: d.parts.map((p) => cut.get(p) ?? p).filter((p) => p.indices.length > 0) };
}

const meanY = (q: readonly Corner[]): number => q.reduce((s, c) => s + c[1], 0) / q.length;

/** How high the lane is under the middle of a piece that lies on it. */
function heightAt(lane: readonly Corner[], q: readonly Corner[]): number {
  const [x, z] = [q.reduce((s, c) => s + c[0], 0) / q.length, q.reduce((s, c) => s + c[2], 0) / q.length];
  const [a, b, c] = lane;
  const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
  const f = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
  const g = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
  return a[1] * f + b[1] * g + c[1] * (1 - f - g);
}
