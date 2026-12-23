// [G] with a Deuce and a car side by side: the nearer one, measured from its side, or the one Lou faces when both are as near (src/reach.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { means } from '../../src/reach.ts';

// the bus stands along the curb, pointing north; the car is parked beside the pavement
const bus = { x: 0, z: 0, yaw: Math.PI, hl: 6, hw: 1.3 };
const car = { x: 7, z: 0, yaw: Math.PI, hl: 2.4, hw: 0.95 };
const west = -Math.PI / 2;
const east = Math.PI / 2;

test('right beside the car he takes the car, though a bus is in reach', () => {
  assert.ok(means({ x: 5.6, z: 0, yaw: west }, bus, car), 'even with his back to it');
  assert.ok(means({ x: 5.6, z: 1, yaw: east }, bus, car));
});

test('right beside the bus he boards the bus, though its middle is farther off than the car', () => {
  const lou = { x: 2, z: 5.5, yaw: east };
  assert.ok(Math.hypot(lou.x - bus.x, lou.z - bus.z) > 5.8, 'near its end');
  assert.ok(!means(lou, bus, { ...car, x: 5.4, z: 5.5 }));
});

test('as near to both, he takes the one he faces', () => {
  const lou = { x: 3.7, z: 0 };
  assert.ok(means({ ...lou, yaw: east }, bus, car));
  assert.ok(!means({ ...lou, yaw: west }, bus, car));
  assert.ok(!means({ ...lou, yaw: 0 }, bus, car), 'facing neither: the ride');
});

test('a ride that waits for him stands where he stands, and wins', () => {
  assert.ok(!means({ x: 5.6, z: 0, yaw: east }, { x: 5.6, z: 0 }, car));
});
