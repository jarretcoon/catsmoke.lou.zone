// Where a ramp joins a freeway, the map runs it on, at a slant, to the freeway's own middle: its yellow line, its white one and its asphalt lay across the
// freeway's lanes for as much as 70 yards. The freeway lies a few millimetres higher, enough for somebody on the street but not for Lou in the air: from a
// hundred yards up the two took turns, line by line, and flickered. So a ramp's surface ends at the edge of the freeway's lanes. And where the light
// concrete of a bridge and the asphalt of the next road lie in one plane, only one of them is laid. A big street takes its lanes back in the same way from
// the ramps and turn lanes that join it (their edge lines ran on across its lanes, in 125 places) and from the scraps of their shoulders. Plain geometry
// (no three, no page). Only the drawing: walks and lanes keep the plan.
import type { District } from '../world/roadGen.ts';

type Part = District['parts'][number];
/** x, y, z, u, v */
type Corner = readonly [number, number, number, number, number];

const CELL = 24;
/** A freeway this far over a ramp, or under it, does not hide it, metres. */
const LEVEL_M = 0.3;
/** Concrete and asphalt with less than this between them are in one plane, metres (roadgen/section.ts lays one road a few millimetres over the next). */
const PLANE_M = 0.02;
/** A shoulder so far over or under the lanes of the road beside it ends where they begin, metres: nobody drives on grey concrete in his own lane. */
const EDGE_M = 0.12;
/** Less than this is not worth a triangle, square metres. */
const SCRAP_M2 = 0.004;
/** After so many triangles the game may draw a picture. */
const REST = 300;
/** Least x and z, most x and z. */
type Bounds = readonly [number, number, number, number];
/** What a surface is: 3 a freeway's lanes, 2 a street's, 1 a ramp's, 0.5 the shoulder of either; 0 no lanes. And whether it is a bridge's concrete. */
interface Kind {
  rank: number;
  concrete: boolean;
  /** A street with lanes painted on it: it takes them back from what joins it. */
  big?: boolean;
  /** Which one it is of the pieces of asphalt laid where a scrap of median went (stripClip.ts): the first of them at a place is enough. */
  fill?: number;
}
const kindOf = (material: string): Kind => {
  const prim = /^road\/P(\d+)\//.exec(material);
  const n = prim ? Number(prim[1]) : 0;
  return { rank: material === 'shoulder' ? 0.5 : !n ? 0 : n <= 2 ? 3 : n >= 4 && n <= 8 ? 1 : 2, concrete: material.endsWith('/concrete'), big: (n > 0 && n <= 3) || n === 9 || n === 10 || n === 12 };
};
/** How far apart in height the two may be for `over` to take the place of `under`, metres; 0 if it never does. */
const takes = (over: Kind, under: Kind): number => {
  if (over.fill || under.fill) return over.fill && under.fill && over.fill < under.fill ? 0.001 : 0;
  if (over.rank === 3 && under.rank === 1) return LEVEL_M;
  if (over.rank >= 1 && under.rank === 0.5) return EDGE_M;
  if (over.big && under.rank < 2) return PLANE_M;
  return over.concrete !== under.concrete && (over.rank > under.rank || (over.rank === under.rank && over.concrete)) ? PLANE_M : 0;
};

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

