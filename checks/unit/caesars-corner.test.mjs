// The gardens before Caesars Palace: the lawns keep off the asphalt, the cypresses stand on the lawns and clear of the statues.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CYPRESSES, LAWNS } from '../../src/districts/heroCaesarsLawns.ts';
import { pavement } from './lib/paved.mjs';

const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i], [e, f] = r[j];
    if ((b > z) !== (f > z) && x < ((e - a) * (z - b)) / (f - b) + a) c = !c;
  }
  return c;
};
const crosses = ([a, b], [c, d], [e, f], [g, h]) => {
  const side = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px));
  return side(a, b, c, d, e, f) * side(a, b, c, d, g, h) < 0 && side(e, f, g, h, a, b) * side(e, f, g, h, c, d) < 0;
};

test('no lawn before Caesars lies on asphalt', () => {
  const at = pavement();
  const wet = [];
  LAWNS.forEach((r, n) => {
    const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1) {
      if (inside(r, x, z) && at(x, z).length) wet.push(`${n}: ${x.toFixed(0)},${z.toFixed(0)}`);
    }
  });
  assert.deepEqual(wet.slice(0, 8), []);
});

test('every lawn outline is simple', () => {
  LAWNS.forEach((r, n) => {
    for (let i = 0; i < r.length; i++) for (let j = i + 2; j < r.length; j++) {
      if (i === 0 && j === r.length - 1) continue;
      assert.ok(!crosses(r[i], r[(i + 1) % r.length], r[j], r[(j + 1) % r.length]), `lawn ${n} crosses itself at ${r[i]} and ${r[j]}`);
    }
  });
});

test('no cypress stands on asphalt or in another', () => {
  const at = pavement();
  assert.ok(CYPRESSES.length > 60);
  CYPRESSES.forEach(([x, z], i) => {
    for (const [dx, dz] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) assert.equal(at(x + dx, z + dz).length, 0, `cypress at ${x}, ${z}`);
    for (const [a, b] of CYPRESSES.slice(i + 1)) assert.ok(Math.hypot(a - x, b - z) > 1.5, `two cypresses at ${x}, ${z}`);
  });
});
