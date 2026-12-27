// The Westgate inside (src/realMap/westgateFacts.ts, src/world/westgateInterior.ts, insideWestgate.district.ts): gold doors in the bent front that are shut
// until the rooms are there and open then; behind them the lobby with its singer, the casino and the SuperBook, every counter, game and seat in reach; the
// screens as long as they are, the seats looking at them; no way out through a wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroWestgatePlan.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { INSIDES, WESTGATE } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { ARMCHAIRS, BOOK, CASINO, DESKS, DOOR, FRAME, FRONT, LOBBY, PASSAGE, SCREEN, STATUE, atDoor, atScreen } from '../../src/realMap/westgateFacts.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const built = await solidsOf(['heroWestgate', 'insideWestgate'], '?district=strip&map=real', ['shopCatalogs.ts']);
const hero = built.builders.get('hero-westgate');
const room = built.builders.get('inside-westgate');
const open = [...hero.colliders.flatMap((c) => splitSolid(c, WESTGATE.rooms)?.out ?? [c]), ...room.colliders];
const box = [1806, 1938, -2344, -2240];
const [sx, sz] = atDoor(0, 2.4);
const ROOMS = [LOBBY, CASINO, BOOK];
const [px, pz] = [1849, -2322];
/** Inside only: a wall across the doorway. */
const doorstep = Array.from({ length: 24 }, (_, i) => {
  const [x, z] = atDoor(-2.6 + i * 0.226, 0.2);
  return { minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, minY: 0, topY: 3 };
});

