// The Las Vegas North Premium Outlets (src/districts/northOutletsPlan.ts, heroNorthOutlets.district.ts): on its mapped outlines, every shop with a menu behind
// a door Lou can walk up to, nothing of it in a road or a doorway, and shoppers who do not walk through walls or planters.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as N from '../../src/districts/northOutletsPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const at = pavement(roadsIn(1150, 1580, -5760, -5180));
const street = (x, z, r) => at(x, z).length || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);
const out = await solidsOf(['heroNorthOutlets'], '?map=real', ['shopCatalogs.ts']);
const halves = [N.NORTH_OUTLETS.south.id, N.NORTH_OUTLETS.north.id];
const spots = halves.flatMap((id) => out.builders.get(id).shopSpots);
const solids = halves.flatMap((id) => out.get(id));
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && (c.topY ?? Infinity) > 0.3);
const shops = N.WALLS.flatMap((w) => w.parts).filter((p) => typeof p !== 'number');

test('NO1 its houses are the map’s, each claimed once, and every wall in the plan is one of theirs', () => {
  const mapped = new Map(['downtown', 'strat'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? [])).map((a) => [a.id, a]));
  for (const h of [...Object.values(N.HOUSES), N.KIOSK, N.SAIL]) assert.ok(HERO_IDS.has(h.id) && mapped.has(h.id), h.id);
  for (const { id, ring } of Object.values(N.HOUSES)) for (const [x, z] of mapped.get(id).polys[0].o) assert.ok(ring.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.02), `${id}: ${x}, ${z}`);
  assert.equal(new Set(N.WALLS.map((w) => `${w.house} ${w.wall}`)).size, N.WALLS.length, 'a wall twice');
  for (const w of N.WALLS) assert.ok(w.wall < N.HOUSES[w.house].ring.length, `${w.house} ${w.wall}`);
});

test('NO2 every shop has a menu of its own, and Lou walks from the court to every door', () => {
  assert.equal(spots.length, shops.length + 1, 'the shops and the kiosk');
  assert.ok(shops.length > 150);
  assert.equal(new Set(shops.map((s) => s.key)).size, shops.length, 'no shop twice');
  const ids = new Set();
  for (const s of shops) {
    const c = out.game.CATALOGS[`north-${s.key}`];
    assert.ok(c?.items.length && c.sub.includes('North'), `${s.key} has a menu`);
    for (const i of c.items) assert.ok(!ids.has(i.id) && ids.add(i.id), `${i.id} twice`);
  }
  // (and the door opens the menu of the name over it; the coffee has two doors)
  for (const s of spots) assert.ok(s.hint && s.label && out.game.CATALOGS[s.catalog], `${s.label} opens ${s.catalog}`);
  assert.deepEqual(spots.map((s) => s.catalog).sort(), [...shops.map((s) => `north-${s.key}`), 'north-starbucks'].sort());
  // half-metre steps from the food court
  const STEP = 0.5;
  const key = (i, j) => i * 100000 + j;
  const [ox, oz] = [(N.COURT.a[0] + N.COURT.b[0]) / 2 + 3, (N.COURT.a[1] + N.COURT.b[1]) / 2 + 2];
  const seen = new Set([key(0, 0)]);
  const next = [[0, 0]];
  const near = new Map();
  for (const c of solids) if ((c.minY ?? 0) < 0.9 && (c.topY ?? Infinity) > 0.3) for (let i = Math.floor((c.minX - 1) / 8); i <= (c.maxX + 1) / 8; i++) for (let j = Math.floor((c.minZ - 1) / 8); j <= (c.maxZ + 1) / 8; j++) near.set(key(i, j), [...(near.get(key(i, j)) ?? []), c]);
  const shut = (x, z, r) => (near.get(key(Math.floor(x / 8), Math.floor(z / 8))) ?? []).some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
  while (next.length) {
    const [i, j] = next.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, z] = [ox + (i + di) * STEP, oz + (j + dj) * STEP];
      if (x < 1185 || x > 1545 || z < -5725 || z > -5200 || seen.has(key(i + di, j + dj)) || shut(x, z, 0.22)) continue;
      seen.add(key(i + di, j + dj));
      next.push([i + di, j + dj]);
    }
  }
  for (const s of spots) {
    const [i, j] = [Math.round((s.position.x - ox) / STEP), Math.round((s.position.z - oz) / STEP)];
    assert.ok([0, 1, -1].some((a) => [0, 1, -1].some((c) => seen.has(key(i + a, j + c)))), `nobody gets to ${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  }
});

test('NO3 planters, benches, lamps, the tower and the stone with the name keep off the roads and out of the doorways', () => {
  const things = [...N.PLANTERS.map((p) => ['planter', p.x, p.z, 2.8]), ...N.BENCHES.map((p) => ['bench', p.x, p.z, 0.9]), ...N.LAMPS.map((p) => ['lamp', p.x, p.z, 0.4]), ['stone', ...N.MONUMENT.at, 3.4], ['kiosk', ...N.KIOSK.at, 2.8]];
  assert.ok(N.PLANTERS.length > 30 && N.LAMPS.length > 30);
  assert.deepEqual(things.filter(([, x, z, r]) => street(x, z, r)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  // in front of every door there is room to stand (a slanted wall is solid in steps of up to a foot and a half)
  for (const s of spots) assert.ok(!hit(s.position.x, s.position.z, 0.35), `something stands before ${s.label}`);
  // two walk side by side past every planter
  for (const w of N.WALKS) assert.ok(w.wide - N.PLANTER.wide / 2 > 2.4, `a narrow walk at ${w.a}`);
  for (const p of N.PLANTERS) assert.ok(Math.hypot(p.x - N.KIOSK.at[0], p.z - N.KIOSK.at[1]) > 6, 'a planter in the kiosk');
});

test('NO4 the shoppers walk where there is nothing in the way', () => {
  assert.ok(halves.reduce((n, id) => n + out.builders.get(id).crowd.tourists.length, 0) >= 50);
  const bad = new Set();
  for (const { pts } of N.SHOPPERS) for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.02) {
    const [x, z] = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    if (hit(x, z, 0.25) || at(x, z).length) bad.add(`${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
  assert.deepEqual([...bad], []);
});
