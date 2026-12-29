// Solid boxes kept out of the traffic lanes. A building's solids are upright, axis-aligned boxes (buildingGen.footprintBoxes), so on an angled
// wall they stick out past it in steps, and some mapped driveways run under a canopy or through an outline. Here a box is cut back wherever it
// reaches a lane: only there, in rows, so a box nowhere near a road is left whole. Pure: world metres in, boxes out.

/** A lane's middle line, x,z pairs in world metres (streaming/paths.ts, MetaLaneInput). */
export interface LaneLine {
  points: readonly number[];
  width: number;
  y: number;
  /** Its height at each point, where it climbs. */
  ys?: readonly number[];
}

/** How far a stretch of a sloping lane may climb and still be kept clear at one height. */
const STEP_UP = 0.5;
/** A sloping lane in level stretches, each at its own middle height: at one height a ramp was clear of nothing, or of what stands far over its foot. */
export function levelPieces<T extends LaneLine>(l: T): T[] {
  const { points: p, ys } = l;
  if (!ys) return [l];
  const out: T[] = [];
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [from, to] = [ys[i / 2], ys[i / 2 + 1]];
    const n = Math.max(1, Math.ceil(Math.abs(to - from) / STEP_UP));
    const at = (k: number): [number, number] => [p[i] + ((p[i + 2] - p[i]) * k) / n, p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / n];
    for (let k = 0; k < n; k++) out.push({ ...l, points: [...at(k), ...at(k + 1)], y: from + ((to - from) * (k + 0.5)) / n, ys: undefined });
  }
  return out;
}

/** [x0, x1, z0, z1] */
export type Box = [number, number, number, number];
/** [x0, x1, z0, z1, y0, top] */
export type Piece = [number, number, number, number, number, number];

/** No wall comes nearer a lane's middle than the lane's edge, or this for the wide one-lane roads (a car is 2 m wide). */
export const LANE_HALF_MAX = 1.75;
export const clearOf = (width: number): number => Math.min(width / 2, LANE_HALF_MAX);
/** A post or a trunk is in the way nearer than this: half a car and the post, the cars lane's own line (stripRoads.district.ts LANE_CLEAR). */
export const POST_CLEAR = 1.4;
/** A box no bigger than this each way is a post: it stays whole or goes, it is never cut into slivers. */
export const POST_SIDE = 1.3;
/** What a truck needs: a building that a lane reaches is opened up to this height over the road, and stays whole above it. */
export const HEADROOM = 4.5;

/** Below this over a lane is ground (paving, kerbs): a raised lane leaves it to whatever carries it. */
export const FLOOR = 0.3;
/** A lane this high is on a bridge or its ramp. */
const RAISED = 1.5;
const CELL = 16;
/** The heights a lane keeps clear: from the ground (or a raised lane's floor) to a truck's roof. */
const band = (y: number): [number, number] => [y < 1 ? -Infinity : y + FLOOR, y + HEADROOM];
/** The height of a row where a box is cut, the grid its cut ends snap to (so rows merge again), and the narrowest piece kept. */
const ROW = 1;
const SNAP = 0.5;
const SLIVER = 0.4;

interface Seg {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  r: number;
  y: number;
}

/** One stretch of a lane: `lane` numbers its middle line, `at` is how far along that line it begins, `r` how far it is kept clear. */
export interface LaneSeg extends Seg {
  lane: number;
  at: number;
  len: number;
}

export interface LaneIndex {
  add(lanes: readonly LaneLine[]): void;
  /** The box's ground plan, or what is left of it beside the lanes that reach it between y0 and top. A post stands or goes whole (POST_CLEAR). */
  clear(box: Box, y0: number, top: number): Box[];
  /** The box from y0 to top, or what is left of it: cut back beside each lane up to HEADROOM over it, whole above and below. */
  cut(box: Box, y0: number, top: number): Piece[];
  /** Whether a post or a trunk of `radius` at (x, z) would stand in a lane. */
  blocks(x: number, z: number, radius?: number): boolean;
  /** The height of the lowest raised road within `reach` of (x, z), past its lanes' own width: Infinity where there is only sky. */
  over(x: number, z: number, reach: number): number;
  /** Whether any lane comes near a box at all: a quick no for most of what a district draws (nothing is made to answer it). */
  touches(x0: number, x1: number, z0: number, z1: number): boolean;
  /** The stretches of lane that reach a box. */
  segments(x0: number, x1: number, z0: number, z1: number): LaneSeg[];
  /** Whether (x, z) is inside some lane's clear width, by `margin` or more. */
  inside(x: number, z: number, margin: number): boolean;
}

