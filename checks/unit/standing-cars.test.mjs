// A car that stands still on the true-size map stops Lou (src/realMap/standingCars.ts): walked with the game's own steps, no browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CAT_RADIUS, moveCat } from '../../src/catPhysics.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';
import { standingCarBoxes, standingTraffic } from '../../src/realMap/standingCars.ts';

const car = (x, z, yaw = Math.PI, o = {}) => ({ mesh: { position: { x, y: 0, z }, rotation: { y: yaw } }, speed: 0, halfLen: 2.6, ...o });

/** Walks from a to b at 5 m/s for as long as it should take, and says how far in the car's own frame he came. */
function walk(cars, [ax, az], [bx, bz]) {
  const p = { x: ax, y: 0, z: az };
  const d = Math.hypot(bx - ax, bz - az);
  for (let t = 0; t < d / 5; t += 1 / 60) {
    const v = { x: ((bx - ax) / d) * 5, y: 0, z: ((bz - az) / d) * 5 };
    p.y = Math.max(0, moveCat(p, v, 1 / 60, standingCarBoxes(cars, p)));
  }
  return p;
}

test('the car beside every start is solid: he cannot walk through it, along it or across it', () => {
  const cars = REAL_PLACES.map((p) => car(...p.car));
  for (const { id, car: [x, z] } of REAL_PLACES) {
    assert.ok(walk(cars, [x, z + 6], [x, z - 6]).z >= z + 2.3 + CAT_RADIUS - 0.01, `${id}: from the south`);
    assert.ok(walk(cars, [x, z - 6], [x, z + 6]).z <= z - 2.3 - CAT_RADIUS + 0.01, `${id}: from the north`);
    assert.ok(walk(cars, [x + 6, z], [x - 6, z]).x >= x + 0.96 + CAT_RADIUS - 0.01, `${id}: from the east`);
  }
});

test('a car left at an angle is solid at that angle: he stops at its side and walks past its corner', () => {
  for (let deg = 0; deg < 360; deg += 15) {
    const yaw = (deg * Math.PI) / 180;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (side, along) => [side * cos + along * sin, -side * sin + along * cos];
    const p = walk([car(0, 0, yaw)], at(5, 0), at(-5, 0));
    const side = p.x * cos - p.z * sin;
    const along = p.x * sin + p.z * cos;
    assert.ok(side > 0.9 || Math.abs(along) > 2.2, `${deg} degrees: he stands in the car (${side.toFixed(2)}, ${along.toFixed(2)})`);
    const past = walk([car(0, 0, yaw)], at(5, 4), at(-5, 4));
    assert.ok(Math.hypot(past.x - at(-5, 4)[0], past.z - at(-5, 4)[1]) < 0.2, `${deg} degrees: something stops him behind the car`);
  }
});

test('a car that drives, one he drives and one with solids of its own are left alone; one he is in the middle of lets him out', () => {
  const p = { x: 0, y: 0, z: 3 };
  assert.equal(standingCarBoxes([car(0, 0)], p).length, 1);
  for (const o of [{ speed: 6 }, { hijacked: true }, { rig: {} }, { baked: true }]) assert.deepEqual(standingCarBoxes([car(0, 0, 0, o)], p), []);
  assert.deepEqual(standingCarBoxes([car(0, 0)], { x: 0, y: 0, z: 1 }), []);
  assert.deepEqual(standingCarBoxes([car(100, 0)], p), [], 'far away');
  assert.ok(walk([car(0, 0)], [0, 0], [0, 6]).z > 5.8, 'he gets out');
});

test('the traffic that waits at a light is solid too, and a bus is as big as a bus; what drives, is parked or is not there is not', () => {
  const stream = (o = {}) => ({ kind: 'taxi', halfLen: 2.64, x: 0, y: 0, z: 0, yaw: Math.PI, speed: 0, hidden: false, taken: false, parked: false, src: { live: true }, ...o });
  const at = (cars, from, to) => {
    const p = { x: from[0], y: 0, z: from[1] };
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let t = 0; t < d / 5; t += 1 / 60) {
      const v = { x: ((to[0] - from[0]) / d) * 5, y: 0, z: ((to[1] - from[1]) / d) * 5 };
      p.y = Math.max(0, moveCat(p, v, 1 / 60, standingCarBoxes(standingTraffic(cars, p), p)));
    }
    return p;
  };
  assert.ok(at([stream()], [0, 6], [0, -6]).z >= 2.34 + CAT_RADIUS - 0.01, 'he walks into the taxi');
  assert.ok(at([stream({ kind: 'bus', halfLen: 6.4 })], [6, 0], [-6, 0]).x >= 1.28 + CAT_RADIUS - 0.01, 'he walks into the bus');
  for (const o of [{ speed: 4 }, { hidden: true }, { taken: true }, { parked: true }, { src: { live: false } }, { x: 60 }]) assert.deepEqual(standingTraffic([stream(o)], { x: 0, z: 3 }), [], JSON.stringify(o));
});