/** The roads of a district without what of the ramps lies on the lanes of a freeway or a big street, and with one surface where concrete and asphalt lay in one plane. */
export function* endAtFreeway(d: District): Generator<string, District, void> {
  /** The lanes that may take another's place, three corners each, what they are, and which of them come into each square. */
  const lanes: [Corner, Corner, Corner][] = [];
  const kinds: Kind[] = [];
  const bounds: Bounds[] = [];
  const near = new Map<number, number[]>();
  const corner = (p: Part, i: number): Corner => [p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2], p.uvs[i * 2], p.uvs[i * 2 + 1]];
  const roads = d.parts.map((p, i) => ({ p, kind: p.id.endsWith('|filled') ? { rank: 0, concrete: false, fill: i + 1 } : kindOf(p.material) })).filter((r) => r.kind.rank || r.kind.fill);
  const boundsOf = (p: Part, n: number): Bounds => {
    const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
    const v = p.positions;
    return [Math.min(v[a], v[b], v[c]), Math.min(v[a + 2], v[b + 2], v[c + 2]), Math.max(v[a], v[b], v[c]), Math.max(v[a + 2], v[b + 2], v[c + 2])];
  };
  const squares = (b: Bounds): number[] => {
    const out: number[] = [];
    const [j0, j1] = [Math.floor(b[1] / CELL), Math.floor(b[3] / CELL)];
    for (let i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (let j = j0; j <= j1; j++) out.push(i * 65536 + j);
    return out;
  };
  let asked = 0;
  // (a square with no concrete in it and nothing that joins a road needs no look)
  const [byConcrete, joins, edges] = [new Set<number>(), new Set<number>(), new Set<number>()];
  for (const { p, kind } of roads) {
    if (!kind.concrete && (!kind.rank || kind.rank > 1)) continue;
    for (let n = 0; n < p.indices.length; n += 3) {
      if (++asked > REST) {
        asked = 0;
        yield 'ramps';
      }
      for (const k of squares(boundsOf(p, n))) {
        if (kind.concrete) byConcrete.add(k);
        if (kind.rank < 2) joins.add(k);
        if (kind.rank === 0.5) edges.add(k);
      }
    }
  }
  for (const { p, kind } of roads) {
    if (!roads.some((r) => takes(kind, r.kind))) continue;
    for (let n = 0; n < p.indices.length; n += 3) {
      if (++asked > REST) {
        asked = 0;
        yield 'ramps';
      }
      const box = boundsOf(p, n);
      const at = squares(box);
      if (!kind.fill && !at.some((k) => byConcrete.has(k) || (kind.big && joins.has(k)) || (kind.rank >= 1 && edges.has(k)))) continue;
      const q = [corner(p, p.indices[n]), corner(p, p.indices[n + 1]), corner(p, p.indices[n + 2])] as [Corner, Corner, Corner];
      const area = areaOf(q);
      if (Math.abs(area) < SCRAP_M2) continue;
      const id = lanes.push(area > 0 ? q : [q[0], q[2], q[1]]) - 1;
      kinds.push(kind);
      bounds.push(box);
      for (const k of at) {
        const list = near.get(k);
        if (list) list.push(id);
        else near.set(k, [id]);
      }
    }
  }
  if (!lanes.length) return d;
  yield 'ramps';
  const cut = new Map<Part, Part>();
  for (const { p, kind } of roads) {
    if (kind.rank >= 2 && !byConcrete.size) continue;
    const [pos, uv, index]: [number[], number[], number[]] = [[], [], []];
    let changed = false;
    for (let n = 0; n < p.indices.length; n += 3) {
      if (++asked > REST) {
        asked = 0;
        yield 'ramps';
      }
      const box = boundsOf(p, n);
      const over: number[] = [];
      const at = squares(box);
      for (const k of at) for (const id of near.get(k) ?? []) {
        const o = bounds[id];
        if (o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1] && takes(kinds[id], kind) && (at.length < 2 || !over.includes(id))) over.push(id);
      }
      asked += over.length * 4;
      const tri = [corner(p, p.indices[n]), corner(p, p.indices[n + 1]), corner(p, p.indices[n + 2])];
      const up = areaOf(tri) > 0;
      let left: Corner[][] = [up ? tri : [tri[0], tri[2], tri[1]]];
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
          if (inside.length < 3 || areaOf(inside) < SCRAP_M2 || Math.abs(heightAt(lane, inside) - meanY(inside)) > takes(kinds[id], kind)) next.push(q);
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
