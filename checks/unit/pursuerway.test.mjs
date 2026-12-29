// Officers and Animal Control run round what stands in the way (src/pursuerWay.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wayRound } from '../../src/pursuerWay.ts';

const run = (from, to, boxes, secs = 30, speed = 6) => {
  const solid = (x, _y, z) => boxes.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const w = { side: 0, keep: 0 };
  const out = { x: 0, z: 0 };
  let [x, z] = from;
  let inside = 0;
  for (let t = 0; t < secs; t += 1 / 60) {
    const d = Math.hypot(to[0] - x, to[1] - z);
    if (d < 0.9) return { t, inside };
    if (wayRound(w, 1 / 60, x, 0, z, (to[0] - x) / d, (to[1] - z) / d, solid, out)) [x, z] = [x + (out.x * speed) / 60, z + (out.z * speed) / 60];
    if (solid(x, 0, z)) inside++;
  }
  return { t: Infinity, inside, x, z };
};
test('PW1 straight at him when nothing is in the way', () => {
  const r = run([0, 0], [30, 0], []);
  assert.ok(r.t < 5.2, String(r.t));
});
test('PW2 round a building, never through it', () => {
  for (let i = 0; i < 12; i++) {
    const r = run([0, i - 6], [60, 3], [[20, 40, -14, 12]]);
    assert.ok(r.inside < 4, `${r.inside} frames inside it`); // (a corner brushed by an inch)
    assert.ok(r.t < 22, `from ${i - 6}: still at ${r.x?.toFixed(0)}, ${r.z?.toFixed(0)}`);
  }
});
test('PW3 through a gap between two walls', () => {
  const r = run([0, 0], [30, 0], [[14, 15, -20, -1.6], [14, 15, 1.6, 20]]);
  assert.ok(r.t < 6 && !r.inside);
});
