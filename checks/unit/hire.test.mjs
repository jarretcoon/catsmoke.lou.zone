// Cars for hire on the true-size Strip (the phone's Waymo, Uber and cab): one that is sent comes to the curb near Lou, waits there, drives where it is told,
// and goes its way when it is let go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RIDE_PLACES } from '../../src/realMap/ridePlaces.ts';
import { curbsNear } from '../../src/streaming/laneRoute.ts';
import { makeSim, netRound } from './lib/traffic-run.mjs';

const at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };

for (const [name, x, z, to, seed] of [['Bellagio', -26, 450, [-10, -300], 3], ['Harmon', 3, 604, [60, -700], 1], ['Sahara', 1370, -3190, [870, -2129], 1]])
  test(`a car sent to ${name} picks Lou up and takes him on`, () => {
    const sim = makeSim(netRound(x, z, 1300), { seed, cap: 427, buses: 4, hire: 3, radius: 420 });
    sim.busy = 1;
    sim.fill(x, z, 100);
    for (let i = 0; i < 300; i++) sim.step(x, z);
    const c = sim.hire0;
    assert.equal(sim.state[c], 0, 'none is about until one is sent');
    const curb = sim.send(c, x, z);
    assert.ok(curb && Math.hypot(curb.x - x, curb.z - z) < 90, 'there is a curb near him');
    let t = 0;
    const drive = (secs, px, pz) => {
      for (t = 0; t < secs && sim.atStop[c] < 0; t += 1 / 30) {
        if (px === undefined) sim.pose(c, 0, at);
        sim.step(px ?? at.x, pz ?? at.z);
        assert.equal(sim.state[c], 1, 'it stays on the road');
      }
    };
    drive(400, x, z);
    sim.pose(c, 0, at);
    assert.ok(sim.atStop[c] >= 0 && Math.hypot(at.x - curb.x, at.z - curb.z) < 4, `it is at the curb after ${t.toFixed(0)} s`);
    for (let i = 0; i < 1200; i++) sim.step(x, z);
    assert.ok(sim.atStop[c] >= 0 && sim.v[c] < 0.1, 'it waits');
    assert.ok(sim.guide(c, to[0], to[1]), 'there is a way');
    const far = sim.toGo(c);
    assert.ok(far > 600 && far < 3000, `${far} m`);
    drive(900);
    sim.pose(c, 0, at);
    assert.ok(sim.atStop[c] >= 0 && Math.hypot(at.x - to[0], at.z - to[1]) < 115, `it is there after ${t.toFixed(0)} s`);
    sim.letGo(c);
    for (let i = 0; i < 9000 && sim.state[c]; i++) sim.step(x, z);
    assert.equal(sim.state[c], 0, 'it has gone its way');
  });

test('every place on the list has a curb where a car can let him out', () => {
  for (const p of RIDE_PLACES) {
    const curb = curbsNear(netRound(p.x, p.z, 300), p.x, p.z, 110)[0];
    assert.ok(curb && curb.d < 90, `${p.name}: ${curb ? `the nearest counts as ${curb.d.toFixed(0)} m` : 'none'}`);
  }
});
