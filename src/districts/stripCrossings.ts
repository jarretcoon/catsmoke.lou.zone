// The paint on the true-size Strip's roads that walkers may cross on: the map's marked crossings with their stop lines, and the side roads'
// mouths. Plain geometry (no three, no page), so checks/unit can hold every walker to it.
import { crossingAxis, crossingMove, goneCrossing, paintedCrossing } from '../world/crossingAxes.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import { CURB_H } from '../world/roadgen/consts.ts';
import * as R from '../world/realScale.ts';
import { carriageway, roadGrid, roadLevels } from './stripClip.ts';

export interface Stripe {
  x: number;
  z: number;
  /** The way the walker goes; the bar lies across it. */
  yaw: number;
  w: number;
  /** How long along `yaw`: a crosswalk's bar unless given. */
  len?: number;
  /** How high the road is there over the ground (0 unless given), and how much it climbs for each metre of `w`. */
  y?: number;
  rise?: number;
}

/** A road climbs no faster than this (metres for each one along): what is higher at the end of a bar is another road. */
const STEEP = 0.12;

/** Lays paint on top of the road that is `want` metres over the ground there, up its slope. On the ground it stays as it is; beside a bridge there is nothing to paint. */
function laid(levels: ReturnType<typeof roadLevels>): (s: Stripe, want: number) => Stripe[] {
  return (s, want) => {
    const here = levels.top(s.x, s.z, want);
    if (here === undefined && Math.abs(want) > 0.3 && levels.any(s.x, s.z)) return [];
    const at = here ?? want; // (a road next door has its own tile's height; it goes on at this one's)
    const [ex, ez] = [(Math.cos(s.yaw) * s.w) / 2, (-Math.sin(s.yaw) * s.w) / 2];
    const end = (x: number, z: number): number | undefined => {
      const h = levels.top(x, z, at);
      return h !== undefined && Math.abs(h - at) < (STEEP * s.w) / 2 + 0.03 ? h : undefined;
    };
    const [from, to] = [end(s.x - ex, s.z - ez), end(s.x + ex, s.z + ez)];
    // (an end that reaches past the road's edge goes on up the slope of the other)
    // (over a crest it lies on the top of it, not under the asphalt from end to end)
    const [a, b] = [from ?? 2 * at - (to ?? at), to ?? 2 * at - (from ?? at)];
    return Math.max(Math.abs(a), Math.abs(b), Math.abs(at)) < 0.06 ? [s] : [{ ...s, y: Math.max((a + b) / 2, at), rise: (b - a) / s.w }];
  };
}

/**
 * A crossing the map marks, on the tile's own ground (metres from its origin): `n` points to the right of the road's direction `u`, and `c` along the
 * crosswalk to that side: at a slant to the road where the real one is.
 */
