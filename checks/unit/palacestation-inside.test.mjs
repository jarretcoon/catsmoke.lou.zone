// The inside of Palace Station (src/world/palaceStationInterior.ts, palaceStationRooms.ts, src/realMap/palaceStationFacts.ts): from both slanted doors a cat gets
// into every room and to every counter, game and chair; nobody stands or strolls where there is a table, a counter or a way through; no way out through a wall.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { INSIDES, PALACE_STATION } from '../../src/gameplay/insides.ts';
import * as F from '../../src/realMap/palaceStationFacts.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { dead, doorstep } from './lib/casinoplace.mjs';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const { CASINO, BINGO, SPORTS, FOOD, LOUNGE, LOBBY, WALK, PASSAGE, HOTEL_PASSAGE, DOOR, HOTEL_DOOR } = F;
const ROOMS = { casino: CASINO, 'bingo hall': BINGO, 'sports book': SPORTS, 'food hall': FOOD, lounge: LOUNGE, lobby: LOBBY, 'long walk': WALK };
const box = [-262, -76, -3174, -3062];
const built = await solidsOf(['insidePalaceStation'], '?district=strip&map=real', ['shopCatalogs.ts']);
const [room] = [...built.builders.values()];
// (the fields of a hero that has none of its own yet: the outside is a district of its own)
const place = { room, hero: { shopSpots: [], seats: [] }, catalogs: built.game.CATALOGS };
const shut = [...doorstep(DOOR), ...doorstep(HOTEL_DOOR)];
/** A step in from each door, with both shut behind him. */
const starts = [DOOR, HOTEL_DOOR].map((d) => [d.x - d.out[0] * 1.6, d.z - d.out[1] * 1.6]);
const now = reach([...room.colliders, ...shut], ...starts[0], box);
const said = (what, x, z) => `${what} at ${x.toFixed(1)}, ${z.toFixed(1)}`;

test('P1 the rooms are one inside with its mark at the main doors, and both doors lead to all of them', () => {
  assert.ok(INSIDES.includes(PALACE_STATION));
  const mark = DOORS.find((d) => d.inside === 'inside-palace-station');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  const other = reach([...room.colliders, ...shut], ...starts[1], box);
  for (const [n, r] of Object.entries(ROOMS)) for (const [from, w] of [['the main doors', now], ["the hotel's doors", other]]) {
    const m2 = w.cells.filter(([x, z]) => x > r.x0 + 0.5 && x < r.x1 - 0.5 && z > r.z0 + 0.5 && z < r.z1 - 0.5).length * 0.0625;
    assert.ok(m2 > (r.x1 - r.x0) * (r.z1 - r.z0) * 0.3, `from ${from} he can walk on ${m2} square metres of the ${n}`);
  }
});

test('P2 every counter sells something, and he can get to every counter, game, chair and hidden pack', () => {
  const has = new Set(room.shopSpots.map((s) => s.catalog));
  for (const c of ['pst-oyster', 'pst-bar', 'pst-charcoal', 'pst-brass', 'pst-baccarat', 'pst-bingo', 'pst-bingosnack', 'pst-book', 'pst-tailgate', 'pst-panda', 'pst-wingstop', 'pst-rockets', 'pst-lindo', 'pst-lounge', 'pst-starbucks', 'pst-gifts', 'pst-sundries']) assert.ok(has.has(c), c);
  assert.deepEqual(dead(place, now), []);
  const games = room.gamblingSpots.map((s) => s.gameType);
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.includes(g), g);
  assert.ok(room.gamblingSpots.some((s) => s.gameType === 'blackjack' && s.vipOnly), 'a high limit table');
  assert.ok(room.cigPickups.length >= 3);
  assert.deepEqual(room.cigPickups.filter((p) => now.from(p.position.x, p.position.z) > 0.9).map((p) => said('a pack', p.position.x, p.position.z)), []);
  const menu = built.game.CATALOGS['pst-oyster'].items.map((i) => i.name);
  for (const n of ['Pan Roast', 'Seafood Gumbo', 'Oysters on the Half Shell']) assert.ok(menu.includes(n), n);
});

test('P3 there is no way out but the doors', () => {
  const ways = [{ x0: PASSAGE.x0, x1: PASSAGE.x1, z0: DOOR.z - 1, z1: CASINO.z0 }, { x0: HOTEL_DOOR.x - 1, x1: LOBBY.x0, z0: HOTEL_PASSAGE.z0, z1: HOTEL_PASSAGE.z1 }];
  const out = now.cells.filter(([x, z]) => ![...Object.values(ROOMS), ...ways].some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7));
  assert.deepEqual(out.slice(0, 5), []);
});

