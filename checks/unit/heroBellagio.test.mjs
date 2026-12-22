// Bellagio at true size (src/districts/heroBellagio.district.ts): the mapped outlines agree with the published sizes, and the fountains stay
// over the water. Pure data, no canvas.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BELLAGIO_OSM_IDS, LAKE, ROTUNDA, TOWER, TOWER_ROOF, WING_ENDS } from '../../src/districts/heroBellagioPlan.ts';
import { jets, show } from '../../src/districts/heroBellagioLake.ts';

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};

test('the published sizes: a lake of 8.5 acres, a 120 m roof and a cupola 155 m (508 ft) up', () => {
  let twice = 0;
  for (let i = 0; i < LAKE.length; i++) {
    const [ax, az] = LAKE[i];
    const [cx, cz] = LAKE[(i + 1) % LAKE.length];
    twice += ax * cz - cx * az;
  }
  assert.ok(Math.abs(Math.abs(twice) / 2 / 4046.86 - 8.5) < 0.5);
  assert.equal(TOWER_ROOF, 120);
  assert.ok(Math.abs(ROTUNDA.top - 508 * 0.3048) < 0.5);
});

test('every wing end names a corner of the tower', () => {
  for (const e of WING_ENDS) assert.ok(TOWER.some(([x, z]) => x === e.from[0] && z === e.from[1]), `${e.from}`);
});

test('every nozzle is in the lake, and the show never puts a jet underground or above 80 m', () => {
  for (const j of jets()) {
    assert.ok(inside(LAKE, j.x, j.z), `${j.row} jet at ${j.x.toFixed(1)},${j.z.toFixed(1)} is on dry land`);
    for (let t = 0; t < 48; t += 0.5) {
      const { height, lean } = show(j, t);
      assert.ok(height > 0 && height <= 80, `${j.row} ${height} at ${t}`);
      assert.ok(Math.abs(lean) < 0.5);
    }
  }
});

test('every OSM id is listed once', () => {
  assert.equal(new Set(BELLAGIO_OSM_IDS).size, BELLAGIO_OSM_IDS.length);
});
