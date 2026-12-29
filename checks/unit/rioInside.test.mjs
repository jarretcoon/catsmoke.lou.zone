// The Rio inside (src/realMap/rioFacts.ts, src/world/rioInterior.ts, insideRio.district.ts): doors in the middle bay of the red portal that are shut until the
// rooms are there and open then; behind them every counter, game and seat in reach, every menu full, the names the house has today; no way out through a wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroRioPlan.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { INSIDES, RIO } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { BAY, CANTEEN, CASINO, DOOR, FRONT, LOUNGE, PASSAGE, atDoor } from '../../src/realMap/rioFacts.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const built = await solidsOf(['heroRio', 'insideRio'], '?district=strip&map=real', ['shopCatalogs.ts']);
const hero = built.builders.get('hero-rio');
const room = built.builders.get('inside-rio');
const open = [...hero.colliders.flatMap((c) => splitSolid(c, RIO.rooms)?.out ?? [c]), ...room.colliders];
const box = [-1446, -1334, -246, -136];
const [sx, sz] = atDoor(0, 3);
const ROOMS = [CASINO, CANTEEN, LOUNGE];
const [px, pz] = [(PASSAGE.x0 + PASSAGE.x1) / 2, -188];
/** Inside only: a wall across the doorway. */
const doorstep = Array.from({ length: 24 }, (_, i) => {
  const [x, z] = atDoor(-2.6 + i * 0.226, 0.2);
  return { minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, minY: 0, topY: 3 };
});

test('R1 the rooms lie inside the mapped house, under its roof, none in another', () => {
  for (const r of ROOMS) {
    for (let k = 0; k <= 1; k += 0.05) for (const [x, z] of [[r.x0 + (r.x1 - r.x0) * k, r.z0], [r.x0 + (r.x1 - r.x0) * k, r.z1], [r.x0, r.z0 + (r.z1 - r.z0) * k], [r.x1, r.z0 + (r.z1 - r.z0) * k]]) assert.ok(inside(G.CASINO, x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(r.h + 1 < G.LOW.roof, 'under the roof');
    for (const q of ROOMS) assert.ok(q === r || q.x0 >= r.x1 || r.x0 >= q.x1 || q.z0 >= r.z1 || r.z0 >= q.z1);
  }
});

test('R2 the doors stand in the portal of the front, where the map and the phone say, and are shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(RIO));
  const mark = DOORS.find((d) => d.inside === 'inside-rio');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  const off = Math.abs((DOOR.x - FRONT[0][0]) * DOOR.out[0] + (DOOR.z - FRONT[0][1]) * DOOR.out[1]);
  assert.ok(off < 0.01, 'in the mapped wall');
  assert.ok(DOOR.half < BAY && DOOR.x > G.PORTE.x0 && DOOR.x < G.PORTE.x1, 'under the roof over the drive');
  const behind = (cells) => cells.filter(([x, z]) => z < -186 && x > CASINO.x0 && x < CASINO.x1);
  assert.deepEqual(behind(reach(hero.colliders, sx, sz, box).cells), [], 'he stands behind a shut door');
  // from the street, past the valet and between the columns
  const now = reach(open, -1387.5, -150, box);
  for (const [n, x, z] of [['the casino', -1387.5, -205], ['the lounge', -1423, -216], ['the food hall', -1362, -216]]) assert.ok(now.from(x, z) < 0.4, `into ${n}`);
  // both leaves of the door, and the walk before them, are free as wide as they are
  for (const s of [-1.7, -1, 0, 1, 1.7]) for (const out of [-0.6, 0.2, 1, 2]) assert.ok(now.from(...atDoor(s, out)) < 0.3, `${s} m beside the middle of the door, ${out} m before it`);
  // the way itself: nobody and nothing in the middle of it, both ways
  for (let z = -178; z > -214; z -= 0.5) assert.ok(now.from(-1387.5, z) < 0.3, `the aisle at ${z}`);
});

test('R3 every counter sells something under the name it has today, and he can get to every counter, game and seat', () => {
  const now = reach(open, px, pz, box);
  assert.deepEqual([...new Set(room.shopSpots.map((s) => s.catalog))].filter((c) => c?.startsWith('rio-')).sort(), ['rio-bookbar', 'rio-chicken', 'rio-lapa', 'rio-ramen', 'rio-steak', 'rio-sweet']);
  const names = room.shopSpots.map((s) => s.label).join('\n');
  for (const n of ['Lapa Lounge', 'Canteen', 'Front Desk', 'Race & Sportsbook', 'The mask from the sky']) assert.ok(names.includes(n), n);
  for (const s of room.shopSpots) {
    if (s.kind === 'talk') assert.ok(s.say().length > 20 && s.say() !== s.say(), s.label);
    else assert.ok(built.game.CATALOGS[s.catalog]?.items.length > 1, `${s.label} has a menu`);
    assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
    if (s.end) assert.ok(now.from(s.end.x, s.end.z) < 0.6, `${s.label}, its other end`);
  }
  const games = new Set(room.gamblingSpots.map((s) => s.gameType));
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.has(g), g);
  assert.ok(room.gamblingSpots.filter((s) => s.gameType === 'slots').length > 20, 'rows of machines');
  for (const s of room.gamblingSpots) assert.ok(now.from(s.position.x, s.position.z) < 1.8, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  assert.ok(room.seats.length > 80);
  for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.3, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('R4 there is no way out but the doors, and room to walk', () => {
  const now = reach([...open, ...doorstep], px, pz, box);
  const out = now.cells.filter(([x, z]) => !ROOMS.some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7) && !(x > PASSAGE.x0 && x < PASSAGE.x1 && z > -191 && z < -183));
  assert.deepEqual(out.slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 1500, 'the floor he can walk on, square metres');
});

test('R5 no words with a dash the house does not use, and nothing for sale twice', async () => {
  const mine = Object.entries(built.game.CATALOGS).filter(([id]) => id.startsWith('rio-'));
  assert.equal(mine.length, 6);
  const ids = mine.flatMap(([, c]) => c.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
  const words = JSON.stringify(mine) + room.shopSpots.map((s) => `${s.label} ${s.hint} ${s.kind === 'talk' ? s.say() + s.say() : ''}`).join(' ');
  assert.ok(!/[—–]/.test(words));
});
