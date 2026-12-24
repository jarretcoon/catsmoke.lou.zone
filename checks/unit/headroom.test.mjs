// Lou's head stays out of the walls he faces (src/catPhysics.ts headRoom): how far back he is drawn, which never puts him in, or off, anything.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CAT_RADIUS, HEAD_AHEAD, HEAD_RADIUS, headRoom } from '../../src/catPhysics.ts';

const box = (minX, maxX, minZ, maxZ, minY, topY, isWall = false) => ({ minX, maxX, minZ, maxZ, minY, topY, isWall });
const north = 0; // yaw 0 faces +z
const room = (x, y, z, yaw, cols) => headRoom({ x, y, z }, yaw, cols, { x: 9, z: 9 });
const REACH = HEAD_AHEAD + HEAD_RADIUS;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what ?? ''} ${a}, not ${b}`);

test('H1 as close to a wall as he gets, he is drawn back until his head is in front of it, even a thin one', () => {
  for (const thick of [0.1, 0.35, 5]) {
    const back = room(0, 0, 2 - CAT_RADIUS, north, [box(-5, 5, 2, 2 + thick, 0, 3, true)]);
    near(back.z, CAT_RADIUS - REACH, `${thick} m thick:`);
    near(back.x, 0);
  }
});

test('H2 far enough away, facing along it or away from it, he is where he is', () => {
  const wall = [box(-50, 50, 2, 3, 0, 3, true)];
  assert.deepEqual(room(0, 0, 2 - REACH - 0.01, north, wall), { x: 0, z: 0 });
  assert.deepEqual(room(0, 0, 2 - CAT_RADIUS - 0.01, Math.PI / 2, wall), { x: 0, z: 0 });
  assert.deepEqual(room(0, 0, 2 - CAT_RADIUS - 0.01, Math.PI, wall), { x: 0, z: 0 });
});

test('H3 with something close behind him he goes back only as far as there is room', () => {
  const z = 2 - CAT_RADIUS;
  const back = (gap) => room(0, 0, z, north, [box(-5, 5, 2, 3, 0, 3, true), box(-5, 5, -1, z - CAT_RADIUS - gap, 0, 3, true)]).z;
  assert.equal(back(0.01), 0);
  assert.ok(back(0.3) < -0.2 && back(0.3) > -0.33, `${back(0.3)}`);
  near(back(1), CAT_RADIUS - REACH);
});

test('H4 on a ledge he is not drawn over the edge', () => {
  const ledge = [box(-5, 5, 1, 2, 0, 9, true), box(-5, 5, 0.5, 1, 0, 5)];
  const z = 1 - CAT_RADIUS;
  assert.ok(z + room(0, 5, z, north, ledge).z > 0.5 - CAT_RADIUS);
});

test('H5 a curb, a step, a ceiling and the steps of a stair are not in his way', () => {
  assert.deepEqual(room(0, 0, 0.6, north, [box(-5, 5, 1, 2, 0, 0.3), box(-5, 5, 1, 2, 2.2, 3, true)]), { x: 0, z: 0 });
  const stair = Array.from({ length: 20 }, (_, i) => box(-1, 1, i * 0.25, 20, 0, (i + 1) * 0.19));
  for (let i = 0; i < 12; i++) assert.deepEqual(room(0, (i + 1) * 0.19, i * 0.25 + 0.1, north, stair), { x: 0, z: 0 }, `step ${i}`);
});
