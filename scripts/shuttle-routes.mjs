// Works out the airport shuttle's way between its stops on the lanes of the shipped roads, and writes points along each to src/realMap/shuttleRoutes.ts.
// The bus is sent on from point to point (src/realMap/shuttle.ts): the traffic's own route finder sees only the loaded roads, and on a way of several
// miles it can take a road's end for a short cut. Run it again when a stop or the roads change: `node --stack-size=60000 --max-old-space-size=12000 scripts/shuttle-routes.mjs` (some minutes; the stack is for the copies of the roads).
import fs from 'node:fs';
import { createLaneNet, along } from '../src/streaming/laneGraph.ts';
import { abreast, curbsNear, routeTo } from '../src/streaming/laneRoute.ts';
import { createTrafficSim, STEP } from '../src/streaming/trafficSim.ts';
import { signalState } from '../src/world/signalTime.ts';
import { driveWay } from '../src/realMap/shuttleDrive.ts';
import { SHUTTLE_STOPS } from '../src/realMap/shuttleStops.ts';
import { airportTiles, graphOf, trafficTiles } from '../checks/unit/lib/traffic-tiles.mjs';

/** Metres between the points. */
const EVERY = 450;
/** What a lane change may count for, metres. A bus does not get over four lanes in one block (it went round and round the MGM trying to, 12-27), but too dear
 * a change sends it a mile about: each leg is driven in the simulation by each of these, and keeps the way it does best on. */
const CHANGES = [40, 160, 300, 500];
const graphs = [...trafficTiles(), ...airportTiles()].map(graphOf);
/** The roads with nobody on them (a simulation leaves its cars standing in the lanes it was given, and the next one's would queue behind them). */
const empty = () => {
  const roads = createLaneNet();
  for (const g of structuredClone(graphs)) roads.add(g);
  return roads;
};
const net = empty();

const spot = { x: 0, z: 0, dx: 0, dz: 0, i: 0 };
/** The curbs near (x, z) that are passed heading (hx, hz), as trafficSim.ts `guide` picks them. */
const passed = (x, z, hx, hz) =>
  curbsNear(net, x, z, 110).filter((c) => {
    along(c.seg.pts, c.seg.cum, c.s, spot);
    return spot.dx * hx + spot.dz * hz > 0.5;
  });

/** The lanes from a to b, or null. */
function path(a, b, change) {
  const goal = routeTo(net, b.x, b.z, passed(b.x, b.z, ...b.heading), Infinity, false, change); // (the bus's own route finder, so it goes the same way)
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
          if (h.link || h.inner || h.closed || !h.alive || g.len < 30) continue;
          const k = (g.pts.length >> 2) * 2;
          if (abreast(h, g.pts[k], g.pts[k + 1]) >= 0) offer(h); // (and from there on, or over once more)
        }
    if (!best) break;
    g = best;
    seen.add(g);
    segs.push(g);
  }
  return segs;
}

/** Points along the lanes from a to b, and how long they are. */
function pointsOf(a, b, change) {
  const segs = path(a, b, change);
  if (!segs) return null;
  const pts = [];
  const starts = [];
  let run = 0;
  let total = 0;
  /** How far along the way each point is. */
  const far = [0];
  // the bus is sent on some way before a point: from there and from the point itself its own route finder has to go the same way to the next one, and not
  // round by the freeway because it cannot get over to that lane any more
  const same = (curbs, x, z, at) => {
    const goal = routeTo(net, x, z, curbs, Infinity, false);
    return [far.at(-1), Math.max(0, far.at(-1) - 150)].every((from) => {
      let k = starts.length - 1;
      while (k > 0 && starts[k] > from) k--;
      return (goal.from.get(segs[k]) ?? Infinity) - (from - starts[k]) < (at - from) * 1.25 + 120;
    });
  };
  for (const g of segs) {
    starts.push(total);
    run += g.len;
    total += g.len;
    if (run < EVERY || g.link || g.inner || g.len < 20) continue;
    along(g.pts, g.cum, g.len / 2, spot);
    // with the way it is driven, so the lane across the street does not count; a point needs a curb to stand at that is passed like that
    const [x, z, hx, hz] = [Math.round(spot.x), Math.round(spot.z), Math.round(spot.dx * 10) / 10, Math.round(spot.dz * 10) / 10];
    const curbs = passed(x, z, hx, hz);
    if (!curbs.length || !same(curbs, x, z, total - g.len / 2)) continue;
    pts.push([x, z, hx, hz]);
    far.push(total - g.len / 2);
    run = 0;
  }
  const last = passed(b.x, b.z, b.heading[0], b.heading[1]);
  while (pts.length && (Math.hypot(pts.at(-1)[0] - b.x, pts.at(-1)[1] - b.z) < 250 || !same(last, b.x, b.z, total))) {
    pts.pop();
    far.pop();
  }
  return { pts, total };
}

/** Seconds the bus takes from a to b by these points in the traffic simulation, or Infinity when it does not get there. */
function driven(a, b, pts, seed) {
  const sim = createTrafficSim(empty(), { cap: 12, radius: 400, seed, signal: signalState, halfOf: () => 2.4, seen: () => false, hire: 1, hireHalf: [4.6] });
  const c = sim.hire0;
  const pose = { x: a.x, y: 0, z: a.z, yaw: 0, pitch: 0 };
  sim.step(a.x, a.z);
  if (!sim.send(c, a.x, a.z)) return Infinity;
  const on = () => {
    sim.pose(c, 0, pose);
    sim.step(pose.x, pose.z);
  };
  for (let s = 0; sim.atStop[c] < 0 && s < 120; s += STEP) on();
  const leg = driveWay(a, b, pts);
  const car = { guide: (x, z, hx, hz) => sim.guide(c, x, z, hx, hz), toGo: () => sim.toGo(c), there: () => sim.atStop[c] >= 0 };
  for (let secs = 0; secs < 1500 && sim.state[c] === 1; secs += STEP) {
    on();
    if (leg.follow(car, STEP)) return secs;
  }
  return Infinity;
}

const routes = {};
for (const a of SHUTTLE_STOPS)
  for (const b of SHUTTLE_STOPS) {
    if (a === b) continue;
    let best = null;
    const tried = new Set();
    for (const change of CHANGES) {
      const way = pointsOf(a, b, change);
      if (!way || tried.has(JSON.stringify(way.pts))) continue;
      tried.add(JSON.stringify(way.pts));
      let secs = 0;
      for (const seed of [1, 2, 3]) if (secs < (best?.secs ?? Infinity)) secs = Math.max(secs, driven(a, b, way.pts, seed));
      if (!best || secs < best.secs) best = { ...way, secs, change };
    }
    if (!best || best.secs === Infinity) throw new Error(`no way from ${a.name} to ${b.name} that it gets there by`);
    routes[`${a.id}-${b.id}`] = best.pts;
    console.log(a.id, '->', b.id, `${(best.total / 1609.34).toFixed(1)} mi, ${best.pts.length} points, ${Math.round(best.secs)} s at the most (a change counts ${best.change} m)`);
  }
const body = Object.entries(routes).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`);
fs.writeFileSync(
  'src/realMap/shuttleRoutes.ts',
  ['// Written by scripts/shuttle-routes.mjs: points along the airport shuttle\'s way from each stop to each other one, world metres.', 'export const SHUTTLE_ROUTES: Readonly<Record<string, ReadonlyArray<readonly [number, number, number, number]>>> = {', ...body, '};', ''].join('\r\n'),
);
