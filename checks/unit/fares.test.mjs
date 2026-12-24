// The cab game's numbers (src/realMap/fares.ts): every stop can be reached, the clock is fair, and a better ride pays more.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { farePay, fareSeconds, fareStops, hailSpots, pickStop, roadMetres } from '../../src/realMap/fares.ts';

const kerbs = JSON.parse(fs.readFileSync(new URL('../../data/street/boulevard.json', import.meta.url), 'utf8'));
const lane = (z, dir) => {
  const xs = dir === 1 ? kerbs.south : kerbs.north;
  const i = Math.floor((z - kerbs.z0) / kerbs.step);
  return i < 0 || i + 1 >= xs.length ? null : { x: xs[i], yaw: 0 };
};
const stops = fareStops(lane);

test('the stops are real places, each once, all along the Strip', () => {
  assert.ok(stops.length >= 20, `${stops.length} stops`);
  assert.equal(new Set(stops.map((s) => s.name)).size, stops.length);
  for (const n of ['Town Square', 'Sphere', 'The STRAT', 'Paris & the Eiffel Tower', 'Mandalay Bay', 'Wynn']) assert.ok(stops.some((s) => s.name === n), n);
  for (const s of stops) assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z), s.name);
});

test('from any stop there is somewhere to go, never where he already is, and farther on a streak', () => {
  for (const from of stops) {
    for (const rnd of [0, 0.5, 0.999]) {
      const to = pickStop(from, stops, 0, rnd);
      assert.ok(Math.hypot(to.x - from.x, to.z - from.z) > 300, `${from.name} to ${to.name}`);
    }
  }
  const longest = (streak) => Math.max(...stops.flatMap((f) => [0, 0.3, 0.6, 0.999].map((r) => roadMetres(f, pickStop(f, stops, streak, r)))));
  assert.ok(longest(6) > longest(0));
});

test('the clock allows for the way at a speed a cab can drive, and tightens', () => {
  for (const metres of [400, 1000, 2500, 4000]) {
    for (const streak of [0, 4, 20]) {
      const mph = (metres / fareSeconds(metres, streak, false)) * 2.237;
      assert.ok(mph < 46, `${metres} m at streak ${streak}: ${mph.toFixed(0)} mph on average`);
    }
    assert.ok(fareSeconds(metres, 8, false) < fareSeconds(metres, 0, false));
    assert.ok(fareSeconds(metres, 0, true) > fareSeconds(metres, 0, false));
  }
});

test('a quick ride, tips and a streak pay more; the parts add up', () => {
  const slow = farePay(1500, 2, 60, 0, 0);
  const quick = farePay(1500, 40, 60, 0, 0);
  assert.equal(slow.rating, 'MADE IT');
  assert.equal(quick.rating, 'SPEEDY');
  assert.ok(quick.total > slow.total);
  assert.ok(farePay(1500, 2, 60, 0, 5).total > slow.total);
  const p = farePay(2000, 20, 60, 7, 3);
  assert.equal(p.total, p.fare + p.bonus + p.tips);
});

test('people wave from both sides of the Boulevard, on its sidewalk, and somewhere even off it', () => {
  for (let z = -2100; z < 3900; z += 100) {
    for (const along of [1, -1]) {
      const spots = hailSpots(lane, { x: 0, z }, along, () => 0.5);
      assert.ok(spots.length, `z ${z}`);
      for (const s of spots) {
        const [west, east] = [lane(s.z, 1), lane(s.z, -1)];
        assert.ok(s.x < west.x - 2 || s.x > east.x + 2, `(${s.x}, ${s.z}) stands in the road`);
      }
    }
  }
  assert.equal(hailSpots(lane, { x: 1612, z: -3600 }, 1, () => 0.5).length, 1);
});
