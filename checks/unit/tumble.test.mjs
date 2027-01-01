// A 911 crew and Repo Ray are not part of the crowd: a car knocks them over all the same (src/realMap/tumble.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { DOWN_S, lying, upon } from '../../src/realMap/tumble.ts';

const car = (speed, yaw = 0) => ({ mesh: { position: { x: 10, y: 0, z: 20 }, rotation: { y: yaw } }, speed, halfLen: 2.3, halfWidth: 0.95 });

test('a car takes who stands before it, and nobody beside it or on the bridge above', () => {
  assert.ok(upon(car(8), { x: 10.5, y: 0, z: 22.4 }));
  assert.ok(upon(car(-8), { x: 10.5, y: 0, z: 17.6 }), 'in reverse too');
  assert.ok(upon(car(8, Math.PI / 2), { x: 12.4, y: 0, z: 20.5 }), 'whichever way it faces');
  assert.ok(!upon(car(8), { x: 12, y: 0, z: 20 }));
  assert.ok(!upon(car(8), { x: 10, y: 5, z: 20 }));
  assert.ok(!upon(car(2), { x: 10, y: 0, z: 22 }), 'a crawl only pushes');
  assert.ok(!upon(null, { x: 10, y: 0, z: 20 }));
});

test('down in a quarter of a second, and up again by the end', () => {
  assert.equal(lying(DOWN_S), 0);
  assert.equal(lying(DOWN_S - 0.25), 1);
  assert.equal(lying(2), 1);
  assert.ok(lying(0.3) > 0 && lying(0.3) < 0.6);
  assert.equal(lying(0), 0);
  assert.equal(lying(-0.1), 0);
});
