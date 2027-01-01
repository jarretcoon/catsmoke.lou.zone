// The planting of the lots' gravel beds (src/world/desertPlants.ts) and where it may stand (src/world/stripGround.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { addDesertPlant } from '../../src/world/desertPlants.ts';
import { createResourceScope } from '../../src/streaming/resources.ts';
import { stripGround } from '../../src/world/stripGround.ts';

const plant = (seed, r = 0.6) => {
  const parts = new Map();
  addDesertPlant(parts, 'k', 10, 0.5, -20, r, seed);
  return parts.get('k');
};

test('P1 a plant stands in the ground, stays within its reach, and shows its faces outwards', () => {
  for (let s = 1; s < 4000; s += 13) {
    const p = plant(s * 7919);
    assert.ok(p.pos.every(Number.isFinite) && p.col.every((c) => c >= 0));
    let low = 9;
    for (let i = 0; i < p.pos.length; i += 3) {
      low = Math.min(low, p.pos[i + 1]);
      assert.ok(Math.hypot(p.pos[i] - 10, p.pos[i + 2] + 20) <= 0.6 + 1e-9, `seed ${s} reaches too far`);
      assert.ok(p.pos[i + 1] < 0.5 + 0.6 * 1.6, `seed ${s} is too tall`);
    }
    assert.ok(low < 0.5, `seed ${s} floats: its foot is ${low - 0.5} m over the ground`);
    assert.ok(p.pos.length / 3 <= 64, `${p.pos.length / 3} vertices`);
    assert.ok(p.idx.every((i) => i < p.pos.length / 3));
    assert.deepEqual(plant(s * 7919).pos, p.pos, 'the same seed, the same plant');
  }
});

test('P2 a lot gets its bed of plants, and none of them stands where the road is', (t) => {
  // (no page here, so the pictures have no canvas: a blank one will do)
  const had = globalThis.document;
  const ctx = { createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
  globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => ctx }) };
  t.after(() => (globalThis.document = had));
  const lot = [{ id: 'lot', k: 'parking', polys: [{ o: [[0, 0], [80, 0], [80, 60], [0, 60]], h: [] }] }];
  const spots = (open) => {
    const parts = new Map();
    stripGround(parts, createResourceScope(), lot, () => true, [0, 0], 0, open);
    return parts.get('paint')?.pos ?? [];
  };
  assert.ok(spots().length > 3000, 'plants all round');
  const asked = [];
  const left = spots((x, z, r) => (asked.push(r), Math.abs(x - 40) > 6 + r));
  assert.ok(left.length > 3000 && left.length < spots().length);
  for (let i = 0; i < left.length; i += 3) assert.ok(Math.abs(left[i] - 40) > 6, 'none on the driveway across the bed');
  assert.ok(asked.every((r) => r > 0.4 && r < 0.8));
  assert.equal(spots(() => false).length, 0);
});

test('P3 the Strip asks its lanes and its pavement before it plants a bed', () => {
  const src = fs.readFileSync('src/districts/strip.district.ts', 'utf8');
  assert.match(src, /const open = [^\n]*bridges\.some[^\n]*!road\.blocks\(x, z, r\) && !road\.paved\(x, z, r \+ [\d.]+\)( && !atHandHome\(x, z, r\))?;/);
  assert.match(src, /stripGroundSteps\([^\n]*, open[,)]/);
});
