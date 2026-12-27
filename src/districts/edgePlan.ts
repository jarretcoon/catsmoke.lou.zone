// What lies just past the border of the true-size map, worked out by scripts/edge-of-town.mjs and kept in data/street/edge.json: the roads that go on out of
// the map, the walls and the houses behind them, and what closes each road. Only plain data and arithmetic here, so that the Node tests can check it.
import type { Chunk } from '../world/roadGen.ts';
import { ROAD_TILES as AIRPORT_TILES } from './airportPlan.ts';
import { EDGE_TILES } from './edgeTiles.ts';
import { localChunks } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';

type Way = Chunk['ways'][number];

/** data/street/edge-roads.json */
export interface EdgeRoads {
  /** Ways the map's own data does not have (or has more of than is laid). */
  ways: Way[];
  /** The map's own ways that are laid whole past the border. */
  whole: number[];
  /** Those of `ways` that begin inside the map: the tile they begin in reads them too. */
  inner: number[];
  /** Nobody drives on these: they end at a closure. */
  closed: number[];
  /** The freeways' last bridges: [x, z, out of town x, z, half the room under it]. */
  portals: number[][];
}

const EDGE_BOX = { x0: Math.min(...EDGE_TILES.map((t) => t.x0)), x1: Math.max(...EDGE_TILES.map((t) => t.x1)), z0: Math.min(...EDGE_TILES.map((t) => t.z0)), z1: Math.max(...EDGE_TILES.map((t) => t.z1)) };

/** The ways that begin inside the map and go on out of it, for the tile inside: the freeway link the downloads leave out, and the big streets that stop short. */
export function innerWays(edge: EdgeRoads): Chunk[] {
  const inner = new Set(edge.inner);
  return [chunkOf(edge.ways.filter((w) => inner.has(w.id)))];
}
const chunkOf = (ways: Way[]): Chunk => ({ ways, nodes: [] }) as unknown as Chunk;

/** The map's data as an edge tile sees it: every way inside the map (they say how high a road is where it leaves), and past the border only what is laid there. */
export function edgeChunks(tile: StripTile, maps: Chunk[], edge: EdgeRoads): Chunk[] {
  const own = new Set(edge.ways.map((w) => w.id));
  const whole = new Set(edge.whole);
  const near = localChunks(tile, maps);
  const kept = near.map((c) => ({ ...c, ways: c.ways.filter((w) => !own.has(w.id)).flatMap((w) => (whole.has(w.id) || !leaves(w, tile) ? [w] : insideOf(w, tile))) }));
  return [...kept, ...localChunks(tile, extraOf(edge))].map((c) => ({ ...c, ways: c.ways.map(atGrade) }));
}
/** The airport's tiles lay every bridge at grade (airportPlan.ts, flatRoads), so a bridge that begins there is at grade here too. */
export function atGrade(w: Way): Way {
  if (!w.tags.bridge || !w.pts.some(([x, z]) => AIRPORT_TILES.some((t) => inTile(t, x, z)))) return w;
  const { bridge: _b, layer: _l, ...tags } = w.tags;
  return { ...w, tags };
}
const extras = new WeakMap<EdgeRoads, Chunk[]>();
const extraOf = (edge: EdgeRoads): Chunk[] => {
  const had = extras.get(edge);
  if (had) return had;
  const made = [chunkOf(edge.ways)];
  extras.set(edge, made);
  return made;
};

const inTile = (t: StripTile, x: number, z: number): boolean => x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1;
/** Whether any of the way lies in the tile. */
function leaves(w: Way, t: StripTile): boolean {
  for (let i = 0; i < w.pts.length; i++) {
    const [x, z] = w.pts[i];
    if (inTile(t, x, z)) return true;
    if (!i) continue;
    const [px, pz] = w.pts[i - 1];
    if (Math.max(x, px) < t.x0 || Math.min(x, px) > t.x1 || Math.max(z, pz) < t.z0 || Math.min(z, pz) > t.z1) continue;
    const n = Math.ceil(Math.hypot(x - px, z - pz) / 4);
    for (let k = 1; k < n; k++) if (inTile(t, px + ((x - px) * k) / n, pz + ((z - pz) * k) / n)) return true;
  }
  return false;
}
/** The pieces of the way that keep out of the tile (its own points only: the last one before the border is where a piece ends). */
function insideOf(w: Way, t: StripTile): Way[] {
  const out: Way[] = [];
  let from = -1;
  for (let i = 0; i <= w.pts.length; i++) {
    const ok = i < w.pts.length && !inTile(t, w.pts[i][0], w.pts[i][1]) && (from < 0 || !leaves({ ...w, pts: [w.pts[i - 1], w.pts[i]] } as Way, t));
    if (ok) {
      if (from < 0) from = i;
      continue;
    }
    if (from >= 0 && i - from > 1) out.push({ ...w, id: w.id + out.length * 1e12, nodes: w.nodes.slice(from, i), pts: w.pts.slice(from, i) });
    from = i < w.pts.length && !inTile(t, w.pts[i][0], w.pts[i][1]) ? i : -1;
  }
  return out;
}
export { EDGE_BOX };

