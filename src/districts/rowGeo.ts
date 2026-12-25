// The geometry Planet Hollywood, the Horseshoe, the Vanderpump and Fontainebleau share: outlines, which way their faces look, and solid boxes
// that keep off the roads. No pictures and no scene objects, so the unit tests read it straight.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { mayReach } from './ringBox.ts';

export type Ring = ReadonlyArray<readonly [number, number]>;
export interface Place {
  readonly x: number;
  readonly z: number;
}

/** How close to a road's centreline nothing solid may come, and how high an opening over it is. */
export const LANE = 3.6;
export const HEADROOM = 5.5;

/** Whether (x, z), in world metres, is within `d` of any of the centrelines. */
export function near(x: number, z: number, roads: readonly Ring[], d: number): boolean {
  for (const r of roads) {
    if (!mayReach(r, x, z, d)) continue;
    for (let i = 1; i < r.length; i++) {
      const [ax, az] = r[i - 1];
      const [cx, cz] = r[i];
      const dx = cx - ax;
      const dz = cz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < d) return true;
    }
  }
  return false;
}

/** Whether a box comes nearer than `d` to any of the roads' middles. */
function boxNear(x0: number, x1: number, z0: number, z1: number, roads: readonly Ring[], d: number): boolean {
  const off = (x: number, z: number): number => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  if ([x0, x1].some((x) => [z0, z1].some((z) => near(x, z, roads, d)))) return true;
  // no corner is near one: then only a road that ends beside the box or runs right through it can be
  for (const r of roads) {
    for (let i = 1; i < r.length; i++) {
      const [[ax, az], [cx, cz]] = [r[i - 1], r[i]];
      if (off(ax, az) < d || off(cx, cz) < d) return true;
      let [t0, t1] = [0, 1];
      for (const [p, run, lo, hi] of [[ax, cx - ax, x0, x1], [az, cz - az, z0, z1]] as const) {
        if (!run) {
          if (p < lo || p > hi) t1 = -1;
          continue;
        }
        t0 = Math.max(t0, Math.min((lo - p) / run, (hi - p) / run));
        t1 = Math.min(t1, Math.max((lo - p) / run, (hi - p) / run));
      }
      if (t0 <= t1) return true;
    }
  }
  return false;
}

/** Where an outline crosses the line at `z`: asked once for a whole row of points. */
export function crossings(ring: Ring, z: number): number[] {
  const out: number[] = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z) out.push(((xj - xi) * (z - zi)) / (zj - zi) + xi);
  }
  return out;
}

/** Whether `x` is inside the outline those are the crossings of: an odd number of them lies beyond it. */
export function past(walls: readonly number[], x: number): boolean {
  let hit = false;
  for (const w of walls) if (x < w) hit = !hit;
  return hit;
}

/** The last row asked of each outline: whatever fills a floor asks for one row after another. */
const rows = new WeakMap<Ring, { z: number; walls: number[] }>();

export function within(ring: Ring, x: number, z: number): boolean {
  let row = rows.get(ring);
  if (row?.z !== z) rows.set(ring, (row = { z, walls: crossings(ring, z) }));
  return past(row!.walls, x);
}

export const rect = (x0: number, x1: number, z0: number, z1: number): Ring => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** A mapped outline in the district's own numbers, turned so that walls raised on it face outward. */
export function local(ring: Ring, o: Place): THREE.Vector2[] {
  const pts = ring.map(([x, z]) => new THREE.Vector2(x - o.x, z - o.z));
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    area += a.x * c.y - c.x * a.y;
  }
  return area < 0 ? pts : pts.reverse();
}

/** The faces of an outline that look toward (dx, dz), longest first, in the district's own numbers: where a sign can hang. */
export function facing(ring: Ring, o: Place, dx: number, dz: number): { mid: THREE.Vector2; out: THREE.Vector2; along: THREE.Vector2; len: number }[] {
  const pts = local(ring, o);
  const want = new THREE.Vector2(dx, dz).normalize();
  return pts
    .map((a, i) => {
      const c = pts[(i + 1) % pts.length];
      return { mid: a.clone().add(c).multiplyScalar(0.5), out: new THREE.Vector2(a.y - c.y, c.x - a.x).normalize(), along: c.clone().sub(a).normalize(), len: a.distanceTo(c) };
    })
    .filter((f) => f.out.dot(want) > 0.5)
    .sort((a, c) => c.len - a.len);
}

