// The airport shuttle (src/realMap/shuttle.ts): from every stop it gets to every other one through the traffic simulation, on the shipped roads, with
// the same point-after-point sending the game uses (shuttleDrive.ts), and it never leaves the road on the way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLaneNet } from '../../src/streaming/laneGraph.ts';
import { createTrafficSim, STEP } from '../../src/streaming/trafficSim.ts';
import { signalState } from '../../src/world/signalTime.ts';
import { SHUTTLE_STOPS } from '../../src/realMap/shuttleStops.ts';
import { SHUTTLE_ROUTES } from '../../src/realMap/shuttleRoutes.ts';
import { driveWay } from '../../src/realMap/shuttleDrive.ts';
import { airportTiles, graphOf, trafficTiles } from './lib/traffic-tiles.mjs';

const net = createLaneNet();
for (const t of [...trafficTiles(), ...airportTiles()]) net.add(graphOf(t));

test('the airport shuttle has a way from every stop to every other', () => {
  for (const a of SHUTTLE_STOPS) for (const b of SHUTTLE_STOPS) if (a !== b) assert.ok(SHUTTLE_ROUTES[`${a.id}-${b.id}`], `${a.id}-${b.id}`);
});

test('the airport shuttle drives every leg in the traffic', () => {
  const sim = createTrafficSim(net, { cap: 12, radius: 400, seed: 5, signal: signalState, halfOf: () => 2.4, seen: () => false, hire: 1, hireHalf: [4.6] });
  const c = sim.hire0;
  const pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const car = { guide: (x, z, hx, hz) => sim.guide(c, x, z, hx, hz), toGo: () => sim.toGo(c), there: () => sim.atStop[c] >= 0 };
  // every stop to every other, one leg after the other
  const ids = ['t1', 'strip', 't1', 't3', 'strip', 'rac', 'strip', 't3', 'rac', 't1', 'rac', 't3', 't1'];
  const stop = (id) => SHUTTLE_STOPS.find((s) => s.id === id);
  let at = stop(ids[0]);
  sim.step(at.x, at.z); // the roads round him are listed
  assert.ok(sim.send(c, at.x, at.z), 'it can be sent to Terminal 1');
  for (let t = 0; sim.atStop[c] < 0 && t < 120; t += STEP) {
    sim.pose(c, 0, pose);
    sim.step(pose.x, pose.z);
  }
  for (const id of ids.slice(1)) {
    const to = stop(id);
    const leg = driveWay(at, to);
    let done = false;
    let secs = 0;
    for (; !done && secs < 2400 && sim.state[c] === 1; secs += STEP) {
      sim.pose(c, 0, pose);
      sim.step(pose.x, pose.z);
      done = leg.follow(car, STEP);
    }
    sim.pose(c, 0, pose);
    assert.ok(done, `${at.id} to ${id}: state ${sim.state[c]} at ${Math.round(pose.x)},${Math.round(pose.z)} after ${Math.round(secs)} s`);
    assert.ok(Math.hypot(pose.x - to.x, pose.z - to.z) < 120, `${at.id} to ${id}: stopped at ${Math.round(pose.x)},${Math.round(pose.z)}`);
    at = to;
  }
});
