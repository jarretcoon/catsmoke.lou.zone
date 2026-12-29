// Stretches of road run a little into each other (roadKit.ts lapEnds), so no sand shows between them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lapEnds } from '../../src/world/roadKit.ts';

const strip = (z0, z1) => ({ id: 'w', entity: 'w', material: 'road/P9/one/3', positions: new Float32Array([-5, 0, z0, 5, 0, z0, -5, 0, (z0 + z1) / 2, 5, 0, (z0 + z1) / 2, -5, 0, z1, 5, 0, z1]), uvs: new Float32Array([0, -5, 0, 5, (z1 - z0) / 2, -5, (z1 - z0) / 2, 5, z1 - z0, -5, z1 - z0, 5]), indices: new Uint32Array([0, 1, 2]) });

test('both ends run on along the road, the middle and the plan stay', () => {
  const p = strip(0, 20);
  const q = lapEnds(p);
  assert.ok(q.positions[2] < -0.2 && q.positions[14] > 20.2, 'the ends moved out');
  assert.equal(q.positions[8], 10);
  assert.ok(Math.abs(q.uvs[0] + 0.3) < 1e-6 && Math.abs(q.uvs[8] - 20.3) < 1e-5, 'the paint is not stretched');
  assert.equal(p.positions[2], 0, 'the plan itself is not touched');
});

test('two stretches that met on a line now overlap', () => {
  const a = lapEnds(strip(0, 20));
  const b = lapEnds(strip(20, 40));
  assert.ok(a.positions[14] > b.positions[2]);
});
