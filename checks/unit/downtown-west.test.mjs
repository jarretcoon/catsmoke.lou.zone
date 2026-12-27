// The landmarks west of downtown (heroRuvo, heroSmith, heroCityHall, heroCounty, heroMarket): on their mapped outlines and drawn once, everything that
// stands on the ground off the asphalt and the walks, the park's own ground, and every counter with room to stand before it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as HALL from '../../src/districts/heroCityHallPlan.ts';
import * as COUNTY from '../../src/districts/heroCountyPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as MARKET from '../../src/districts/heroMarketPlan.ts';
import * as RUVO from '../../src/districts/heroRuvoPlan.ts';
import * as SMITH from '../../src/districts/heroSmithPlan.ts';
import { onOwnGround } from '../../src/districts/ownGround.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn, surface } from './lib/paved.mjs';

const dir = 'data/osm/areas/downtown';
const areas = new Map(fs.readdirSync(dir).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).areas ?? []).map((a) => [a.id, a]));
/** Every corner of the map's outline is a corner of ours. */
const onMap = (id, ring, off = 0.06) => {
  const a = areas.get(id);
  assert.ok(a, id);
  assert.ok(HERO_IDS.has(id), `${id} is drawn twice`);
  for (const [x, z] of a.polys[0].o) assert.ok(ring.some(([p, q]) => Math.hypot(p - x, q - z) < off), `${id} at ${x}, ${z}`);
};
const roads = roadsIn(1270, 2240, -6200, -5520);
const asphalt = pavement(roads);
const walks = surface(roads, (m) => m === 'sidewalk');
const around = (x, z, r) => [[0, 0], ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * 0.785) * r, Math.sin(k * 0.785) * r])].map(([a, c]) => [x + a, z + c]);
const wrong = (list) => list.filter(([, x, z, r]) => around(x, z, r).some(([a, c]) => asphalt(a, c).length || walks(a, c).length)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
const named = (n, list, r) => list.map(([x, z]) => [n, x, z, r]);

test('DW1 every one of them is the mapped building, and nobody draws it twice', () => {
  onMap(RUVO.RUVO_ID, RUVO.OUTLINE);
  onMap(SMITH.SMITH_ID, SMITH.SMITH);
  onMap(SMITH.BOMAN_ID, SMITH.BOMAN);
  onMap(SMITH.MUSEUM_ID, SMITH.MUSEUM);
  onMap(HALL.HALL_ID, HALL.OUTLINE);
  onMap(MARKET.MARKET_IDS[0], MARKET.TAN);
  onMap(MARKET.MARKET_IDS[2], MARKET.RED);
  onMap(MARKET.MARKET_IDS[3], MARKET.EXPO);
  for (const id of [COUNTY.COUNTY_ID, 'way/1410029920', 'way/1410029921', 'way/1410022596', ...MARKET.MARKET_IDS]) assert.ok(areas.has(id) && HERO_IDS.has(id), id);
  for (const id of COUNTY.GRAVEL_IDS) assert.ok(areas.has(id), `${id} is no longer on the map`);
});

test('DW2 as tall as they are, and as many of what they are known for', () => {
  assert.ok(Math.abs(SMITH.TOWER.top / 0.3048 - 170) < 1, 'the bell tower is 170 feet');
  assert.equal(HALL.SOLAR.length, 33);
  assert.ok(HALL.SOLAR.every(({ at: [x, z] }, i) => HALL.SOLAR.every(({ at: [p, q] }, k) => k === i || Math.abs(p - x) > HALL.PANEL.wide * 0.98 || Math.abs(q - z) > HALL.PANEL.deep * 0.98)), 'no two solar trees grow into each other');
  assert.equal(COUNTY.TEETH.length, 16);
  assert.ok(COUNTY.ROTUNDA.top > COUNTY.BLOCKS.offices.y1);
  // the steel curtain comes down to the doors in its middle and up to the roof at both ends
  const C = MARKET.CURTAIN;
  assert.ok(MARKET.hem(C.s0) > MARKET.TAN_TOP && MARKET.hem(C.s1) > MARKET.TAN_TOP && MARKET.hem((C.s0 + C.s1) / 2) < 5);
});

test('DW3 posts, trees, seats and stones keep off the asphalt and the walks', () => {
  assert.deepEqual(wrong([
    ...named('palm', RUVO.PALMS, 0.35), ...named('tree', RUVO.TREES, 0.3),
    ...named('statue', [SMITH.STATUE], 0.8),
    ...named('solar tree', HALL.SOLAR.map((t) => t.at), 0.3), ...named('tree', HALL.TREES, 0.3), ...named('palm', HALL.PALMS, 0.35), ...named('flag', HALL.FLAGS, 0.2), ...named('bollard', HALL.BOLLARDS, 0.15),
    ...named('bench', HALL.BENCHES, 1.6), ...named('cactus', HALL.CACTUS, 0.7), ...named('cart', [HALL.CART], 1),
    ...named('post', COUNTY.POSTS.map((p) => p.at), 0.7), ...named('post', COUNTY.GALLERY_POSTS, 0.7), ...named('column', COUNTY.COLUMNS_SOUTH, 0.9), ...COUNTY.BOULDERS.map(([x, z, r]) => ['boulder', x, z, r]), ...named('sign', COUNTY.SIGN, 0.5),
    ...named('palm', MARKET.PALMS, 0.35), ...named('lamp', MARKET.LAMPS, 0.3), ...named('bench', MARKET.BENCHES, 1.2), ...named('letters', MARKET.LETTERS, 1), ...named('table', [MARKET.TABLE], 1.6),
  ]), []);
  // on the Smith Center's side of the avenue, and in the park, which lays its own ground inside the road round it
  const street = [...named('palm', SMITH.PALMS, 0.35), ...named('tree', SMITH.TREES, 0.3), ...named('lantern', SMITH.LANTERNS, 0.2)];
  assert.deepEqual(street.filter(([, x, z, r]) => around(x, z, r).some(([a, c]) => asphalt(a, c).length || (!onOwnGround(x, z) && walks(a, c).length))).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  assert.ok(SMITH.parkRing.every(([x, z]) => onOwnGround(x, z)));
  assert.ok(!onOwnGround(...SMITH.at(20, 10)));
});

const SITES = [['heroRuvo', 'hero-ruvo', ['ruvo-cafe']], ['heroSmith', 'hero-smith', ['smith-bar', 'smith-box']], ['heroCityHall', 'hero-city-hall', ['cityhall-coffee']], ['heroCounty', 'hero-county', ['county-lunch']], ['heroMarket', 'hero-market', ['market-samples']]];
test('DW4 each has somebody to talk to, a place to sit and something for sale, with room to stand', async () => {
  const out = await solidsOf(SITES.map((s) => s[0]), '?map=real', ['shopCatalogs.ts', 'world/downtownCatalogs.ts']);
  for (const [, id, sells] of SITES) {
    const b = out.builders.get(id);
    const solids = out.get(id);
    assert.ok(b, id);
    assert.deepEqual(b.shopSpots.map((s) => s.catalog).filter(Boolean).sort(), sells, id);
    const talk = b.shopSpots.filter((s) => s.kind === 'talk');
    assert.ok(talk.length >= 1, `${id}: nobody to talk to`);
    for (const t of talk) for (let i = 0; i < 6; i++) assert.ok(!/[—–]/.test(t.say()), `${id}: a dash in what ${t.label} says`);
    assert.ok(b.seats.length >= 6, `${id}: ${b.seats.length} seats`);
    for (const s of b.shopSpots) {
      if (s.catalog) assert.ok(out.game.CATALOGS[s.catalog]?.items.length > 3, `${s.label} has a menu`);
      const p = s.position;
      const hit = solids.filter((c) => p.x > c.minX - 0.2 && p.x < c.maxX + 0.2 && p.z > c.minZ - 0.2 && p.z < c.maxZ + 0.2 && c.minY < p.y + 0.5 && c.topY > p.y + 0.35);
      assert.ok(!hit.length, `${id}: ${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} is inside a wall`);
    }
  }
});
