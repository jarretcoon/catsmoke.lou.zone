// The lane graph of the true-size map: where a car in a lane can go when the lane ends (trafficSim.ts drives on it).
//
// The road generator hands out lanes as loose polylines (world/roadgen/paths.ts pathsOf): one per lane of a way, cut at the tile's edge and wherever
// the cross-section changes, and running straight through the middle of every junction. This file joins them, tile by tile:
//   - a junction is a map node three or more road arms meet at. The lanes it touches are cut back to its edge, and each lane that comes in is joined
//     to the lanes it may leave by: straight on, right (from the right lane), left (from the left lane), or as the map's `turn:lanes` says;
//   - where one way goes on as another, or gets a lane more or fewer, the lanes are joined side by side;
//   - a lane that touches nothing at a junction (the inner lanes past a driveway) is not cut: lane middles stay exactly where they were;
//   - connectors that come within a car's width of each other are each other's `conflicts`: only one of them is driven at a time;
//   - a lane cut by the tile's edge is joined to the same lane of the next tile when both are loaded (createLaneNet).
//
// Rules of src/streaming/*: plain data and pure functions, no Math.random, no clock, sibling imports only, erasable TypeScript.

export interface GraphLane {
  id: string;
  points: ReadonlyArray<number>;
  width: number;
  speed: number;
  y: number;
  density: number;
  /** Height of each point, for a lane that climbs; without it the lane is level at `y`. */
  ys?: ReadonlyArray<number>;
}
export interface GraphWay {
  id: number;
  k: string;
  nodes: ReadonlyArray<number>;
  pts: ReadonlyArray<readonly [number, number]>;
  /** Where its line is drawn, when an end of it lies beside the node and not on it (half of a street that splits: world/roadgen/splits.ts). */
  drawn?: ReadonlyArray<readonly [number, number]>;
  /** The way it runs where its first and its last end are cut, when that is not simply square to it (half way to the road that carries it on). */
  into?: readonly [number, number];
  outOf?: readonly [number, number];
  tags: Record<string, string | undefined>;
}
export interface GraphNode {
  id: number;
  x: number;
  z: number;
  tags: Record<string, string | undefined>;
  /** The way the crosswalk here runs over its road, when it is at a slant. */
  axis?: readonly [number, number];
  /** How far the crosswalk is painted from its point, when that lay in the lanes of the street beside it. */
  moved?: readonly [number, number];
}
export interface TileInput {
  id: string;
  lanes: ReadonlyArray<GraphLane>;
  ways: ReadonlyArray<GraphWay>;
  nodes: ReadonlyArray<GraphNode>;
  /** The tile's rectangle: x0, z0, x1, z1. */
  box: readonly [number, number, number, number];
  /** Where a road goes out of sight before the tile's edge (under the last bridge of a freeway that leaves the city): a car that gets there is gone. */
  exit?(x: number, z: number): boolean;
  /** Which street's green the light at a node gives to traffic that runs (dx, dz): world/roadgen/signals.ts, the rule the lamps are drawn by. */
  signals: { phase(node: number, dx: number, dz: number): 0 | 1; stage(node: number, dx: number, dz: number, left: boolean): Light['stage'] };
}

/** A lane as the map has it, before it is cut into segments: neighbours are found through it. */
export interface Lane {
  id: string;
  way: number;
  /** The lanes of one stretch of road in one direction share this. */
  run: string;
  /** 0 is the rightmost lane of its direction. */
  k: number;
  pts: ReadonlyArray<number>;
  cum: number[];
  ys: number[] | null;
  len: number;
  width: number;
  speed: number;
  y: number;
  density: number;
  /** Cars an hour at the busiest hour: how big the road is (paths.ts PEAK_FLOW), which decides who gives way. */
  rank: number;
  /** Las Vegas Boulevard: the Deuce's road. */
  main: boolean;
  right: Lane | null;
  left: Lane | null;
  segs: Seg[];
  /** What the arrows painted before the junction say, on a lane inside it that has none of its own. */
  want: string | null;
}

/** A traffic light over a lane: cars stop at `s` metres into the segment unless `phase` and `stage` show green (world/signalTime.ts). */
export interface Light {
  s: number;
  phase: 0 | 1;
  /** Which part of the street's green it has (world/signalTime.ts): 1 and 3 are left arrows. */
  stage: 0 | 1 | 2 | 3 | 4;
}

/** Somebody on foot in the lane: a walkers' route crosses it at `s`. */
export interface Foot {
  seg: Seg;
  s: number;
  /** Half the crossing's depth along the lane. */
  half: number;
  /** Simulation time until which somebody is in the way. */
  until: number;
}

export interface Seg {
  id: string;
  lane: Lane | null;
  /** Metres into its lane at which it starts. */
  o: number;
  /** True for a way through a junction (or a join between two lanes): it needs a grant before it is driven when it has `conflicts`. */
  link: boolean;
  /** Inside a junction: nobody stops here, so a car goes in only when it can go all the way through. */
  inner: boolean;
  /** -1 left, 0 straight on, 1 right. */
  turn: -1 | 0 | 1;
  pts: Float64Array;
  cum: Float64Array;
  ys: Float64Array;
  len: number;
  /** The most a car does here, m/s: the road's own speed, less in a tight curve. */
  speed: number;
  /** Past this many metres the tight part of it lies behind, and `ease` is the most it does. */
  eased: number;
  ease: number;
  width: number;
  rank: number;
  /** Cars per 100 m at the busiest hour. */
  density: number;
  next: Seg[];
  prev: Seg[];
  conflicts: Seg[];
  /** For each of them: how far along it a car's tail is out of the way of this one (Infinity: not before it has left it). */
  past: number[];
  /** Other links out of the same lane, and how far along both still share the road. */
  forks: Seg[];
  forkTo: number[];
  /** Other links from beside it that end in the same lane (two lanes become one: cars take turns, nose to tail), and how far before the end they come too close. */
  joins: Seg[];
  joinAt: number[];
  /** A car that has to wait at its end stops its nose this far before it, and one that waits at its start has its tail at least `clear` in: other ways through come too close. */
  hold: number;
  clear: number;
  /** Never driven: it lies on a lane of the other direction. */
  closed: boolean;
  /** Every way out of it is a turn. */
  turns: boolean;
  lights: Light[];
  feet: Foot[];
  /** Links: the light the car has passed to get here, or -1. */
  phase: -1 | 0 | 1;
  /** Links: gives way to the traffic of the links it conflicts with. */
  yields: boolean;
  /** Can a car that is here go on driving for good (false: it can only end in a dead end). */
  alive: boolean;
  tile: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  // what the simulation keeps on it
  rear: number;
  front: number;
  held: number;
  /** Cars that still hold it with their tail, but drive on the next stretch. */
  over: number;
  inbound: number;
  claim: number;
  mark: number;
  seen: number;
  count: number;
  roll: number;
  /** The first thing standing in it that is not a car of the simulation (an index into its list), or -1. */
  ob: number;
}

export interface TileGraph {
  id: string;
  box: readonly [number, number, number, number];
  lanes: Lane[];
  segs: Seg[];
  /** Segments that end or start at the tile's edge. */
  edgeEnds: Seg[];
  edgeStarts: Seg[];
  /** Those of `edgeEnds` where the road goes out of sight. */
  exits?: ReadonlySet<Seg>;
}

/** Two cars whose middles pass this close touch (a car is 1.9 m wide). */
export const CLASH_M = 2.35;
const MAX_TRIM = 24;
const MAX_FORK = 48;
/** Comfortable cornering, m/s². */
const CORNER = 2.8;

const cumOf = (p: ArrayLike<number>): number[] => {
  const c = [0];
  for (let i = 2; i < p.length; i += 2) c.push(c[c.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  return c;
};

export interface Spot {
  x: number;
  z: number;
  dx: number;
  dz: number;
  i: number;
}

/** The point `s` metres along a polyline, and the unit direction there; `from` is a hint (the piece it was in last time). */
export function along(p: ArrayLike<number>, cum: ArrayLike<number>, s: number, out: Spot): Spot {
  const n = cum.length;
  let i = out.i;
  if (i > n - 2 || i < 0) i = 0;
  while (i < n - 2 && cum[i + 1] < s) i++;
  while (i > 0 && cum[i] > s) i--;
  const l = cum[i + 1] - cum[i] || 1e-9;
  const f = Math.max(0, Math.min(1, (s - cum[i]) / l));
  const ax = p[2 * i];
  const az = p[2 * i + 1];
  const bx = p[2 * i + 2] - ax;
  const bz = p[2 * i + 3] - az;
  out.x = ax + bx * f;
  out.z = az + bz * f;
  out.dx = bx / l;
  out.dz = bz / l;
  out.i = i;
  return out;
}
const spot = (): Spot => ({ x: 0, z: 0, dx: 1, dz: 0, i: 0 });
const at = (l: { pts: ArrayLike<number>; cum: ArrayLike<number> }, s: number): Spot => along(l.pts, l.cum, s, spot());

const MAIN_ROAD = /Las Vegas (Boulevard|Blvd)/;
const LANE_ID = /^way\/(-?\d+)(.*)\/lane([+-])(\d+)$/;

function readLane(l: GraphLane): Lane {
  const m = LANE_ID.exec(l.id);
  const cum = cumOf(l.points);
  return {
    id: l.id,
    way: m ? +m[1] : NaN,
    run: m ? `${m[1]}${m[2]}${m[3]}` : l.id,
    k: m ? +m[4] : 0,
    pts: l.points,
    cum,
    ys: l.ys ? [...l.ys] : null,
    len: cum[cum.length - 1],
    width: l.width,
    speed: l.speed,
    y: l.y,
    density: l.density,
    rank: Math.round((l.density * l.speed * 36) / 10) * 10,
    main: false,
    right: null,
    left: null,
    segs: [],
    want: null,
  };
}

const heightOn = (l: Lane, s: number): number => {
  if (!l.ys) return l.y;
  let i = 0;
  while (i < l.cum.length - 2 && l.cum[i + 1] < s) i++;
  const f = Math.max(0, Math.min(1, (s - l.cum[i]) / (l.cum[i + 1] - l.cum[i] || 1)));
  return l.ys[i] + (l.ys[i + 1] - l.ys[i]) * f;
};

function makeSeg(id: string, tile: string, pts: number[], ys: number[], lane: Lane | null, o: number, link: boolean, like: Lane): Seg {
  const cum = cumOf(pts);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    minX = Math.min(minX, pts[i]);
    maxX = Math.max(maxX, pts[i]);
    minZ = Math.min(minZ, pts[i + 1]);
    maxZ = Math.max(maxZ, pts[i + 1]);
  }
  return {
    id, lane, o, link, inner: false, turn: 0, pts: Float64Array.from(pts), cum: Float64Array.from(cum), ys: Float64Array.from(ys), len: cum[cum.length - 1], speed: like.speed, eased: Infinity, ease: like.speed, width: like.width, rank: like.rank,
    density: like.density, next: [], prev: [], conflicts: [], past: [], forks: [], forkTo: [], joins: [], joinAt: [], hold: 0.4, clear: 0, closed: false, turns: false, lights: [], feet: [], phase: -1, yields: false, alive: true, tile, minX, maxX, minZ, maxZ,
    rear: -1, front: -1, held: 0, over: 0, inbound: 0, claim: -1, mark: 0, seen: 0, count: 0, roll: 0, ob: -1,
  };
}

/** The part of a lane from `a` to `b` metres. */
function cutLane(l: Lane, a: number, b: number): { pts: number[]; ys: number[] } {
  const p = at(l, a);
  const pts = [p.x, p.z];
  const ys = [heightOn(l, a)];
  for (let i = 0; i < l.cum.length; i++)
    if (l.cum[i] > a + 0.02 && l.cum[i] < b - 0.02) {
      pts.push(l.pts[2 * i], l.pts[2 * i + 1]);
      ys.push(l.ys ? l.ys[i] : l.y);
    }
  const q = at(l, b);
  pts.push(q.x, q.z);
  ys.push(heightOn(l, b));
  return { pts, ys };
}

/** A smooth curve from one lane's end to another's start (a cubic whose handles reach for where the two lines meet), as flat points. */
export function curve(ax: number, az: number, adx: number, adz: number, bx: number, bz: number, bdx: number, bdz: number, reach = 0.4): number[] {
  const cx = bx - ax;
  const cz = bz - az;
  const chord = Math.hypot(cx, cz);
  const cross = adx * bdz - adz * bdx;
  let ha = chord * reach;
  let hb = chord * reach;
  if (Math.abs(cross) > 0.2) {
    const ta = (cx * bdz - cz * bdx) / cross; // along a to the meeting point
    const tb = (cx * adz - cz * adx) / cross; // back along b to it
    if (ta > 0.3 && -tb < -0.3 && ta < chord * 2 && tb < chord * 2) {
      ha = ta * 0.58;
      hb = tb * 0.58;
    }
  }
  const turn = Math.abs(Math.atan2(cross, adx * bdx + adz * bdz));
  const n = Math.max(2, Math.min(18, Math.ceil(Math.max(chord / 5, turn * 7))));
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const k0 = u * u * u;
    const k1 = 3 * u * u * t;
    const k2 = 3 * u * t * t;
    const k3 = t * t * t;
    out.push(k0 * ax + k1 * (ax + adx * ha) + k2 * (bx - bdx * hb) + k3 * bx, k0 * az + k1 * (az + adz * ha) + k2 * (bz - bdz * hb) + k3 * bz);
  }
  return out;
}