interface Marked {
  id: number;
  x: number;
  z: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  cx: number;
  cz: number;
  /** Metres of road to either side, along the crosswalk. */
  left: number;
  right: number;
  /** How high its road is over the ground. */
  level: number;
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

/** Where a point lies as a crosswalk sees it: `s` metres along the crosswalk (its right is positive), then `t` metres along the road (on past it is positive). */
function seenFrom(m: Marked, x: number, z: number): [number, number] {
  const [dx, dz] = [x - m.x, z - m.z];
  const s = (dx * m.nx + dz * m.nz) / (m.cx * m.nx + m.cz * m.nz);
  return [s, (dx - m.cx * s) * m.ux + (dz - m.cz * s) * m.uz];
}

const isSignal = (n: Chunk['nodes'][number]): boolean => n.tags?.highway === 'traffic_signals' || n.tags?.crossing === 'traffic_signals';

/** The crossings the map marks (signalled, marked, zebra or uncontrolled ones) inside the tile `box`, [x0, z0, x1, z1]. */
function markedCrossings(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number, nextDoor?: (x: number, z: number) => boolean): Marked[] {
  const own = roadGrid(d, carriageway);
  const onCar = (x: number, z: number): boolean => own(x, z) || !!nextDoor?.(x, z);
  const levels = roadLevels(d, (x, z) => R.y(x + ox, z + oz));
  const at = boxed(chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road'));
  const out: Marked[] = [];
  for (const n of chunks.flatMap((c) => c.nodes)) {
    if (!paintedCrossing(n.tags) || goneCrossing(n.id)) continue;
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
    const [mx, mz] = crossingMove(n.id);
    const x = n.x + mx - ox;
    const z = n.z + mz - oz;
    // the normal to the driver's right
    const nx = -uz;
    const nz = ux;
    let [cx, cz] = crossingAxis(n.id) ?? [nx, nz];
    if (cx * nx + cz * nz < 0) [cx, cz] = [-cx, -cz];
    const most = 16 / (cx * nx + cz * nz);
    const reach = (side: number): number => {
      let s = 0;
      while (s < most && onCar(x + cx * side * (s + 0.5), z + cz * side * (s + 0.5))) s += 0.5;
      return s;
    };
    const right = reach(1);
    const left = reach(-1);
    if (right + left >= 4) out.push({ id: n.id, x, z, ux, uz, nx, nz, cx, cz, left, right, way, level: levels.of(x, z, way.id) ?? 0 });
  }
  return out;
}

/** Two crossings this parallel and this near along the road are one row of bars: each half of a divided road has its own node, a step apart. */
const SAME_WAY = 0.8;
const ONE_ROW_M = 3.2;

/** Whether the paint of crossing `a` at a point is another crossing's to do: the nearer half's in one row, the wider road's where two rows run into each other, and past it. */
function othersPaint(a: Marked, all: readonly Marked[], x: number, z: number): boolean {
  const mine = Math.abs(seenFrom(a, x, z)[0]);
  return all.some((b) => {
    if (b === a) return false;
    const [across, on] = seenFrom(b, x, z);
    const along = Math.abs(on);
    const [wa, wb] = [a.left + a.right, b.left + b.right];
    const alongside = Math.abs(a.ux * b.ux + a.uz * b.uz) > SAME_WAY;
    const step = Math.abs(seenFrom(a, b.x, b.z)[1]);
    if (alongside && step < ONE_ROW_M) return across > -b.left - 0.3 && across < b.right + 0.3 && (Math.abs(across) < mine - 0.01 || (Math.abs(Math.abs(across) - mine) <= 0.01 && b.id < a.id));
    if (wb < wa || (wb === wa && b.id > a.id)) return false;
    // (the row over a slip lane went on past the row it ends at, out into the lanes of the big street)
    const [across0, on0] = seenFrom(b, a.x, a.z);
    if (Math.abs(on0) > 1.9 && on0 * on < 0) {
      const met = across0 + ((across - across0) * on0) / (on0 - on);
      if (met > -b.left - 0.3 && met < b.right + 0.3) return true;
    }
    return along < 1.9 && across > -b.left - 0.3 && across < b.right + 0.3;
  });
}

/** How far past a tile's edge its crossings are looked for: the one next door paints there, and this one leaves it to it. */
const PAST_M = 40;

/** From the middle of a crosswalk's bars back to the stop line before it, and how far before a light that crosswalk may lie (streaming/laneGraph.ts stops the cars by the same two). */
const LINE_M = 2.4;
const LIGHT_M = 45;

/** The roads of a tile with what is asked of them at a traffic light. */
interface Lights {
  about: (x: number, z: number, reach: number) => Chunk['ways'][number][];
  /** How many ways out there are from a point: more than two is a junction. */
  arms: (x: number, z: number) => number;
  /** The directions of the traffic a light at a point is for: with a one-way road, toward the nearer junction on a two-way one, and all of it in the middle of a junction. */
  faces: (x: number, z: number) => [number, number][];
  /** Metres along a way from one of its points to the next junction, on over the ways that carry it on; Infinity for none within 60 m. `dir` 1 goes with its points. */
  toJunction: (way: Chunk['ways'][number], x: number, z: number, dir: number) => number;
}
const isOneway = (w: Chunk['ways'][number]): boolean => w.tags?.oneway === 'yes' || w.tags?.junction === 'roundabout';
function lightsOf(chunks: readonly Chunk[]): Lights {
  const ways = [...new Map(chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road').map((w) => [w.id, w])).values()];
  const about = boxed(ways);
  const at = (x: number, z: number): number => Math.round(x * 5) * 4194304 + Math.round(z * 5); // (one number to a point: the map is far smaller than what would make two points share one)
  const count = new Map<number, number>();
  for (const w of ways)
    for (let i = 0; i < w.pts.length; i++) {
      const k = at(w.pts[i][0], w.pts[i][1]);
      count.set(k, (count.get(k) ?? 0) + (i > 0 ? 1 : 0) + (i < w.pts.length - 1 ? 1 : 0));
    }
  const arms = (x: number, z: number): number => count.get(at(x, z)) ?? 0;
  const faces = (x: number, z: number): [number, number][] => {
    const out: [number, number][] = [];
    for (const way of about(x, z, 0.5)) {
      const i = way.pts.findIndex(([px, pz]) => Math.hypot(px - x, pz - z) < 0.3);
      if (i < 0) continue;
      const a = way.pts[Math.max(0, i - 1)];
      const b = way.pts[Math.min(way.pts.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const u: [number, number] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const far = (step: number): number => {
        let m = 0;
        for (let j = i + step; way.pts[j]; j += step) {
          m += Math.hypot(way.pts[j][0] - way.pts[j - step][0], way.pts[j][1] - way.pts[j - step][1]);
          if (arms(way.pts[j][0], way.pts[j][1]) > 2) return m;
        }
        return 1e6 + m;
      };
      const middle = arms(x, z) !== 2;
      if (isOneway(way) || middle || far(-1) >= far(1)) out.push(u);
      if (!isOneway(way) && (middle || far(-1) < far(1))) out.push([-u[0], -u[1]]);
    }
    return out;
  };
  const toJunction = (from: Chunk['ways'][number], x: number, z: number, dir: number): number => {
    let way = from;
    let step = dir;
    let i = way.pts.findIndex(([px, pz]) => Math.hypot(px - x, pz - z) < 0.3);
    for (let m = 0; m < 60; ) {
      const [p, q] = [way.pts[i], way.pts[i + step]];
      if (!p) return Infinity;
      if (q) {
        m += Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (arms(q[0], q[1]) > 2) return m;
        i += step;
        continue;
      }
      const last: Chunk['ways'][number] = way;
      const next = about(p[0], p[1], 0.5).find((w) => w !== last && [w.pts[0], w.pts[w.pts.length - 1]].some(([px, pz]) => Math.hypot(px - p[0], pz - p[1]) < 0.3));
      if (!next) return Infinity;
      way = next;
      i = Math.hypot(way.pts[0][0] - p[0], way.pts[0][1] - p[1]) < 0.3 ? 0 : way.pts.length - 1;
      step = i ? -1 : 1;
    }
    return Infinity;
  };
  return { about, arms, faces, toJunction };
}

/**
 * The stop lines at the lights with no crosswalk before them: the big junctions of the Strip, where everybody walks over on a footbridge, and lights that
 * stand on the near side of their crosswalk. The line is where the cars stop, at the light itself, over the road's own lanes.
 */
function lightLines(d: District, chunks: readonly Chunk[], { about, arms, faces }: Lights, all: readonly Marked[], box: readonly [number, number, number, number], ox: number, oz: number, nextDoor?: (x: number, z: number) => boolean): Stripe[] {
  const own = roadGrid(d, carriageway);
  const onCar = (x: number, z: number): boolean => own(x, z) || !!nextDoor?.(x, z);
  const levels = roadLevels(d, (x, z) => R.y(x + ox, z + oz));
  const lay = laid(levels);
  const out: Stripe[] = [];
  const seen = new Set<number>();
  for (const n of chunks.flatMap((c) => c.nodes)) {
    if (n.tags?.highway !== 'traffic_signals' || seen.has(n.id) || n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    seen.add(n.id);
    const on = about(n.x, n.z, 0.5).filter((w) => w.pts.some(([x, z]) => Math.hypot(x - n.x, z - n.z) < 0.3));
    if (!on.length || arms(n.x, n.z) !== 2) continue; // (a light in the middle of its junction hangs over all of it)
    const oneway = isOneway(on[0]);
    const [ux, uz] = faces(n.x, n.z)[0];
    const [nx, nz] = [-uz, ux];
    const [x, z] = [n.x - ox, n.z - oz];
    // a crosswalk before the light has its own line; one right behind it has the line moved back clear of its bars
    const over = all.filter((m) => Math.abs(m.ux * ux + m.uz * uz) > SAME_WAY && Math.abs((m.x - x) * nx + (m.z - z) * nz) < 3).map((m) => -seenFrom(m, x, z)[1] * Math.sign(m.ux * ux + m.uz * uz));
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
      const onBars = (m: Marked): boolean => {
        const [across, along] = seenFrom(m, px, pz);
        return Math.abs(along) < 1.9 && across > -m.left - 0.3 && across < m.right + 0.3;
      };
      if (all.some(onBars)) return false;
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
    out.push(...lay({ x: lx + nx * mid, z: lz + nz * mid, yaw: Math.atan2(ux, uz), w: to - from, len: 0.45 }, levels.of(lx + nx * mid, lz + nz * mid, on[0].id) ?? 0));
  }
  return out;
}

/** Bars stand 1.2 m apart; two rows that meet leave no two of them nearer than this. */
const BAR_APART_M = 0.8;

/**
 * Paint at the crossings the map marks: bars across the carriageway the crossing's node is on, the row at the slant the real one has and each bar the way of
 * the traffic, and, where a traffic signal lies ahead of it, a stop line 2.4 m before them. The lights without a crosswalk have their stop lines too.
 */
export function junctionPaint(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number, nextDoor?: (x: number, z: number) => boolean): Stripe[] {
  const roads = lightsOf(chunks);
  // (a crossing that is itself the signal for its walkers has no traffic of its own to face: it stands for the junction it is at)
  const levels = roadLevels(d, (x, z) => R.y(x + ox, z + oz));
  const lay = laid(levels);
  const signals = chunks.flatMap((c) => c.nodes).filter(isSignal).map((q) => ({ x: q.x, z: q.z, faces: q.tags?.highway === 'traffic_signals' ? roads.faces(q.x, q.z) : null }));
  const out: Stripe[] = [];
  const all = markedCrossings(d, chunks, [box[0] - PAST_M, box[1] - PAST_M, box[2] + PAST_M, box[3] + PAST_M], ox, oz, nextDoor);
  const rows = all.map((mark): [Marked, Stripe[]] => {
    const { x, z, nx, nz, cx, cz, left, right } = mark;
    const row: Stripe[] = [];
    for (let s = -left + 0.5; s <= right - 0.3; s += 1.2 / (cx * nx + cz * nz)) if (!othersPaint(mark, all, x + cx * s, z + cz * s)) row.push({ x: x + cx * s, z: z + cz * s, yaw: Math.atan2(nx, nz), w: 3 });
    return [mark, row];
  });
  for (const [mark, row] of rows) {
    const { x, z, ux, uz, nx, nz, cx, cz, left, right, way } = mark;
    const n = { x: x + ox, z: z + oz };
    if (n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    // where the rows of the two halves of a street meet, the last bar of the one stood on the first of the other
    const onOther = (b: Stripe): boolean => rows.some(([m, other]) => m.id < mark.id && Math.abs(m.x - x) < 60 && Math.abs(m.z - z) < 60
      && other.some((o) => Math.abs(Math.cos(o.yaw - b.yaw)) > 0.8 && Math.hypot(o.x - b.x, o.z - b.z) < BAR_APART_M));
    out.push(...row.filter((b) => !onOther(b)).flatMap((b) => lay(b, mark.level)));
    // stop lines: for the traffic with the way (and, on a two-way road, the traffic against it, on its own half)
    const oneway = way.tags?.oneway === 'yes' || way.tags?.junction === 'roundabout';
    for (const dir of oneway ? [1] : [1, -1]) {
      // (a crosswalk that says it is signalled may be the one of the lanes beside it, coming the other way: it counts for those who have the junction before them)
      const coming = roads.toJunction(way, n.x, n.z, dir) <= roads.toJunction(way, n.x, n.z, -dir);
      const ahead = signals.some((q) => {
        const f = ((q.x - n.x) * ux + (q.z - n.z) * uz) * dir;
        return f > 2 && f < LIGHT_M && Math.abs((q.x - n.x) * nx + (q.z - n.z) * nz) < 20 && (q.faces ? q.faces.some(([fx, fz]) => (fx * ux + fz * uz) * dir > 0.5) : coming);
      });
      if (!ahead) continue;
      const [lo, hi] = oneway ? [-left, right] : dir > 0 ? [0.1, right] : [-left, -0.1];
      // the longest part of it that no other crossing's paint takes
      let [from, to] = [0, 0];
      for (let s = lo, since = lo; s <= hi + 0.01; s += 0.4) {
        // (asked at the bars for the crossing's own row, and where the line itself is for one it would run through)
        if (othersPaint(mark, all, x + cx * s, z + cz * s) || othersPaint(mark, all, x + cx * s - ux * dir * LINE_M, z + cz * s - uz * dir * LINE_M)) since = s + 0.4;
        else if (s - since > to - from) [from, to] = [since, s];
      }
      if (to - from < 1.5) continue;
      if (hi - to < 0.5) to = hi;
      const mid = (from + to) / 2;
      out.push(...lay({ x: x + cx * mid - ux * dir * LINE_M, z: z + cz * mid - uz * dir * LINE_M, yaw: Math.atan2(cz, -cx), w: to - from - 0.3, len: 0.45 }, mark.level));
    }
  }
  const lines = out.filter((s) => s.len);
  // (a crosswalk of the next road over can have drawn it already)
  for (const s of lightLines(d, chunks, roads, all, box, ox, oz, nextDoor)) if (!lines.some((l) => Math.abs((l.x - s.x) * Math.sin(s.yaw) + (l.z - s.z) * Math.cos(s.yaw)) < 6 && Math.abs((l.x - s.x) * Math.cos(s.yaw) - (l.z - s.z) * Math.sin(s.yaw)) < (l.w + s.w) / 2 - 0.6)) out.push(s);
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
  const end = (m: Marked, e: number): [number, number] => (e ? [m.x + m.cx * m.right, m.z + m.cz * m.right] : [m.x - m.cx * m.left, m.z - m.cz * m.left]);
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
          if (gap > ISLAND_M || a.cx * sa * b.cx * sb + a.cz * sa * b.cz * sb > -0.85) continue;
          if (gap > 2 && ((bx - ax) * a.cx + (bz - az) * a.cz) * sa < gap * 0.7) continue;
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
    let up = false;
    for (;;) {
      done.add(m.id);
      up ||= Math.abs(m.level) > 0.5;
      row.push(end(m, from), end(m, 1 - from));
      const next = mate.get(`${m.id}/${1 - from}`);
      if (!next || done.has(next[0].id)) {
        last = wayOff(m, 1 - from);
        break;
      }
      m = next[0];
      from = next[1];
    }
    if (!start.length || !last.length || up) continue; // no sidewalk to come from (and none climbs to a junction up on its ramps: people crossed underneath it)
    row.push(...last);
    const points: number[] = [];
    for (const [x, z] of row) if (!points.length || Math.hypot(x + ox - points[points.length - 2], z + oz - points[points.length - 1]) > 0.3) points.push(Math.round((x + ox) * 1000) / 1000, Math.round((z + oz) * 1000) / 1000);
    const big = /^(primary|trunk)/.test(first.way.cls);
    out.push({ id: `cross/${name}`, kind: 'crosswalk', points, width: 3, y: yAt(points[0], points[1]), density: big ? 14 : 7, flow: 0 });
  }
  return out;
}

/**
 * Whether a bar of a side road's mouth (`crosswalks`) is one too many: the map marks a crosswalk over the same road there. That one often lies further back
 * from the corner than the walk does, and downtown had two rows over one road, a car's length apart, and scraps of the second round the corners (12-28).
 * Across the big street the next row is further off than this.
 */
const TWICE_M = 9.5;
const hasCrosswalk = (marked: readonly Stripe[], s: Stripe): boolean => {
  const [ux, uz] = [Math.sin(s.yaw), Math.cos(s.yaw)];
  return marked.some((m) => {
    const [dx, dz] = [m.x - s.x, m.z - s.z];
    if (dx * dx + dz * dz < 36) return true;
    return !m.len && Math.abs(dx * ux + dz * uz) < 2 && Math.abs(dx * uz - dz * ux) < TWICE_M && Math.abs(Math.sin(m.yaw) * ux + Math.cos(m.yaw) * uz) > 0.8;
  });
};

/**
 * Painted bars where a walkers' route crosses a carriageway, so that nobody crosses bare asphalt. `routes` are flat [x, z, ...] world polylines. Only a
 * stretch with pavement or ground at both ends that goes across the traffic is a crossing; a route that runs along a road is left unpainted. `marked`: the
 * bars there are already; a row that is half one of them or more is not painted again. `y` of a route: the height of its sidewalk in the world.
 */
export function crosswalks(d: District, routes: ReadonlyArray<{ points: readonly number[]; width: number; y?: number }>, lanes: ReadonlyArray<{ points: readonly number[] }>, ox: number, oz: number, marked: readonly Stripe[] = []): Stripe[] {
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
  const levels = roadLevels(d, (x, z) => R.y(x + ox, z + oz));
  const lay = laid(levels);
  const rows: { level: number; bars: Stripe[] }[] = [];
  const done = new Set<string>();
  for (const route of routes) {
    const p = route.points;
    // (a road under the walker's feet or over his head is none he crosses)
    const level = route.y === undefined ? 0 : route.y - CURB_H - R.y(p[0], p[1]);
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
        if (onCar(x, z) && levels.near(x, z, level) !== undefined) {
          if (!run.length) started = off;
          run.push({ x, z, yaw });
          continue;
        }
        off = true;
        // every second sample is a bar: 0.6 m of paint, 0.6 m of road
        if (started && run.length >= 5 && run.length <= 100 && [0.2, 0.5, 0.8].every((f) => across(run[Math.floor(run.length * f)]))) {
          const row = run.filter((_, k) => k % 2 === 0).map((s) => ({ ...s, w: Math.min(3.6, Math.max(2.4, route.width)) }));
          const left = row.filter((s) => !hasCrosswalk(marked, s));
          const bars = (left.length * 2 > row.length ? left : []).filter((s) => {
            const key = `${Math.round(s.x)},${Math.round(s.z)}`;
            return !done.has(key) && done.add(key);
          });
          if (bars.length) rows.push({ level, bars });
        }
        run = [];
      }
      carry = s - len;
    }
  }
  return apartAtCorners(rows).flatMap((r) => r.bars.flatMap((s) => lay(s, r.level)));
}

/**
 * Rows of bars that do not run through each other. Two streets' sidewalks meet at a corner, and where that corner is cut off round, both crosswalks began
 * on the same piece of asphalt: every plain crossing of two small streets had a tangle of bars at all four corners. There each row begins past the other.
 */
function apartAtCorners(rows: readonly { level: number; bars: Stripe[] }[]): { level: number; bars: Stripe[] }[] {
  const middle = rows.map(({ bars }) => bars[bars.length >> 1]);
  return rows.map((row, i) => {
    const others = rows.filter((o, j) => j !== i && Math.abs(o.level - row.level) < 1 && Math.hypot(middle[i].x - middle[j].x, middle[i].z - middle[j].z) < 45 && Math.abs(Math.sin(o.bars[0].yaw - row.bars[0].yaw)) > 0.35);
    const tangled = (a: Stripe): boolean => others.some((o) => o.bars.some((b) => {
      const [dx, dz] = [a.x - b.x, a.z - b.z];
      const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
      return Math.abs(dx * s + dz * c) < b.w / 2 + 0.3 && Math.abs(dx * c - dz * s) < a.w / 2 + 0.3;
    }));
    // (the last bar or two stood out past the other row, on the curb's side of it)
    let [from, to] = [0, row.bars.length];
    row.bars.forEach((b, k) => {
      if (!tangled(b)) return;
      if (k * 2 < row.bars.length) from = k + 1;
      else to = Math.min(to, k);
    });
    return { ...row, bars: to - from >= 3 ? row.bars.slice(from, to) : [] };
  });
}