/** The x range a disc of radius `r` moving along the segment covers inside the band z0..z1, or null. */
export function reach(s: { ax: number; az: number; bx: number; bz: number; r: number }, z0: number, z1: number): [number, number] | null {
  const dz = s.bz - s.az;
  // the part of the segment within r of the band
  let t0 = 0;
  let t1 = 1;
  if (Math.abs(dz) < 1e-9) {
    if (s.az <= z0 - s.r || s.az >= z1 + s.r) return null;
  } else {
    const a = (z0 - s.r - s.az) / dz;
    const b = (z1 + s.r - s.az) / dz;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 >= t1) return null;
  }
  // the disc's half width in the band: concave along the segment, so a ternary search finds each side's furthest point
  const edge = (t: number, side: 1 | -1): number => {
    const x = s.ax + (s.bx - s.ax) * t;
    const z = s.az + dz * t;
    const off = Math.max(z0 - z, 0, z - z1);
    return side * x + Math.sqrt(Math.max(0, s.r * s.r - off * off));
  };
  const far = (side: 1 | -1): number => {
    let lo = t0;
    let hi = t1;
    for (let i = 0; i < 40; i++) {
      const m = lo + (hi - lo) / 3;
      const n = hi - (hi - lo) / 3;
      if (edge(m, side) < edge(n, side)) lo = m;
      else hi = n;
    }
    return side * edge((lo + hi) / 2, side);
  };
  return [far(-1), far(1)];
}