/** The slowest a car has to go on a polyline to corner in comfort. */
function cornerSpeed(pts: ArrayLike<number>, top: number): number {
  let v = top;
  for (let i = 2; i + 3 < pts.length; i += 2) {
    const ax = pts[i] - pts[i - 2];
    const az = pts[i + 1] - pts[i - 1];
    const bx = pts[i + 2] - pts[i];
    const bz = pts[i + 3] - pts[i + 1];
    const la = Math.hypot(ax, az);
    const lb = Math.hypot(bx, bz);
    const bend = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));
    if (bend < 0.02) continue;
    v = Math.min(v, Math.sqrt((CORNER * (la + lb)) / 2 / bend));
  }
  return Math.max(3.8, v);
}

/** A long way through a junction with one tight spot near its start is slow only there, not to its end. */
function easeOut(s: Seg, top: number): void {
  if (s.len < 20 || s.speed > 5) return;
  for (let i = 4; i + 3 < s.pts.length && s.cum[i / 2] < s.len - 8; i += 2) {
    const v = cornerSpeed(s.pts.subarray(i - 2), top);
    if (v < s.speed + 1.2) continue;
    s.eased = s.cum[i / 2];
    s.ease = v;
    return;
  }
}

interface End {
  lane: Lane;
  /** Metres into the lane where the node is. */
  s: number;
  dx: number;
  dz: number;
  /** How far to the right of the node the lane is. */
  off: number;
}
interface Arm {
  way: GraphWay;
  /** Unit vector away from the node. */
  dx: number;
  dz: number;
  ins: End[];
  outs: End[];
  trim: number;
  /** Which way along the way's own nodes the arm goes. */
  step: -1 | 1;
}
interface Move {
  from: End;
  to: End;
  a: Arm;
  b: Arm;
  turn: -1 | 0 | 1;
}
interface Cut {
  s: number;
  back: number;
  fore: number;
  node: number;
}

const wants = (tag: string, turn: number): boolean => (turn === 0 ? /through|none/.test(tag) || tag === '' : turn > 0 ? /right/.test(tag) : /left/.test(tag) && !/^reverse$/.test(tag));

/** The arms of the road at one node, with the lanes that come in and go out on each. */
function armsAt(x: number, z: number, uses: ReadonlyArray<{ way: GraphWay; i: number }>, byWay: ReadonlyMap<number, Lane[]>): Arm[] {
  const arms: Arm[] = [];
  for (const { way, i } of uses) {
    const lanes = byWay.get(way.id);
    if (!lanes) continue;
    const line = way.drawn ?? way.pts;
    const [ox, oz] = line[i];
    const arm = (j: number): Arm | null => {
      const q = line[j];
      if (!q) return null;
      const l = Math.hypot(q[0] - ox, q[1] - oz);
      if (l < 1e-6) return null;
      const a: Arm = { way, dx: (q[0] - ox) / l, dz: (q[1] - oz) / l, ins: [], outs: [], trim: 0, step: j > i ? 1 : -1 };
      arms.push(a);
      return a;
    };
    const before = arm(i - 1);
    const after = arm(i + 1);
    for (const l of lanes) {
      let v = -1;
      let best = 1e9;
      for (let j = 0; j < l.cum.length; j++) {
        const d = Math.hypot(l.pts[2 * j] - ox, l.pts[2 * j + 1] - oz);
        if (d < best) {
          best = d;
          v = j;
        }
      }
      if (best > 26) continue;
      // the lane's vertex belongs to this node when it lies square to the road there
      const ref = after ?? before;
      if (!ref) continue;
      const vx = l.pts[2 * v] - x;
      const vz = l.pts[2 * v + 1] - z;
      const bent = before && after ? 1 + (before.dx * after.dx + before.dz * after.dz) : 0;
      const [rx, rz] = (!before ? way.into : !after ? way.outOf : undefined) ?? [ref.dx, ref.dz];
      if (Math.abs((l.pts[2 * v] - ox) * rx + (l.pts[2 * v + 1] - oz) * rz) > 0.6 + best * (0.12 + bent * 1.2)) continue;
      const side = (dx: number, dz: number): Arm | null => (!before || !after ? ref.dx * dx + ref.dz * dz > 0 ? ref : null : before.dx * dx + before.dz * dz > after.dx * dx + after.dz * dz ? before : after);
      const s = l.cum[v];
      if (v > 0) {
        const ln = l.cum[v] - l.cum[v - 1] || 1;
        const dx = (l.pts[2 * v] - l.pts[2 * v - 2]) / ln;
        const dz = (l.pts[2 * v + 1] - l.pts[2 * v - 1]) / ln;
        side(-dx, -dz)?.ins.push({ lane: l, s, dx, dz, off: -vx * dz + vz * dx });
      }
      if (v < l.cum.length - 1) {
        const ln = l.cum[v + 1] - l.cum[v] || 1;
        const dx = (l.pts[2 * v + 2] - l.pts[2 * v]) / ln;
        const dz = (l.pts[2 * v + 3] - l.pts[2 * v + 1]) / ln;
        side(dx, dz)?.outs.push({ lane: l, s, dx, dz, off: -vx * dz + vz * dx });
      }
    }
  }
  for (const a of arms) {
    a.ins.sort((p, q) => p.lane.k - q.lane.k);
    a.outs.sort((p, q) => p.lane.k - q.lane.k);
  }
  return arms.filter((a) => a.ins.length || a.outs.length);
}

/** A turn sharper than this, in degrees, goes back the way it came. */
const BACK = 125;

const reachOf = (a: Arm): number => {
  let r = 0;
  for (const e of a.ins) r = Math.max(r, Math.abs(e.off) + e.lane.width / 2);
  for (const e of a.outs) r = Math.max(r, Math.abs(e.off) + e.lane.width / 2);
  return r;
};

function beyond(l: Lane, s: number, out: Spot): void {
  const c = Math.max(0, Math.min(l.len, s));
  along(l.pts, l.cum, c, out);
  out.x += out.dx * (s - c);
  out.z += out.dz * (s - c);
}

/** How far out along two arms that leave a node close together their lanes still overlap. */
function overlap(a: Arm, b: Arm): number {
  const p = spot();
  const q = spot();
  let far = 0;
  for (const [e, ein] of [...a.ins.map((v) => [v, true] as const), ...a.outs.map((v) => [v, false] as const)])
    for (const [f, fin] of [...b.ins.map((v) => [v, true] as const), ...b.outs.map((v) => [v, false] as const)])
      for (let t = MAX_FORK; t > far; t -= 2) {
        // from the far end in: a ramp leaves from the middle of the road and crosses its lanes before it is clear of them
        const sa = ein ? e.s - t : e.s + t;
        const sb = fin ? f.s - t : f.s + t;
        // a lane that ends sooner is taken to go straight on (the next way carries it)
        beyond(e.lane, sa, p);
        beyond(f.lane, sb, q);
        // the gap square to the lane: two cars side by side
        const gx = q.x - p.x;
        const gz = q.z - p.z;
        if (Math.abs(gx * p.dz - gz * p.dx) < CLASH_M + 0.3) far = t;
      }
  return far;
}

/** What the arrows of the lanes that leave on an arm say (null: nothing is painted there). */
function arrowsOf(b: Arm): (string | null)[] {
  const t = b.way.tags.oneway === 'yes' ? b.way.tags['turn:lanes']?.split('|') : undefined;
  const n = b.outs.length;
  return b.outs.map((e, k) => (t && t.length === n ? t[n - 1 - k].trim() : e.lane.want));
}
/** -1 for a lane that only turns left, 1 for one that only turns right, 0 for the others. */
const sideOf = (t: string | null): number => (t === null || wants(t, 0) ? 0 : /left/.test(t) ? -1 : /right/.test(t) ? 1 : 0);

