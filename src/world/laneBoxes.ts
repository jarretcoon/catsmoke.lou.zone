// Solid boxes kept out of the traffic lanes. A building's solids are upright, axis-aligned boxes (buildingGen.footprintBoxes), so on an angled
// wall they stick out past it in steps, and some mapped driveways run under a canopy or through an outline. Here a box is cut back wherever it
// reaches a lane: only there, in rows, so a box nowhere near a road is left whole. Pure: world metres in, boxes out.

/** A lane's middle line, x,z pairs in world metres (streaming/paths.ts, MetaLaneInput). */
export interface LaneLine {
  points: readonly number[];
  width: number;
  y: number;
}

/** [x0, x1, z0, z1] */
export type Box = [number, number, number, number];

/** No wall comes nearer a lane's middle than the lane's edge, or this for the wide one-lane roads (a car is 2 m wide). */
export const LANE_HALF_MAX = 1.75;
export const clearOf = (width: number): number => Math.min(width / 2, LANE_HALF_MAX);
/** A post or a trunk is in the way nearer than this: half a car and the post, the cars lane's own line (stripRoads.district.ts LANE_CLEAR). */
export const POST_CLEAR = 1.4;
/** A box no bigger than this each way is a post: it stays whole or goes, it is never cut into slivers. */
const POST_SIDE = 1.3;

/** A solid is in a car's way when it reaches from below this height over the road to above the lower one. */
const CAR_TOP = 1.5;
const CAR_FLOOR = 0.4;
const CELL = 16;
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

export interface LaneIndex {
  add(lanes: readonly LaneLine[]): void;
  /** The box, or what is left of it: nothing of the result is in a lane. A post stands or goes whole (POST_CLEAR). */
  clear(box: Box, y0: number, top: number): Box[];
  /** Whether a post or a trunk of `radius` at (x, z) would stand in a lane. */
  blocks(x: number, z: number, radius?: number): boolean;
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
  const cells = new Map<string, Seg[]>();
  const near = (x0: number, x1: number, z0: number, z1: number): Set<Seg> => {
    const out = new Set<Seg>();
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) for (const s of cells.get(`${i},${j}`) ?? []) out.add(s);
    return out;
  };
  return {
    add(lanes) {
      for (const l of lanes) {
        const p = l.points;
        const r = clearOf(l.width);
        for (let i = 0; i + 3 < p.length; i += 2) {
          const s: Seg = { ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], r, y: l.y };
          for (let cx = Math.floor((Math.min(s.ax, s.bx) - r) / CELL); cx <= Math.floor((Math.max(s.ax, s.bx) + r) / CELL); cx++) {
            for (let cz = Math.floor((Math.min(s.az, s.bz) - r) / CELL); cz <= Math.floor((Math.max(s.az, s.bz) + r) / CELL); cz++) {
              const key = `${cx},${cz}`;
              const list = cells.get(key);
              if (list) list.push(s);
              else cells.set(key, [s]);
            }
          }
        }
      }
    },
    clear([x0, x1, z0, z1], y0, top) {
      const whole: Box[] = [[x0, x1, z0, z1]];
      const post = x1 - x0 <= POST_SIDE && z1 - z0 <= POST_SIDE;
      const segs: Seg[] = [];
      for (const s of near(x0, x1, z0, z1)) {
        if (y0 >= s.y + CAR_TOP || top <= s.y + CAR_FLOOR) continue;
        const hit = reach(post ? { ...s, r: Math.min(s.r, POST_CLEAR) } : s, z0, z1);
        if (hit && hit[0] < x1 && hit[1] > x0) segs.push(s);
      }
      if (!segs.length) return whole;
      if (post) return [];
      const rows = Math.max(1, Math.ceil((z1 - z0) / ROW));
      const step = (z1 - z0) / rows;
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
          if (to - from < SLIVER) return;
          const key = `${from},${to}`;
          const box = open.get(key) ?? [from, to, a, b];
          box[3] = b;
          open.delete(key);
          next.set(key, box);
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
    },
    blocks(x, z, radius = 0.3) {
      for (const s of near(x - radius, x + radius, z - radius, z + radius)) {
        const dx = s.bx - s.ax;
        const dz = s.bz - s.az;
        const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < Math.min(s.r, POST_CLEAR) + radius) return true;
      }
      return false;
    },
  };
}