/** Solid boxes filling an outline on a grid, neighbouring cells merged; a cell that would reach a road is left open. They are walls: nobody can stand on top (roofFloor). */
export function clearSolid(b: DistrictBuilder, ring: Ring, o: Place, y0: number, y1: number, roads: readonly Ring[] = [], cell = 5, wall = true, elsewhere?: (mx: number, mz: number) => boolean): void {
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const z0 = Math.min(...zs);
  const nx = Math.ceil((Math.max(...xs) - x0) / cell);
  const nz = Math.ceil((Math.max(...zs) - z0) / cell);
  // a road keeps its lane: the cell's centre must be half a diagonal further off than the lane
  const keep = LANE + cell * 0.71;
  let open = new Map<string, number>();
  const filled: Box[] = [];
  for (let k = 0; k <= nz; k++) {
    const runs = new Set<string>();
    const cz = z0 + (k + 0.5) * cell;
    const walls = k < nz ? crossings(ring, cz) : [];
    for (let i = 0, from = -1; i <= nx; i++) {
      const cx = x0 + (i + 0.5) * cell;
      const on = k < nz && i < nx && past(walls, cx) && !(y0 < HEADROOM && near(cx, cz, roads, keep));
      if (on && from < 0) from = i;
      if (!on && from >= 0) {
        runs.add(`${from}:${i}`);
        from = -1;
      }
    }
    const next = new Map<string, number>();
    for (const r of runs) next.set(r, open.get(r) ?? k);
    for (const [r, row] of open) {
      if (runs.has(r)) continue;
      const [i0, i1] = r.split(':').map(Number);
      const box: Box = [x0 + i0 * cell - o.x, x0 + i1 * cell - o.x, z0 + row * cell - o.z, z0 + k * cell - o.z];
      filled.push(box);
      b.collider(...box, y0, y1, wall);
    }
    open = next;
  }
  if (wall && cell > 1.5) skin(b, ring, o, y0, y1, roads, elsewhere, filled);
}

/** x0, x1, z0, z1. */
type Box = [number, number, number, number];
/** How thick the solid is that follows a wall. */
const SKIN_M = 1.2;

/**
 * The solid right behind the drawn wall of an outline: the squares of `clearSolid` stop up to half a square short of it, and Lou walked that far into the
 * building. Boxes along each edge, as long as the edge allows without standing out of the wall. `elsewhere`: an edge whose wall is drawn by somebody else.
 * `filled`: solid already, so that nothing is laid there twice.
 */
export function skin(b: DistrictBuilder, ring: Ring, o: Place, y0: number, y1: number, roads: readonly Ring[] = [], elsewhere?: (mx: number, mz: number) => boolean, filled: readonly Box[] = []): void {
  const pts = local(ring, o);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 0.05 || elsewhere?.((a.x + c.x) / 2 + o.x, (a.y + c.y) / 2 + o.z)) continue;
    const [ux, uz] = [(c.x - a.x) / len, (c.y - a.y) / len];
    // a box on a slant stands out by its length times this
    const slant = Math.abs(ux * uz);
    const driven = y0 < HEADROOM && near((a.x + c.x) / 2 + o.x, (a.y + c.y) / 2 + o.z, roads, LANE + len / 2 + SKIN_M + 0.5);
    const n = Math.ceil(len / Math.max(0.8, Math.min(driven ? 3 : 60, 0.3 / (slant || 1e-6))));
    const lay = (s0: number, s1: number): void => {
      // in from the wall, by half of what the box would stand out
      const out = (slant * (s1 - s0)) / 2;
      const xs = [s0, s1].flatMap((s) => [out, SKIN_M].map((d) => a.x + ux * s + uz * d));
      const zs = [s0, s1].flatMap((s) => [out, SKIN_M].map((d) => a.y + uz * s - ux * d));
      const box: Box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      if (filled.some((f) => box[0] > f[0] - 0.01 && box[1] < f[1] + 0.01 && box[2] > f[2] - 0.01 && box[3] < f[3] + 0.01)) return;
      if (!driven || !boxNear(box[0] + o.x, box[1] + o.x, box[2] + o.z, box[3] + o.z, roads, LANE)) b.collider(...box, y0, y1, true);
      else if (s1 - s0 > 0.8) {
        // as far as the lane
        lay(s0, (s0 + s1) / 2);
        lay((s0 + s1) / 2, s1);
      }
    };
    for (let k = 0; k < n; k++) lay((len * k) / n, (len * (k + 1)) / n);
  }
}

/** A roof to stand on, its top at `y`: what clearSolid fills is a wall, and Lou falls through the top of a wall. */
export function roofFloor(b: DistrictBuilder, ring: Ring, o: Place, y: number): void {
  clearSolid(b, ring, o, y - 0.6, y, [], 2, false);
}

/** A post or small block that is solid only where no road is. */
export function post(b: DistrictBuilder, o: Place, wx: number, wz: number, r: number, y1: number, roads: readonly Ring[]): boolean {
  if (near(wx, wz, roads, LANE + r)) return false;
  b.collider(wx - o.x - r, wx - o.x + r, wz - o.z - r, wz - o.z + r, 0, y1, true);
  return true;
}
