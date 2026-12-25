// The flight over the Strip (src/realMap/flightPath.ts): the way it goes, checked as numbers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { FLIGHT, FLIGHT_S, GATE, flightAt, newPose } from '../../src/realMap/flightPath.ts';
import { parkedAirliners } from '../../src/districts/airportPlan.ts';

const field = JSON.parse(fs.readFileSync(new URL('../../data/osm/airport.json', import.meta.url), 'utf8'));
const every = (dt) => {
  const out = [];
  for (let s = 0; s <= FLIGHT_S; s += dt) out.push({ s, ...flightAt(s, newPose()) });
  return out;
};

test('it leaves from stand A20 and uses the real runways', () => {
  const a20 = field.stands.find((q) => q.ref === 'A20').pts;
  for (const [x, z] of GATE) assert.ok(a20.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.1), `${x}, ${z}`);
  const on = (p, r) => {
    const [dx, dz] = [r.b[0] - r.a[0], r.b[1] - r.a[1]];
    const l = Math.hypot(dx, dz);
    return Math.abs((p.x - r.a[0]) * dz - (p.z - r.a[1]) * dx) / l;
  };
  const ground = every(0.25).filter((p) => p.y === 0 && p.s > FLIGHT.doors + FLIGHT.push + 0.5);
  assert.ok(ground.length > 100);
  for (const p of ground) assert.ok(field.runways.some((r) => on(p, r) < 3), `${p.phase} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
});

test('nothing jumps but the one cut in the dark', () => {
  const all = every(1 / 30);
  let cuts = 0;
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1], all[i]];
    const far = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (far > 50) {
      cuts++;
      assert.ok(a.dark > 0.9 && b.dark > 0.9, 'the cut is dark');
      continue;
    }
    assert.ok(far < 3.4, `${far} m in a frame at ${b.s}`);
    assert.ok(Math.abs(b.yaw - a.yaw) < 0.02 && Math.abs(b.pitch - a.pitch) < 0.006 && Math.abs(b.bank - a.bank) < 0.012, `a jerk at ${b.s.toFixed(1)}: ${(b.yaw - a.yaw).toFixed(4)} ${(b.pitch - a.pitch).toFixed(4)} ${(b.bank - a.bank).toFixed(4)}`);
  }
  assert.equal(cuts, 1);
});

test('it keeps clear of the towers, and of the other jets at the gate', () => {
  const strat = [1612, -3600];
  for (const p of every(0.2)) {
    if (p.y > 20) assert.ok(Math.hypot(p.x - strat[0], p.z - strat[1]) > 350, `the Strat at ${p.s}`);
    assert.ok(Math.abs(p.bank) < 0.65);
  }
  const mid = [GATE[0][0] + 0.8, GATE[0][1] - 16];
  for (const q of parkedAirliners(field.stands, field.buildings ?? [])) assert.ok(Math.hypot(q.x - q.dx * 16 - mid[0], q.z - q.dz * 16 - mid[1]) >= 40);
});

test('the Strip is on the right going up and coming back', () => {
  const right = (p, x, z) => -(x - p.x) * Math.cos(p.yaw) + (z - p.z) * Math.sin(p.yaw);
  const up = every(1).filter((p) => p.phase === 'strip' && p.z < 1500 && p.z > -2500);
  const back = every(1).filter((p) => p.phase === 'return' && p.z < -300 && p.z > -2500);
  assert.ok(up.length > 25 && back.length > 15);
  for (const p of up) assert.ok(right(p, 383, p.z) > 0);
  for (const p of back) assert.ok(right(p, 383, p.z) > 0);
});

test('up and down like a jet: off the ground at speed, gear up after, gear down before', () => {
  const all = every(0.1);
  const off = all.find((p) => p.y > 0.2);
  assert.ok(off.speed > 70);
  assert.equal(all.find((p) => p.y > 150).gear, 0);
  const down = all.findLast((p) => p.y > 0.2);
  assert.equal(down.gear, 1);
  assert.ok(down.speed < 72 && down.pitch > 0.03);
  assert.equal(all.at(-1).phase === 'over' || all.at(-1).phase === 'landing', true);
  assert.ok(Math.max(...all.map((p) => p.y)) <= FLIGHT.high + 1);
});