test('P4 the ways between the rooms are two metres wide and more, and nobody stands in them or walks through a table', () => {
  // from each doorway into the rooms on both sides of it: straight walks, `half` wide, with nothing solid in them
  const lanes = {
    'the doors to the food hall walk': [-133.9, -130.9, CASINO.z0 - 3, -3092.6],
    'across the floor': [CASINO.x0 - 0.5, -110, -3096.7, -3093.3],
    'to the sports book': [-129.4, -104, -3117.5, -3114.5],
    'to bingo': [-175.4, -171.4, -3158, -3097],
    'to the lounge': [-149, -145, -3092.5, -3076],
    'the long walk': [LOBBY.x1 - 4, CASINO.x0 + 1, -3096.2, -3094.2],
    'in from the hotel': [LOBBY.x0 - 3, LOBBY.x0 + 6, -3091.5, -3088.5],
    'along the food hall': [-111, -87, -3097, -3093],
  };
  const people = room.crowd.tourists.flatMap((t) => t.pts.map((p, i) => [p, t.pts[(i + 1) % t.pts.length]]));
  const solids = room.colliders.filter((c) => c.topY > 0.35 && c.minY < 1.7);
  for (const [n, [x0, x1, z0, z1]] of Object.entries(lanes)) {
    const inIt = solids.filter((c) => c.maxX > x0 && c.minX < x1 && c.maxZ > z0 && c.minZ < z1);
    assert.deepEqual(inIt.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ].map((v) => v.toFixed(1)).join(' ')), [], n);
  }
  const hit = [];
  for (const [[ax, az], [bx, bz]] of people) for (let q = 0; q <= 1; q += 0.25 / Math.hypot(bx - ax, bz - az)) {
    const [x, z] = [ax + (bx - ax) * q, az + (bz - az) * q];
    if (solids.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3)) hit.push(said('a stroller', x, z));
  }
  assert.ok(people.length >= 8, 'somebody strolls');
  assert.deepEqual(hit.slice(0, 5), []);
  // whoever stands or sits about was drawn as one of a crowd: he is where his matrix puts him
  const { Matrix4, Vector3 } = built.THREE;
  const [m, p, busy] = [new Matrix4(), new Vector3(), []];
  let count = 0;
  room.mount.updateMatrixWorld(true);
  room.mount.traverse((o) => {
    if (!o.isInstancedMesh || !o.geometry.attributes.iExtra) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
      count++;
      for (const [n, [x0, x1, z0, z1]] of Object.entries(lanes)) if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) busy.push(`${said('somebody', p.x, p.z)} in ${n}`);
    }
  });
  assert.ok(count > 120, `the house has ${count} people in it`);
  assert.deepEqual(busy, []);
});

test('P5 the two walks the browser check takes are free from the doors to the end, and end at a table and at the Oyster Bar', () => {
  const walks = JSON.parse(fs.readFileSync('checks/walk-insides.json', 'utf8'));
  const mine = (walks.insides ?? walks.walks ?? Object.values(walks).find(Array.isArray)).filter((w) => w.id === 'inside-palace-station');
  assert.equal(mine.length, 2);
  const solids = room.colliders.filter((c) => c.topY > 0.35 && c.minY < 0.9);
  const near = (list, x, z) => list.map((s) => {
    const [a, e] = [s.position, s.end ?? s.position];
    const [dx, dz] = [e.x - a.x, e.z - a.z];
    const q = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return [Math.hypot(a.x + dx * q - x, a.z + dz * q - z), s];
  }).sort((p, q) => p[0] - q[0])[0];
  for (const w of mine) {
    const hit = [];
    for (let [i, a] = [0, w.path[0]]; i < w.path.length; a = w.path[i++]) for (let q = 0, [bx, bz] = w.path[i], len = Math.hypot(bx - a[0], bz - a[1]); q <= len; q += 0.2) {
      const [x, z] = [a[0] + ((bx - a[0]) * q) / (len || 1), a[1] + ((bz - a[1]) * q) / (len || 1)];
      if (solids.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3)) hit.push(said('something in the way', x, z));
    }
    assert.deepEqual(hit.slice(0, 4), []);
    const [x, z] = w.path.at(-1);
    const [[toShop, shop], [toGame, game]] = [near(room.shopSpots, x, z), near(room.gamblingSpots, x, z)];
    if (w.play) assert.ok(game.gameType === w.play && !game.vipOnly && toGame < 2.6 && toGame < toShop, `${game.label}, ${toGame} m`);
    if (w.buy) assert.ok(shop.catalog === 'pst-oyster' && toShop < 1 && toShop < toGame, `${shop.label}, ${toShop} m`);
  }
});
