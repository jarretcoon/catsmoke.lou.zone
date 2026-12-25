// Works out the airport shuttle's way between its stops on the lanes of the shipped roads, and writes points along each to src/realMap/shuttleRoutes.ts.
// The bus is sent on from point to point (src/realMap/shuttle.ts): the traffic's own route finder sees only the loaded roads, and on a way of several
// miles it can take a road's end for a short cut. Run it again when a stop or the roads change: `node scripts/shuttle-routes.mjs`.
import fs from 'node:fs';
import { createLaneNet, along } from '../src/streaming/laneGraph.ts';
import { abreast, curbsNear } from '../src/streaming/laneRoute.ts';
import { SHUTTLE_STOPS } from '../src/realMap/shuttleStops.ts';
import { airportTiles, graphOf, trafficTiles } from '../checks/unit/lib/traffic-tiles.mjs';

/** Metres between the points. */
const EVERY = 450;
const net = createLaneNet();
for (const t of [...trafficTiles(), ...airportTiles()]) net.add(graphOf(t));

const spot = { x: 0, z: 0, dx: 0, dz: 0, i: 0 };
/** The curbs near (x, z) that are passed heading (hx, hz), as trafficSim.ts `guide` picks them. */
const passed = (x, z, hx, hz) =>
  curbsNear(net, x, z, 110).filter((c) => {
    along(c.seg.pts, c.seg.cum, c.s, spot);
    return spot.dx * hx + spot.dz * hz > 0.5;
  });

/** Metres to the curbs near (x, z) from the start of every lane that leads there, by lanes and lane changes only. */
function toward(x, z, [hx, hz]) {
  const curbs = passed(x, z, hx, hz);
  const from = new Map();
  const heap = [];
  const push = (d, g) => {
    if (!((from.get(g) ?? Infinity) > d)) return;
    from.set(g, d);
    heap.push([d, g]);
  };
  for (const c of curbs) push(c.s + c.d, c.seg);
  while (heap.length) {
    let m = 0;
    for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i;
    const [d, g] = heap.splice(m, 1)[0];
    if (d > from.get(g)) continue;
    for (const p of g.prev) if (p.alive && !p.closed) push(d + p.len, p);
    if (g.link || g.inner || !g.lane) continue;
    for (const lane of [g.lane.left, g.lane.right])
      for (const h of lane?.segs ?? []) {
        if (h.link || h.inner || h.closed || !h.alive || h.len < 30) continue;
        const k = (h.pts.length >> 2) * 2;
        const at = abreast(g, h.pts[k], h.pts[k + 1]);
        if (at >= 0) push(Math.max(d - at + h.cum[k >> 1] + 40, d + 1), h);
      }
  }
  return { curbs, from };
}

/** The lanes from a to b, or null. */
function path(a, b) {
  const goal = toward(b.x, b.z, b.heading);
  let g = curbsNear(net, a.x, a.z, 110)[0]?.seg;
  if (!g || !goal.from.has(g)) return null;
  const segs = [g];
  const seen = new Set(segs);
  while (!(goal.curbs.some((c) => c.seg === g) && segs.length > 1)) {
    let best = null;
    let least = Infinity;
    const offer = (n) => {
      const d = goal.from.get(n) ?? Infinity;
      if (d < least && !seen.has(n)) [best, least] = [n, d];
    };
    g.next.forEach(offer);
    if (g.lane && !g.link)
      for (const lane of [g.lane.left, g.lane.right])
        for (const h of lane?.segs ?? []) {
          const k = (h.pts.length >> 2) * 2;
          if (abreast(g, h.pts[k], h.pts[k + 1]) >= 0) h.next.forEach(offer);
        }
    if (!best) break;
    g = best;
    seen.add(g);
    segs.push(g);
  }
  return segs;
}

const routes = {};
for (const a of SHUTTLE_STOPS)
  for (const b of SHUTTLE_STOPS) {
    if (a === b) continue;
    const segs = path(a, b);
    if (!segs) throw new Error(`no way from ${a.name} to ${b.name}`);
    const pts = [];
    let run = 0;
    let total = 0;
    for (const g of segs) {
      run += g.len;
      total += g.len;
      if (run < EVERY || g.link || g.inner || g.len < 20) continue;
      along(g.pts, g.cum, g.len / 2, spot);
      // with the way it is driven, so the lane across the street does not count; a point needs a curb to stand at that is passed like that
      const [x, z, hx, hz] = [Math.round(spot.x), Math.round(spot.z), Math.round(spot.dx * 10) / 10, Math.round(spot.dz * 10) / 10];
      if (!passed(x, z, hx, hz).length) continue;
      pts.push([x, z, hx, hz]);
      run = 0;
    }
    while (pts.length && Math.hypot(pts.at(-1)[0] - b.x, pts.at(-1)[1] - b.z) < 250) pts.pop();
    routes[`${a.id}-${b.id}`] = pts;
    console.log(a.id, '->', b.id, `${(total / 1609.34).toFixed(1)} mi, ${pts.length} points`);
  }
const body = Object.entries(routes).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`);
fs.writeFileSync(
  'src/realMap/shuttleRoutes.ts',
  ['// Written by scripts/shuttle-routes.mjs: points along the airport shuttle\'s way from each stop to each other one, world metres.', 'export const SHUTTLE_ROUTES: Readonly<Record<string, ReadonlyArray<readonly [number, number, number, number]>>> = {', ...body, '};', ''].join('\r\n'),
);
