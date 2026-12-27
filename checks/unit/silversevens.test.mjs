// Silver Sevens on Paradise Road (src/districts/heroSilverSevensPlan.ts, heroSilverSevens.district.ts, src/world/silverSevensInterior.ts): on its mapped outlines;
// nothing of it in a street, a truck clears the roof over the drive and the car park house; two slanted doors that are shut until the rooms are there and open
// then; every counter, table and chair in reach, the loungers by the pool too; and no way out through a wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroSilverSevensPlan.ts';
import { ADDED_LOTS } from '../../src/districts/addedLots.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { INSIDES, SILVER_SEVENS } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { CAFE, CASINO, DOOR, PASSAGE, WEST_DOOR, WEST_PASSAGE } from '../../src/realMap/silverSevensFacts.ts';
import { casino, dead, doorstep, inside, lotOnStreet, offMap, streets } from './lib/casinoplace.mjs';

const at = (f, s, t) => [f.a[0] + f.u[0] * s + f.n[0] * t, f.a[1] + f.u[1] * s + f.n[1] * t];

test('S1 the casino, the car park house and the motel stand on the map’s outlines, and nobody draws them twice', () => {
  for (const [ring, id] of [[G.CASINO, 'way/308291918'], [G.GARAGE, 'way/381396726'], [G.WINGS, 'way/381396727']]) {
    assert.ok(HERO_IDS.has(id), id);
    assert.deepEqual(offMap(ring, id), [], id);
  }
  // the doors are in the fronts: on the outline's first two sides, to a hand's breadth
  for (const [d, f] of [[DOOR, G.NORTH_FRONT], [WEST_DOOR, G.WEST_FRONT]]) assert.ok(Math.abs((d.x - f.a[0]) * f.n[0] + (d.z - f.a[1]) * f.n[1]) < 0.1);
});

const street = streets(1690, 1920, 30, 230);

test('S2 nothing that stands on the ground is in a street or a drive, and a truck goes under what is over the drives', () => {
  assert.ok(street(1695, 120, 12), 'the streets are known here');
  const posts = [...G.DATES.map((p) => ['date palm', p[0], p[1]]), ...G.FANS.map((p) => ['fan palm', p[0], p[1]])];
  for (const s of [-2.95, -2.05, 2.05, 2.95]) for (const t of [-0.45, 0.45]) posts.push(['the sign', ...at(G.SIGN, s, t)]);
  for (const [x, z, hx, hz] of G.BEDS) for (const a of [-1, 0, 1]) for (const c of [-1, 1]) posts.push(['a bed', x + a * hx, z + c * hz]);
  const { t0, t1, s0, s1, arches } = G.PORTE;
  for (const t of [t0 - 0.3, t1 + 0.7]) for (let s = s0 - 0.6; s <= s1 + 0.6; s += 0.5) if (!arches.some(([c, r]) => Math.abs(s - c) < r)) posts.push(['the roof’s wall', ...at(G.WEST_FRONT, s, t)]);
  for (let s = G.BALCONY.s0; s <= G.BALCONY.s1; s += 0.5) posts.push(['the arches', ...at(G.NORTH_FRONT, s, G.BALCONY.t1 + 0.1)]);
  assert.deepEqual(posts.filter(([, x, z]) => street(x, z, 0.1)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  assert.ok(G.PORTE.under > 4.5 && G.TOP.drive > 4.5);
  assert.deepEqual(lotOnStreet(ADDED_LOTS.find((l) => l.id.includes('silver-sevens')), street), []);
});

const box = [1755, 1900, 60, 215];
const start = [1792.5, 79.5];
const place = await casino({ hero: 'heroSilverSevens', room: 'insideSilverSevens', row: SILVER_SEVENS, box });

test('S3 the north door stands where the map and the phone say; it and the west one are shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(SILVER_SEVENS));
  const mark = DOORS.find((d) => d.inside === 'inside-silver-sevens');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  const [shut, now] = [place.before(start), place.after(start)];
  for (const d of [DOOR, WEST_DOOR]) {
    assert.ok(shut.from(d.x + d.out[0] * 2, d.z + d.out[1] * 2) < 0.6, 'to the door on foot');
    assert.ok(!shut.cells.some(([x, z]) => (x - d.x) * d.out[0] + (z - d.z) * d.out[1] < -0.4 && Math.hypot(x - d.x, z - d.z) < 6), 'he stands behind a shut door');
  }
  for (const [n, x, z] of [['the casino', 1794, 116], ['the café', 1795, 134]]) assert.ok(now.from(x, z) < 0.6, `into ${n}`);
});

test('S4 every counter sells something, and he can get to every counter, game and chair, and through the west wing to the pool', () => {
  const now = place.after(start);
  const has = new Set(place.room.shopSpots.map((s) => s.catalog));
  for (const c of ['ss-bar', 'ss-cafe']) assert.ok(has.has(c), c);
  assert.deepEqual(dead(place, now), []);
  const games = new Set(place.room.gamblingSpots.map((s) => s.gameType));
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.has(g), g);
  assert.equal(place.hero.seats.filter((s) => s.kind === 'lounger').length, 8);
  // the water keeps him out, in world metres where the pool is
  const w = place.hero.waterZones.find((z) => z.name.includes('pool'));
  assert.ok(w.minX > 1840 && w.maxX < 1872 && w.minZ > 140 && w.maxZ < 160, JSON.stringify(w));
});

test('S5 there is no way out but the doors, and the rooms lie inside the house, under its roof', () => {
  const now = place.after([1794, 116], [...doorstep(DOOR), ...doorstep(WEST_DOOR)]);
  const ways = [{ x0: PASSAGE.x0, x1: PASSAGE.x1, z0: 83, z1: 90 }, { x0: 1773.4, x1: 1783, z0: WEST_PASSAGE.z0, z1: WEST_PASSAGE.z1 }];
  const out = now.cells.filter(([x, z]) => ![CASINO, CAFE, ...ways].some((r) => x > r.x0 - 0.75 && x < r.x1 + 0.75 && z > r.z0 - 0.75 && z < r.z1 + 0.75));
  assert.deepEqual(out.slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 900, `the floor he can walk on: ${now.cells.length * 0.0625} square metres`);
  for (const r of [CASINO, CAFE]) {
    for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]) assert.ok(inside(G.CASINO, x, z), `${x}, ${z}`);
    assert.ok(r.h + 0.9 < G.TOP.casino);
  }
});
