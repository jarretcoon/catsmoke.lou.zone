// Cars for hire on the true-size Strip (the phone's Waymo, Uber and cab): one that is sent comes to the curb near Lou, waits there, drives where it is told,
// and goes its way when it is let go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RIDE_PLACES } from '../../src/realMap/ridePlaces.ts';
import { curbsNear } from '../../src/streaming/laneRoute.ts';
import { makeSim, netRound, rideNet } from './lib/traffic-run.mjs';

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
    assert.ok(sim.atStop[c] >= 0 && Math.hypot(at.x - curb.x, at.z - curb.z) < 14, `it is at the curb after ${t.toFixed(0)} s`);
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

test('Lou in the lane of the car he called: it lets him in where he stands', () => {
  const [x, z] = [-26, 450];
  const sim = makeSim(netRound(x, z, 1300), { seed: 3, cap: 427, buses: 4, hire: 3, radius: 420 });
  sim.busy = 1;
  sim.fill(x, z, 100);
  for (let i = 0; i < 300; i++) sim.step(x, z);
  const c = sim.hire0;
  assert.ok(sim.send(c, x, z));
  for (let i = 0; i < 9000 && !(sim.toGo(c) < 45 && sim.v[c] > 3); i++) sim.step(x, z);
  sim.pose(c, 0, at);
  assert.ok(sim.toGo(c) > 25 && sim.atStop[c] < 0, `${sim.toGo(c)} m to go`);
  const lou = { x: at.x + Math.sin(at.yaw) * 17, z: at.z + Math.cos(at.yaw) * 17 };
  Object.assign(sim.obstacles[0], { ...lou, y: at.y, vx: 0, vz: 0, yaw: 0, hl: 0.35, hw: 0.35, foot: true });
  sim.obstacleCount = 1;
  for (let i = 0; i < 450 && sim.atStop[c] < 0; i++) sim.step(x, z);
  sim.pose(c, 0, at);
  assert.ok(sim.atStop[c] >= 0 && Math.hypot(at.x - lou.x, at.z - lou.z) < 10, `${Math.hypot(at.x - lou.x, at.z - lou.z)} m from him`);
  sim.obstacleCount = 0; // he is in
  assert.ok(sim.guide(c, -10, -300));
  for (let i = 0; i < 2400; i++) sim.step(at.x, at.z);
  const from = { x: at.x, z: at.z };
  sim.pose(c, 0, at);
  assert.ok(Math.hypot(at.x - from.x, at.z - from.z) > 30, 'and drives on');
});

test('a called car does not keep him waiting: it comes from this side of the lights and lines where it can', () => {
  // it used to take a minute as often as not, and over two minutes one time in ten: the car was picked by distance alone
  const waits = [];
  for (const name of ['Bellagio Fountains', 'Excalibur', 'The STRAT', 'Sahara', 'Paris & the Eiffel Tower', 'Wynn', 'New York-New York', 'Fashion Show'])
    for (const seed of [1, 2]) {
      const p = RIDE_PLACES.find((q) => q.name === name);
      const look = seed % 2 ? -1 : 1; // he looks up the road, or down it, and nothing turns into another car near him there
      const seen = (x, z) => Math.abs(x - p.x) < Math.max(12, (z - p.z) * look * 1.1) && (z - p.z) * look > -5;
      const sim = makeSim(netRound(p.x, p.z, 900), { seed, cap: 427, buses: 4, hire: 3, radius: 420, seen });
      sim.busy = 1;
      sim.fill(p.x, p.z, 100 + seed * 17);
      for (let i = 0; i < 600; i++) sim.step(p.x, p.z);
      const c = sim.hire0;
      assert.ok(sim.send(c, p.x, p.z), name);
      sim.pose(c, 0, at);
      let [x, z, t] = [at.x, at.z, 0];
      for (; t < 200 && sim.atStop[c] < 0; t += 1 / 30) {
        sim.step(p.x, p.z);
        sim.pose(c, 0, at);
        const jump = Math.hypot(at.x - x, at.z - z);
        const near = (px, pz) => Math.hypot(px - p.x, pz - p.z) < 44 || (seen(px, pz) && Math.hypot(px - p.x, pz - p.z) < 88);
        assert.ok(jump < 2 || (!near(x, z) && !near(at.x, at.z)), `${name}: another car became his in plain sight`);
        [x, z] = [at.x, at.z];
      }
      waits.push([t, `${name} ${seed}: ${t.toFixed(0)} s`]);
    }
  waits.sort((a, b) => a[0] - b[0]);
  const all = waits.map((w) => w[1]).join(', ');
  assert.ok(waits[8][0] < 35, all);
  // (the longest at the Sahara stands in the line for one whole red, 45 m from him: 123 s. Over eight runs a place the mean is 30 s, as before)
  assert.ok(waits.at(-2)[0] < 110 && waits.at(-1)[0] < 130, all);
});

test('every place on the list has a curb where a car can let him out', () => {
  for (const p of RIDE_PLACES) {
    const curb = curbsNear(rideNet(p.x, p.z), p.x, p.z, 110)[0];
    assert.ok(curb && curb.d < 90, `${p.name}: ${curb ? `the nearest counts as ${curb.d.toFixed(0)} m` : 'none'}`);
  }
});

test('and it is on the side of the Boulevard where the place is', () => {
  // Caesars and Park MGM used to let him out across all the lanes from their doors
  for (const p of RIDE_PLACES) {
    const { seg, s } = curbsNear(rideNet(p.x, p.z), p.x, p.z, 110)[0];
    let k = 0;
    while (k * 2 + 5 < seg.pts.length && seg.cum[k + 1] < s) k++;
    const dx = seg.pts[k * 2 + 2] - seg.pts[k * 2];
    const dz = seg.pts[k * 2 + 3] - seg.pts[k * 2 + 1];
    const t = (s - seg.cum[k]) / Math.hypot(dx, dz);
    const ox = p.x - seg.pts[k * 2] - dx * t;
    const oz = p.z - seg.pts[k * 2 + 1] - dz * t;
    const off = Math.hypot(ox, oz);
    assert.ok(off < 60, `${p.name}: ${off.toFixed(0)} m from the car`);
    assert.ok(!seg.lane.main || off < 22 || ox * -dz + oz * dx > 0, `${p.name}: across the road from the car`);
  }
});

test('a long ride keeps to its way: past the turn at Sands Avenue without going round again', () => {
  // it used to count on a lane that ends there, never got across, and was carried off the Boulevard: 760 m further to go, at every ride south from Caesars
  const [x, z] = [-10, -300];
  const sim = makeSim(netRound(x, z, 1300), { seed: 1, cap: 427, buses: 4, hire: 3, radius: 420 });
  sim.busy = 1;
  sim.fill(x, z, 100);
  const c = sim.hire0;
  sim.send(c, x, z);
  for (let i = 0; i < 30 * 300 && sim.atStop[c] < 0; i++) sim.step(x, z);
  assert.ok(sim.atStop[c] >= 0, 'it came');
  assert.ok(sim.guide(c, -20, 2800));
  let least = sim.toGo(c);
  const start = least;
  let round = 0;
  for (let i = 0; i < 30 * 500 && sim.state[c] === 1; i++) {
    sim.pose(c, 0, at);
    sim.step(at.x, at.z);
    const to = sim.toGo(c);
    least = Math.min(least, to);
    round = Math.max(round, to - least);
  }
  assert.ok(round < 150, `${round.toFixed(0)} m further to go than before`);
  assert.ok(start - least > 500, `it got ${(start - least).toFixed(0)} m nearer`);
});
