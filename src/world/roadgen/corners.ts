// Rounded curb returns where two streets meet. The ribbons of two roads cross with square corners; a real corner is an arc. Each corner gets the
// asphalt between the two edges and the arc (material 'corner', a carriageway: the district cuts the curbs and walks under it), a curb along the
// arc and, on a street, the walk behind it. Heights are the ground's, so nothing steps. Pure functions, no state.
import { CURB_H } from './consts.ts';
import { dir, dist } from './geom.ts';
import { Mesh, Out } from './mesh.ts';
import { isDeck, isLink, isUnderground, primOf, type Net } from './network.ts';
import { specsOf } from './section.ts';
import type { ChunkWay, XZ } from './types.ts';

/** Curb return radius: where two streets meet, and where a driveway meets one (estimates from the usual US 20 ft and 10 ft). */
export const CORNER_R_M = 6;
export const DRIVE_R_M = 3;
/** Two arms closer to straight or to each other than this make no corner. */
const SQUAREST = [40, 140] as const;
const CORNER_WALK_M = 2.5;
/** A corner this far from its junction node belongs to arms that do not really meet there. */
const FAR_M = 30;
/** How far the fill laps back under the two roads, so no sliver of curb is left along their edges. */
const LAP_M = 0.25;
/** The fill lies this far below the roads it laps, so their paint shows. */
const SUNK_M = 0.016;

interface Arm {
  /** Its own end at the junction: beside the node where a street splits there (splits.ts). */
  at: XZ;
  out: XZ;
  half: number;
  drive: boolean;
  /** What lies beside the arm on the side facing the next one round, and on the side facing the one before: a median, a walk, or a bare curb. */
  ccw: Side;
  cw: Side;
}
type Side = 'median' | 'walk' | 'bare';

/** The arms of a junction: every street at grade that leaves the node, turn lanes apart (they are arcs already). */
function armsOf(net: Net, node: number, ids: number[], halfOf: (w: ChunkWay) => number): Arm[] {
  const arms: Arm[] = [];
  if (Math.abs(net.h.get(node) ?? 0) > 0.05) return arms;
  for (const id of ids) {
    const w = net.byId.get(id)!;
    if (w.k !== 'road' || isDeck(w) || isUnderground(w) || isLink(w)) continue;
    w.nodes.forEach((n, i) => {
      if (n !== node) return;
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= w.pts.length || dist(w.pts[i], w.pts[j]) < 0.5) continue;
        const prim = primOf(w, net);
        const s = specsOf(w, prim, net)[Math.min(i, j)];
        const left: Side = prim === 'P9' && s.median > 0 ? 'median' : s.sidewalkL ? 'walk' : 'bare';
        const right: Side = s.sidewalkR ? 'walk' : 'bare';
        // the arm runs with the way or against it, which swaps its two sides
        const [ccw, cw] = j > i ? [right, left] : [left, right];
        arms.push({ at: w.pts[i], out: dir(w.pts[i], w.pts[j]), half: halfOf(w), drive: w.cls === 'service', ccw, cw });
      }
    });
  }
  return arms.sort((a, b) => Math.atan2(a.out[1], a.out[0]) - Math.atan2(b.out[1], b.out[0]));
}

/** A triangle facing `nx, ny, nz`. */
function facing(m: Mesh, ids: [number, number, number], nx: number, ny: number, nz: number): void {
  const at = (i: number): number[] => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
  const [a, b, c] = ids.map(at);
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * nx + n[1] * ny + n[2] * nz >= 0) m.tri(ids[0], ids[1], ids[2]);
  else m.tri(ids[0], ids[2], ids[1]);
}

