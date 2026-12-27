// Virgin Hotels Las Vegas (src/districts/heroVirginPlan.ts, heroVirgin.district.ts, src/world/virginInterior.ts): on its mapped outlines and as tall as they
// are, nothing of it in a street, the canopy higher than a truck; doors that are shut until the rooms are there and open then; and behind them every counter,
// table and chair in reach, every menu full, and no way out through a wall.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as G from '../../src/districts/heroVirginPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { ADDED_LOTS } from '../../src/districts/addedLots.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { INSIDES, VIRGIN } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { BAY, CASINO, DOOR, FRONT, KITCHEN, LOBBY, RECESS, atDoor } from '../../src/realMap/virginFacts.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { eastRoadsIn, pavement } from './lib/paved.mjs';
import { reach } from './lib/reach.mjs';

const dir = 'data/osm/areas/south';
const areas = fs.readdirSync(dir).filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')).areas ?? []);
const mapped = (id) => areas.find((a) => a.id === id)?.polys[0].o;
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const at = pavement(eastRoadsIn(1560, 1900, 480, 860));
const street = (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);

test('V1 it stands on the map’s outlines, nobody draws them twice, and the towers are as tall as the map says', () => {
  for (const id of ['way/133757429', 'way/133757428', 'way/133758151', 'way/1582229506', 'way/133757524', 'way/1421206066', 'way/133758066', 'way/1509415874']) assert.ok(HERO_IDS.has(id), id);
  const notch = [atDoor(BAY, RECESS), atDoor(BAY, 0), atDoor(-BAY, 0), atDoor(-BAY, RECESS)];
  for (const [ring, id] of [[G.PODIUM, 'way/133757429'], [G.CURVE, 'way/133757428'], [G.NORTH_SLAB, 'way/133758151'], [G.SOUTH_SLAB, 'way/1582229506'], [G.TERRACE, 'way/133758066'], [G.GATE, 'way/1509415874']]) {
    const real = mapped(id);
    assert.ok(real, id);
    for (const [x, z] of ring) assert.ok(real.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1) || notch.some(([a, c]) => Math.hypot(a - x, c - z) < 0.01), `${id}: ${x}, ${z}`);
  }
  const tall = (id) => +areas.find((a) => a.id === id).tags.height;
  assert.ok(Math.abs(tall('way/133758151') - G.SLAB_Y) < 1 && Math.abs(tall('way/133757428') - G.CURVE_Y) < 1);
});