/** Which lanes that come in on arm `a` may leave by which lanes, at a node with these arms. */
function movesFrom(a: Arm, arms: readonly Arm[]): Move[] {
  const out: Move[] = [];
  const n = a.ins.length;
  if (!n) return out;
  const opts: { b: Arm; th: number }[] = [];
  for (const b of arms) {
    if (b === a || !b.outs.length) continue;
    const th = (Math.atan2(-a.dx * b.dz + a.dz * b.dx, -(a.dx * b.dx + a.dz * b.dz)) * 180) / Math.PI;
    if (Math.abs(th) > 152) continue; // no U-turns
    opts.push({ b, th });
  }
  if (!opts.length) return out;
  // straight on: the same way if it does not bend hard, or the straightest arm
  let ahead: { b: Arm; th: number } | null = null;
  for (const o of opts) {
    const cost = Math.abs(o.th) - (o.b.way === a.way ? 25 : 0);
    if (Math.abs(o.th) < (o.b.way === a.way ? 70 : 42) && (!ahead || cost < Math.abs(ahead.th) - (ahead.b.way === a.way ? 25 : 0))) ahead = o;
  }
  if (!ahead && opts.length === 1 && arms.length === 2) ahead = opts[0]; // a road that bends into the next one
  const mid = ahead ? ahead.th : 0;
  const rights = opts.filter((o) => o !== ahead && o.th > mid);
  // the left lanes of a hotel's drive (a road with no name), where its two halves part a car's length before the big road: left means there, not back in round the end of the divider
  const inside = ahead !== null && !!ahead.b.outs.length && ahead.b.outs.every((e) => e.lane.len - e.s < 45);
  const painted = !a.way.tags.name && a.way.tags.oneway === 'yes' && /left/.test(a.way.tags['turn:lanes'] ?? '');
  const back = (o: { b: Arm; th: number }): boolean => o.th < -BACK && inside && painted && o.b.way.tags.oneway === 'yes';
  const lefts = opts.filter((o) => o !== ahead && o.th <= mid && !back(o));
  const oneway = a.way.tags.oneway === 'yes';
  const tag = oneway ? a.way.tags['turn:lanes'] : undefined;
  const tags = tag ? tag.split('|') : [];
  const tagOf = (k: number): string | null => (tags.length === n ? tags[n - 1 - k].trim() : a.ins[k].lane.want);
  const has = [lefts.length > 0, !!ahead, rights.length > 0];
  // the turns each lane may make
  const may: boolean[][] = a.ins.map((_, k) => {
    const t = tagOf(k);
    let m = t === null ? null : [has[0] && wants(t, -1), has[1] && wants(t, 0), has[2] && wants(t, 1)];
    if (m && !m[0] && !m[1] && !m[2]) m = has[1] ? [false, true, false] : null;
    if (m) return m;
    if (has[1]) return [has[0] && k === n - 1, true, has[2] && k === 0];
    // a T: the right half goes right, the left half left
    if (has[0] && has[2]) return n === 1 ? [true, false, true] : [k >= n / 2, false, k < n / 2];
    return [has[0], false, has[2]];
  });
  // a turn no lane is marked for belongs to the lane beside it
  if (has[2] && !may.some((m) => m[2])) may[0][2] = true;
  if (has[0] && !may.some((m) => m[0])) may[n - 1][0] = true;
  if (ahead) {
    const outs = ahead.b.outs;
    // a ramp that comes in beside a road going the same way joins its outer lanes on that side
    const d = ahead.b;
    const bend = Math.abs(ahead.th);
    const ramp = arms.some((c) => c !== a && c !== d && c.ins.length > 0 && bend > 3 && Math.abs((Math.atan2(-c.dx * d.dz + c.dz * d.dx, -(c.dx * d.dx + c.dz * d.dz)) * 180) / Math.PI) < bend);
    const fromRight = a.dz * d.dx - a.dx * d.dz > 0;
    const arrows = arrowsOf(d);
    const cost = (e: End, k: number, o: End): number => Math.abs(o.off - e.off) + (sideOf(tagOf(k)) !== sideOf(arrows[outs.indexOf(o)]) && arrows[outs.indexOf(o)] !== null && tagOf(k) !== null ? 9 : 0);
    const on = a.ins.map((_, k) => k).filter((k) => may[k][1]);
    const to = ramp ? null : inOrder(on.length, outs.length, (i, j) => (outs[j].lane === a.ins[on[i]].lane ? -20 : cost(a.ins[on[i]], on[i], outs[j])));
    on.forEach((k, i) => {
      const j = to ? to[i] : fromRight ? Math.min(k, outs.length - 1) : Math.max(0, outs.length - n + k);
      out.push({ from: a.ins[k], to: outs[j], a, b: ahead!.b, turn: 0 });
    });
  }
  for (const o of rights) {
    const from = a.ins.filter((_, k) => may[k][2]);
    from.forEach((e, j) => out.push({ from: e, to: o.b.outs[Math.min(j, o.b.outs.length - 1)], a, b: o.b, turn: 1 }));
  }
  for (const o of lefts) {
    const from = a.ins.filter((_, k) => may[k][0]).reverse();
    // into the lanes that go straight on, when the road turned into is only the inside of the junction
    const arrows = arrowsOf(o.b);
    const good = o.b.outs.filter((e, k) => e.lane.len - e.s > 45 || sideOf(arrows[k]) >= 0);
    const into = good.length ? good : o.b.outs;
    from.forEach((e, j) => out.push({ from: e, to: into[Math.max(0, into.length - 1 - j)], a, b: o.b, turn: -1 }));
  }
  return out;
}

/** Which of `m` lanes each of `n` lanes goes on in: never crossing each other, no two in one as long as there are enough, and with the least total `cost`. */
function inOrder(n: number, m: number, cost: (i: number, j: number) => number): number[] {
  const best = new Float64Array(n * m).fill(Infinity);
  const came = new Int32Array(n * m).fill(-1);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      let c = i ? Infinity : 0;
      for (let p = 0; i && p <= j; p++) {
        const d = best[(i - 1) * m + p] + (p === j ? 1000 : 0);
        if (d < c) {
          c = d;
          came[i * m + j] = p;
        }
      }
      best[i * m + j] = c + cost(i, j);
    }
  const to: number[] = new Array(n);
  let j = 0;
  for (let k = 1; n && k < m; k++) if (best[(n - 1) * m + k] < best[(n - 1) * m + j]) j = k;
  for (let i = n - 1; i >= 0; i--) {
    to[i] = j;
    j = came[i * m + j];
  }
  return to;
}

/** A road that gets wider: a lane nobody comes into straight on is reached from the one beside it. */
function widen(moves: Move[]): void {
  for (const m of [...moves]) {
    if (m.turn !== 0) continue;
    for (const to of m.b.outs) {
      if (moves.some((o) => o.to === to && o.turn === 0)) continue;
      let best: Move | null = null;
      for (const o of moves) if (o.turn === 0 && o.b === m.b && (!best || o.from.lane.rank > best.from.lane.rank || (o.from.lane.rank === best.from.lane.rank && Math.abs(o.from.off - to.off) < Math.abs(best.from.off - to.off)))) best = o;
      if (best && Math.abs(best.from.off - to.off) < 5.5) moves.push({ ...best, to });
    }
  }
}

