// The flowers of the resort planters (src/world/flowerBed.ts): small, on the leaves, inside the planter and in more than one color.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clippedBall, palmCrown } from '../../src/world/clippedGreen.ts';
import { blooms } from '../../src/world/flowerBed.ts';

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

test('F3 every leaf of a clipped ball is on it and faces out', () => {
  const g = clippedBall(0.4, 200, 0.09, 3);
  const [p, n, c] = ['position', 'normal', 'color'].map((k) => g.getAttribute(k));
  assert.equal(p.count, n.count);
  assert.equal(p.count, c.count);
  const at = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
  for (let i = 0; i < p.count; i += 3) {
    const [a, b, d] = [at(p, i), at(p, i + 1), at(p, i + 2)];
    const [u, v] = [b.map((q, k) => q - a[k]), d.map((q, k) => q - a[k])];
    const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const out = at(n, i);
    assert.ok(face[0] * out[0] + face[1] * out[1] + face[2] * out[2] > 0, `triangle ${i / 3} faces in`);
    for (const q of [a, b, d]) assert.ok(Math.hypot(...q) > 0.3 && Math.hypot(...q) < 0.52, `${q}`);
  }
});

test('F4 a potted palm has fronds all round it, no longer than asked, each leaf drawn on both its faces', () => {
  const g = palmCrown(1.7, 15, 4);
  const p = g.getAttribute('position');
  const round = new Set();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    assert.ok(Math.hypot(x, z) < 1.7 * 1.25 && y > -1.7 && y < 1.7, `${x}, ${y}, ${z}`);
    if (Math.hypot(x, z) > 0.8) round.add(Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 7.999));
  }
  assert.equal(round.size, 8);
  for (let i = 0; i < p.count; i += 6) for (const [a, b] of [[0, 3], [1, 5], [2, 4]]) assert.deepEqual([p.getX(i + a), p.getY(i + a), p.getZ(i + a)], [p.getX(i + b), p.getY(i + b), p.getZ(i + b)]);
});