test('V2 nothing that stands on the ground is in a street, and a truck goes under the canopy', () => {
  const posts = [...G.PALMS.map((p) => ['palm', p[0], p[1], 0.35]), ...G.LAMPS.map((p) => ['lamp', ...p, 0.2]), ...G.WAITING.map((p) => ['somebody', p[0], p[1], 0.3])];
  for (const [n, x, z, half, thick, turn] of [...G.STONES.map((s) => ['stone', s[0], s[1], s[2], s[3], s[5]]), ['lattice', G.LATTICE.x, G.LATTICE.z, G.LATTICE.half, G.LATTICE.thick, G.LATTICE.turn], ['name', G.NAME_STONE.x, G.NAME_STONE.z, G.NAME_STONE.half, G.NAME_STONE.thick, G.NAME_STONE.turn]]) {
    const a = (turn * Math.PI) / 180;
    for (let s = -half; s <= half + 0.01; s += half / 4) for (const t of [-thick, thick]) posts.push([n, x + Math.cos(a) * s - Math.sin(a) * t, z + Math.sin(a) * s + Math.cos(a) * t, 0.05]);
  }
  assert.ok(street(1800, 720, 40), 'the streets are known here');
  assert.deepEqual(posts.filter(([, x, z, r]) => street(x, z, r)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  for (const [x, z, y] of Object.values(G.CANOPY)) assert.ok(y >= 5.6, `${y} m over ${x}, ${z}`);
  for (const l of ADDED_LOTS.filter((a) => a.id.includes('virgin'))) {
    const o = l.polys[0].o;
    // (its edges too, a point a metre)
    for (const [i, [x, z]] of o.entries()) for (let [k, [a, c]] = [0, o[(i + 1) % o.length]]; k <= 1; k += 1 / Math.hypot(a - x, c - z)) assert.ok(!street(x + (a - x) * k, z + (c - z) * k, 0.5), `${l.id} reaches a street at ${(x + (a - x) * k).toFixed(1)}, ${(z + (c - z) * k).toFixed(1)}`);
  }
});

const built = await solidsOf(['heroVirgin', 'insideVirgin'], '?district=strip&map=real', ['shopCatalogs.ts']);
const hero = built.builders.get('hero-virgin');
const room = built.builders.get('inside-virgin');
const open = [...hero.colliders.flatMap((c) => splitSolid(c, VIRGIN.rooms)?.out ?? [c]), ...room.colliders];
const [sx, sz] = atDoor(0, 2.4);
const box = [1660, 1756, 594, 690];
/** Inside only: a wall across the doorway. */
const doorstep = Array.from({ length: 24 }, (_, i) => {
  const [x, z] = atDoor(-2.6 + i * 0.226, 0.2);
  return { minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, minY: 0, topY: 3 };
});

test('V3 the doors stand in the front’s recess, where the map and the phone say, and are shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(VIRGIN));
  const mark = DOORS.find((d) => d.inside === 'inside-virgin');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  const [mx, mz] = [(FRONT[0][0] + FRONT[1][0]) / 2, (FRONT[0][1] + FRONT[1][1]) / 2];
  assert.ok(Math.abs(Math.hypot(DOOR.x - mx, DOOR.z - mz) - RECESS) < 0.01);
  const shut = reach(hero.colliders, sx, sz, box);
  assert.ok(!shut.cells.some(([x, z]) => (x - DOOR.x) * DOOR.out[0] + (z - DOOR.z) * DOOR.out[1] < -0.1 && Math.abs((x - DOOR.x) * -DOOR.out[1] + (z - DOOR.z) * DOOR.out[0]) < 3 && z > 670), 'he stands behind a shut door');
  const now = reach(open, sx, sz, box);
  for (const [n, x, z] of [['the lobby', 1702, 662], ['the casino', 1703, 640], ['The Kitchen', 1680, 633]]) assert.ok(now.from(x, z) < 0.4, `into ${n}`);
});

test('V4 every counter sells something, and he can get to every counter, game and chair', () => {
  const now = reach(open, 1702.8, 672, box);
  assert.deepEqual([...new Set(room.shopSpots.map((s) => s.catalog))].filter((c) => c.startsWith('vg-')).sort(), ['vg-bar', 'vg-coffee', 'vg-commons', 'vg-kitchen', 'vg-money', 'vg-thai']);
  for (const s of room.shopSpots) {
    assert.ok(built.game.CATALOGS[s.catalog]?.items.length > 1, `${s.label} has a menu`);
    assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  }
  const games = new Set(room.gamblingSpots.map((s) => s.gameType));
  for (const g of ['slots', 'blackjack', 'roulette', 'craps']) assert.ok(games.has(g), g);
  // (a table's spot is its middle)
  for (const s of room.gamblingSpots) assert.ok(now.from(s.position.x, s.position.z) < 1.8, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  assert.ok(room.seats.length > 25);
  for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.3, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('V5 there is no way out but the doors, and the rooms lie inside the house, under its roof', () => {
  const now = reach([...open, ...doorstep], 1702.8, 672, box);
  const rooms = [LOBBY, CASINO, KITCHEN];
  const out = now.cells.filter(([x, z]) => !rooms.some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7) && !(x > 1700.9 && x < 1704.8 && z > 673 && z < 682));
  assert.deepEqual(out.slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 1500, 'the floor he can walk on, square metres');
  for (const r of rooms) {
    for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]) assert.ok(inside(G.PODIUM, x, z) && !inside(G.CURVE, x, z), `${x}, ${z}`);
    assert.ok(r.h + 1 < G.PODIUM_Y);
  }
});