const touching = (p: ArrayLike<number>, q: ArrayLike<number>, d: number): boolean => {
  const d2 = d * d;
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let j = 0; j < q.length; j += 2) {
    x0 = Math.min(x0, q[j]);
    x1 = Math.max(x1, q[j]);
    z0 = Math.min(z0, q[j + 1]);
    z1 = Math.max(z1, q[j + 1]);
  }
  for (let i = 0; i < p.length; i += 2) {
    if (p[i] < x0 - d || p[i] > x1 + d || p[i + 1] < z0 - d || p[i + 1] > z1 + d) continue; // nowhere near it: most
    for (let j = 0; j + 3 < q.length; j += 2) {
      const dx = q[j + 2] - q[j];
      const dz = q[j + 3] - q[j + 1];
      const t = Math.max(0, Math.min(1, ((p[i] - q[j]) * dx + (p[i + 1] - q[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
      const x = p[i] - q[j] - dx * t;
      const z = p[i + 1] - q[j + 1] - dz * t;
      if (x * x + z * z < d2) return true;
    }
  }
  return false;
};

/** Points no more than `step` apart along a polyline. */
function sampled(p: ArrayLike<number>, cum: ArrayLike<number>, step: number): number[] {
  const len = cum[cum.length - 1];
  const n = Math.max(1, Math.ceil(len / step));
  const out: number[] = [];
  const q = spot();
  for (let i = 0; i <= n; i++) {
    along(p, cum, (len * i) / n, q);
    out.push(q.x, q.z);
  }
  return out;
}

/**
 * Where a way simply goes on as another way with the same lanes, the lanes are one lane: the junctions further along then have the whole road to work with
 * (a slip road is often two or three ways in a row). Returns the lanes that are left.
 */
function chainRuns(lanes: Lane[], runs: ReadonlyMap<string, Lane[]>, byWay: Map<number, Lane[]>, uses: ReadonlyMap<number, { x: number; z: number; list: { way: GraphWay; i: number }[]; arms: number }>): Lane[] {
  const seams: { x: number; z: number; a: number; b: number }[] = [];
  for (const u of uses.values()) if (u.arms === 2 && u.list.length === 2) seams.push({ x: u.x, z: u.z, a: u.list[0].way.id, b: u.list[1].way.id });
  const runsOf = new Map<number, Lane[][]>();
  for (const r of runs.values()) {
    if (!r.length || Array.from(r).some((l) => !l)) continue;
    const list = runsOf.get(r[0].way) ?? [];
    list.push(r);
    runsOf.set(r[0].way, list);
  }
  const gone = new Set<Lane>();
  const into = new Map<Lane, Lane>();
  const fits = (r: Lane[], q: Lane[]): boolean => {
    if (r === q || r.length !== q.length) return false;
    for (let k = 0; k < r.length; k++) {
      if (!r[k] || !q[k] || r[k] === q[k]) return false; // the last seam of a ring is left open
      const a = at(r[k], r[k].len);
      const b = at(q[k], 0);
      if (Math.hypot(a.x - b.x, a.z - b.z) > 0.7 || a.dx * b.dx + a.dz * b.dz < 0.85) return false;
    }
    return true;
  };
  const real = (l: Lane): Lane => {
    let o = l;
    while (into.has(o)) o = into.get(o)!;
    return o;
  };
  for (const u of seams)
    for (const [p, q] of [[u.a, u.b], [u.b, u.a]])
      for (const r0 of runsOf.get(p) ?? []) {
        const r = r0.map(real);
        const e = at(r[0], r[0].len);
        if (Math.hypot(e.x - u.x, e.z - u.z) > 24) continue;
        for (const s0 of runsOf.get(q) ?? []) {
          const s = s0.map(real);
          if (!fits(r, s)) continue;
          r.forEach((l, k) => {
            const o = s[k];
            const pts = [...l.pts];
            const ys = l.ys ? [...l.ys] : l.cum.map(() => l.y);
            const n = pts.length;
            // the seam is one point: halfway between the two ends
            pts[n - 2] = (pts[n - 2] + o.pts[0]) / 2;
            pts[n - 1] = (pts[n - 1] + o.pts[1]) / 2;
            for (let i = 2; i < o.pts.length; i++) pts.push(o.pts[i]);
            for (let i = 1; i < o.cum.length; i++) ys.push(o.ys ? o.ys[i] : o.y);
            l.pts = pts;
            l.cum = cumOf(pts);
            l.ys = ys;
            l.len = l.cum[l.cum.length - 1];
            l.speed = Math.max(l.speed, o.speed);
            gone.add(o);
            into.set(o, l);
          });
          break;
        }
      }
  if (!gone.size) return lanes;
  for (const [way, list] of byWay) byWay.set(way, [...new Set(list.map(real))]);
  return lanes.filter((l) => !gone.has(l));
}

/** The lane graph of one tile, as steps so that a streamed district can spread the work over frames. */
export function* tileGraphSteps(input: TileInput): Generator<void, TileGraph, void> {
  const [x0, z0, x1, z1] = input.box;
  let lanes = input.lanes.map(readLane);
  const main = new Set(input.ways.filter((w) => w.k === 'road' && MAIN_ROAD.test(w.tags.name ?? '')).map((w) => w.id));
  for (const l of lanes) l.main = main.has(l.way);
  const byWay = new Map<number, Lane[]>();
  const runs = new Map<string, Lane[]>();
  for (const l of lanes) {
    let list = byWay.get(l.way);
    if (!list) byWay.set(l.way, (list = []));
    list.push(l);
    let run = runs.get(l.run);
    if (!run) runs.set(l.run, (run = []));
    run[l.k] = l;
  }
  for (const run of runs.values())
    run.forEach((l, k) => {
      l.right = run[k - 1] ?? null;
      l.left = run[k + 1] ?? null;
    });

  // ---- the nodes where something happens
  const uses = new Map<number, { x: number; z: number; list: { way: GraphWay; i: number }[]; arms: number }>();
  for (const w of input.ways) {
    if (w.k !== 'road' || !byWay.has(w.id)) continue;
    w.nodes.forEach((id, i) => {
      const p = w.pts[i];
      if (!p || p[0] < x0 || p[0] > x1 || p[1] < z0 || p[1] > z1) return;
      let u = uses.get(id);
      if (!u) uses.set(id, (u = { x: p[0], z: p[1], list: [], arms: 0 }));
      if (u.list.some((o) => o.way === w)) return;
      u.list.push({ way: w, i });
      u.arms += i > 0 && i < w.nodes.length - 1 ? 2 : 1;
    });
  }
  yield;
  lanes = chainRuns(lanes, runs, byWay, uses);
  const cuts = new Map<Lane, Cut[]>();
  const cutAt = (e: End, node: number, back: number, fore: number): void => {
    let list = cuts.get(e.lane);
    if (!list) cuts.set(e.lane, (list = []));
    let c = list.find((o) => o.node === node);
    if (!c) list.push((c = { s: e.s, back: 0, fore: 0, node }));
    c.back = Math.max(c.back, back);
    c.fore = Math.max(c.fore, fore);
  };
  const armsOf = new Map<number, Arm[]>();
  const armsFor = (node: number, u: { x: number; z: number; list: { way: GraphWay; i: number }[] }): Arm[] => {
    let a = armsOf.get(node);
    if (!a) armsOf.set(node, (a = armsAt(u.x, u.z, u.list, byWay)));
    return a;
  };
  // a big junction is four nodes: the arrows before it hold for the short roads inside it
  for (let pass = 0, more = true; more && pass < 4; pass++) {
    more = false;
    for (const [node, u] of uses) {
      if (u.arms <= 2) continue;
      const arms = armsFor(node, u);
      for (const a of arms) {
        const tag = a.way.tags.oneway === 'yes' ? a.way.tags['turn:lanes']?.split('|') : undefined;
        const n = a.ins.length;
        if (!(tag && tag.length === n) && !a.ins.some((e) => e.lane.want !== null)) continue;
        const go = movesFrom(a, arms);
        a.ins.forEach((e, k) => {
          const t = tag && tag.length === n ? tag[n - 1 - k].trim() : e.lane.want;
          if (t === null) return;
          for (const m of go) {
            if (m.from !== e || m.turn !== 0 || m.to.lane === e.lane || m.to.lane.want !== null || m.to.lane.len > 45 || (m.b.way.tags['turn:lanes'] && m.b.way.tags.oneway === 'yes')) continue;
            // a turn it could make here is done with
            const left = /left/.test(t) && !go.some((o) => o.from === e && o.turn === -1);
            const right = /right/.test(t) && !go.some((o) => o.from === e && o.turn === 1);
            m.to.lane.want = left ? (/through/.test(t) ? 'through;left' : 'left') : right ? (/through/.test(t) ? 'through;right' : 'right') : 'through';
            more = true;
          }
        });
      }
    }
    yield;
  }
  const moves: { m: Move; node: number }[] = [];
  let work = 0;
  for (const [node, u] of uses) {
    const single = u.list.length === 1;
    if (single && u.arms === 2) {
      // the middle of one way: only a change of cross-section ends a lane here
      const w = u.list[0].way;
      if (!byWay.get(w.id)!.some((l) => (Math.hypot(l.pts[0] - u.x, l.pts[1] - u.z) < 20 || Math.hypot(l.pts[l.pts.length - 2] - u.x, l.pts[l.pts.length - 1] - u.z) < 20))) continue;
    }
    const arms = armsFor(node, u);
    const all = arms.flatMap((a) => movesFrom(a, arms));
    widen(all);
    const own = all.filter((m) => m.from.lane === m.to.lane);
    const real = all.filter((m) => m.from.lane !== m.to.lane);
    if (!real.length && u.arms <= 2) continue;
    if (++work % 60 === 0) yield;
    const joint = u.arms <= 2;
    if (joint) {
      for (const m of real) {
        const gap = Math.hypot(m.from.lane.pts[m.from.lane.pts.length - 2] - m.to.lane.pts[0], m.from.lane.pts[m.from.lane.pts.length - 1] - m.to.lane.pts[1]);
        const t = gap < 0.06 ? 0 : Math.max(1.5, Math.min(14, gap * 3));
        cutAt(m.from, node, t, 0);
        cutAt(m.to, node, 0, t);
        moves.push({ m, node });
      }
      continue;
    }
    for (const a of arms) {
      let t = 1.5;
      for (const b of arms) {
        if (a === b) continue;
        const cos = a.dx * b.dx + a.dz * b.dz;
        const sin = Math.abs(a.dx * b.dz - a.dz * b.dx);
        if (cos < -0.8) continue; // the arm straight on
        if (cos > 0.72) t = Math.max(t, overlap(a, b) + 1.5);
        else t = Math.max(t, Math.min(MAX_TRIM, (reachOf(b) + Math.max(0, cos) * reachOf(a)) / Math.max(0.35, sin) + 2.4));
      }
      a.trim = t;
    }
    const paths = real.map((m) => {
      const p = at(m.from.lane, Math.max(0, m.from.s - m.a.trim));
      const q = at(m.to.lane, Math.min(m.to.lane.len, m.to.s + m.b.trim));
      const c = curve(p.x, p.z, p.dx, p.dz, q.x, q.z, q.dx, q.dz);
      return sampled(c, cumOf(c), 1.5);
    });
    const straight = own.map((m) => sampled(...(() => { const c = cutLane(m.from.lane, Math.max(0, m.from.s - m.a.trim), Math.min(m.from.lane.len, m.from.s + m.b.trim)).pts; return [c, cumOf(c)] as const; })(), 2));
    own.forEach((m, i) => {
      const hit =
        real.some((r) => r.from.lane === m.from.lane || r.to.lane === m.from.lane) ||
        paths.some((p) => touching(p, straight[i], CLASH_M)) ||
        own.some((o, j) => j !== i && o.from.lane.way !== m.from.lane.way && touching(straight[j], straight[i], CLASH_M));
      if (!hit) return;
      cutAt(m.from, node, m.a.trim, m.b.trim);
      moves.push({ m, node });
    });
    for (const m of real) {
      cutAt(m.from, node, m.a.trim, 0);
      cutAt(m.to, node, 0, m.b.trim);
      moves.push({ m, node });
    }
  }
  yield;

  // ---- the lights, and the painted stop lines before them
  const lightsOn = new Map<Lane, Light[]>();
  const tagged = new Map(input.nodes.map((n) => [n.id, n]));
  const crossingLines = new Map<Lane, number[]>();
  const painted = (n: GraphNode): boolean => n.tags.highway === 'crossing' && /traffic_signals|marked$|zebra|uncontrolled/.test(n.tags.crossing ?? '') && !/unmarked/.test(n.tags.crossing ?? '');
  /** How far on along its lane a car comes to the crosswalk at this point of the road: one at a slant is nearer on one side of it than on the other. */
  const slant = (n: GraphNode, e: End, x0: number, z0: number): number => {
    if (!n.axis && !n.moved) return 0;
    const p = at(e.lane, e.s);
    const axis = n.axis ?? [-p.dz, p.dx];
    const [x, z] = [x0 + (n.moved?.[0] ?? 0), z0 + (n.moved?.[1] ?? 0)];
    const square = p.dx * axis[1] - p.dz * axis[0];
    const on = ((x - p.x) * axis[1] - (z - p.z) * axis[0]) / square;
    return Math.abs(square) > 0.5 && Math.abs(on) < 16 ? on : 0;
  };
  for (const [node, u] of uses) {
    const n = tagged.get(node);
    if (!n) continue;
    const lit = n.tags.highway === 'traffic_signals';
    if (!lit && !painted(n)) continue;
    for (const a of armsAt(u.x, u.z, u.list, byWay)) {
      const phase = input.signals.phase(node, a.dx, a.dz);
      const paint = a.way.tags.oneway === 'yes' ? a.way.tags['turn:lanes']?.split('|') : undefined;
      // which lane of the road each is, the curb's first: one that comes up in two pieces (a drive joins it just before the light) is still one lane
      const place = a.ins.map((e) => e.lane.id.slice(e.lane.id.lastIndexOf('/')));
      const across = [...new Set(place)];
      const says = a.ins.map((e, k) => (paint?.length === across.length ? paint[across.length - 1 - across.indexOf(place[k])] : e.lane.want));
      for (const [k, e] of a.ins.entries()) {
        if (!lit) {
          const list = crossingLines.get(e.lane) ?? [];
          list.push(e.s + slant(n, e, u.x, u.z));
          crossingLines.set(e.lane, list);
          continue;
        }
        // on a two-way road the light is for the traffic toward the junction
        if (u.arms === 2 && a.way.tags.oneway !== 'yes') {
          const i = u.list[0].i;
          const w = u.list[0].way;
          const far = (step: number): number => {
            let d = 0;
            for (let j = i + step; w.pts[j]; j += step) {
              d += Math.hypot(w.pts[j][0] - w.pts[j - step][0], w.pts[j][1] - w.pts[j - step][1]);
              if ((uses.get(w.nodes[j])?.arms ?? 0) > 2) return d;
            }
            return 1e6 + d;
          };
          if (far(-a.step) > far(a.step)) continue;
        }
        const list = lightsOn.get(e.lane) ?? [];
        list.push({ s: e.s, phase, stage: input.signals.stage(node, e.dx, e.dz, /^(slight_|sharp_)?left$/.test(says[k]?.trim() ?? '')) });
        lightsOn.set(e.lane, list);
      }
    }
  }
  for (const [l, list] of lightsOn)
    for (const g of list) for (const c of crossingLines.get(l) ?? []) if (g.s - c > 2 && g.s - c < 45) g.s = Math.min(g.s, c - 2.4);

  // the first two cars at each light
  const stands: number[] = [];
  for (const [l, list] of lightsOn)
    for (const g of list)
      for (const back of [1, 3, 5, 9, 11]) {
        if (g.s < back) continue;
        const p = at(l, g.s - back);
        stands.push(p.x, p.z);
      }

  yield;

  // ---- lanes to segments
  const segs: Seg[] = [];
  const endOf = new Map<string, Seg>(); // lane id + node -> the segment that ends there
  const startOf = new Map<string, Seg>();
  const edgeEnds: Seg[] = [];
  const edgeStarts: Seg[] = [];
  // a lane beside the middle of a road that crosses the edge at a slant ends a little inside or outside it
  const onEdge = (x: number, z: number): boolean => Math.min(Math.abs(x - x0), Math.abs(x - x1), Math.abs(z - z0), Math.abs(z - z1)) < 20 || !!input.exit?.(x, z);
  for (const l of lanes) {
    const list = (cuts.get(l) ?? []).sort((p, q) => p.s - q.s);
    // two junctions close together share the road between them
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const lo = i ? list[i - 1].s : 0;
      c.back = Math.min(c.back, i ? Math.max(0, c.s - lo) * 0.45 : Math.max(0, c.s - 0.5));
      const hi = i < list.length - 1 ? list[i + 1].s : l.len;
      c.fore = Math.min(c.fore, i < list.length - 1 ? Math.max(0, hi - c.s) * 0.45 : Math.max(0, hi - c.s - 0.5));
    }
    let from = 0;
    let last: Cut | null = null;
    const piece = (a: number, b: number): Seg => {
      const c = cutLane(l, a, Math.max(b, a + 0.05));
      const s = makeSeg(`${l.id}@${a.toFixed(1)}`, input.id, c.pts, c.ys, l, a, false, l);
      s.speed = Math.min(l.speed, cornerSpeed(s.pts, l.speed));
      l.segs.push(s);
      segs.push(s);
      return s;
    };
    for (const c of list) {
      if (c.s - c.back > from + 0.02) {
        const s = piece(from, c.s - c.back);
        endOf.set(`${l.id}|${c.node}`, s);
        if (last) startOf.set(`${l.id}|${last.node}`, s);
        else if (onEdge(l.pts[0], l.pts[1])) edgeStarts.push(s);
      }
      from = c.s + c.fore;
      last = c;
    }
    if (l.len > from + 0.02) {
      const s = piece(from, l.len);
      if (last) startOf.set(`${l.id}|${last.node}`, s);
      else if (onEdge(l.pts[0], l.pts[1])) edgeStarts.push(s);
      if (onEdge(l.pts[l.pts.length - 2], l.pts[l.pts.length - 1])) edgeEnds.push(s);
    }
  }
  yield;

  // ---- the links
  const links: Seg[] = [];
  const linked = new Set<string>();
  for (const { m, node } of moves) {
    if (++work % 60 === 0) yield;
    const a = endOf.get(`${m.from.lane.id}|${node}`);
    const b = startOf.get(`${m.to.lane.id}|${node}`);
    if (!a || !b) continue;
    const key = `${a.id}>${b.id}`;
    if (linked.has(key)) continue;
    linked.add(key);
    join(a, b, m, links, input.id, stands);
  }
  const over = new Map<Seg, Seg[]>(); // a sweep -> the stretches before the junction it leaves out
  yield;
  const spent = sweepTurns(links, input.id, over, stands, new OnLanes(segs, links));
  yield;
  bridge(links, input.id, over, stands);
  yield;
  unswing(links, input.id, stands);
  yield;
  abreast(links);
  uncross(links);
  segs.push(...links);
  yield;

  // ---- lanes that stop short of the next one (the generator drops stretches under 6 m)
  const open = segs.filter((s) => !s.link && !s.next.length && !spent.has(s));
  const starts = segs.filter((s) => !s.link && !s.prev.length);
  for (const a of open) {
    const e = endSpot(a);
    let best: Seg | null = null;
    let bd = 22;
    for (const b of starts) {
      if (b.lane === a.lane) continue;
      const gx = b.pts[0] - e.x;
      const gz = b.pts[1] - e.z;
      const f = gx * e.dx + gz * e.dz;
      const side = Math.abs(gx * e.dz - gz * e.dx);
      if (f < -0.5 || f > 18 || side > 2 + f * 0.4) continue;
      const q = along(b.pts, b.cum, 0, spot());
      if (q.dx * e.dx + q.dz * e.dz < 0.75 || Math.abs(b.ys[0] - a.ys[a.ys.length - 1]) > 1) continue;
      const d = f + side * 2;
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    if (best) {
      const n = links.length;
      join(a, best, null, links, input.id);
      segs.push(...links.slice(n));
    }
  }
  yield;

  // ---- lights onto the segments
  for (const [l, list] of lightsOn)
    for (const g of list) {
      // the last segment that starts before the light, where a car can stand
      let on: Seg | null = null;
      for (const s of l.segs) if (s.o <= g.s + 0.5) on = s;
      if (!on || g.s - on.o < 0.5) {
        const i = on ? l.segs.indexOf(on) : 0;
        on = l.segs[i - 1] ?? on;
      }
      if (!on) continue;
      const s = Math.min(g.s - on.o, on.len);
      if (!on.lights.some((o) => Math.abs(o.s - s) < 3)) on.lights.push({ s, phase: g.phase, stage: g.stage });
    }
  // a turn that starts before the short stretch the light is on has it at its own start
  for (const [link, past] of over) {
    const a = link.prev[0];
    const g = past.find((p) => p.lights.length)?.lights[0];
    if (a && g && !a.lights.some((o) => a.len - o.s < 12)) a.lights.push({ s: a.len, phase: g.phase, stage: g.stage });
  }
  for (const s of segs) s.lights.sort((p, q) => p.s - q.s);
  // which light a link is behind: the last one before it, back through the short pieces of the same junction
  const past = new Set<Seg>();
  for (const s of links) {
    let p: Seg | undefined = s.prev[0];
    for (let hop = 0, d = 0; p && hop < 6 && d < 50; hop++) {
      if (p.lights.length) {
        const l = p.lights[p.lights.length - 1];
        s.phase = l.phase;
        // a lane with an arrow of its own only turns: straight on it would squeeze into the lane beside it
        if (s.turn === 0 && l.stage % 2 && s.prev[0].next.some((o) => o.turn < 0) && s.next[0]?.prev.some((o) => o !== s && o.turn === 0 && !past.has(o))) past.add(s);
        break;
      }
      d += p.len;
      p = p.prev.find((q) => q.turn === 0) ?? p.prev[0];
    }
  }
  for (const s of past) {
    s.prev[0].next.splice(s.prev[0].next.indexOf(s), 1);
    s.next[0].prev.splice(s.next[0].prev.indexOf(s), 1);
    links.splice(links.indexOf(s), 1);
    segs.splice(segs.indexOf(s), 1);
  }
  yield* standSteps(segs, () => merge(segs, new Set(edgeEnds), links, input.id, stands));
  // a light's stop line moves back with the place to wait; behind the lane's own start it is the lanes that lead there which wait for it
  for (const s of segs) {
    for (const l of s.lights) if (s.hold > 0.5 && l.s > s.len - s.hold) l.s = s.len - s.hold;
    const behind = s.lights.filter((l) => l.s < -0.5);
    if (!behind.length) continue;
    s.lights = s.lights.filter((l) => l.s >= -0.5);
    const l = behind[behind.length - 1];
    for (const p of s.prev) {
      const a = p.link ? p.prev[0] : p;
      if (p.link && p.phase < 0) p.phase = l.phase;
      // (one that also leads to a lane with a light of its own, an arrow say, goes by that)
      const another = a?.next.some((n) => (n.link ? n.next[0] : n) !== s && (n.link ? n.next[0] : n)?.lights.length);
      if (a && !a.link && !another && !a.lights.some((o) => a.len - a.hold - o.s < 12)) a.lights.push({ s: a.len - (a.hold > 0.5 ? a.hold : 0), phase: l.phase, stage: l.stage });
    }
  }
  const within = segs.filter((s) => s.inner || isInside(s));
  yield* clashSteps([...links, ...within]);
  for (const s of segs) {
    s.roll = roll(s.id);
    s.turns = s.next.length > 0 && s.next.every((n) => n.turn !== 0);
  }
  // the short stretch before a turning lane, too
  for (let pass = 0; pass < 3; pass++) for (const s of segs) if (!s.turns && s.next.length && s.next.every((n) => n.turns && (n.link || n.len < 60))) s.turns = true;
  // a stretch between two driveways is long enough to wait in; between the halves of a lit junction it never is
  for (const s of within) s.inner ||= s.prev.some((p) => p.conflicts.length > 0) && s.next.some((n) => n.conflicts.length > 0) && (s.len < 8 || s.prev.some((p) => p.phase >= 0) || s.next.some((n) => n.phase >= 0));
  const gone = input.exit ? new Set(edgeEnds.filter((s) => { const e = endSpot(s); return input.exit!(e.x, e.z); })) : undefined;
  return { id: input.id, box: input.box, lanes, segs, edgeEnds, edgeStarts, ...(gone?.size ? { exits: gone } : {}) };
}

const roll = (id: string): number => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const endSpot = (a: Seg): Spot => along(a.pts, a.cum, a.len, { x: 0, z: 0, dx: 1, dz: 0, i: a.cum.length - 2 });

/** Joins the end of `a` to the start of `b`: straight away when they touch, by a link otherwise. */
/** Left turns cut across early, so that those from opposite sides pass in front of each other; the later ones are for where cars stand at a light in the way. */
const LEFT_REACH = [0.2, 0.3, 0.4, 0.5];
/** `stands`: where cars wait at the lights (x, z, x, z, ...). */
function join(a: Seg, b: Seg, m: Move | null, links: Seg[], tile: string, stands: readonly number[] = [], turn: -1 | 0 | 1 = m ? m.turn : 0, road?: number[]): void {
  const p = endSpot(a);
  const q = along(b.pts, b.cum, 0, spot());
  if (Math.hypot(p.x - q.x, p.z - q.z) < 0.08) {
    a.next.push(b);
    b.prev.push(a);
    return;
  }
  const own = m && m.from.lane === m.to.lane;
  const c = own ? cutLane(a.lane!, a.o + a.len, b.o) : null;
  let pts = c ? c.pts : curve(p.x, p.z, p.dx, p.dz, q.x, q.z, q.dx, q.dz);
  if (road) pts = road;
  else if (!c && turn < 0) {
    let least = Infinity;
    for (const reach of LEFT_REACH) {
      const way = curve(p.x, p.z, p.dx, p.dz, q.x, q.z, q.dx, q.dz, reach);
      let n = 0;
      for (let i = 0; i < stands.length; i += 2) if (Math.abs(stands[i] - p.x) < 90 && Math.abs(stands[i + 1] - p.z) < 90 && touching([stands[i], stands[i + 1]], way, CLASH_M + 0.3)) n++;
      if (n >= least) continue;
      least = n;
      pts = way;
    }
  }
  const cum = cumOf(pts);
  const len = cum[cum.length - 1];
  const ya = a.ys[a.ys.length - 1];
  const yb = b.ys[0];
  const s = makeSeg(`${a.id}>${b.id}`, tile, pts, c ? c.ys : cum.map((v) => ya + ((yb - ya) * v) / (len || 1)), null, 0, true, a.lane!);
  s.turn = turn;
  s.speed = cornerSpeed(pts, Math.min(a.speed, b.speed) < 7 && s.turn === 0 ? Math.max(a.speed, 4) : a.lane!.speed);
  easeOut(s, a.lane!.speed);
  s.next.push(b);
  s.prev.push(a);
  a.next.push(s);
  b.prev.push(s);
  links.push(s);
}

/** Is the last light before the end of a stretch one for a turning lane? */
function onArrow(s: Seg): boolean {
  let q: Seg | undefined = s;
  for (let hop = 0; q && hop < 5; hop++) {
    if (q.lights.length) return q.lights[q.lights.length - 1].stage % 2 === 1;
    q = q.prev[0];
  }
  return false;
}

/** A lane that leads into a dead end goes on in the living one beside it, at the last junction where it can: nobody is sent into a lane that stops. */
function merge(segs: Seg[], edge: ReadonlySet<Seg>, links: Seg[], tile: string, stands: readonly number[]): void {
  const dead = new Set<Seg>();
  const left = new Map<Seg, number>();
  const todo = segs.filter((s) => s.closed || (!s.next.length && !edge.has(s)));
  const tried = new Set<string>();
  while (todo.length) {
    const s = todo.pop()!;
    if (dead.has(s)) continue;
    dead.add(s);
    for (const p of [...s.prev]) {
      if (p.link && p.turn === 0 && !s.link && s.lane) {
        const a = p.prev[0];
        const at = along(s.pts, s.cum, 0, spot());
        if (!a.next.some((n) => n !== p && !(n.link && n.turn) && !dead.has(n)) && !(onArrow(a) && a.next.some((n) => n !== p && !dead.has(n))))
          for (const l of [s.lane.left, s.lane.right]) {
            const b = l?.segs.find((o) => !dead.has(o) && Math.hypot(o.pts[0] - at.x, o.pts[1] - at.z) < 6);
            if (!b || tried.has(`${a.id}>${b.id}`)) continue;
            tried.add(`${a.id}>${b.id}`);
            const n = links.length;
            join(a, b, null, links, tile, stands);
            if (links.length === n) continue;
            links[n].phase = p.phase;
            segs.push(links[n]);
            left.set(a, (left.get(a) ?? a.next.length - 1) + 1);
            break;
          }
      }
      const n = (left.get(p) ?? p.next.length) - 1;
      left.set(p, n);
      if (n <= 0) todo.push(p);
    }
  }
}

/** A stretch between two junctions shorter than this is the inside of one big junction (two divided roads that cross meet at four nodes). */
const INSIDE_M = 22;
const INSIDE_LINK_M = 75;

const isInside = (s: Seg): boolean => !s.link && s.len < INSIDE_M && s.prev.length > 0 && s.next.length > 0 && s.prev.every((p) => p.link) && s.next.every((n) => n.link);

/** How far from the middle of a lane there is road for sure: half a lane and the gutter. */
const ON_LANE_M = 4;
/** Whether a turn keeps to where there are lanes, by squares of 32 m of the lanes as they were before the turns across a junction were drawn in one go. */
class OnLanes {
  private readonly cells = new Map<number, number[]>();
  constructor(...lists: (readonly Seg[])[]) {
    for (const list of lists) for (const s of list) for (let i = 0; i + 3 < s.pts.length; i += 2) {
      const [ax, az, bx, bz] = [s.pts[i], s.pts[i + 1], s.pts[i + 2], s.pts[i + 3]];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 32));
      let last = -1;
      for (let k = 0; k <= n; k++) {
        const key = this.key(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
        if (key === last) continue;
        last = key;
        const cell = this.cells.get(key);
        if (cell) cell.push(ax, az, bx, bz);
        else this.cells.set(key, [ax, az, bx, bz]);
      }
    }
  }
  private key(x: number, z: number): number { return Math.floor(x / 32) * 65536 + Math.floor(z / 32); }
  /** The metres of a way that lie off every lane. */
  astray(pts: ArrayLike<number>): number {
    let m = 0;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const [dx, dz] = [pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]];
      const long = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(long / 2.5));
      for (let k = 0; k < n; k++) if (!this.has(pts[i] + (dx * (k + 0.5)) / n, pts[i + 1] + (dz * (k + 0.5)) / n)) m += long / n;
    }
    return m;
  }
  private has(x: number, z: number): boolean {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      if ((i || j) && this.key(x + i * ON_LANE_M, z + j * ON_LANE_M) === this.key(x, z)) continue;
      const c = this.cells.get(this.key(x + i * ON_LANE_M, z + j * ON_LANE_M));
      if (c) for (let q = 0; q < c.length; q += 4) {
        const [dx, dz] = [c[q + 2] - c[q], c[q + 3] - c[q + 1]];
        const t = Math.max(0, Math.min(1, ((x - c[q]) * dx + (z - c[q + 1]) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - c[q] - dx * t, z - c[q + 1] - dz * t) < ON_LANE_M) return true;
      }
    }
    return false;
  }
}
/** How far before and behind its corner a turn that follows the street bends: the widest that stays on the road. */
const BENDS_M = [36, 28, 21, 15, 10];
/**
 * The way of a sweep that follows the street, for one whose smooth curve would go over the lot at the corner: the lanes as they are up to the corner `l`,
 * a bend, and the lanes behind it. `to`: the lane it ends in, which may be one beside the last of `after`.
 */
