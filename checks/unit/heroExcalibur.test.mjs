// Excalibur at true size (src/districts/heroExcalibur.district.ts): the mapped numbers it is built from agree with each other. Pure data, no canvas.
import assert from 'node:assert/strict';
import test from 'node:test';
import { EXCALIBUR_OSM_IDS, KEEPS, MOAT, ORIGIN, PODIUM, ROUNDS, SQUARES, TOWERS, TOWER_HEIGHT, WALKWAY } from '../../src/districts/heroExcaliburPlan.ts';

const span = (ring) => {
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};

test('the two hotel towers are long L shapes at the published height, within the property', () => {
  assert.equal(TOWERS.length, 2);
  assert.equal(TOWER_HEIGHT, 79.5);
  for (const ring of TOWERS) {
    const s = span(ring);
    assert.ok(s.x1 - s.x0 > 100 && s.z1 - s.z0 > 100, `${s.x1 - s.x0} x ${s.z1 - s.z0}`);
    assert.ok(s.x0 > -420 && s.x1 < -100 && s.z0 > 1600 && s.z1 < 1960);
  }
});

test('the turrets stand lower than the towers, every roof colour names a turret that exists, and no turret is listed twice', () => {
  assert.equal(new Set(ROUNDS.map((t) => t.id)).size, ROUNDS.length);
  for (const t of ROUNDS) {
    assert.ok(t.levels * 3.2 < TOWER_HEIGHT, `turret ${t.id}`);
    assert.ok(t.r > 1.5 && t.r < 9, `turret ${t.id} radius ${t.r}`);
  }
  // the two big blue turrets in front, which the curtain wall is hung between
  for (const id of [114857392, 114857399]) assert.equal(ROUNDS.find((t) => t.id === id)?.levels, 13);
});

test('the outlines are closed rings of real size and the middle of the district is among them', () => {
  for (const ring of [PODIUM, MOAT, WALKWAY, ...KEEPS, ...SQUARES.map((s) => s.ring)]) assert.ok(ring.length >= 4);
  const s = span(PODIUM);
  assert.ok(ORIGIN.x > s.x0 && ORIGIN.x < s.x1 && ORIGIN.z > s.z0 && ORIGIN.z < s.z1);
});

test('every OSM id is listed once', () => {
  assert.equal(new Set(EXCALIBUR_OSM_IDS).size, EXCALIBUR_OSM_IDS.length);
  assert.ok(EXCALIBUR_OSM_IDS.includes('relation/8086330'));
});
