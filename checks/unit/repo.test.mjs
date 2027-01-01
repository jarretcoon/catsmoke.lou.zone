// The repo man (src/realMap/repoMan.ts) in numbers: his truck passes the car in its lane without touching it, the car comes round behind the truck and up onto the bed,
// and the traffic lets the truck come, stop short of the car and drive on with it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { curbsNear } from '../../src/streaming/laneRoute.ts';
import { along as on } from '../../src/streaming/laneGraph.ts';
import { RIDE_PLACES } from '../../src/realMap/ridePlaces.ts';
import { along, around, clears, onRamp, plan, SHORT_M, TRUCK, waitsAt, wayBehind, wholeWay } from '../../src/realMap/repoPlan.ts';
import { REPO_HALF } from '../../src/world/trafficCalls.ts';
import { makeSim, netRound } from './lib/traffic-run.mjs';

const HALVES = [1.1, 2.1, 2.4, 2.9, 4.2]; // a motorcycle to the stretch limo

/** Do two boxes on the ground overlap? */
function touch(p, hl, hw, q, ql, qw) {
  for (const [a, al, aw, b, bl, bw] of [[p, hl, hw, q, ql, qw], [q, ql, qw, p, hl, hw]]) {
    const [s, c] = [Math.sin(a.yaw), Math.cos(a.yaw)], dx = b.x - a.x, dz = b.z - a.z, rs = Math.abs(Math.sin(b.yaw) * s + Math.cos(b.yaw) * c), rc = Math.abs(Math.sin(b.yaw) * c - Math.cos(b.yaw) * s);
    if (Math.abs(dx * s + dz * c) > al + bl * rs + bw * rc || Math.abs(dx * c - dz * s) > aw + bl * rc + bw * rs) return false;
  }
  return true;
}

test('the truck goes round the car in its lane without touching it, and ends up right before it', () => {
  for (const half of HALVES) for (let ahead = TRUCK.half + half + 4.5; ahead < 38; ahead += 1.5) {
    const all = wholeWay(ahead, half), car = { x: 0, z: ahead, yaw: 0 };
    for (let s = 0; s <= all; s += 0.25) {
      const a = around(s, all);
      assert.ok(!touch({ x: a.left, z: s, yaw: a.yaw }, TRUCK.half, TRUCK.wide, car, half, 0.95), `half ${half}, car ${ahead} m ahead: touches after ${s} m`);
      assert.ok(Math.abs(a.yaw) < 0.75, `turned ${a.yaw}`);
    }
    const end = around(all, all);
    assert.ok(Math.abs(end.left) < 1e-6 && Math.abs(end.yaw) < 0.02);
    assert.ok(Math.abs(ahead - all - waitsAt(half)) < 1e-6);
  }
  // beside it already: straight on, and in
  for (let s = 0; s <= wholeWay(0.6, 2.4, 2.4); s += 0.25) {
    const a = around(s, wholeWay(0.6, 2.4, 2.4), 2.4);
    assert.ok(!touch({ x: a.left, z: s, yaw: a.yaw }, TRUCK.half, TRUCK.wide, { x: 0, z: 0.6, yaw: 0 }, 2.4, 0.95), `beside it: touches after ${s} m`);
  }
});

test('from anywhere near, the car ends up straight behind the truck, forward or backing', () => {
  const truck = { x: 100, z: -40, yaw: 0.7 }, f = [Math.sin(0.7), Math.cos(0.7)];
  let tried = 0;
  for (const half of HALVES) for (let a = 0; a < 6.2; a += 0.5) for (const d of [14, 25, 40]) for (const yaw of [0, 1.3, 2.9, 4.4]) {
    const car = { x: 100 - f[0] * 8 + Math.sin(a) * d, z: -40 - f[1] * 8 + Math.cos(a) * d, yaw }, w = wayBehind(truck, car, half), s = along(w, 0), e = along(w, 1);
    assert.ok(Math.hypot(s.x - car.x, s.z - car.z) < 1e-6 && Math.cos(s.yaw - yaw) > 0.999, 'it starts as it stands');
    assert.ok(Math.hypot(e.x - 100 - f[0] * waitsAt(half), e.z + 40 - f[1] * waitsAt(half)) < 1e-6);
    assert.ok(Math.cos(e.yaw - 0.7) * (w.back ? -1 : 1) > 0.999, 'in line with the bed');
    if (plan(truck, car, half, false) !== 'load') continue;
    tried++;
    for (let t = 0; t <= 1; t += 0.02) assert.ok(!touch({ ...truck, x: truck.x - f[0] * 0, z: truck.z }, TRUCK.half, TRUCK.wide, along(w, t), half, 0.9), 'clear of the truck');
  }
  assert.ok(tried > 150, `${tried} ways`);
  assert.equal(clears(wayBehind(truck, { x: 100 + f[0] * 14, z: -40 + f[1] * 14, yaw: 0.7 }, 2.4), truck, 2.4), false, 'not through the truck');
});