test('WI1 the rooms lie inside the mapped house, under its roof and its pool deck, none in another', () => {
  for (const r of ROOMS) {
    for (let k = 0; k <= 1; k += 0.05) for (const [x, z] of [[r.x0 + (r.x1 - r.x0) * k, r.z0], [r.x0 + (r.x1 - r.x0) * k, r.z1], [r.x0, r.z0 + (r.z1 - r.z0) * k], [r.x1, r.z0 + (r.z1 - r.z0) * k]]) assert.ok(inside(G.PODIUM, x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(r.h + 1 < G.PODIUM_Y, 'under the roof');
    for (const q of ROOMS) assert.ok(q === r || q.x0 >= r.x1 || r.x0 >= q.x1 || q.z0 >= r.z1 || r.z0 >= q.z1);
  }
});

test('WI2 the doors stand in the mapped front, where the phone says, and are shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(WESTGATE));
  const mark = DOORS.find((d) => d.inside === 'inside-westgate');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  for (const [x, z] of FRONT) assert.ok(G.PODIUM.some(([a, c]) => Math.hypot(a - x, c - z) < 0.02), 'a corner of the mapped front');
  assert.ok(DOOR.half < FRAME && FRAME < 4.2);
  const behind = (cells) => cells.filter(([x, z]) => x > 1848.5 && z > LOBBY.z0 && z < LOBBY.z1);
  assert.deepEqual(behind(reach(hero.colliders, sx, sz, box).cells), [], 'he stands behind a shut door');
  // from the drive, between the piers
  const now = reach(open, 1828, -2322, box);
  for (const [n, x, z] of [['the lobby', 1856, -2322], ['the casino', 1890, -2322], ['the SuperBook', 1900, -2284]]) assert.ok(now.from(x, z) < 0.4, `into ${n}`);
  // both leaves of the door, and the walk before them, are free as wide as they are
  for (const s of [-1.7, -1, 0, 1, 1.7]) for (const out of [-0.6, 0.2, 1, 2, 3]) assert.ok(now.from(...atDoor(s, out)) < 0.3, `${s} m beside the middle of the door, ${out} m before it`);
  // the way itself, both ways: nobody and nothing in the middle of it, as far as the seats and through them to the windows
  for (let x = 1840; x < 1899; x += 0.5) assert.ok(now.from(x, -2322) < 0.3, `the aisle at ${x}`);
  for (let z = -2321; z < -2252; z += 0.5) assert.ok(now.from(1899, z) < 1.3, `the aisle at ${z}`);
});

test('WI3 every counter sells something, and he can get to every counter, game and seat', () => {
  const now = reach(open, px, pz, box);
  assert.deepEqual([...new Set(room.shopSpots.map((s) => s.catalog))].filter((c) => c?.startsWith('wg-')).sort(), ['wg-dogs', 'wg-intl', 'wg-taps']);
  const names = room.shopSpots.map((s) => s.label).join('\n');
  for (const n of ['International Bar', 'SuperBook', 'Front Desk', 'The bronze singer']) assert.ok(names.includes(n), n);
  for (const s of room.shopSpots) {
    if (s.kind === 'talk') assert.ok(s.say().length > 20 && s.say() !== s.say(), s.label);
    else assert.ok(built.game.CATALOGS[s.catalog]?.items.length > 1, `${s.label} has a menu`);
    assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
    if (s.end) assert.ok(now.from(s.end.x, s.end.z) < 0.6, `${s.label}, its other end`);
  }
  const games = new Set(room.gamblingSpots.map((s) => s.gameType));
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.has(g), g);
  assert.ok(room.gamblingSpots.filter((s) => s.gameType === 'slots').length > 30, 'rows of machines');
  for (const s of room.gamblingSpots) assert.ok(now.from(s.position.x, s.position.z) < 1.8, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.3, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('WI4 the screens are 220 feet long, the rows before them are full of seats that look at them, and the betting windows are in reach', () => {
  const long = SCREEN.sweep * 2 * SCREEN.r;
  assert.ok(Math.abs(long - 220 * 0.3048) < 4, `${long.toFixed(1)} m`);
  for (const a of [-1, -0.5, 0, 0.5, 1]) {
    const [x, z] = atScreen(a * SCREEN.sweep, 0);
    assert.ok(x > BOOK.x0 + 1 && x < BOOK.x1 - 1 && z < BOOK.z1 - 1, 'the bow is in the room');
  }
  for (const d of [...ARMCHAIRS, ...DESKS]) {
    const row = room.seats.filter((s) => Math.abs(SCREEN.r - Math.hypot(s.x - SCREEN.x, s.z - SCREEN.z) - d) < 0.05);
    assert.ok(row.length > 24, `${row.length} seats ${d} m before the screens`);
    // straight at the wall: away from the middle of the bow
    for (const s of row) assert.ok(Math.sin(s.yaw) * (s.x - SCREEN.x) + Math.cos(s.yaw) * (s.z - SCREEN.z) > 0.999 * (SCREEN.r - d));
  }
  const now = reach(open, px, pz, box);
  for (const a of [-0.17, -0.08, 0, 0.08, 0.17]) {
    const [x, z] = atScreen(a, 1.1);
    assert.ok(now.from(x, z) < 0.4);
    const spot = room.shopSpots.filter((s) => /sportsbook/i.test(s.catalog ?? '') || s.label === 'Westgate SuperBook');
    const near = Math.min(...spot.map((s) => {
      const e = s.end ?? s.position;
      const [vx, vz] = [e.x - s.position.x, e.z - s.position.z];
      const t = Math.max(0, Math.min(1, ((x - s.position.x) * vx + (z - s.position.z) * vz) / (vx * vx + vz * vz || 1)));
      return Math.hypot(s.position.x + vx * t - x, s.position.z + vz * t - z) - s.radius;
    }));
    assert.ok(near < 0, `the window at ${a} answers`);
  }
});

test('WI5 the singer stands on his star, looking at the doors, with room to walk round him', () => {
  const now = reach(open, px, pz, box);
  const [x, z] = STATUE;
  assert.ok(x > LOBBY.x0 + 6 && x < LOBBY.x1 - 6 && z > LOBBY.z0 + 6);
  for (let i = 0; i < 12; i++) assert.ok(now.from(x + Math.cos(i * 0.524) * 2.1, z + Math.sin(i * 0.524) * 2.1) < 0.4, `round him, ${i}`);
  assert.ok(now.from(x, z) > 0.9, 'and nobody through him');
});

test('WI6 there is no way out but the doors, and room to walk; no dash in the words, nothing for sale twice', () => {
  const now = reach([...open, ...doorstep], px, pz, box);
  const out = now.cells.filter(([x, z]) => !ROOMS.some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7) && !(x > 1845.4 && x < 1851 && z > PASSAGE.z0 && z < PASSAGE.z1));
  assert.deepEqual(out.slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 2500, 'the floor he can walk on, square metres');
  const mine = Object.entries(built.game.CATALOGS).filter(([id]) => id.startsWith('wg-'));
  assert.equal(mine.length, 3);
  const ids = mine.flatMap(([, c]) => c.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!/[—–]/.test(JSON.stringify(mine) + room.shopSpots.map((s) => `${s.label} ${s.hint} ${s.kind === 'talk' ? s.say() + s.say() : ''}`).join(' ')));
});
