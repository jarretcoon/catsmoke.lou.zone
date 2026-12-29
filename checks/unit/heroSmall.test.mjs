// The Peppermill and the Waldorf Astoria's podium: doors where one can stand, clear of the lanes beside them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DOOR, SITE, corner } from '../../src/districts/heroPeppermillPlan.ts';
import { DECK, PODIUM, ROADS, STARBUCKS, WHATABURGER } from '../../src/districts/heroWaldorfPlan.ts';
import { near, within } from '../../src/districts/rowGeo.ts';
import { PEPPERMILL } from '../../src/gameplay/insides.ts';
import { STREET_SHOPS } from '../../src/world/realShops.ts';

test('peppermill: the room lies inside the walls, and its door is on the north one', () => {
  const room = PEPPERMILL.rooms[0];
  for (const x of [room.x0 + 0.3, room.x1 - 0.3]) for (const z of [room.z0 + 0.3, room.z1 - 0.3]) assert.ok(within(SITE, x, z), `${x}, ${z}`);
  assert.ok(room.y1 < 3.7, 'under the eaves');
  const way = PEPPERMILL.rooms[1];
  assert.ok(DOOR[0] > way.x0 + 1 && DOOR[0] < way.x1 - 1, 'the doorway is at the door');
  assert.ok(DOOR[1] > way.z0 && DOOR[1] < way.z1, 'and goes through the wall');
  assert.deepEqual(corner(0, 0), [...SITE[3]]);
});

test('waldorf: both doors are on the walk before the podium, off the lanes', () => {
  for (const p of [STARBUCKS, WHATABURGER]) {
    assert.ok(!within(PODIUM, ...p));
    assert.ok(within(PODIUM, p[0] - 3, p[1]));
    assert.ok(!near(...p, ROADS, 5));
  }
  assert.equal(DECK, 14);
});

test('no building has both a landmark and a plain street front', () => {
  for (const id of ['way/160585815', 'way/52134170', 'way/564120640', 'way/1468590525', 'way/316303726']) assert.ok(!STREET_SHOPS.some((s) => s.id === id), id);
});
