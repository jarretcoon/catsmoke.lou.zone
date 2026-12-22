// The people and things of the street on the true-size Boulevard (data/street/spots.json, made by scripts/street-spots.mjs) and the goals that need them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { asText, CELL_M, kerbLanes, streetSpots } from '../../scripts/street-spots.mjs';
import { goalPossible } from '../../src/realMap/places.ts';
import { boulevardX } from '../../src/world/resortFronts.ts';

const cells = JSON.parse(fs.readFileSync(new URL('../../data/street/spots.json', import.meta.url), 'utf8'));
const things = (c) => [...c.urns, ...c.bins, ...c.racks, ...c.benches, ...c.acts];

test('the street spots are the ones the map gives today', () => {
  assert.equal(asText(cells), asText(streetSpots()), 'the roads or sidewalks changed: run node scripts/street-spots.mjs');
});

test('every stretch has somebody to beg from and something to swipe, from the Tropicana to the Wynn', () => {
  for (let k = Math.ceil((3760 - 1400) / CELL_M); k <= Math.floor((3760 + 1300) / CELL_M); k++) {
    const c = cells.find((x) => x.id === `street-${k}`);
    assert.ok(c?.routes.length >= 2, `street-${k} has people`);
    assert.ok(c.urns.length >= 1, `street-${k} has a pack to find`);
  }
});

test('nothing on the street stands in anything else, and nobody starts where somebody else does', () => {
  const all = cells.flatMap(things);
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) > 1.2, `two things at ${all[i].x}, ${all[i].z}`);
  const starts = cells.flatMap((c) => c.routes.map((r) => r.pts[0].join()));
  assert.equal(new Set(starts).size, starts.length);
  for (const t of all) assert.ok(Math.abs(t.x - boulevardX(t.z)) < 80, `(${t.x}, ${t.z}) is on the Boulevard`);
});

test('the tracker only sends Lou to goals the map he is on can give', () => {
  for (const id of ['first-tip', 'chain', 'five-finger', 'photo', 'carton', 'sit', 'tourist']) assert.ok(goalPossible(id, '?map=real'), id);
  for (const id of ['gondola', 'high-roller', 'drip', 'vip']) assert.ok(goalPossible(id, '?map=real'), id);
  assert.ok(!goalPossible('deuce', '?map=real'));
  for (const id of ['deuce', 'gondola', 'vip']) assert.ok(goalPossible(id, ''), `${id} on the old map`);
});

test('the kerb lanes the vans drive are the map\'s, west going south and east going north, all along the Boulevard', () => {
  const kerbs = JSON.parse(fs.readFileSync(new URL('../../data/street/boulevard.json', import.meta.url), 'utf8'));
  assert.deepEqual(kerbs, kerbLanes(), 'the roads changed: run node scripts/street-spots.mjs');
  kerbs.south.forEach((x, i) => assert.ok(kerbs.north[i] - x > 12 && kerbs.north[i] - x < 75, `z ${kerbs.z0 + i * kerbs.step}: ${x} and ${kerbs.north[i]}`));
});
