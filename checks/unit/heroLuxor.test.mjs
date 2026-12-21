// Luxor at true size (src/districts/heroLuxor.district.ts): the numbers it is built from agree with each other. Pure data, no canvas, no GPU.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LUXOR_OSM_IDS, OBELISK, ORIGIN, PODIUM, PODIUM_BOXES, PYRAMID, SPHINX, towerParts } from '../../src/districts/heroLuxorPlan.ts';

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};

test('the pyramid is the mapped square, at the published height, with its corner edges near 39 degrees', () => {
  const w = PYRAMID.x1 - PYRAMID.x0;
  const d = PYRAMID.z1 - PYRAMID.z0;
  assert.ok(Math.abs(w - d) < 5, `${w} x ${d}`);
  assert.equal(PYRAMID.height, 107);
  const edge = (Math.atan(PYRAMID.height / (Math.hypot(w, d) / 2)) * 180) / Math.PI;
  assert.ok(Math.abs(edge - 39) < 1.5, `corner edge ${edge.toFixed(1)}`);
  assert.equal(ORIGIN.x, (PYRAMID.x0 + PYRAMID.x1) / 2);
});

test('the sphinx lies east of the pyramid on its centre line, and the obelisk stands east of the sphinx', () => {
  const mid = (PYRAMID.z0 + PYRAMID.z1) / 2;
  assert.ok(Math.abs((SPHINX.z0 + SPHINX.z1) / 2 - mid) < 2);
  assert.ok(Math.abs(OBELISK.z - mid) < 3);
  assert.ok(SPHINX.x0 > PYRAMID.x1 && SPHINX.x1 < OBELISK.x - OBELISK.base);
});

test('the two towers step down from 80 m to 30 m, stand on the base and do not overlap one another', () => {
  const parts = towerParts();
  assert.equal(parts.length, 22);
  assert.equal(parts.filter((p) => p.h === 80).length, 2);
  assert.equal(Math.min(...parts.map((p) => p.h)), 30);
  for (const p of parts) {
    assert.ok(p.x1 > p.x0 && p.z1 > p.z0);
    assert.ok(inside(PODIUM, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2) || p.x1 > -166 || p.x0 < -376, `part at ${p.x0},${p.z0} is off the base`);
    assert.ok(p.z1 <= PYRAMID.z0, 'the towers are north of the pyramid');
  }
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i];
      const b = parts[j];
      const over = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const deep = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
      assert.ok(over <= 1 || deep <= 1, `parts ${i} and ${j} overlap by ${over} m`);
    }
  }
});

test('the base colliders stay on the mapped base, and every OSM id is listed once', () => {
  for (const [x0, x1, z0, z1] of PODIUM_BOXES) assert.ok(inside(PODIUM, (x0 + x1) / 2, (z0 + z1) / 2), `box ${x0},${z0}`);
  assert.equal(new Set(LUXOR_OSM_IDS).size, LUXOR_OSM_IDS.length);
});