/** Whether a lane or a walk (`way/123`, `way/123#4@5`) belongs to one of these ways. */
export function onClosed(id: string, closed: ReadonlySet<number>): boolean {
  const m = /^way\/(\d+)/.exec(id);
  return !!m && closed.has(Number(m[1]));
}

// ---------------------------------------------------------------- the freeways' last bridges

/** A freeway leaves the city under a wide bridge: the middle of the road below it, the way out of town, half the room between its abutments. */
export interface Portal { x: number; z: number; ux: number; uz: number; half: number }
/** Half the bridge's own width (metres): a street of eight lanes with its turn lanes, so it is dark under there. */
export const LID_HALF = 21;
/** How far past the bridge's middle the traffic is gone, and where the rail across the road stands, behind that. */
export const GONE_AT = 10;
export const RAIL_AT = 26;
/** Where the freeway's asphalt ends, behind the bank of earth across it. */
export const PAST_M = 58;

const PORTAL_REACH = 220;
/** How far past a bridge's middle a point is, for the bridge it is near. */
function pastBridge(portals: readonly Portal[], x: number, z: number): { p: Portal; along: number } | null {
  for (const p of portals) {
    const [dx, dz] = [x - p.x, z - p.z];
    if (Math.abs(dx) > PORTAL_REACH || Math.abs(dz) > PORTAL_REACH || Math.abs(-dx * p.uz + dz * p.ux) > p.half + 12) continue;
    return { p, along: dx * p.ux + dz * p.uz };
  }
  return null;
}
/** Whether the traffic goes out of sight here. */
export const goneAt = (portals: readonly Portal[], x: number, z: number): boolean => {
  const at = pastBridge(portals, x, z);
  return !!at && Math.abs(at.along - GONE_AT) < 1.5;
};
interface Line { id: string; points: number[]; ys?: number[] }
/** The lanes as far as they are driven: a freeway's end under its last bridge. */
export function drivenPart<T extends Line>(lanes: readonly T[], portals: readonly Portal[]): T[] {
  return lanes.flatMap((l) => {
    const n = l.points.length / 2;
    const at = (i: number) => pastBridge(portals, l.points[2 * i], l.points[2 * i + 1]);
    const ends = [at(0), at(n - 1)];
    const p = (ends[0] ?? ends[1])?.p;
    if (!p) return [l];
    const along = Array.from({ length: n }, (_, i) => (l.points[2 * i] - p.x) * p.ux + (l.points[2 * i + 1] - p.z) * p.uz);
    if (along.every((a) => a <= GONE_AT)) return [l];
    const points: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < n; i++) {
      if (i && along[i - 1] > GONE_AT !== along[i] > GONE_AT) {
        const t = (GONE_AT - along[i - 1]) / (along[i] - along[i - 1]);
        points.push(l.points[2 * i - 2] + (l.points[2 * i] - l.points[2 * i - 2]) * t, l.points[2 * i - 1] + (l.points[2 * i + 1] - l.points[2 * i - 1]) * t);
        if (l.ys) ys.push(l.ys[i - 1] + (l.ys[i] - l.ys[i - 1]) * t);
      }
      if (along[i] > GONE_AT) continue;
      points.push(l.points[2 * i], l.points[2 * i + 1]);
      if (l.ys) ys.push(l.ys[i]);
    }
    return points.length < 4 ? [] : [{ ...l, points, ...(l.ys ? { ys } : {}) }];
  });
}
/** The bridges of data/street/edge-roads.json, `portals`: [x, z, out x, out z, half]. */
export const portalsOf = (edge: EdgeRoads): Portal[] => edge.portals.map(([x, z, ux, uz, half]) => ({ x, z, ux, uz, half }));
