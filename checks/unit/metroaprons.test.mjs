// The ground laid round what stands in the valley without any (scripts/metro-aprons.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import { aprons } from '../../scripts/metro-aprons.mjs';

const box = { x0: 0, x1: 800, z0: 0, z1: 800 };
const rect = (x, z, w, d, a = 0) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + p * Math.cos(a) - q * Math.sin(a), z + p * Math.sin(a) + q * Math.cos(a)]);
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = ([x, z], r) => { let v = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) v = !v; return v; };
const lot = (x, z, w, d, more, a = 0) => [rect(x, z, w, d, a), rect(x, z, w + more, d + more, a)];

test('a building gets a lot with straight sides, whichever way it stands', () => {
  for (const a of [0, 0.2, 0.4, 0.785, 1.3]) {
    const [p, ...more] = aprons(box, [lot(300, 300, 12, 9, 20, a)], []);
    assert.equal(more.length, 0);
    assert.ok(p.o.length >= 4 && p.o.length <= 9, `${p.o.length} corners at ${a}`);
    assert.ok(Math.abs(area(p.o) / (64 * 58) - 1) < 0.06, `${area(p.o).toFixed(0)} m2 at ${a}`);
  }
});

test('it does not cross a street, nor lie on what a neighbour has', () => {
  const street = rect(330, 300, 4, 300);
  const [p, ...more] = aprons(box, [lot(300, 300, 12, 9, 60)], [street, rect(280, 330, 8, 8)]);
  assert.equal(more.length, 0);
  assert.ok(Math.max(...p.o.map((q) => q[0])) <= 327, 'over the street');
  assert.ok(!inside([345, 300], p.o), 'on its far side');
  assert.ok(!inside([280, 330], p.o) || p.h.some((h) => inside([280, 330], h)), 'over the neighbour');
});

test('two squares share a lot on their border without a gap', () => {
  const both = [lot(790, 100, 6, 8, 20), lot(815, 100, 6, 8, 20)];
  const west = aprons(box, both, []);
  const east = aprons({ ...box, x0: 800, x1: 1600 }, both, []);
  const edge = (l) => l.flatMap((p) => p.o.filter((q) => q[0] === 800).map((q) => q[1])).sort((a, b) => a - b);
  assert.equal(west.length + east.length, 2);
  assert.deepEqual(edge(west), edge(east));
  assert.ok(edge(west).length >= 2);
});

test('a small bare patch in the middle is paved, a big one is not, and what is too small for a lot has none', () => {
  const round = [lot(300, 300, 5, 30, 8), lot(340, 300, 5, 30, 8), lot(320, 268, 15, 4, 8), lot(320, 332, 15, 4, 8)];
  assert.equal(aprons(box, round, []).flatMap((p) => p.h).length, 0);
  const wide = [lot(300, 300, 5, 60, 8), lot(380, 300, 5, 60, 8), lot(340, 238, 40, 4, 8), lot(340, 362, 40, 4, 8)];
  const [p] = aprons(box, wide, []);
  assert.equal(p.h.length, 1);
  assert.ok(area(p.h[0]) < 0 && area(p.o) > 0, 'its hole runs the other way');
  assert.equal(aprons(box, [lot(300, 300, 2, 2, 2)], []).length, 0);
});
