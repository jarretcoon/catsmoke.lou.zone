// The flowers of the resort planters (src/districts/flowerBed.ts): small, on the leaves, inside the planter and in more than one color.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blooms } from '../../src/districts/flowerBed.ts';

const MOUNDS = [-1, 0, 1].map((z) => ({ y: 0.4, z, rx: 0.6, ry: 0.3, rz: 0.6 }));

test('F1 every bloom sits on the leaves and inside the bed, no wider than a hand', () => {
  for (const seed of [0, 1, 2, 3, 4, 996]) {
    const g = blooms(MOUNDS, 2.7, 40, seed);
    const p = g.getAttribute('position');
    const each = (5 * 3 + 4) * 3;
    assert.equal(p.count % each, 0);
    assert.ok(p.count / each >= 30, `${p.count / each} of 40 stand (seed ${seed})`);
    for (let i = 0; i < p.count; i += each) {
      const xs = [...Array(each).keys()].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]);
      for (const [x, y, z] of xs) assert.ok(Math.abs(x) < 0.75 && y > 0.38 && y < 0.85 && Math.abs(z) < 1.45, `${x}, ${y}, ${z}`);
      for (const k of [0, 1, 2]) assert.ok(Math.max(...xs.map((q) => q[k])) - Math.min(...xs.map((q) => q[k])) < 0.2);
    }
    const c = g.getAttribute('color');
    assert.ok(new Set([...Array(p.count / each).keys()].map((n) => [0, 1, 2].map((k) => c.array[n * each * 3 + 3 + k].toFixed(2)).join())).size >= 3, 'three colors or more');
  }
});

test('F2 the same bed is the same flowers', () => {
  assert.deepEqual(blooms(MOUNDS, 2.7, 40, 7).getAttribute('position').array, blooms(MOUNDS, 2.7, 40, 7).getAttribute('position').array);
});
