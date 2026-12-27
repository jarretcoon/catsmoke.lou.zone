// The paint on the true-size Strip's roads that walkers may cross on: the map's marked crossings with their stop lines, and the side roads'
// mouths. Plain geometry (no three, no page), so checks/unit can hold every walker to it.
import type { Chunk, District } from '../world/roadGen.ts';
import { carriageway, roadGrid } from './stripClip.ts';

export interface Stripe {
  x: number;
  z: number;
  /** The way the walker goes; the bar lies across it. */
  yaw: number;
  w: number;
  /** How long along `yaw`: a crosswalk's bar unless given. */
  len?: number;
}

/** A crossing the map marks, on the tile's own ground (metres from its origin): `n` points to the right of the road's direction `u`. */
interface Marked {
  id: number;
  x: number;
  z: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  /** Metres of road to either side. */
  left: number;
  right: number;
  way: Chunk['ways'][number];
}

/** The roads of some chunks with the box each lies in: asked for the ones at a point, a tile's worth of roads is mostly somewhere else. */
function boxed(ways: readonly Chunk['ways'][number][]): (x: number, z: number, reach: number) => Chunk['ways'][number][] {
  const box = new Float64Array(ways.length * 4);
  ways.forEach((w, i) => {
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of w.pts) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    box.set([x0, z0, x1, z1], i * 4);
  });
  return (x, z, reach) => {
    const out: Chunk['ways'][number][] = [];
    for (let i = 0, b = 0; i < ways.length; i++, b += 4) if (x >= box[b] - reach && x <= box[b + 2] + reach && z >= box[b + 1] - reach && z <= box[b + 3] + reach) out.push(ways[i]);
    return out;
  };
}

const isSignal = (n: Chunk['nodes'][number]): boolean => n.tags?.highway === 'traffic_signals' || n.tags?.crossing === 'traffic_signals';

