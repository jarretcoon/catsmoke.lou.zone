// Runs the traffic simulation over shipped road tiles with nothing drawn, and measures what must never happen (used by checks/unit/traffic.test.mjs).
import { createLaneNet, along } from '../../../src/streaming/laneGraph.ts';
import { createTrafficSim, STEP } from '../../../src/streaming/trafficSim.ts';
import { signalState } from '../../../src/world/signalTime.ts';
import { airportTiles, graphOf, trafficTiles } from './traffic-tiles.mjs';

export const signal = signalState;
export function netRound(x, z, r, tiles = trafficTiles()) {
  const net = createLaneNet();
  for (const t of tiles) {
    if (t.box[0] > x + r || t.box[2] < x - r || t.box[1] > z + r || t.box[3] < z - r) continue;
    net.add(graphOf(t));
  }
  return net;
}
/** The net a ride to (x, z) finds: the airport's roads are districts of their own. */
export const rideNet = (x, z) => netRound(x, z, 300, x > 1500 && z > 2300 ? airportTiles() : trafficTiles());
const HALVES = [2.35, 2.5, 2.65];
export const makeSim = (net, o = {}) => createTrafficSim(net, { cap: 700, radius: 400, seed: 7, signal, halfOf: (_c, r) => HALVES[Math.floor(r * 3)], seen: () => false, ...o });

/** Do two cars (boxes 1.9 m wide) overlap? */
export function hit(p, hp, q, hq, w = 0.93) {
  const dx = q.x - p.x;
  const dz = q.z - p.z;
  for (const [a, b] of [[p, q], [q, p]]) {
    const ha = a === p ? hp : hq;
    const hb = b === p ? hp : hq;
    const s = Math.sin(a.yaw);
    const c = Math.cos(a.yaw);
    const rs = Math.abs(Math.sin(b.yaw) * s + Math.cos(b.yaw) * c);
    const rc = Math.abs(Math.sin(b.yaw) * c - Math.cos(b.yaw) * s);
    if (Math.abs(dx * s + dz * c) > ha + hb * rs + w * rc) return false;
    if (Math.abs(dx * c - dz * s) > w + hb * rc + w * rs) return false;
  }
  return true;
}

/** Drives `secs` seconds and returns what went wrong. */
export function drive(sim, x, z, secs, each) {
  const out = { overlaps: new Map(), reds: [], cars: 0, speed: 0, moved: 0, samples: 0, ms: 0, worst: 0, longest: 0, still: 0, passed: 0 };
  const n = Math.round(secs / STEP);
  const was = new Array(sim.cap).fill(null);
  const wasS = new Float64Array(sim.cap);
  const idle = new Float64Array(sim.cap);
  const pose = Array.from({ length: sim.cap }, () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }));
  for (let i = 0; i < n; i++) {
    each?.(i * STEP, sim);
    const t0 = performance.now();
    sim.step(x, z);
    const ms = performance.now() - t0;
    out.ms += ms / n;
    if (i > 60) out.worst = Math.max(out.worst, ms);
    for (let c = 0; c < sim.cap; c++) {
      const g = sim.segOf(c);
      if (g) {
        const s = sim.sOf(c) + sim.half[c] - 0.3;
        // the nose went over a stop line in this step: what did the light show?
        if (was[c] === g) for (const l of g.lights) if (wasS[c] <= l.s && s > l.s) (signal(l.phase, sim.now, l.stage) === 'r' ? out.reds.push(`${g.id} t=${sim.now.toFixed(1)}`) : out.passed++);
        wasS[c] = s;
        idle[c] = sim.v[c] < 0.3 ? idle[c] + STEP : 0;
        out.longest = Math.max(out.longest, idle[c]);
      } else idle[c] = 0;
      was[c] = g;
    }
    if (i % 6) continue;
    const cells = new Map();
    for (let c = 0; c < sim.cap; c++) {
      if (!was[c]) continue;
      sim.pose(c, 0, pose[c]);
      out.samples++;
      out.speed += sim.v[c];
      if (sim.v[c] < 0.3) out.still++;
      const k = `${Math.floor(pose[c].x / 8)},${Math.floor(pose[c].z / 8)}`;
      cells.has(k) ? cells.get(k).push(c) : cells.set(k, [c]);
    }
    for (const [k, list] of cells) {
      const [cx, cz] = k.split(',').map(Number);
      for (const c of list)
        for (let u = cx - 1; u <= cx + 1; u++)
          for (let w = cz - 1; w <= cz + 1; w++)
            for (const o of cells.get(`${u},${w}`) ?? []) {
              if (o <= c || Math.abs(pose[c].y - pose[o].y) > 2.4 || !hit(pose[c], sim.half[c] - 0.3, pose[o], sim.half[o] - 0.3)) continue;
              const key = `${was[c].id} | ${was[o].id}`;
              const e = out.overlaps.get(key) ?? { n: 0, t: sim.now, x: pose[c].x, z: pose[c].z, a: c, b: o };
              e.n++;
              out.overlaps.set(key, e);
            }
    }
  }
  out.speed /= out.samples || 1;
  out.still /= out.samples || 1;
  out.cars = sim.count;
  return out;
}
export { along };
