// scripts/reach.mjs: what Lou can walk up to, on a floor with a wall, a step, a stair and a platform.
import assert from 'node:assert/strict';
import test from 'node:test';
import { reach } from '../../scripts/reach.mjs';

const box = (x0, x1, z0, z1, y0, y1, wall = 0) => [x0, x1, z0, z1, y0, y1, wall];

test('he walks round a wall, up a stair, and not onto a roof', () => {
  const stair = Array.from({ length: 6 }, (_, i) => box(10 + i, 11 + i, -2, 2, 0, 0.5 * (i + 1)));
  const boxes = [
    box(-5, 5, 4, 4.1, 0, 3, 1), // a thin wall he can walk round
    ...stair,
    box(16, 22, -4, 4, 2.8, 3), // the floor the stair leads to
    box(-20, -14, -3, 3, 0, 3), // a block without a stair
    box(-30, -24, -30, -29.8, 0, 3, 1), box(-30, -24, -24, -23.8, 0, 3, 1), box(-30, -29.8, -30, -23.8, 0, 3, 1), box(-24.2, -24, -30, -23.8, 0, 3, 1), // a shut room
  ];
  const r = reach(boxes, [0, 0]);
  assert.ok(r.near(0, 0, 6, 0.6), 'behind the wall');
  assert.ok(r.near(20, 3, 0, 0.6), 'at the top of the stair');
  assert.ok(!r.near(-17, 3, 0, 0.6), 'on the block');
  assert.ok(!r.near(-27, 0, -27, 0.6), 'in the shut room');
  assert.ok(r.near(20, 0, 0, 0.6), 'under the upper floor');
});
