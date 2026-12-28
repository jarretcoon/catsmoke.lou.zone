// Ellis Island on Koval Lane (src/districts/heroEllisIslandPlan.ts, heroEllisIsland.district.ts, src/world/ellisInterior.ts): on its mapped outlines; nothing of
// it in a street; a door that is shut until the rooms are there and open then; behind it every counter, table and chair in reach, the stage and the beer hall
// among them; the stairs to the bar on the roof; and no way out through a wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroEllisIslandPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { ELLIS_ISLAND, INSIDES } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { CASINO, DOOR, ENTRY, FRONT_YARD, GALLERY, PUB, WINDOW_HALL } from '../../src/realMap/ellisFacts.ts';
import { casino, dead, doorstep, offMap, streets } from './lib/casinoplace.mjs';

test('E1 the casino, the hotel and the garage stand on the map’s outlines, and nobody draws them twice', () => {
  for (const [ring, id] of [[G.CASINO, 'way/100519310'], [G.HOTEL, 'way/238675785'], [G.GARAGE, 'way/442766028']]) {
    assert.ok(HERO_IDS.has(id), id);
    assert.deepEqual(offMap(ring, id), [], id);
  }
});

test('E2 nothing that stands on the ground is in Koval Lane or in a drive, and a truck goes under the roof between the casino and the hotel', () => {
  const street = streets(740, 920, 150, 360);
  assert.ok(street(780, 230, 4), 'the streets are known here');
  const posts = [...G.PALMS.map((p) => ['palm', p[0], p[1]]), ['the post with the screen', G.PYLON.x, G.PYLON.z]];
  for (const [n, r] of Object.entries({ gate: [G.GATE.x, G.GATE.z0, G.GATE.z1], yard: [G.YARD.x0, G.YARD.z0, G.YARD.z1] })) for (let z = r[1]; z <= r[2]; z += 1) posts.push([n, r[0], z]);
  assert.deepEqual(posts.filter(([, x, z]) => street(x, z, 0.4)).map(([n, x, z]) => `${n} at ${x}, ${z}`), []);
  assert.ok(G.PORTE.y0 >= 4.5);
});

const box = [785, 860, 170, 240];
const start = [794, 202.8];
const place = await casino({ hero: 'heroEllisIsland', room: 'insideEllisIsland', row: ELLIS_ISLAND, box });

test('E3 the door stands where the map and the phone say, and is shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(ELLIS_ISLAND));
  const mark = DOORS.find((d) => d.inside === 'inside-ellis-island');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  const shut = place.before(start);
  assert.ok(!shut.cells.some(([x, z]) => x > DOOR.x + 0.2 && Math.abs(z - DOOR.z) < 3), 'he stands behind a shut door');
  const now = place.after(start);
  for (const [n, x, z] of [['the hall', 806, 202.6], ['the beer hall', 808, 190], ['the casino', 834, 202], ['the hall behind the window', 817.4, 219], ['the pub', 835, 187]]) assert.ok(now.from(x, z) < 0.6, `into ${n}`);
});

test('E4 every counter sells something, and he can get to every counter, game and chair', () => {
  const now = place.after(start);
  const has = new Set([...place.room.shopSpots, ...place.hero.shopSpots].map((s) => s.catalog));
  for (const c of ['ei-bar', 'ei-pub', 'ei-1968', 'ei-bbq', 'ei-brew', 'ei-karaoke', 'ei-deck']) assert.ok(has.has(c), c);
  assert.deepEqual(dead(place, now, (y) => y > 1), []);
  const games = new Set(place.room.gamblingSpots.map((s) => s.gameType));
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.has(g), g);
  assert.ok(place.room.seats.length > 30);
});

test('E5 the stairs climb to the bar on the roof in steps a cat takes, and end at its floor', () => {
  const S = G.STAIR;
  const treads = place.hero.colliders.filter((c) => c.minX > S.x0 - 0.3 && c.maxX < S.x0 + S.n * S.run + S.landing + 0.3 && c.minZ > S.z0 - 0.4 && c.maxZ < S.z1 + 0.4 && c.topY <= G.ROOF_Y + 0.05).map((c) => c.topY).sort((a, c) => a - c);
  assert.ok(treads.length >= S.n * 0.9, `${treads.length} treads`);
  let y = 0;
  for (const t of treads) {
    assert.ok(t - y < 0.45, `a step of ${(t - y).toFixed(2)} m at ${y.toFixed(1)}`);
    y = Math.max(y, t);
  }
  assert.ok(Math.abs(y - G.ROOF_Y) < 0.1, `they end at ${y}`);
  // (nothing hangs over them that his head or his side meets)
  for (let i = 0; i < S.n; i++) {
    const [x, up] = [S.x0 + (i + 0.5) * S.run, ((i + 1) * G.ROOF_Y) / S.n];
    const over = place.hero.colliders.filter((c) => c.minX < x + 0.3 && c.maxX > x - 0.3 && c.minZ < S.z1 - 0.5 && c.maxZ > S.z0 + 0.4 && c.minY < up + 0.9 && c.topY > up + 0.5);
    assert.deepEqual(over.map((c) => `${c.minY} to ${c.topY}`), [], `over the tread at ${up.toFixed(1)}`);
  }
  const bar = place.hero.shopSpots.find((s) => s.catalog === 'ei-deck');
  assert.ok(Math.abs(bar.position.y - G.ROOF_Y) < 0.1 && bar.position.x > G.DECK.x0 && bar.position.x < G.DECK.x1);
  assert.ok(place.room.seats.some((s) => Math.abs(s.y - GALLERY.y) < 0.1), 'chairs on the gallery');
});

test('E6 there is no way out but the door, and the rooms lie inside the house', () => {
  const now = place.after([802, 202.6], doorstep(DOOR));
  const rooms = [ENTRY, FRONT_YARD, CASINO, WINDOW_HALL, PUB];
  const out = now.cells.filter(([x, z]) => !rooms.some((r) => x > r.x0 - 0.75 && x < r.x1 + 0.75 && z > r.z0 - 0.75 && z < r.z1 + 0.75));
  assert.deepEqual(out.slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 900, `the floor he can walk on: ${now.cells.length * 0.0625} square metres`);
  for (const r of rooms) assert.ok(r.h + 0.9 < G.PARAPET_Y, `${r.h}`);
});