function alongStreet(before: readonly Seg[], l: Seg, after: readonly Seg[], to: Seg, on: OnLanes): number[] {
  const pts: number[] = [];
  const add = (s: Seg, dx = 0, dz = 0): void => {
    for (let i = 0; i < s.pts.length; i += 2) {
      const [x, z] = [s.pts[i] + dx, s.pts[i + 1] + dz];
      const n = pts.length;
      if (!n || Math.hypot(x - pts[n - 2], z - pts[n - 1]) > 0.3) pts.push(x, z);
    }
  };
  for (const s of before) add(s);
  const lead = pts.length ? cumOf(pts).at(-1)! : 0;
  const end = after.length ? endSpot(after[after.length - 1]) : endSpot(l);
  const [sx, sz] = [to.pts[0] - end.x, to.pts[1] - end.z];
  const half = Math.max(2, Math.floor(l.pts.length / 4) * 2);
  add({ ...l, pts: l.pts.slice(0, half) } as Seg);
  add({ ...l, pts: l.pts.slice(half) } as Seg, sx, sz);
  for (const s of after) add(s, sx, sz);
  const cum = cumOf(pts);
  const all = cum[cum.length - 1];
  const corner = lead + l.len / 2;
  let best: number[] = pts;
  let least = Infinity;
  for (const bend of BENDS_M) {
    const [s0, s1] = [Math.max(0, corner - bend), Math.min(all, corner + bend)];
    const p = along(pts, cum, s0, spot());
    const q = along(pts, cum, s1, spot());
    const way: number[] = [];
    for (let i = 0; i < cum.length && cum[i] < s0 - 0.5; i++) way.push(pts[i * 2], pts[i * 2 + 1]);
    way.push(...curve(p.x, p.z, p.dx, p.dz, q.x, q.z, q.dx, q.dz));
    for (let i = 0; i < cum.length; i++) if (cum[i] > s1 + 0.5) way.push(pts[i * 2], pts[i * 2 + 1]);
    const off = on.astray(way);
    if (off < least - 1) [best, least] = [way, off];
    if (off < 1) break;
  }
  return best;
}

