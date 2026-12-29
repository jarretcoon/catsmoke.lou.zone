// The delivery job (src/realMap/deliveryPlaces.ts, data/street/deliveries.json): an order can be had wherever a run starts, every spot is at the side of a street, and what he is paid follows how it got there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { EATEN, foodOf, GIVE_UP, hotFor, nextOrder, payFor, REVIEWS, starsFor } from '../../src/realMap/deliveryPlaces.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';

const FILE = JSON.parse(fs.readFileSync('data/street/deliveries.json', 'utf8'));
const MILE = 1609.344;
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

test('there are real restaurants and houses all over the valley, by street and without a number', () => {
  assert.ok(FILE.picks.length > 900, `${FILE.picks.length} restaurants`);
  assert.ok(FILE.picks.filter((p) => /In-N-Out/.test(p[0])).length > 10);
  assert.ok(FILE.drops.length > 2000, `${FILE.drops.length} houses`);
  for (const s of FILE.streets) assert.doesNotMatch(s, /^\d{2,}\s+[A-Z][a-z]+ (Street|Avenue|Road|Drive|Lane|Court|Way)$/, s);
  const wide = [Math.min(...FILE.drops.map((d) => d[1])), Math.max(...FILE.drops.map((d) => d[1]))];
  assert.ok(wide[1] - wide[0] > 20 * MILE, 'from one side of the valley to the other');
  // each spot at the curb is within reach of its door, and is not the door itself
  for (const p of FILE.picks) assert.ok(Math.hypot(p[3], p[4]) < 135, p[0]);
  for (const d of FILE.drops) assert.ok(Math.hypot(d[3], d[4]) > 1 && Math.hypot(d[3], d[4]) < 40, FILE.streets[d[0]]);
});

test('from every start, and out in the valley, there is an order: near enough to fetch, far enough to be a drive', () => {
  const hotels = REAL_PLACES.map((p) => ({ name: p.id, x: p.car[0], z: p.car[1] }));
  const spots = [...REAL_PLACES.map((p) => ({ x: p.car[0], z: p.car[1], id: p.id })), { x: 8687, z: 12355, id: 'Henderson' }, { x: -18200, z: -5400, id: 'Summerlin' }];
  for (const [n, s] of spots.entries()) for (const streak of [0, 4, 9]) {
    const o = nextOrder(s, FILE, hotels, streak, '', seeded(n * 31 + streak + 7));
    assert.ok(o, s.id);
    const fetch = Math.hypot(o.shop.x - s.x, o.shop.z - s.z) / MILE;
    const bring = Math.hypot(o.to.x - o.shop.x, o.to.z - o.shop.z) / MILE;
    assert.ok(fetch < 2.6, `${s.id}: ${o.shop.name} is ${fetch.toFixed(1)} miles away`);
    assert.ok(bring > 0.2 && bring < 3.6, `${s.id}: ${o.shop.name} to ${o.to.name} is ${bring.toFixed(1)} miles`);
    assert.ok(o.food && o.who && o.hot === hotFor(o.metres, streak));
  }
});

test('the kitchen he was just at does not call him again, and out in the desert nobody does', () => {
  const at = { x: 3, z: 350 };
  const r = seeded(5);
  const first = nextOrder(at, FILE, [], 0, '', r);
  for (let i = 0; i < 40; i++) assert.notEqual(nextOrder(at, FILE, [], 0, first.shop.name, r).shop.name, first.shop.name);
  assert.equal(nextOrder({ x: 90000, z: 90000 }, FILE, [], 0, '', r), null);
});

test('what is in the bag fits the kitchen', () => {
  assert.match(foodOf('In-N-Out Burger', 'burger', 0), /Double-Double/);
  assert.match(foodOf('Pizza Rock', 'pizza', 0), /pepperoni/);
  assert.match(foodOf('Kona Grill', 'sushi', 0.99), /rolls|ribs|steak/);
  assert.match(foodOf('Somebody’s', '', 0), /dinner/);
});

test('hot and whole is five stars; late, cold and smashed cost him, in stars and in tips', () => {
  assert.equal(starsFor(0.9, 1), 5);
  assert.equal(starsFor(0.2, 1), 4);
  assert.equal(starsFor(0.05, 1), 3);
  assert.equal(starsFor(-0.4, 1), 2);
  assert.equal(starsFor(0.9, 0.1), 1);
  const pay = [1, 2, 3, 4, 5].map((s) => payFor(2 * MILE, s, 0).total);
  for (let i = 1; i < 5; i++) assert.ok(pay[i] > pay[i - 1], String(pay));
  assert.equal(payFor(2 * MILE, 1, 9).tip, 0);
  assert.ok(payFor(2 * MILE, 5, 5).tip > payFor(2 * MILE, 5, 0).tip);
  for (const s of [1, 2, 3, 4, 5]) for (const r of REVIEWS[s]) assert.equal((r.match(/★/g) ?? []).length, s, r);
  for (const r of EATEN) assert.equal((r.match(/★/g) ?? []).length, 1);
  assert.ok(GIVE_UP > 1);
});