/** The corner between arm `a` and the next one round, `b`, of the junction at `p`. */
function corner(out: Out, eid: string, p: XZ, a: Arm, b: Arm): void {
  const cos = a.out[0] * b.out[0] + a.out[1] * b.out[1];
  const between = Math.acos(Math.max(-1, Math.min(1, cos)));
  const deg = (between * 180) / Math.PI;
  const turn = a.out[0] * b.out[1] - a.out[1] * b.out[0];
  // `b` must be the next arm the short way round
  // two parking aisles crossing is not a street corner: there are thousands of them, and nothing to see
  // and a corner that would stand in a median is no street corner either
  if (deg < SQUAREST[0] || deg > SQUAREST[1] || turn <= 0 || (a.drive && b.drive) || a.ccw === 'median' || b.cw === 'median') return;
  // each arm's edge on the side that faces the other
  const na: XZ = [-a.out[1], a.out[0]];
  const nb: XZ = [b.out[1], -b.out[0]];
  const ea: XZ = [a.at[0] + na[0] * a.half, a.at[1] + na[1] * a.half];
  const eb: XZ = [b.at[0] + nb[0] * b.half, b.at[1] + nb[1] * b.half];
  const along = ((eb[0] - ea[0]) * b.out[1] - (eb[1] - ea[1]) * b.out[0]) / turn;
  const c: XZ = [ea[0] + a.out[0] * along, ea[1] + a.out[1] * along];
  if (dist(c, p) > FAR_M) return;
  const radius = a.drive || b.drive ? DRIVE_R_M : CORNER_R_M;
  const reach = radius / Math.tan(between / 2);
  const sum = dir([0, 0], [a.out[0] + b.out[0], a.out[1] + b.out[1]]);
  const centre: XZ = [c[0] + (sum[0] * radius) / Math.sin(between / 2), c[1] + (sum[1] * radius) / Math.sin(between / 2)];
  const from: XZ = [c[0] + a.out[0] * reach, c[1] + a.out[1] * reach];
  const to: XZ = [c[0] + b.out[0] * reach, c[1] + b.out[1] * reach];
  const start = Math.atan2(from[1] - centre[1], from[0] - centre[0]);
  let sweep = Math.atan2(to[1] - centre[1], to[0] - centre[0]) - start;
  if (sweep > Math.PI) sweep -= 2 * Math.PI;
  if (sweep < -Math.PI) sweep += 2 * Math.PI;
  const steps = Math.max(3, Math.ceil((Math.abs(sweep) * 180) / Math.PI / 18));
  const angles = Array.from({ length: steps + 1 }, (_, k) => start + (sweep * k) / steps);
  const on = (r: number, t: number): XZ => [centre[0] + Math.cos(t) * r, centre[1] + Math.sin(t) * r];
  const y = (q: XZ, up: number): number => out.ground.y(q[0], q[1]) + up;

  const fill = out.mesh(eid, 'corner');
  const add = (q: XZ): number => fill.v(q[0], y(q, -SUNK_M), q[1], q[0] - p[0], q[1] - p[1]);
  const inner: XZ = [c[0] - (na[0] + nb[0]) * LAP_M, c[1] - (na[1] + nb[1]) * LAP_M];
  const rim = [add([from[0] - na[0] * LAP_M, from[1] - na[1] * LAP_M]), ...angles.map((t) => add(on(radius, t))), add([to[0] - nb[0] * LAP_M, to[1] - nb[1] * LAP_M])];
  const hub = add(inner);
  for (let k = 0; k + 1 < rim.length; k++) facing(fill, [hub, rim[k], rim[k + 1]], 0, 1, 0);

  // the curb, and on a street the walk behind it, as strips of the sweep's own layout (two vertices a section), so the district cuts them like any other
  // The arc is walked the way that keeps the sweep's own winding, so which end comes first depends on the face it must show.
  const strip = (mat: string, inside: number, up0: number, up1: number, v0: number, v1: number, order: number[]): void => {
    const m = out.mesh(eid, mat);
    const base = m.vertices;
    let run = 0;
    order.forEach((t, k) => {
      const lo = on(radius, t);
      const hi = on(inside, t);
      if (k) run += dist(on(radius, order[k - 1]), lo);
      m.v(lo[0], y(lo, up0), lo[1], run, v0);
      m.v(hi[0], y(hi, up1), hi[1], run, v1);
    });
    for (let k = 0; k < steps; k++) {
      const i = base + 2 * k;
      m.tri(i, i + 2, i + 1);
      m.tri(i + 1, i + 2, i + 3);
    }
  };
  // a curb faces the road, away from the arc's centre; a walk faces up
  const forward = sweep > 0 ? angles : [...angles].reverse();
  const back = [...forward].reverse();
  strip('curb', radius, CURB_H, 0, CURB_H, 0, forward);
  if (a.ccw === 'walk' && b.cw === 'walk') strip('sidewalk', Math.max(0.5, radius - CORNER_WALK_M), CURB_H, CURB_H, 0, CORNER_WALK_M, back);
  out.entity({ id: eid, kind: 'corner', prim: 'P11', role: 'decor', at: [c[0], y(c, 0), c[1]] });
}

/** On the outside of a bend the ends of two roads stand apart like a wedge. Two that carry each other on are cut along one line (curve.ts); where three or more meet,
 *  the wedge is asphalt too: `b` is the next arm round from `a`, more than half a circle on. */
const BENT = [(184 * Math.PI) / 180, (300 * Math.PI) / 180] as const;
function wedge(out: Out, eid: string, a: Arm, b: Arm): void {
  const from = Math.atan2(a.out[1], a.out[0]);
  let sweep = Math.atan2(b.out[1], b.out[0]) - from;
  if (sweep <= 0) sweep += 2 * Math.PI;
  if (sweep < BENT[0] || sweep > BENT[1] || (a.drive && b.drive) || dist(a.at, b.at) > 0.5) return;
  const r = Math.min(a.half, b.half);
  // from square to the one to square to the other, a little way back under both
  const [t0, t1] = [from + Math.PI / 2 - 0.06, from + sweep - Math.PI / 2 + 0.06];
  const steps = Math.max(2, Math.ceil((t1 - t0) / 0.3));
  const m = out.mesh(eid, 'corner');
  const add = (x: number, z: number): number => m.v(a.at[0] + x, out.ground.y(a.at[0] + x, a.at[1] + z) - SUNK_M, a.at[1] + z, x, z);
  const hub = add(0, 0);
  const rim = Array.from({ length: steps + 1 }, (_, k) => add(Math.cos(t0 + ((t1 - t0) * k) / steps) * r, Math.sin(t0 + ((t1 - t0) * k) / steps) * r));
  for (let k = 0; k < steps; k++) facing(m, [hub, rim[k], rim[k + 1]], 0, 1, 0);
  out.entity({ id: eid, kind: 'corner', prim: 'P11', role: 'decor', at: [a.at[0], out.ground.y(a.at[0], a.at[1]), a.at[1]] });
}

export function buildCorners(out: Out, net: Net, halfOf: (w: ChunkWay) => number, inCut: (x: number, z: number) => boolean): void {
  for (const [node, ids] of [...net.nodeWays].sort((a, b) => a[0] - b[0])) {
    const first = net.byId.get(ids[0])!;
    const p = first.pts[first.nodes.indexOf(node)];
    if (!inCut(p[0], p[1])) continue;
    const arms = armsOf(net, node, ids, halfOf);
    if (arms.length < 2) continue;
    for (let k = 0; k < arms.length; k++) corner(out, `node/${node}/corner#${k}`, p, arms[k], arms[(k + 1) % arms.length]);
    if (arms.length > 2) for (let k = 0; k < arms.length; k++) wedge(out, `node/${node}/wedge#${k}`, arms[k], arms[(k + 1) % arms.length]);
  }
}
