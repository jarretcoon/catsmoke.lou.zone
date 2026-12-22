// The paint on the true-size Strip's roads that walkers may cross on: the map's marked crossings with their stop lines, and the side roads'
// mouths. Plain geometry (no three, no page), so checks/unit can hold every walker to it.
import { C } from '../world/roadGen.ts';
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

/** A yellow tactile plate at the end of a crosswalk (district-local; `yaw` the way the walker goes, `lift` above the road's level). */
export interface Ramp {
  x: number;
  z: number;
  yaw: number;
  lift: number;
}

/**
 * Paint at the crossings the map marks (signalled, marked, zebra or uncontrolled ones): bars across the carriageway the crossing's node is on, and,
 * where a traffic signal lies ahead of the traffic, a stop line 2.4 m before them. `box` is the tile's [x0, z0, x1, z1].
 * The tactile plates at both ends of each are added to `ramps`.
 */
export function junctionPaint(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number, ramps: Ramp[] = []): Stripe[] {
  const onCar = roadGrid(d, carriageway);
  const onWalk = roadGrid(d, (m) => m === 'sidewalk' || m === 'median');
  const ways = chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road');
  const nodes = chunks.flatMap((c) => c.nodes);
  const signals = nodes.filter((n) => n.tags?.highway === 'traffic_signals' || n.tags?.crossing === 'traffic_signals');
  const marked = /traffic_signals|marked$|zebra|uncontrolled/;
  const out: Stripe[] = [];
  for (const n of nodes) {
    if (n.tags?.highway !== 'crossing' || !marked.test(n.tags.crossing ?? '') || /unmarked/.test(n.tags.crossing ?? '')) continue;
    if (n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    // the road through the node, and which way it runs there (traffic goes with the points on a one-way)
    let way: (typeof ways)[number] | undefined;
    let ux = 0;
    let uz = 0;
    for (const w of ways) {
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
    if (right + left < 4) continue;
    for (const s of [-left - 0.45, right + 0.45]) {
      const [px, pz] = [x + nx * s, z + nz * s];
      ramps.push({ x: px, z: pz, yaw: Math.atan2(nx, nz), lift: onWalk(px, pz) ? C.CURB_H : 0 });
    }
    for (let s = -left + 0.5; s <= right - 0.3; s += 1.2) out.push({ x: x + nx * s, z: z + nz * s, yaw: Math.atan2(nx, nz), w: 3 });
    // stop lines: for the traffic with the way (and, on a two-way road, the traffic against it, on its own half)
    const oneway = way.tags?.oneway === 'yes' || way.tags?.junction === 'roundabout';
    for (const dir of oneway ? [1] : [1, -1]) {
      const ahead = signals.some((q) => {
        const f = ((q.x - n.x) * ux + (q.z - n.z) * uz) * dir;
        return f > 2 && f < 45 && Math.abs((q.x - n.x) * nx + (q.z - n.z) * nz) < 20;
      });
      if (!ahead) continue;
      const [lo, hi] = oneway ? [-left, right] : dir > 0 ? [0.1, right] : [-left, -0.1];
      const mid = (lo + hi) / 2;
      out.push({ x: x + nx * mid - ux * dir * 2.4, z: z + nz * mid - uz * dir * 2.4, yaw: Math.atan2(ux, uz), w: hi - lo - 0.3, len: 0.45 });
    }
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
