// The gas stations of the valley (src/world/gasPlan.ts, gasKit.ts, data/street/gas-signs.json): the islands stand under their canopy with room for cars between them, no pump and no post is in a lane,
// and no price board stands in a street, a wall or the pumps.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { areasOf, streetsOf } from '../../src/metro/cells.ts';
import { ringsAt } from '../../src/world/buildingGen.ts';
import '../../src/metro/gasBoards.ts';
import { addGas, boardOf } from '../../src/world/gasKit.ts';
import { DOUBLED, atPumps, isCanopy, stationOf } from '../../src/world/gasPlan.ts';
import { customers } from '../../src/districts/gasCustomers.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf(['insidePetHospital'], '?district=strip&map=real', ['districts/laneClear.ts']);
const found = [];
for (const f of fs.readdirSync('data/metro').filter((q) => /^c-?\d/.test(q))) {
  const file = JSON.parse(fs.readFileSync(`data/metro/${f}`, 'utf8'));
  const areas = areasOf(file);
  const mine = areas.filter(isCanopy);
  if (!mine.length) continue;
  const road = game.lanesOf([streetsOf(file)]);
  const walls = ringsAt(areas.filter((a) => (a.k === 'building' || a.k === 'part') && !DOUBLED.has(a.id)).flatMap((a) => a.polys.map((p) => p.o)));
  const inLane = (x, z) => road.paved(x, z, 0.3);
  for (const a of mine) found.push({ a, inLane, walls, s: stationOf(a.polys[0].o, a.tags, inLane) });
}
const say = (list) => `${list.length}: ${list.slice(0, 8).join('; ')}`;

test('there are gas stations all over the valley, and nearly every one has pumps and a price board', () => {
  assert.ok(found.length > 150, String(found.length));
  const dry = found.filter((q) => !q.s?.islands.length).map((q) => q.a.id);
  assert.ok(dry.length < found.length * 0.05, say(dry));
  const mute = found.filter((q) => !boardOf(q.a.id)).map((q) => q.a.id);
  assert.ok(mute.length < found.length * 0.05, say(mute));
});

test('the islands are under the canopy, cars fit between them, and nothing of it stands in a lane', () => {
  const out = [], tight = [], lane = [];
  for (const { a, s, inLane } of found) {
    if (!s) continue;
    const under = atPumps([s], 0.2);
    for (const [i, q] of s.islands.entries()) {
      for (const t of [-q.half, 0, q.half]) if (!under(q.x + q.dx * t, q.z + q.dz * t)) out.push(a.id);
      for (const p of s.islands.slice(i + 1)) if (Math.abs((p.z - q.z) * q.dx - (p.x - q.x) * q.dz) < 5.5 && Math.abs((p.x - q.x) * q.dx + (p.z - q.z) * q.dz) < q.half + p.half) tight.push(a.id);
    }
    const parts = new Map();
    for (const [x, z] of addGas(parts, s, 5.5, a.id, inLane, boardOf(a.id))) if (inLane(x, z)) lane.push(`${a.id} ${Math.round(x)},${Math.round(z)}`);
    for (const [key, p] of parts) {
      assert.match(key, /^(gas|paint)$/);
      assert.ok(p.pos.every(Number.isFinite) && p.uv.every((v) => v >= 0 && v <= 1), `${a.id} ${key}`);
    }
  }
  assert.deepEqual([say(out), say(tight), say(lane)], ['0: ', '0: ', '0: ']);
});

test('people fill up at some of the pumps, their cars beside the island and off each other', () => {
  const cars = [], hits = [];
  let people = 0;
  for (const { a, s, inLane } of found) {
    if (!s) continue;
    const at = customers([s], [0, 0], (x, z) => !inLane(x, z));
    people += at.people.length;
    for (const [i, c] of at.cars.entries()) {
      cars.push(c);
      for (const q of s.islands) {
        const [t, v] = [(c.x - q.x) * q.dx + (c.z - q.z) * q.dz, (c.z - q.z) * q.dx - (c.x - q.x) * q.dz];
        if (Math.abs(v) < 1.6 && Math.abs(t) < q.half + 2) hits.push(`${a.id} in the pumps`);
      }
      for (const o of at.cars.slice(i + 1)) if (Math.hypot(o.x - c.x, o.z - c.z) < 2) hits.push(`${a.id} in each other`);
    }
  }
  assert.ok(cars.length > found.length && cars.length < found.length * 6, `${cars.length} cars`);
  assert.ok(people > found.length / 2, `${people} people`);
  assert.equal(say(hits), '0: ');
});

test('no price board stands in a street, in a wall or at the pumps', () => {
  const bad = [];
  for (const { a, s, inLane, walls } of found) {
    const b = boardOf(a.id);
    if (!b || !s) continue;
    if (inLane(b[0], b[1]) || walls(b[0], b[1]) || atPumps([s], 1)(b[0], b[1])) bad.push(`${a.id} ${b.slice(0, 2)}`);
  }
  assert.equal(say(bad), '0: ');
});