/** The crossings the map marks (signalled, marked, zebra or uncontrolled ones) inside the tile `box`, [x0, z0, x1, z1]. */
function markedCrossings(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number, nextDoor?: (x: number, z: number) => boolean): Marked[] {
  const own = roadGrid(d, carriageway);
  const onCar = (x: number, z: number): boolean => own(x, z) || !!nextDoor?.(x, z);
  const at = boxed(chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road'));
  const marked = /traffic_signals|marked$|zebra|uncontrolled/;
  const out: Marked[] = [];
  for (const n of chunks.flatMap((c) => c.nodes)) {
    if (n.tags?.highway !== 'crossing' || !marked.test(n.tags.crossing ?? '') || /unmarked/.test(n.tags.crossing ?? '')) continue;
    if (n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    // the road through the node, and which way it runs there (traffic goes with the points on a one-way)
    let way: Chunk['ways'][number] | undefined;
    let ux = 0;
    let uz = 0;
    for (const w of at(n.x, n.z, 0.5)) {
      const i = w.pts.findIndex(([x, z]) => Math.abs(x - n.x) < 0.3 && Math.abs(z - n.z) < 0.3);
      if (i < 0) continue;
      const a = w.pts[Math.max(0, i - 1)];
      const b = w.pts[Math.min(w.pts.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      [ux, uz, way] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len, w];
      break;
    }
    if (!way) continue;
    const x = n.x - ox;
    const z = n.z - oz;
    // the normal to the driver's right
    const nx = -uz;
    const nz = ux;
    const reach = (side: number): number => {
      let s = 0;
      while (s < 16 && onCar(x + nx * side * (s + 0.5), z + nz * side * (s + 0.5))) s += 0.5;
      return s;
    };
    const right = reach(1);
    const left = reach(-1);
    if (right + left >= 4) out.push({ id: n.id, x, z, ux, uz, nx, nz, left, right, way });
  }
  return out;
}

/** Two crossings this parallel and this near along the road are one row of bars: each half of a divided road has its own node, a step apart. */
const SAME_WAY = 0.8;
const ONE_ROW_M = 3.2;

/** Whether the paint of crossing `a` at a point is another crossing's to do: the nearer half's in one row, the wider road's where two rows run into each other. */
function othersPaint(a: Marked, all: readonly Marked[], x: number, z: number): boolean {
  const mine = Math.abs((x - a.x) * a.nx + (z - a.z) * a.nz);
  return all.some((b) => {
    if (b === a) return false;
    const [dx, dz] = [x - b.x, z - b.z];
    const across = dx * b.nx + dz * b.nz;
    const along = Math.abs(dx * b.ux + dz * b.uz);
    if (across < -b.left - 0.3 || across > b.right + 0.3) return false;
    if (Math.abs(a.ux * b.ux + a.uz * b.uz) > SAME_WAY) {
      const step = Math.abs((b.x - a.x) * a.ux + (b.z - a.z) * a.uz);
      return step < ONE_ROW_M && (Math.abs(across) < mine - 0.01 || (Math.abs(Math.abs(across) - mine) <= 0.01 && b.id < a.id));
    }
    const [wa, wb] = [a.left + a.right, b.left + b.right];
    return along < 1.9 && (wb > wa || (wb === wa && b.id < a.id));
  });
}

/** How far past a tile's edge its crossings are looked for: the one next door paints there, and this one leaves it to it. */
const PAST_M = 40;

/** From the middle of a crosswalk's bars back to the stop line before it, and how far before a light that crosswalk may lie (streaming/laneGraph.ts stops the cars by the same two). */
const LINE_M = 2.4;
const LIGHT_M = 45;

/**
 * The stop lines at the lights with no crosswalk before them: the big junctions of the Strip, where everybody walks over on a footbridge, and lights that
 * stand on the near side of their crosswalk. The line is where the cars stop, at the light itself, over the road's own lanes.
 */
function lightLines(d: District, chunks: readonly Chunk[], all: readonly Marked[], box: readonly [number, number, number, number], ox: number, oz: number, nextDoor?: (x: number, z: number) => boolean): Stripe[] {
  const own = roadGrid(d, carriageway);
  const onCar = (x: number, z: number): boolean => own(x, z) || !!nextDoor?.(x, z);
  const ways = [...new Map(chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road').map((w) => [w.id, w])).values()];
  const about = boxed(ways);
  const at = (x: number, z: number): number => Math.round(x * 5) * 4194304 + Math.round(z * 5); // (one number to a point: the map is far smaller than what would make two points share one)
  // how many ways out there are from each point: more than two is a junction
  const arms = new Map<number, number>();
  for (const w of ways)
    for (let i = 0; i < w.pts.length; i++) {
      const k = at(w.pts[i][0], w.pts[i][1]);
      arms.set(k, (arms.get(k) ?? 0) + (i > 0 ? 1 : 0) + (i < w.pts.length - 1 ? 1 : 0));
    }
  const out: Stripe[] = [];
  const seen = new Set<number>();
  for (const n of chunks.flatMap((c) => c.nodes)) {
    if (n.tags?.highway !== 'traffic_signals' || seen.has(n.id) || n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    seen.add(n.id);
    const on = about(n.x, n.z, 0.5).filter((w) => w.pts.some(([x, z]) => Math.hypot(x - n.x, z - n.z) < 0.3));
    if (!on.length || (arms.get(at(n.x, n.z)) ?? 0) !== 2) continue; // (a light in the middle of its junction hangs over all of it)
    const way = on[0];
    const i = way.pts.findIndex(([x, z]) => Math.hypot(x - n.x, z - n.z) < 0.3);
    const a = way.pts[Math.max(0, i - 1)];
    const b = way.pts[Math.min(way.pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let [ux, uz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const oneway = way.tags?.oneway === 'yes' || way.tags?.junction === 'roundabout';
    if (!oneway) {
      // on a two-way road it is for the traffic toward the nearer junction
      const far = (step: number): number => {
        let m = 0;
        for (let j = i + step; way.pts[j]; j += step) {
          m += Math.hypot(way.pts[j][0] - way.pts[j - step][0], way.pts[j][1] - way.pts[j - step][1]);
          if ((arms.get(at(way.pts[j][0], way.pts[j][1])) ?? 0) > 2) return m;
        }
        return 1e6 + m;
      };
      if (far(-1) < far(1)) [ux, uz] = [-ux, -uz];
    }
    const [nx, nz] = [-uz, ux];
    const [x, z] = [n.x - ox, n.z - oz];
    // a crosswalk before the light has its own line; one right behind it has the line moved back clear of its bars
    const over = all.filter((m) => Math.abs(m.ux * ux + m.uz * uz) > SAME_WAY && Math.abs((m.x - x) * nx + (m.z - z) * nz) < 3).map((m) => (m.x - x) * ux + (m.z - z) * uz);
    if (over.some((f) => f < -2 && f > -LIGHT_M)) continue;
    const back = Math.max(0, ...over.filter((f) => f >= -2 && f < LINE_M).map((f) => LINE_M - f));
    const [lx, lz] = [x - ux * back, z - uz * back];
    // the lanes of this road alone: not past the middle between it and the next one along it, nor over another crossing's bars
    const next: [number, number, number, number][] = [];
    for (const w of about(n.x, n.z, 33)) {
      if (on.includes(w)) continue;
      for (let j = 1; j < w.pts.length; j++) {
        const [ax, az] = w.pts[j - 1];
        const [bx, bz] = w.pts[j];
        if (Math.min(ax, bx) - 32 < n.x && Math.max(ax, bx) + 32 > n.x && Math.min(az, bz) - 32 < n.z && Math.max(az, bz) + 32 > n.z) next.push([ax, az, bx, bz]);
      }
    }
    const mine = (s: number): boolean => {
      const [px, pz] = [lx + nx * s, lz + nz * s];
      if (!onCar(px, pz) || !onCar(px - ux, pz - uz)) return false;
      if (all.some((m) => Math.abs((px - m.x) * m.ux + (pz - m.z) * m.uz) < 1.9 && (px - m.x) * m.nx + (pz - m.z) * m.nz > -m.left - 0.3 && (px - m.x) * m.nx + (pz - m.z) * m.nz < m.right + 0.3)) return false;
      return !next.some(([ax, az, bx, bz]) => {
        const [dx, dz] = [bx - ax, bz - az];
        const t = Math.max(0, Math.min(1, ((px + ox - ax) * dx + (pz + oz - az) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(px + ox - ax - dx * t, pz + oz - az - dz * t) < Math.abs(s) - 0.3;
      });
    };
    let from = 0;
    let to = 0;
    if (!mine(0)) continue;
    while (to < 16 && mine(to + 0.4)) to += 0.4;
    if (oneway) while (from > -16 && mine(from - 0.4)) from -= 0.4;
    if (to - from < 2) continue;
    const mid = (from + to) / 2;
    out.push({ x: lx + nx * mid, z: lz + nz * mid, yaw: Math.atan2(ux, uz), w: to - from, len: 0.45 });
  }
  return out;
}

/**
 * Paint at the crossings the map marks: bars across the carriageway the crossing's node is on, and, where a traffic signal lies ahead of the traffic, a
 * stop line 2.4 m before them. The lights without a crosswalk have their stop lines too.
 */
export function junctionPaint(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number, nextDoor?: (x: number, z: number) => boolean): Stripe[] {
  const signals = chunks.flatMap((c) => c.nodes).filter(isSignal);
  const out: Stripe[] = [];
  const all = markedCrossings(d, chunks, [box[0] - PAST_M, box[1] - PAST_M, box[2] + PAST_M, box[3] + PAST_M], ox, oz, nextDoor);
  for (const mark of all) {
    const { x, z, ux, uz, nx, nz, left, right, way } = mark;
    const n = { x: x + ox, z: z + oz };
    if (n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    for (let s = -left + 0.5; s <= right - 0.3; s += 1.2) if (!othersPaint(mark, all, x + nx * s, z + nz * s)) out.push({ x: x + nx * s, z: z + nz * s, yaw: Math.atan2(nx, nz), w: 3 });
    // stop lines: for the traffic with the way (and, on a two-way road, the traffic against it, on its own half)
    const oneway = way.tags?.oneway === 'yes' || way.tags?.junction === 'roundabout';
    for (const dir of oneway ? [1] : [1, -1]) {
      const ahead = signals.some((q) => {
        const f = ((q.x - n.x) * ux + (q.z - n.z) * uz) * dir;
        return f > 2 && f < LIGHT_M && Math.abs((q.x - n.x) * nx + (q.z - n.z) * nz) < 20;
      });
      if (!ahead) continue;
      const [lo, hi] = oneway ? [-left, right] : dir > 0 ? [0.1, right] : [-left, -0.1];
      // the longest part of it that no other crossing's paint takes
      let [from, to] = [0, 0];
      for (let s = lo, since = lo; s <= hi + 0.01; s += 0.4) {
        // (asked at the bars for the crossing's own row, and where the line itself is for one it would run through)
        if (othersPaint(mark, all, x + nx * s, z + nz * s) || othersPaint(mark, all, x + nx * s - ux * dir * LINE_M, z + nz * s - uz * dir * LINE_M)) since = s + 0.4;
        else if (s - since > to - from) [from, to] = [since, s];
      }
      if (to - from < 1.5) continue;
      if (hi - to < 0.5) to = hi;
      const mid = (from + to) / 2;
      out.push({ x: x + nx * mid - ux * dir * LINE_M, z: z + nz * mid - uz * dir * LINE_M, yaw: Math.atan2(ux, uz), w: to - from - 0.3, len: 0.45 });
    }
  }
  const lines = out.filter((s) => s.len);
  // (a crosswalk of the next road over can have drawn it already)
  for (const s of lightLines(d, chunks, all, box, ox, oz, nextDoor)) if (!lines.some((l) => Math.abs((l.x - s.x) * Math.sin(s.yaw) + (l.z - s.z) * Math.cos(s.yaw)) < 6 && Math.abs((l.x - s.x) * Math.cos(s.yaw) - (l.z - s.z) * Math.sin(s.yaw)) < (l.w + s.w) / 2 - 0.6)) out.push(s);
  return out;
}

/** Walks over the marked crossings at the traffic lights, curb to curb, in world metres. */
export interface CrossingWalk {
  id: string;
  kind: 'crosswalk';
  points: number[];
  width: number;
  y: number;
  density: number;
  flow: 0;
}
/** Two halves of a divided road are one crossing when their inner curbs are this close (m). */
const ISLAND_M = 10;
/** How far out from the curb the walk turns along the sidewalk, and how far along it people come and go (m). */
const OUT_M = 1.5;
const ALONG_M = 14;

/**
 * The walks over the crossings that have lights: straight over the painted bars, both halves of a divided road in one, and at either end a stretch of the
 * sidewalk away from the junction, so that people come along it, wait at the curb and walk on.
 */
export function crossingWalks(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number, yAt: (x: number, z: number) => number): CrossingWalk[] {
  const onCar = roadGrid(d, carriageway);
  const nodes = chunks.flatMap((c) => c.nodes);
  const signals = nodes.filter((n) => n.tags?.highway === 'traffic_signals');
  // where two roads meet or cross: the way each has there
  const meets = new Map<string, [number, number][]>();
  for (const w of chunks.flatMap((c) => c.ways))
    if (w.k === 'road' && !w.cls.startsWith('service'))
      w.pts.forEach(([x, z], i) => {
        const a = w.pts[Math.max(0, i - 1)];
        const b = w.pts[Math.min(w.pts.length - 1, i + 1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const key = `${Math.round(x * 5)},${Math.round(z * 5)}`;
        const l = meets.get(key) ?? [];
        l.push([(b[0] - a[0]) / len, (b[1] - a[1]) / len]);
        meets.set(key, l);
      });
  const corners = [...meets].filter(([, l]) => l.some((p) => l.some((q) => Math.abs(p[0] * q[1] - p[1] * q[0]) > 0.5))).map(([k]) => k.split(',').map((v) => Number(v) / 5));
  const lit = markedCrossings(d, chunks, box, ox, oz).filter((m) => signals.some((q) => Math.hypot(q.x - ox - m.x, q.z - oz - m.z) < 45));
  lit.sort((p, q) => p.id - q.id);
  // the ends of each: 0 on the left, 1 on the right
  const end = (m: Marked, e: number): [number, number] => (e ? [m.x + m.nx * m.right, m.z + m.nz * m.right] : [m.x - m.nx * m.left, m.z - m.nz * m.left]);
  const mate = new Map<string, [Marked, number]>();
  const pairs: { gap: number; a: Marked; ea: number; b: Marked; eb: number }[] = [];
  lit.forEach((a, i) => {
    for (const b of lit.slice(i + 1))
      for (const ea of [0, 1])
        for (const eb of [0, 1]) {
          const [ax, az] = end(a, ea);
          const [bx, bz] = end(b, eb);
          const gap = Math.hypot(bx - ax, bz - az);
          const sa = ea ? 1 : -1;
          const sb = eb ? 1 : -1;
          // each goes on where the other ends, in the same direction
          if (gap > ISLAND_M || a.nx * sa * b.nx * sb + a.nz * sa * b.nz * sb > -0.85) continue;
          if (gap > 2 && ((bx - ax) * a.nx + (bz - az) * a.nz) * sa < gap * 0.7) continue;
          pairs.push({ gap, a, ea, b, eb });
        }
  });
  pairs.sort((p, q) => p.gap - q.gap || p.a.id - q.a.id || p.b.id - q.b.id);
  for (const { a, ea, b, eb } of pairs) {
    if (mate.has(`${a.id}/${ea}`) || mate.has(`${b.id}/${eb}`)) continue;
    mate.set(`${a.id}/${ea}`, [b, eb]);
    mate.set(`${b.id}/${eb}`, [a, ea]);
  }
  /** From the curb at end `e` out to the sidewalk and along it, away from the junction. */
  const wayOff = (m: Marked, e: number): [number, number][] => {
    const s = e ? 1 : -1;
    const [cx, cz] = end(m, e);
    const x = cx + m.nx * s * OUT_M;
    const z = cz + m.nz * s * OUT_M;
    let near = Infinity;
    let away = 1;
    for (const [jx, jz] of corners) {
      const f = (jx - ox - m.x) * m.ux + (jz - oz - m.z) * m.uz;
      const far = Math.hypot(jx - ox - m.x, jz - oz - m.z);
      if (far < near && far < 60 && Math.abs(f) > 1) [near, away] = [far, f > 0 ? -1 : 1];
    }
    const clear = (dx: number, dz: number): number => {
      let k = 0;
      while (k < ALONG_M && !onCar(x + dx * (k + 1), z + dz * (k + 1))) k++;
      return k;
    };
    for (const dir of [away, -away]) {
      const k = clear(m.ux * dir, m.uz * dir);
      if (k >= 7) return [[x, z], [x + m.ux * dir * k, z + m.uz * dir * k]];
    }
    const k = clear(m.nx * s, m.nz * s);
    return k >= 4 ? [[x + m.nx * s * k, z + m.nz * s * k]] : [];
  };
  const out: CrossingWalk[] = [];
  const done = new Set<number>();
  for (const first of lit) {
    if (done.has(first.id)) continue;
    // go to one end of the row, then walk it
    let m = first;
    let from = 0;
    for (const seen = new Set<number>([m.id]); ; ) {
      const next = mate.get(`${m.id}/${from}`);
      if (!next || seen.has(next[0].id)) break;
      m = next[0];
      from = 1 - next[1];
      seen.add(m.id);
    }
    const start = wayOff(m, from).reverse();
    const row: [number, number][] = [...start];
    const name = m.id;
    let last: [number, number][] = [];
    for (;;) {
      done.add(m.id);
      row.push(end(m, from), end(m, 1 - from));
      const next = mate.get(`${m.id}/${1 - from}`);
      if (!next || done.has(next[0].id)) {
        last = wayOff(m, 1 - from);
        break;
      }
      m = next[0];
      from = next[1];
    }
    if (!start.length || !last.length) continue; // no sidewalk to come from
    row.push(...last);
    const points: number[] = [];
    for (const [x, z] of row) if (!points.length || Math.hypot(x + ox - points[points.length - 2], z + oz - points[points.length - 1]) > 0.3) points.push(Math.round((x + ox) * 1000) / 1000, Math.round((z + oz) * 1000) / 1000);
    const big = /^(primary|trunk)/.test(first.way.cls);
    out.push({ id: `cross/${name}`, kind: 'crosswalk', points, width: 3, y: yAt(points[0], points[1]), density: big ? 14 : 7, flow: 0 });
  }
  return out;
}

/**
 * Painted bars where a walkers' route crosses a carriageway, so that nobody crosses bare asphalt. `routes` are flat [x, z, ...] world polylines. Only a
 * stretch with pavement or ground at both ends that goes across the traffic is a crossing; a route that runs along a road is left unpainted.
 */
export function crosswalks(d: District, routes: ReadonlyArray<{ points: readonly number[]; width: number }>, lanes: ReadonlyArray<{ points: readonly number[] }>, ox: number, oz: number): Stripe[] {
  // whether the nearest lane to a sample runs across the way the walker goes (within 35 degrees of square)
  const across = (s: { x: number; z: number; yaw: number }): boolean => {
    let best = 8;
    let dot = 1;
    for (const lane of lanes) {
      const p = lane.points;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i];
        const dz = p[i + 3] - p[i + 1];
        const t = Math.max(0, Math.min(1, ((s.x + ox - p[i]) * dx + (s.z + oz - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
        const dist = Math.hypot(s.x + ox - p[i] - dx * t, s.z + oz - p[i + 1] - dz * t);
        if (dist < best) {
          best = dist;
          dot = Math.abs(Math.sin(s.yaw) * dx + Math.cos(s.yaw) * dz) / (Math.hypot(dx, dz) || 1);
        }
      }
    }
    return dot < 0.57;
  };
  const onCar = roadGrid(d, carriageway);
  const out: Stripe[] = [];
  const done = new Set<string>();
  for (const route of routes) {
    const p = route.points;
    let run: { x: number; z: number; yaw: number }[] = [];
    let started = false; // the route was off the road before this run
    let off = false;
    let carry = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i];
      const dz = p[i + 3] - p[i + 1];
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      let s = carry;
      for (; s < len; s += 0.6) {
        const x = p[i] + (dx * s) / len - ox;
        const z = p[i + 1] + (dz * s) / len - oz;
        if (onCar(x, z)) {
          if (!run.length) started = off;
          run.push({ x, z, yaw });
          continue;
        }
        off = true;
        // every second sample is a bar: 0.6 m of paint, 0.6 m of road
        if (started && run.length >= 5 && run.length <= 100 && [0.2, 0.5, 0.8].every((f) => across(run[Math.floor(run.length * f)])))
          for (let k = 0; k < run.length; k += 2) {
            const key = `${Math.round(run[k].x)},${Math.round(run[k].z)}`;
            if (!done.has(key)) out.push({ ...run[k], w: Math.min(3.6, Math.max(2.4, route.width)) });
            done.add(key);
          }
        run = [];
      }
      carry = s - len;
    }
  }
  return out;
}