/**
 * A left turn at a big junction goes over two or three of its nodes. Node by node it would be a stop-and-go of tight corners, so it is replaced by one sweep
 * from the lane before the junction to the lane after it.
 */
function sweepTurns(links: Seg[], tile: string, over: Map<Seg, Seg[]>, stands: readonly number[], on: OnLanes): Set<Seg> {
  const spent = new Set<Seg>(); // lanes inside the junction nobody needs any more
  /** How many lanes lie on the inner side of the turn. */
  const place = (s: Seg, turn: number): number => {
    let n = 0;
    for (let q = turn < 0 ? s.lane?.left : s.lane?.right; q && n < 12; q = turn < 0 ? q.left : q.right) n++;
    return n;
  };
  const plan: { from: Seg; to: Seg; past: Seg[]; turn: -1 | 0 | 1; before: Seg[]; corner: Seg; after: Seg[] }[] = [];
  const inside = isInside;
  const gone = new Set<Seg>();
  for (const l of [...links]) {
    if (l.turn === 0) continue;
    // back to where the traffic comes from, on to where it goes, straight over the other nodes
    const froms: { s: Seg; past: Seg[]; before: Seg[] }[] = [];
    const back = (s: Seg, d: number, hop: number, past: Seg[], before: Seg[]): void => {
      if (!inside(s) || hop > 3) {
        froms.push({ s, past, before });
        return;
      }
      for (const p of s.prev) if (p.turn === 0 && d + p.len < INSIDE_LINK_M) back(p.prev[0], d + p.len + s.len, hop + 1, [...past, s], [p, s, ...before]);
    };
    const tos: { s: Seg; d: number; after: Seg[] }[] = [];
    const ahead = (s: Seg, d: number, hop: number, after: Seg[]): void => {
      if (!inside(s) || hop > 3) {
        tos.push({ s, d, after });
        return;
      }
      // a lane that only turns off again is left for the one beside it
      let q: Seg = s;
      for (let i = 0; i < 6 && !q.next.some((n) => n.turn === 0); i++) {
        const r: Seg | undefined = q.lane?.right?.segs.find((o) => Math.abs(o.o - q.o) < 6 && isInside(o));
        if (!r) return;
        q = r;
      }
      for (const n of q.next) if (n.turn === 0 && d + n.len < INSIDE_LINK_M) ahead(n.next[0], d + n.len + q.len, hop + 1, [...after, q, n]);
    };
    back(l.prev[0], 0, 0, [], []);
    ahead(l.next[0], 0, 0, []);
    if (froms.length === 1 && tos.length === 1 && froms[0].s === l.prev[0] && tos[0].s === l.next[0]) continue;
    if (!froms.length || !tos.length) continue;
    // where the road gets wider behind the junction, a turn keeps to its inner side: the lanes that turn beside it need the others
    tos.sort((p, q) => p.d - q.d);
    const way = tos[0].s.lane?.way;
    tos.sort((p, q) => +(p.s.lane?.way !== way) - +(q.s.lane?.way !== way) || place(p.s, l.turn) - place(q.s, l.turn) || p.d - q.d);
    tos.length = 1;
    gone.add(l);
    for (const f of froms)
      for (const t of tos) {
        if (f.s !== t.s) plan.push({ from: f.s, to: t.s, past: f.past, turn: l.turn, before: f.before, corner: l, after: t.after });
      }
  }
  // two or three lanes that turn together each get a lane of their own on the other side, as far as there are any
  const groups = new Map<string, typeof plan>();
  for (const p of plan) {
    const key = `${p.from.lane?.way}|${p.turn}|${p.to.lane?.way}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  for (const list of groups.values()) {
    list.sort((p, q) => place(p.from, p.turn) - place(q.from, q.turn));
    let last: (typeof plan)[number] | null = null;
    for (const p of list) {
      if (last && last.from !== p.from && place(p.to, p.turn) <= place(last.to, p.turn)) {
        const next: Lane | null | undefined = p.turn < 0 ? last.to.lane?.right : last.to.lane?.left;
        const e = along(last.to.pts, last.to.cum, 0, spot());
        const beside: Seg | undefined = next?.segs.find((o) => !o.inner && Math.hypot(o.pts[0] - e.x, o.pts[1] - e.z) < 7);
        p.to = beside ?? last.to;
      }
      last = p;
      if (p.from.next.some((n) => n.link && n.next[0] === p.to)) continue;
      const n = links.length;
      join(p.from, p.to, null, links, tile, stands, p.turn);
      if (links.length === n) continue;
      const astray = on.astray(links[n].pts);
      if (astray > 2) {
        const way = alongStreet(p.before, p.corner, p.after, p.to, on);
        if (on.astray(way) < astray - 1) {
          const cut = links.pop()!;
          p.from.next.pop();
          p.to.prev.pop();
          join(p.from, p.to, null, links, tile, stands, cut.turn, way);
        }
      }
      const s = links[n];
      over.set(s, p.past);
      s.speed = cornerSpeed(s.pts, p.from.speed);
    }
  }
  for (const l of gone) {
    spent.add(l.prev[0]);
    l.prev[0].next = l.prev[0].next.filter((n) => n !== l);
    l.next[0].prev = l.next[0].prev.filter((p) => p !== l);
  }
  for (let i = links.length - 1; i >= 0; i--) if (gone.has(links[i])) links.splice(i, 1);
  return spent;
}

/**
 * The short piece of a road inside a junction often has fewer lanes on the map than the road before and behind it. Nobody squeezes into it: the lanes go
 * straight across to those on the other side.
 */
function bridge(links: Seg[], tile: string, over: Map<Seg, Seg[]>, stands: readonly number[]): void {
  const byWay = new Map<string, Seg[]>();
  for (const l of links) {
    if (l.turn !== 0 || !isInside(l.next[0]) || !l.prev[0].lane) continue;
    const key = `${l.prev[0].lane.run}|${l.next[0].lane!.run}`;
    const list = byWay.get(key);
    if (list) list.push(l);
    else byWay.set(key, [l]);
  }
  const uniq = (list: Seg[]): Seg[] => [...new Set(list)].sort((a, b) => a.lane!.k - b.lane!.k);
  const gone = new Set<Seg>();
  for (const list of byWay.values()) {
    const from = uniq(list.map((l) => l.prev[0]));
    const mid = uniq(list.map((l) => l.next[0]));
    const to = uniq(mid.flatMap((m) => m.next.filter((n) => n.turn === 0).map((n) => n.next[0])));
    if (from.length <= mid.length || to.length <= mid.length || new Set(to.map((b) => b.lane!.run)).size > 1 || from.some((a) => a.lights.length > 1)) continue;
    const off = to.map((b) => b.lane!.k - to[0].lane!.k);
    const at = inOrder(from.length, to.length, (i, j) => Math.abs(from[i].lane!.k - from[0].lane!.k - off[j]));
    from.forEach((a, i) => {
      const n = links.length;
      if (!a.next.some((l) => l.link && l.next[0] === to[at[i]])) join(a, to[at[i]], null, links, tile, stands);
      if (links.length > n) over.set(links[n], [mid[Math.min(i, mid.length - 1)]]);
    });
    for (const l of list) gone.add(l);
  }
  for (const l of gone) {
    l.prev[0].next = l.prev[0].next.filter((n) => n !== l);
    l.next[0].prev = l.next[0].prev.filter((n) => n !== l);
  }
  for (let i = links.length - 1; i >= 0; i--) if (gone.has(links[i])) links.splice(i, 1);
}

/**
 * Lanes that turn together into lanes beside each other keep their distance all the way round, so that their cars turn side by side: where two of them come
 * too close, the outer one is drawn along the inner one.
 */
function abreast(links: readonly Seg[]): void {
  const inward = (l: Lane | null | undefined, turn: number): Lane | null | undefined => (turn < 0 ? l?.left : l?.right);
  const by = new Map<Lane, Seg[]>();
  for (const l of links) {
    const from = l.prev[0]?.lane;
    if (l.turn !== 0 && from) by.set(from, [...(by.get(from) ?? []), l]);
  }
  const done = new Set<Seg>();
  const shape = (outer: Seg): void => {
    if (done.has(outer)) return;
    done.add(outer);
    const beside = inward(outer.prev[0].lane, outer.turn);
    const to = outer.next[0]?.lane;
    const inner = beside && (by.get(beside) ?? []).find((l) => l.turn === outer.turn && l !== outer && l.next[0]?.lane && to && inward(to, outer.turn) === l.next[0].lane);
    if (!inner) return;
    shape(inner);
    if (!touching(outer.pts, inner.pts, CLASH_M)) return;
    // the outer way's two ends as the inner way sees them: so far on, so far out; in between the one goes over into the other
    const o = spot();
    const end = (s: number, x: number, z: number): [number, number] => {
      along(inner.pts, inner.cum, s, o);
      return [(x - o.x) * o.dx + (z - o.z) * o.dz, (z - o.z) * o.dx - (x - o.x) * o.dz];
    };
    const n = outer.pts.length;
    const a = end(0, outer.pts[0], outer.pts[1]);
    const b = end(inner.len, outer.pts[n - 2], outer.pts[n - 1]);
    if (Math.sign(a[1]) !== Math.sign(b[1]) || Math.min(Math.abs(a[1]), Math.abs(b[1])) < CLASH_M || Math.max(Math.abs(a[0]), Math.abs(b[0]), Math.abs(a[1]), Math.abs(b[1])) > 9) return;
    const pts: number[] = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      along(inner.pts, inner.cum, inner.len * t, o);
      const f = t * t * (3 - 2 * t);
      const on = a[0] + (b[0] - a[0]) * f;
      const out = a[1] + (b[1] - a[1]) * f;
      pts.push(o.x + o.dx * on - o.dz * out, o.z + o.dz * on + o.dx * out);
    }
    if (touching(pts, inner.pts, CLASH_M)) return;
    const cum = cumOf(pts);
    const ya = outer.ys[0];
    const yb = outer.ys[outer.ys.length - 1];
    const g = makeSeg(outer.id, outer.tile, pts, cum.map((v) => ya + ((yb - ya) * v) / (cum[cum.length - 1] || 1)), null, 0, true, outer.prev[0].lane!);
    outer.pts = g.pts;
    outer.cum = g.cum;
    outer.ys = g.ys;
    outer.len = g.len;
    outer.minX = g.minX;
    outer.maxX = g.maxX;
    outer.minZ = g.minZ;
    outer.maxZ = g.maxZ;
    outer.speed = cornerSpeed(pts, outer.prev[0].speed);
  };
  for (const l of links) if (l.turn !== 0) shape(l);
}

/**
 * The lane a turn leads to can start in the middle of the crossing road, on the far side of the car: it would swing out over the lane beside it first.
 * Such a turn goes to the next stretch of that lane instead; where that is no better there is a slip road before the junction, and the turn is left out.
 */
function unswing(links: Seg[], tile: string, stands: readonly number[]): void {
  const drop = new Set<Seg>();
  const wrong = (a: Seg, b: Seg, turn: number): boolean => {
    const p = endSpot(a);
    const q = along(b.pts, b.cum, 0, spot());
    return ((q.z - p.z) * p.dx - (q.x - p.x) * p.dz) * turn < 0.5;
  };
  for (const l of [...links]) {
    const a = l.prev[0];
    const b = l.next[0];
    if (l.turn === 0 || l.len > 16 || a.next.length < 2 || b.prev.length < 2 || !wrong(a, b, l.turn)) continue;
    drop.add(l);
    const on = b.len < 16 ? b.next.find((n) => n.turn === 0) : undefined;
    const to = on ? (on.link ? on.next[0] : on) : undefined;
    if (!to || to === a || wrong(a, to, l.turn) || a.next.some((n) => n.next[0] === to)) continue;
    const n = links.length;
    join(a, to, null, links, tile, stands, l.turn);
    if (links.length === n) continue;
    links[n].speed = cornerSpeed(links[n].pts, a.speed);
  }
  for (const l of drop) {
    l.prev[0].next = l.prev[0].next.filter((n) => n !== l);
    l.next[0].prev = l.next[0].prev.filter((p) => p !== l);
  }
  for (let i = links.length - 1; i >= 0; i--) if (drop.has(links[i])) links.splice(i, 1);
}

/** Do two ways run across each other (their points as flat lists)? */
function crosses(p: ArrayLike<number>, q: ArrayLike<number>): boolean {
  for (let i = 0; i + 3 < p.length; i += 2)
    for (let j = 0; j + 3 < q.length; j += 2) {
      const rx = p[i + 2] - p[i];
      const rz = p[i + 3] - p[i + 1];
      const sx = q[j + 2] - q[j];
      const sz = q[j + 3] - q[j + 1];
      const k = rx * sz - rz * sx;
      if (Math.abs(k) < 1e-9) continue;
      const t = ((q[j] - p[i]) * sz - (q[j + 1] - p[i + 1]) * sx) / k;
      const u = ((q[j] - p[i]) * rz - (q[j + 1] - p[i + 1]) * rx) / k;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
    }
  return false;
}

/**
 * Two lanes of one road never cross in the junction: where two exits lie close together, the left lane takes the left one and the right lane the right
 * one. Of two ways that cross, the one that goes is the turn; but where both lanes turn that way, it is the way straight on. It goes only when its lane has
 * another way and its exit another way in (or leads nowhere).
 */
function uncross(links: Seg[]): void {
  const drop = new Set<Seg>();
  const byRun = new Map<string, Seg[]>();
  for (const l of links) {
    const lane = l.prev[0].lane;
    if (!lane) continue;
    const list = byRun.get(lane.run);
    if (list) list.push(l);
    else byRun.set(lane.run, [l]);
  }
  for (const list of byRun.values())
    for (const l of list)
      for (const r of list) {
        if (drop.has(l) || l.next[0] === r.next[0] || l.prev[0].lane!.k <= r.prev[0].lane!.k || (l.turn === 0 && r.turn === 0)) continue;
        const p = endSpot(l.prev[0]);
        const q = endSpot(r.prev[0]);
        if (Math.abs((q.x - p.x) * p.dx + (q.z - p.z) * p.dz) > 12 || !crosses(l.pts, r.pts)) continue;
        const both = l.turn === 0 ? l.prev[0].next.some((n) => n.turn === r.turn) : r.turn === 0 && r.prev[0].next.some((n) => n.turn === l.turn);
        for (const o of (l.turn === 0) === both ? [l, r] : [r, l]) {
          if (drop.has(o) || o.prev[0].next.length < 2 || (o.next[0].prev.length < 2 && o.next[0].next.length)) continue;
          drop.add(o);
          o.prev[0].next = o.prev[0].next.filter((n) => n !== o);
          o.next[0].prev = o.next[0].prev.filter((n) => n !== o);
          break;
        }
      }
  for (let i = links.length - 1; i >= 0; i--) if (drop.has(links[i])) links.splice(i, 1);
}

const cutPts = (g: Seg, a: number, b: number): number[] => {
  const out: number[] = [];
  const q = spot();
  const n = Math.max(1, Math.ceil((b - a) / 1.2));
  for (let i = 0; i < n; i++) {
    along(g.pts, g.cum, a + ((b - a) * i) / n, q);
    out.push(q.x, q.z);
  }
  return out;
};
/** The piece of a segment nearest a point. */
const nearSpot = (g: Seg, x: number, z: number, out: Spot): void => {
  let best = Infinity;
  for (let s = 0; s <= g.len; s += Math.min(3, Math.max(0.5, g.len / 4))) {
    along(g.pts, g.cum, s, nearTmp);
    const d = (nearTmp.x - x) ** 2 + (nearTmp.z - z) ** 2;
    if (d < best) {
      best = d;
      out.x = nearTmp.x;
      out.z = nearTmp.z;
      out.dx = nearTmp.dx;
      out.dz = nearTmp.dz;
    }
  }
};
const nearTmp: Spot = spot();
const STAND_M = 5.2;

/** Finds, for every lane that meets a junction, where a waiting car is clear of everybody else's way. */
function* standSteps(segs: Seg[], mend: () => void): Generator<void, void, void> {
  const SIZE = 4;
  const grid = new Map<number, number[]>(); // a cell -> x, z, segment, is it near the segment's start, ...
  const key = (cx: number, cz: number): number => (cx + 8192) * 16384 + (cz + 8192);
  const put = (i: number): void => {
    const p = sampled(segs[i].pts, segs[i].cum, 1.6);
    for (let j = 0; j < p.length; j += 2) {
      const k = key(Math.floor(p[j] / SIZE), Math.floor(p[j + 1] / SIZE));
      const l = grid.get(k);
      const early = j * 0.8 < 14 ? 1 : 0;
      if (l) l.push(p[j], p[j + 1], i, early);
      else grid.set(k, [p[j], p[j + 1], i, early]);
    }
  };
  for (let i = 0; i < segs.length; i++) {
    if (i % 90 === 89) yield;
    put(i);
  }
  const q = spot();
  const kin = new Set<Seg>();
  const busyAt = (w0: Seg, s0: number, front: boolean): boolean => {
    let w = w0;
    let s = s0;
    // a car longer than the stretch stands in the one before (or after) it, too
    for (let hop = 0; s < 0 && w.prev.length && hop < 8; hop++) {
      w = w.prev[0];
      s += w.len;
    }
    for (let hop = 0; s > w.len && w.next.length && hop < 8; hop++) {
      s -= w.len;
      w = w.next[0];
    }
    if (s < 0 || s > w.len) return false;
    along(w.pts, w.cum, s, q);
    const cx = Math.floor(q.x / SIZE);
    const cz = Math.floor(q.z / SIZE);
    for (let u = cx - 1; u <= cx + 1; u++)
      for (let v = cz - 1; v <= cz + 1; v++) {
        const l = grid.get(key(u, v));
        if (!l) continue;
        for (let n = 0; n < l.length; n += 4) {
          if ((l[n] - q.x) ** 2 + (l[n + 1] - q.z) ** 2 > 2.2 * 2.2) continue;
          const o = segs[l[n + 2]];
          if (o === w || o === w0 || kin.has(o) || (o.lane && o.lane.way === w0.lane!.way) || (!front && o.next.includes(w0)) || (front && w.next.includes(o)) || o.next.includes(w) || Math.abs(o.ys[0] - w.ys[0]) > 2.5) continue;
          if (!o.link && !(front && l[n + 3]) && (o.rank < w.rank || (o.rank === w.rank && o.id > w.id))) continue; // the smaller road waits further back
          return true;
        }
      }
    return false;
  };
  yield;
  // two directions drawn into each other: only one of the two lanes is driven
  const other = spot();
  for (const w of segs) {
    if (w.link || !w.lane!.right || w.lane!.left) continue;
    for (let s = 1; s < w.len && !w.closed; s += 3) {
      along(w.pts, w.cum, s, q);
      const l = grid.get(key(Math.floor(q.x / SIZE), Math.floor(q.z / SIZE)));
      for (let n = 0; l && n < l.length; n += 4) {
        const o = segs[l[n + 2]];
        if (o === w || o.link || o.closed || o.lane!.way === w.lane!.way || (l[n] - q.x) ** 2 + (l[n + 1] - q.z) ** 2 > 2 * 2 || Math.abs(o.ys[0] - w.ys[0]) > 2.5) continue;
        nearSpot(o, q.x, q.z, other);
        if (other.dx * q.dx + other.dz * q.dz > -0.7) continue;
        if (!o.lane!.left && o.lane!.right && o.rank <= w.rank && o.id > w.id) o.closed = true;
        else w.closed = true;
        break;
      }
    }
  }
  yield;
  const had = segs.length;
  mend();
  for (let i = had; i < segs.length; i++) put(i);
  yield;
  for (let i = 0; i < segs.length; i++) {
    if (i % 40 === 39) yield;
    const w = segs[i];
    if (w.link) continue;
    for (const front of [false, true]) {
      const near = front ? w.next : w.prev;
      if (!near.length) continue;
      const most = front ? 22 : Math.min(22, w.len - STAND_M - 0.5);
      if (most < 1) continue;
      kin.clear();
      for (const n of near) kin.add(n);
      let b = front ? 0.4 : 0;
      let ok = 0; // how much of a car's length is clear so far
      let at0 = b;
      for (; b <= most + STAND_M && ok < STAND_M; b += 1) {
        if (busyAt(w, front ? w.len - b : b, front)) {
          ok = 0;
          at0 = b + 1;
        } else ok += 1;
      }
      if (ok < STAND_M || at0 > most) {
        if (w.len < 45 && w.len > 1) w.inner = true; // it lies in somebody else's way from end to end: nobody waits here
        continue;
      }
      if (front) {
        w.hold = at0;
        if (at0 >= w.len && w.len < 45 && w.len > 1) w.inner = true; // whoever waits for what is after it waits before it
      } else w.clear = at0;
    }
  }
}

/** Do two ways start next to each other and go the same way? */
function sideBySide(a: Seg, b: Seg): boolean {
  const p = along(a.pts, a.cum, 0, spot());
  const q = along(b.pts, b.cum, 0, spot());
  return p.dx * q.dx + p.dz * q.dz > 0.9 && Math.hypot(p.x - q.x, p.z - q.z) < 9;
}
/** How far before their common end two ways come too close for two cars, along each. `p` and `q` are their points. */
function shared(a: Seg, b: Seg, p: number[], q: number[]): [number, number] {
  const from = (u: number[], w: number[], len: number): number => {
    for (let i = 0; i < u.length; i += 2)
      for (let j = 0; j < w.length; j += 2) if (Math.hypot(u[i] - w[j], u[i + 1] - w[j + 1]) < CLASH_M) return len * (1 - i / (u.length - 2));
    return 0;
  };
  return [from(p, q, a.len), from(q, p, b.len)];
}

/** How far along `g` the last spot is that comes too close to the way `w`. `mine` are the points of `g`, `all` those with where a car waits before it and stands after it. */
function lastTouch(g: Seg, mine: readonly number[], all: readonly number[], w: readonly number[]): number {
  if (!g.link) return Infinity;
  const step = g.len / Math.max(1, mine.length / 2 - 1);
  const first = g.prev[0].hold > 0.5 ? cutPts(g.prev[0], Math.max(0, g.prev[0].len - g.prev[0].hold), g.prev[0].len).length : 0;
  for (let i = all.length - 2; i >= 0; i -= 2)
    for (let j = 0; j < w.length; j += 2)
      if ((all[i] - w[j]) ** 2 + (all[i + 1] - w[j + 1]) ** 2 < 2.6 * 2.6) return i >= first + mine.length ? Infinity : Math.max(0, ((i - first) / 2 + 1) * step);
  return 0;
}

/** Works out which links clash, which share their first metres, and which give way. */
function* clashSteps(links: Seg[]): Generator<void, void, void> {
  const CELL = 6;
  const grid = new Map<string, number[]>();
  // a way through starts where the car waits and ends where it is out of everybody's way
  const pts = links.map((s) => {
    const out = sampled(s.pts, s.cum, 1.2);
    if (!s.link) return out;
    const a = s.prev[0];
    const b = s.next[0];
    const before = a.hold > 0.5 ? cutPts(a, Math.max(0, a.len - a.hold), a.len) : [];
    const after = b.clear > 0.5 ? cutPts(b, 0, b.clear) : [];
    return [...before, ...out, ...after];
  });
  const own = links.map((s) => sampled(s.pts, s.cum, 1.2));
  pts.forEach((p, i) => {
    const seen = new Set<string>();
    for (let j = 0; j < p.length; j += 2) {
      const key = `${Math.floor(p[j] / CELL)},${Math.floor(p[j + 1] / CELL)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let l = grid.get(key);
      if (!l) grid.set(key, (l = []));
      l.push(i);
    }
  });
  yield;
  const near = new Set<number>();
  for (let i = 0; i < links.length; i++) {
    if (i % 50 === 49) yield;
    const a = links[i];
    const p = pts[i];
    near.clear();
    let was = '';
    for (let j = 0; j < p.length; j += 2) {
      const cx = Math.floor(p[j] / CELL);
      const cz = Math.floor(p[j + 1] / CELL);
      const key = `${cx},${cz}`;
      if (key === was) continue;
      was = key;
      for (let u = cx - 1; u <= cx + 1; u++) for (let v = cz - 1; v <= cz + 1; v++) for (const o of grid.get(`${u},${v}`) ?? []) if (o > i) near.add(o);
    }
    for (const o of near) {
      const b = links[o];
      if (Math.abs(a.ys[0] - b.ys[0]) > 2.5 || a.next.includes(b) || b.next.includes(a) || a.next.some((v) => v.next.includes(b)) || b.next.some((v) => v.next.includes(a))) continue;
      if (a.link && b.link && a.prev[0] === b.prev[0]) {
        // they leave one lane together: how far do they still share it?
        let to = 0;
        const u = own[i];
        const q = own[o];
        for (let j = 0; j < u.length; j += 2) if (Math.hypot(u[j] - q[Math.min(j, q.length - 2)], u[j + 1] - q[Math.min(j + 1, q.length - 1)]) < CLASH_M) to = (a.len * j) / (u.length - 2);
        a.forks.push(b);
        a.forkTo.push(to);
        b.forks.push(a);
        b.forkTo.push(to);
        continue;
      }
      if (a.link && b.link && a.next[0] === b.next[0] && sideBySide(a, b)) {
        const [ma, mb] = shared(a, b, own[i], own[o]);
        a.joins.push(b);
        a.joinAt.push(ma);
        b.joins.push(a);
        b.joinAt.push(mb);
        continue;
      }
      // two lanes beside each other on the same road go off together, if a little close
      const u = a.link && b.link && (a.turn !== 0 || b.turn !== 0) ? a.prev[0]?.lane : null;
      const v = u ? b.prev[0]?.lane : null;
      if (touching(p, pts[o], u && v && (u.left === v || u.right === v) ? 2 : CLASH_M)) {
        a.conflicts.push(b);
        a.past.push(lastTouch(b, own[o], pts[o], p));
        b.conflicts.push(a);
        b.past.push(lastTouch(a, own[i], p, pts[o]));
      }
    }
  }
  for (const a of links)
    a.yields = a.link && a.conflicts.some((b) => {
      if (a.phase >= 0 && b.phase >= 0 && a.phase !== b.phase) return false; // the lights keep them apart
      if (a.phase < 0 && b.phase >= 0 && b.turn === 0) return true;
      if (b.rank !== a.rank && !(a.phase >= 0 && a.phase === b.phase)) return b.rank > a.rank;
      if (a.turn !== b.turn) return a.turn === -1 || (a.turn === 1 && b.turn === 0);
      return a.turn !== 0 || a.phase < 0; // nobody has the right of way: everybody looks first
    });
}