test('up the ramps: from the road to the bed, never down again, and flat at both ends', () => {
  for (const half of HALVES) {
    let was = -1;
    for (let z = waitsAt(half); z <= TRUCK.mid; z += 0.05) {
      const r = onRamp(z, half);
      assert.ok(r.y >= was - 1e-9 && r.up >= 0 && r.up < 0.36, `${r.y} ${r.up}`);
      was = r.y;
    }
    assert.ok(onRamp(waitsAt(half), half).y < 0.02);
    assert.ok(Math.abs(onRamp(TRUCK.mid, half).y - TRUCK.bed) < 0.02 && onRamp(TRUCK.mid, half).up < 0.02);
  }
  assert.equal(REPO_HALF, TRUCK.half);
});

test('sent for a car at the curb, the truck comes, can get at it, and drives on with it', { timeout: 120_000 }, () => {
  const at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, sp = { i: 0, x: 0, y: 0, z: 0, dx: 0, dz: 0 };
  let good = 0;
  const places = ['Welcome to Fabulous Las Vegas sign', 'Mandalay Bay', 'MGM Grand', 'Caesars Palace', 'Wynn', 'Treasure Island', 'Circus Circus', 'Fontainebleau'];
  for (const name of places) {
    const p = RIDE_PLACES.find((q) => q.name === name), net = netRound(p.x, p.z, 1300), c0 = curbsNear(net, p.x, p.z, 110)[0];
    sp.i = 0;
    on(c0.seg.pts, c0.seg.cum, c0.s, sp);
    const car = { x: sp.x, z: sp.z, yaw: Math.atan2(sp.dx, sp.dz) }, [hx, hz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
    const sim = makeSim(net, { seed: 3, cap: 427, buses: 4, hire: 1, radius: 420, hireHalf: [REPO_HALF] }), c = sim.hire0, ob = sim.obstacles[0];
    sim.busy = 1;
    sim.fill(p.x, p.z, 100);
    Object.assign(ob, { x: car.x, y: 0, z: car.z, vx: 0, vz: 0, yaw: car.yaw, hl: 2.6, hw: 0.95, foot: false });
    sim.obstacleCount = 1;
    for (let i = 0; i < 300; i++) sim.step(p.x, p.z);
    assert.equal(sim.join(c, car.x, car.z + 4000, hx, hz), false, 'no lane there');
    if (!sim.send(c, car.x - hx * SHORT_M, car.z - hz * SHORT_M, hx, hz)) continue;
    let can = 'no';
    for (let i = 0, still = 0; i < 3600 && can === 'no'; i++) {
      sim.step(p.x, p.z);
      sim.pose(c, 0, at);
      still = sim.v[c] < 0.4 ? still + 1 : 0;
      if (sim.atStop[c] >= 0 || (still > 90 && Math.hypot(at.x - car.x, at.z - car.z) < 38)) can = plan(at, car, 2.4, true);
      if (sim.atStop[c] >= 0) break;
    }
    if (can !== 'round') continue;
    sim.take(c);
    sim.release(c);
    const q = { x: car.x - hx * waitsAt(2.4), z: car.z - hz * waitsAt(2.4) };
    Object.assign(ob, { hl: REPO_HALF, hw: TRUCK.wide });
    let i = 0;
    for (; i < 1200 && !sim.join(c, q.x, q.z, hx, hz); i++) {
      if (i > 150) Object.assign(q, { x: q.x + (hx * 2.5) / 30, z: q.z + (hz * 2.5) / 30 });
      Object.assign(ob, q);
      sim.step(p.x, p.z);
    }
    sim.obstacleCount = 0;
    sim.pose(c, 0, at);
    assert.ok(i === 1200 || Math.hypot(at.x - q.x, at.z - q.z) < 4.6, 'it drives on from where it stands');
    for (i = 0; i < 2400 && sim.state[c] === 1 && Math.hypot(at.x - q.x, at.z - q.z) < 40; i++) {
      sim.step(p.x, p.z);
      sim.pose(c, 0, at);
    }
    if (Math.hypot(at.x - q.x, at.z - q.z) >= 40) good++;
  }
  assert.ok(good >= places.length - 2, `${good} of ${places.length}`);
});