export function createLaneIndex(): LaneIndex {
  /** Every stretch, and which of them (by number) reach each cell. */
  const all: LaneSeg[] = [];
  const cells = new Map<number, number[]>();
  /** The last question each stretch was an answer to, so none is given twice. */
  const asked: number[] = [];
  let question = 0;
  const cell = (i: number, j: number): number => i * 65536 + j;
  let count = 0;
  const near = (x0: number, x1: number, z0: number, z1: number): LaneSeg[] => {
    const out: LaneSeg[] = [];
    question++;
    const [i1, j0, j1] = [Math.floor(x1 / CELL), Math.floor(z0 / CELL), Math.floor(z1 / CELL)];
    for (let i = Math.floor(x0 / CELL); i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const list = cells.get(cell(i, j));
        if (!list) continue;
        for (const n of list) {
          if (asked[n] === question) continue;
          asked[n] = question;
          out.push(all[n]);
        }
      }
    }
    return out;
  };
  const distance = (s: Seg, x: number, z: number): number => {
    const dx = s.bx - s.ax;
    const dz = s.bz - s.az;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
  };
  const isPost = ([x0, x1, z0, z1]: Box): boolean => x1 - x0 <= POST_SIDE && z1 - z0 <= POST_SIDE;
  /** The lanes that reach the box somewhere between y0 and top. A post is only in the way nearer than POST_CLEAR. */
  const reaching = (box: Box, y0: number, top: number): LaneSeg[] => {
    const [x0, x1, z0, z1] = box;
    const post = isPost(box);
    return near(x0, x1, z0, z1).filter((s) => {
      const [low, high] = band(s.y);
      if (y0 >= high || top <= Math.max(low, s.y + FLOOR)) return false;
      const hit = reach(post ? { ...s, r: Math.min(s.r, POST_CLEAR) } : s, z0, z1);
      return !!hit && hit[0] < x1 && hit[1] > x0;
    });
  };
  /** What is left of a box beside these lanes: cut in rows, only where they are. A post stands or goes whole. */
  const beside = (box: Box, segs: readonly LaneSeg[]): Box[] => {
    const [x0, x1, z0, z1] = box;
    if (!segs.length) return [[x0, x1, z0, z1]];
    if (isPost(box)) return [];
    const rows = Math.max(1, Math.ceil((z1 - z0) / ROW));
    const step = (z1 - z0) / rows;
    // a fence is thinner than a sliver to begin with: where a drive goes through one, the rest of it stands
    const sliver = Math.min(SLIVER, (x1 - x0) * 0.9);
    const out: Box[] = [];
    let open = new Map<string, Box>();
    for (let k = 0; k < rows; k++) {
      const a = z0 + k * step;
      const b = k === rows - 1 ? z1 : a + step;
      const cut: [number, number][] = [];
      for (const s of segs) {
        const hit = reach(s, a, b);
        if (hit) cut.push([Math.floor(hit[0] / SNAP) * SNAP, Math.ceil(hit[1] / SNAP) * SNAP]);
      }
      cut.sort((p, q) => p[0] - q[0]);
      const next = new Map<string, Box>();
      const keep = (from: number, to: number): void => {
        if (to - from < sliver) return;
        const key = `${from},${to}`;
        const piece = open.get(key) ?? [from, to, a, b];
        piece[3] = b;
        open.delete(key);
        next.set(key, piece);
      };
      let at = x0;
      for (const [from, to] of cut) {
        if (from > at) keep(at, Math.min(from, x1));
        at = Math.max(at, to);
        if (at >= x1) break;
      }
      keep(at, x1);
      out.push(...open.values());
      open = next;
    }
    out.push(...open.values());
    return out;
  };
  const index: LaneIndex = {
    add(lanes) {
      for (const l of lanes) {
        const p = l.points;
        const r = clearOf(l.width);
        const lane = count++;
        let at = 0;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const len = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
          const s: LaneSeg = { ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], r, y: l.y, lane, at, len };
          at += len;
          const n = all.push(s) - 1;
          asked.push(0);
          for (let cx = Math.floor((Math.min(s.ax, s.bx) - r) / CELL); cx <= Math.floor((Math.max(s.ax, s.bx) + r) / CELL); cx++) {
            for (let cz = Math.floor((Math.min(s.az, s.bz) - r) / CELL); cz <= Math.floor((Math.max(s.az, s.bz) + r) / CELL); cz++) {
              const key = cell(cx, cz);
              const list = cells.get(key);
              if (list) list.push(n);
              else cells.set(key, [n]);
            }
          }
        }
      }
    },
    clear(box, y0, top) {
      return beside(box, reaching(box, y0, top));
    },
    cut(box, y0, top) {
      const [x0, x1, z0, z1] = box;
      const segs = reaching(box, y0, top);
      if (!segs.length) return [[x0, x1, z0, z1, y0, top]];
      if (isPost(box)) return [];
      // the box in slabs, one for each height some lane keeps clear and one for each height none does
      const bands = segs.map((s) => band(s.y));
      const edges = [y0, ...bands.flat().filter((y) => y > y0 && y < top), top].sort((p, q) => p - q);
      const out: Piece[] = [];
      for (let i = 0; i + 1 < edges.length; i++) {
        const [from, to] = [edges[i], edges[i + 1]];
        if (to - from < 0.01) continue;
        const here = segs.filter((s) => band(s.y)[0] < to - 0.005 && band(s.y)[1] > from + 0.005);
        for (const [a, c, d, e] of beside(box, here)) {
          const under = out.find((p) => p[0] === a && p[1] === c && p[2] === d && p[3] === e && Math.abs(p[5] - from) < 0.01);
          if (under) under[5] = to;
          else out.push([a, c, d, e, from, to]);
        }
      }
      return out;
    },
    blocks(x, z, radius = 0.3) {
      for (const s of near(x - radius, x + radius, z - radius, z + radius)) if (distance(s, x, z) < Math.min(s.r, POST_CLEAR) + radius) return true;
      return false;
    },
    over(x, z, reach) {
      let low = Infinity;
      for (const s of near(x - reach, x + reach, z - reach, z + reach)) if (s.y > RAISED && s.y < low && distance(s, x, z) < s.r + reach) low = s.y;
      return low;
    },
    touches(x0, x1, z0, z1) {
      for (let i = Math.floor((x0 - LANE_HALF_MAX) / CELL); i <= Math.floor((x1 + LANE_HALF_MAX) / CELL); i++) {
        for (let j = Math.floor((z0 - LANE_HALF_MAX) / CELL); j <= Math.floor((z1 + LANE_HALF_MAX) / CELL); j++) if (cells.has(cell(i, j))) return true;
      }
      return false;
    },
    segments(x0, x1, z0, z1) {
      return near(x0 - LANE_HALF_MAX, x1 + LANE_HALF_MAX, z0 - LANE_HALF_MAX, z1 + LANE_HALF_MAX);
    },
    inside(x, z, margin) {
      // a stretch is in every cell it is wide enough to reach, so the point's own cell knows them all; only a margin outside a lane looks further
      const m = Math.max(0, -margin);
      for (const s of near(x - m, x + m, z - m, z + m)) if (distance(s, x, z) <= s.r - margin) return true;
      return false;
    },
  };
  return index;
}
