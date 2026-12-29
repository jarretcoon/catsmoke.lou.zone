// Town Square Park (heroTownSquarePark.district.ts): it lies where the map has it, nothing stands in anything else, the bridge carries him, and every stand serves.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as T from '../../src/districts/townSquareParkPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { createWater } from '../../src/realMap/water.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []);
const map = (id) => areas.find((a) => a.id === id).polys[0].o;
const inside = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
const toLine = (x, z, r) => Math.min(...r.map(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));

test('TP1 the park is where the map has it, and nobody else draws it', () => {
  for (const id of T.PARK_IDS) assert.ok(HERO_IDS.has(id), id);
  for (const [pond, id] of [[T.POND_A, 'relation/18042613'], [T.POND_B, 'way/1254246713']]) {
    assert.equal(pond.length, map(id).length);
    pond.forEach(([x, z], i) => assert.ok(Math.hypot(x - map(id)[i][0], z - map(id)[i][1]) < 0.08, `${id} corner ${i}`));
  }
  for (const [ring, id, d] of [[T.LAWN, 'way/1254246718', 2.4], [T.PLAY, 'way/1254246717', 1.2]]) for (const [x, z] of ring) assert.ok(toLine(x, z, map(id)) < d, `${id}: ${x.toFixed(1)}, ${z.toFixed(1)}`);
  const [front, wash] = [map('way/1254246719'), map('way/1254246716')];
  assert.ok(toLine(T.PIZZA.x, T.PIZZA.z, front) < 0.2, 'the pizza stand');
  for (const [x, z] of wash) assert.ok(Math.min(Math.abs(x - T.WASH.x0), Math.abs(x - T.WASH.x1)) < 0.15 && Math.min(Math.abs(z - T.WASH.z0), Math.abs(z - T.WASH.z1)) < 0.15, 'the restrooms');
  const band = map('way/206895115');
  assert.ok(Math.hypot(band.reduce((s, p) => s + p[0], 0) / band.length - T.BAND.x, band.reduce((s, p) => s + p[1], 0) / band.length - T.BAND.z) < 0.4, 'the bandstand');
});

