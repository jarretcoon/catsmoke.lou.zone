// The Tuscany on Flamingo Road (src/districts/heroTuscanyPlan.ts, heroTuscany.district.ts, src/world/tuscanyInterior.ts): on its mapped outline; nothing of it in
// a street, both canopies higher than a truck; two doors that are shut until the rooms are there and open then; the hotel and the casino joined indoors; every
// counter, table and chair in reach; and no way out through a wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroTuscanyPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { INSIDES, TUSCANY } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import * as T from '../../src/realMap/tuscanyFacts.ts';
import { casino, dead, doorstep, inside, offMap, streets } from './lib/casinoplace.mjs';

test('T1 the house stands on the map’s outline, cut in two at the walk, and nobody draws it twice', () => {
  for (const id of ['way/397861154', 'way/397861155', 'way/1460752143', 'way/1460752144']) assert.ok(HERO_IDS.has(id), id);
  assert.deepEqual(offMap(G.CASINO, 'way/397861154'), []);
  assert.deepEqual(offMap(G.LOBBY, 'way/397861154'), []);
  assert.deepEqual(offMap(G.SPA, 'way/397861155'), []);
});

test('T2 nothing that stands on the ground is in a street or a drive, and a truck goes under both canopies', () => {
  const street = streets(1020, 1230, 60, 260);
  assert.ok(street(1142, 158, 9), 'the drives are known here');
  const posts = [...G.FANS.map((p) => ['fan palm', p[0], p[1]]), ...G.DATES.map((p) => ['date palm', p[0], p[1]]), ['the sign', G.PYLON.x, G.PYLON.z], ['the fountain', G.FOUNTAIN.x, G.FOUNTAIN.z]];
  for (const [x, z, hx, hz] of [...G.HEDGES, ...G.BEDS]) for (const a of [-1, 0, 1]) for (const c of [-1, 1]) posts.push(['planting', x + a * hx, z + c * hz]);
  for (const c of [G.CANOPY, G.CANOPY_HOTEL]) for (const x of [c.x0, c.x0 + c.pier, c.x1 - c.pier, c.x1]) for (const z of [c.z0, c.z0 + c.pier]) posts.push(['a pier', x, z]);
  assert.deepEqual(posts.filter(([, x, z]) => street(x, z, 0.1)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  for (const c of [G.CANOPY, G.CANOPY_HOTEL]) assert.ok(c.crown > 4.8 && c.eaves > c.crown);
});

const box = [1050, 1205, 130, 240];
const start = [1142, 169];
const place = await casino({ hero: 'heroTuscany', room: 'insideTuscany', row: TUSCANY, box });

test('T3 the casino’s door stands where the map and the phone say; it and the hotel’s are shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(TUSCANY));
  const mark = DOORS.find((d) => d.inside === 'inside-tuscany');
  assert.ok(Math.hypot(mark.x - T.DOOR.x, mark.z - T.DOOR.z) < 1.5);
  const [shut, now] = [place.before(start), place.after(start)];
  for (const d of [T.DOOR, T.HOTEL_DOOR]) {
    assert.ok(shut.from(d.x, d.z - 2) < 0.6, 'to the door on foot');
    assert.ok(!shut.cells.some(([x, z]) => z > d.z + 0.3 && z < d.z + 6 && Math.abs(x - d.x) < 3), 'he stands behind a shut door');
  }
  for (const [n, x, z] of [['the casino', 1140, 194], ['the steakhouse', 1124, 182], ['the pub', 1160.4, 183], ['the café', 1184, 182], ['the lounge', 1180, 206], ['the lobby', 1072, 150]]) assert.ok(now.from(x, z) < 0.6, `into ${n}`);
});

test('T4 every counter sells something, and he can get to every counter, game and chair', () => {
  const now = place.after(start);
  const has = new Set(place.room.shopSpots.map((s) => s.catalog));
  for (const c of ['tu-bar', 'tu-gardens', 'tu-pub', 'tu-cafe', 'tu-piazza', 'tu-caffe']) assert.ok(has.has(c), c);
  assert.deepEqual(dead(place, now), []);
  const games = new Set(place.room.gamblingSpots.map((s) => s.gameType));
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.has(g), g);
  assert.ok(place.room.seats.length > 60);
});

test('T5 from the lobby to the casino indoors; no way out but the two doors; every room inside the house and under its roof', () => {
  const now = place.after([1142, 178], [...doorstep(T.DOOR), ...doorstep(T.HOTEL_DOOR)]);
  assert.ok(now.from(1072, 150) < 0.6, 'the walk to the hotel is open');
  const rooms = [T.ENTRY, T.CASINO, T.GARDENS, T.PUB, T.CAFE, T.PIAZZA, T.LOBBY, T.WALK_A, T.WALK_B, T.WALK_C];
  const out = now.cells.filter(([x, z]) => !rooms.some((r) => x > r.x0 - 0.75 && x < r.x1 + 0.75 && z > r.z0 - 0.75 && z < r.z1 + 0.75));
  assert.deepEqual(out.slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 2500, `the floor he can walk on: ${now.cells.length * 0.0625} square metres`);
  for (const r of rooms) {
    for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]) assert.ok(inside(G.CASINO, x, z) || inside(G.LOBBY, x, z), `${x}, ${z}`);
    assert.ok(r.h + 0.9 < (r.x1 < 1102 ? G.TOP.lobby : G.TOP.casino), `${r.h}`);
  }
});