export function tileGraph(input: TileInput): TileGraph {
  const g = tileGraphSteps(input);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

/** Unloads and loads tiles into one graph: the lanes that cross a tile's edge are joined to the next tile's. */
export interface LaneNet {
  tiles: Map<string, TileGraph>;
  add(t: TileGraph): void;
  remove(id: string): void;
  /** Segments near a point (every one whose rectangle, widened by `r`, holds it), written into `out`; returns how many. */
  near(x: number, z: number, r: number, out: Seg[]): number;
  /** Goes up every time the tiles change. */
  version: number;
}

const CELL = 48;
export function createLaneNet(): LaneNet {
  const tiles = new Map<string, TileGraph>();
  const grid = new Map<number, Seg[]>();
  const key = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
  const cellsOf = (s: Seg, f: (k: number) => void): void => {
    for (let cx = Math.floor(s.minX / CELL); cx <= Math.floor(s.maxX / CELL); cx++) for (let cz = Math.floor(s.minZ / CELL); cz <= Math.floor(s.maxZ / CELL); cz++) f(key(cx, cz));
  };
  let stamp = 0;
  const heading = (s: Seg, end: boolean): Spot => (end ? endSpot(s) : along(s.pts, s.cum, 0, spot()));
  const joinEdges = (a: TileGraph, b: TileGraph): void => {
    if (!b.edgeStarts.length) return;
    const index = new Map<string, Seg[]>();
    const cell = (x: number, z: number): string => `${Math.round(x)},${Math.round(z)}`;
    for (const s of b.edgeStarts) {
      const k = cell(s.pts[0], s.pts[1]);
      const l = index.get(k);
      if (l) l.push(s);
      else index.set(k, [s]);
    }
    for (const e of a.edgeEnds) {
      const p = heading(e, true);
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++)
          for (const s of index.get(cell(p.x + dx, p.z + dz)) ?? []) {
            if (Math.hypot(s.pts[0] - p.x, s.pts[1] - p.z) > 0.08 || e.next.includes(s)) continue;
            const q = heading(s, false);
            if (q.dx * p.dx + q.dz * p.dz < 0.5) continue;
            e.next.push(s);
            s.prev.push(e);
          }
    }
  };
  const net: LaneNet = {
    tiles,
    version: 0,
    add(t) {
      if (tiles.has(t.id)) net.remove(t.id);
      for (const o of tiles.values()) {
        joinEdges(t, o);
        joinEdges(o, t);
      }
      tiles.set(t.id, t);
      for (const s of t.segs)
        cellsOf(s, (k) => {
          const l = grid.get(k);
          if (l) l.push(s);
          else grid.set(k, [s]);
        });
      net.version++;
      markAlive(tiles);
    },
    remove(id) {
      const t = tiles.get(id);
      if (!t) return;
      tiles.delete(id);
      const gone = new Set(t.segs);
      const keys = new Set<number>();
      for (const s of t.segs) {
        cellsOf(s, (k) => keys.add(k));
        for (const n of s.next) if (!gone.has(n)) n.prev = n.prev.filter((p) => !gone.has(p));
        for (const p of s.prev) if (!gone.has(p)) p.next = p.next.filter((n) => !gone.has(n));
      }
      for (const k of keys) {
        const l = grid.get(k)!.filter((s) => !gone.has(s));
        if (l.length) grid.set(k, l);
        else grid.delete(k);
      }
      // a tile that comes back is a new build: nothing here may point at the old one
      for (const s of t.edgeEnds) s.next = [];
      for (const s of t.edgeStarts) s.prev = [];
      net.version++;
      markAlive(tiles);
    },
    near(x, z, r, out) {
      let n = 0;
      stamp++;
      for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
        for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
          const l = grid.get(key(cx, cz));
          if (!l) continue;
          for (let i = 0; i < l.length; i++) {
            const s = l[i];
            if (s.seen === stamp) continue;
            s.seen = stamp;
            if (x < s.minX - r || x > s.maxX + r || z < s.minZ - r || z > s.maxZ + r) continue;
            out[n++] = s;
          }
        }
      return n;
    },
  };
  return net;
}

/** A segment is alive when a car on it can go on for good, or out over the edge of what is loaded; the others only lead to a dead end. */
function markAlive(tiles: ReadonlyMap<string, TileGraph>): void {
  const dead: Seg[] = [];
  const boxes = [...tiles.values()].map((t) => t.box);
  for (const t of tiles.values()) {
    const edge = new Set(t.edgeEnds);
    for (const s of t.segs) {
      s.alive = true;
      s.mark = s.next.length;
      if (s.closed) {
        dead.push(s);
        continue;
      }
      if (s.next.length || t.exits?.has(s)) continue;
      const e = endSpot(s);
      const x = e.x + e.dx * 25;
      const z = e.z + e.dz * 25;
      if (!edge.has(s) || boxes.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) dead.push(s);
    }
  }
  while (dead.length) {
    const s = dead.pop()!;
    if (!s.alive) continue;
    s.alive = false;
    for (const p of s.prev) if (--p.mark <= 0 && p.alive) dead.push(p);
  }
}