test('TP2 nothing of it stands in the water, in a stand or in something else', () => {
  const { x0, x1, z0, z1 } = T.PARK.site;
  const things = [
    ...T.CHAIRS.map((p) => ['a chair', p.x, p.z, 0.48]), ...T.BENCHES.map((p) => ['a bench', p.x, p.z, 0.75]), ...T.TABLES.map(([x, z]) => ['a table', x, z, 1.1]), ...T.PALMS.map(([x, z]) => ['a palm', x, z, 0.5]),
    ...T.FAT.map(([x, z]) => ['a palm', x, z, 0.5]), ...T.FANS.map(([x, z]) => ['a fan palm', x, z, 0.35]), ...T.FOURS.map((p) => ['a game', p.x, p.z, 0.65]), ...T.BOARDS.map((p) => ['a board', p.x, p.z, 0.6]),
    ...T.CANDLES.map(([x, z]) => ['a lamp', x, z, 0.24]), ...T.MASTS.map(([x, z]) => ['a mast', x, z, 0.33]), ...T.POSTS.map(([x, z]) => ['a post', x, z, 0.4]), ...T.BOLLARDS.map(([x, z]) => ['a bollard', x, z, 0.2]),
  ];
  const pizza = map('way/1254246719');
  for (const [what, x, z, r] of things) {
    const at = `${what} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    assert.ok(x - r > x0 - 0.1 && x + r < x1 + 0.1 && z - r > z0 && z + r < z1, `${at} is in the park`);
    for (const pond of [T.POND_A, T.POND_B]) assert.ok(!inside(x, z, pond) && toLine(x, z, pond) > r, `${at} is dry`);
    assert.ok(!inside(x, z, pizza) && toLine(x, z, pizza) > r, `${at} is clear of the pizza stand`);
    assert.ok(Math.hypot(x - T.POTATO.x, z - T.POTATO.z) > T.POTATO.r + r, `${at} is clear of the potato stand`);
    assert.ok(Math.hypot(x - T.BAND.x, z - T.BAND.z) > T.BAND.r + 0.7 + r, `${at} is clear of the bandstand`);
    assert.ok(x - r > T.WASH.x1 || x + r < T.WASH.x0 || z + r < T.WASH.z0 || z - r > T.WASH.z1, `${at} is clear of the restrooms`);
    // off the bridge and its foot
    const [dx, dz] = [x - T.BRIDGE.x, z - T.BRIDGE.z];
    const [s, v] = [dx * T.BRIDGE.dx + dz * T.BRIDGE.dz, -dx * T.BRIDGE.dz + dz * T.BRIDGE.dx];
    assert.ok(Math.abs(s) > T.BRIDGE.L + 1.2 || Math.abs(v) > T.BRIDGE.half + r, `${at} is off the bridge`);
  }
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const [a, b] = [things[i], things[j]];
    assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > (a[3] + b[3]) * 0.9, `${a[0]} at ${a[1].toFixed(1)}, ${a[2].toFixed(1)} and ${b[0]} at ${b[1].toFixed(1)}, ${b[2].toFixed(1)}`);
  }
});

const out = await solidsOf(['heroTownSquarePark', 's2TownSquare'], '?map=real', ['world/raisedRoads.ts']);
const b = out.builders.get(T.PARK.id);
const solids = [...out.values()].flat();
const free = (x, z, y = 0, r = 0.28) => !solids.some((c) => c.topY > y + 0.45 && c.minY < y + 0.8 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);

test('TP3 the bridge carries him over the water from one side to the other', () => {
  const held = new out.game.RaisedRoads();
  held.add({}, b.raised);
  const water = createWater(JSON.parse(fs.readFileSync('public/realwater.json', 'utf8')));
  let last = 0;
  for (let s = -6.95; s <= 6.95; s += 0.1) {
    const [x, z] = T.onBridge(s, 0);
    const y = held.floor(x, z, last + 0.4);
    assert.ok(Number.isFinite(y) && Math.abs(y - last) < 0.12, `a step of ${(y - last).toFixed(2)} at ${s.toFixed(1)}`);
    assert.ok(free(x, z, y), `nothing in the way at ${s.toFixed(1)}`);
    for (const v of [-0.9, 0, 0.9]) assert.equal(water.push(...[T.onBridge(s, v)[0], y + 0.12, T.onBridge(s, v)[1]], 0.25), null, `dry at ${s.toFixed(1)}`);
    last = y;
  }
  assert.ok(T.deckY(0) > 1, 'it has an arch');
  // and the ponds are ponds
  assert.ok(water.at(-378, 0, 5180.6) && water.at(-363.5, 0, 5186.5));
});

test('TP4 he can stand before every stand, sit in every chair, and the mall draws nothing in the park', () => {
  const names = b.shopSpots.map((s) => s.label);
  for (const n of ["Nonna's My Pizza", 'Potato Corner', 'Lawn Games', 'Park Restrooms']) assert.ok(names.includes(n), n);
  for (const s of b.shopSpots) assert.ok(free(s.position.x, s.position.z), `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  assert.ok(b.seats.length >= T.CHAIRS.length + T.BENCHES.length + T.TABLES.length * 4, `${b.seats.length} seats`);
  // what the mall still has here is its street's own: trees, lanterns and lamps along the outline
  const { x0, x1, z0, z1 } = T.PARK.site;
  const others = [...out].filter(([id]) => id.startsWith('s2')).flatMap(([, l]) => l).filter((c) => c.minX > x0 + 6 && c.maxX < x1 - 6 && c.minZ > z0 + 2 && c.maxZ < z1 - 2);
  assert.deepEqual(others.map((c) => `${c.minX.toFixed(1)},${c.minZ.toFixed(1)}`), []);
});

test('TP5 the ways through are open: from the road to the lawn, to the bridge, past the pizza stand, and into the children’s park', () => {
  const walk = (name, pts) => { for (let i = 1; i < pts.length; i++) { const [[ax, az], [cx, cz]] = [pts[i - 1], pts[i]]; const n = Math.ceil(Math.hypot(cx - ax, cz - az) / 0.2); for (let k = 0; k <= n; k++) { const [x, z] = [ax + ((cx - ax) * k) / n, az + ((cz - az) * k) / n]; assert.ok(free(x, z), `${name}: ${x.toFixed(1)}, ${z.toFixed(1)}`); } } };
  walk('road to lawn', [[-409.6, 5189.6], [-404, 5189.6], [-398, 5188]]);
  walk('lawn to the pizza', [[-383, 5191.4], [-379.2, 5192.8], [-376.6, 5193.4], [-375.6, 5196.6]]);
  walk('to the bridge', [[-379.2, 5192.8], [-375, 5190.4], T.onBridge(-7.2, 0)]);
  walk('children’s park', [[-383.6, 5211.6], [-380.9, 5211.2], [-378, 5211.4], [-377.4, 5213.4], [-371, 5214.6], [-367.6, 5213.6]]);
  walk('along the palms', [[-376, 5200.6], [-356.6, 5200.4]]);
});
