// The Westgate (src/districts/heroWestgatePlan.ts, heroWestgate.district.ts): on its mapped outline, as tall as it is, its roof and its great sign clear of
// the streets and the Monorail, the pool deck without machines on it, and two counters that sell what they say.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as G from '../../src/districts/heroWestgatePlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { MONORAIL, underRail } from '../../src/realMap/railLines.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';

const dir = 'data/osm/areas/strip';
const areas = fs.readdirSync(dir).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).areas ?? []);
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const at = pavement();
const street = (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);

test('WG1 the resort is the mapped one, its tower 375 feet and its sign 279, and nobody draws them twice', () => {
  for (const id of G.WESTGATE_IDS) assert.ok(HERO_IDS.has(id), id);
  const found = areas.find((a) => a.id === G.WESTGATE_IDS[0]);
  assert.ok(found);
  for (const [x, z] of found.polys[0].o) assert.ok(G.PODIUM.some(([a, b]) => Math.hypot(a - x, b - z) < 0.02), `${x}, ${z}`);
  for (const [x, z] of [...G.WEST_FACE, ...G.SOUTH_FACE, ...G.NORTH_FACE]) assert.ok(G.PODIUM.some(([a, b], i) => {
    const [c, d] = G.PODIUM[(i + 1) % G.PODIUM.length];
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
    return Math.hypot(a + (c - a) * t - x, b + (d - b) * t - z) < 3;
  }) || inside(G.PODIUM, x, z), `the tower at ${x}, ${z} stands outside`);
  assert.ok(Math.abs(G.TOWER.head / 0.3048 - 375) < 1);
  assert.ok(Math.abs(G.SIGN.tall / 0.3048 - 279) < 1);
  const { foot, rooms, parapet, crown, head } = G.TOWER;
  assert.ok(foot < rooms && rooms < parapet && parapet < crown && crown < head && foot === G.PODIUM_Y);
});

test('WG2 the roof over the drive is higher than a truck, its piers and all that stands on the ground keep off the streets', () => {
  assert.ok(G.PORTE_UNDER >= 5.5);
  assert.ok(G.PORTE.some(([x, z]) => at(x, z).length) || at(1828, -2315).length, 'the drive runs under it');
  const posts = [
    ...G.PIERS.map((p) => ['pier', ...p, 0.9]), ...G.SPOTS.palms.map((p) => ['palm', ...p, 0.45]), ...G.SPOTS.lamps.map((p) => ['lamp', ...p, 0.3]),
    ...G.SPOTS.shrubs.map((p) => ['shrub', ...p, 0.5]), ['sign post', ...G.PYLON, 1.2], ['stone', ...G.STONE, 1.6], ['gift shop', ...G.GIFTS, 0.6], ['sportsbook', ...G.BOOK, 0.6],
  ];
  const wide = Math.max(...G.LEAVES.map((l) => l.top[1])) * G.SIGN.tall;
  const foot = Math.max(...G.LEAVES.map((l) => l.foot[1])) * G.SIGN.tall;
  for (let x = -wide; x <= wide; x += 1) for (const z of [-7, -3.5, 0, 3.5, 7]) if (Math.abs(x) <= foot + 0.5) posts.push(['great sign', G.SIGN.x + x, G.SIGN.z + z, 0.5]);
  assert.deepEqual(posts.filter(([, x, z, r]) => street(x, z, r)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  // and no palm grows into the Monorail, nor does the sign reach over its beams
  for (const [x, z] of G.SPOTS.palms) assert.ok(!underRail(x, z, 11, 2.4), `a palm under the train at ${x}, ${z}`);
  for (const { track } of MONORAIL.tracks) for (let s = 0; s < track.length; s += 2) {
    const p = track.at(s);
    assert.ok(Math.hypot(p.x - G.SIGN.x, p.z - G.SIGN.z) > wide + 3, `the train passes the sign at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
  }
});

test('WG3 the podium has one roof: the deck people use, the rest and what stands on it, with no gap and nothing twice', () => {
  let [on, twice, bare] = [0, 0, 0];
  for (let x = 1755; x < 2060; x += 2.5) for (let z = -2500; z < -2100; z += 2.5) {
    if (!inside(G.PODIUM, x, z)) continue;
    on++;
    const n = [G.DECK, G.REST, G.LINK].filter((ring) => inside(ring, x, z)).length;
    if (n > 1) twice++;
    if (!n && !G.BLOCKS.some((e) => inside(e.ring, x, z))) bare++;
  }
  assert.ok(on > 8000);
  assert.ok(twice / on < 0.002 && bare / on < 0.002, `${twice} twice, ${bare} bare of ${on}`);
  for (const [x, z] of [...G.POOL, ...G.COURTS, ...G.UMBRELLAS]) assert.ok(inside(G.DECK, x, z), `${x}, ${z}`);
  for (const [x, z] of G.UMBRELLAS) assert.ok(!inside(G.POOL, x, z));
});

test('WG4 the gift shop and the sportsbook window sell, and there is room to stand at both', async () => {
  const out = await solidsOf(['heroWestgate'], '?district=strip&map=real', ['shopCatalogs.ts']);
  const b = out.builders.get('hero-westgate');
  const solids = out.get('hero-westgate');
  assert.deepEqual(b.shopSpots.map((s) => s.catalog).sort(), ['westgate-book', 'westgate-gifts']);
  for (const s of b.shopSpots) {
    assert.ok(out.game.CATALOGS[s.catalog]?.items.length > 3, `${s.label} has a menu`);
    for (const p of [s.position, s.end ?? s.position]) assert.ok(!solids.some((c) => p.x > c.minX - 0.2 && p.x < c.maxX + 0.2 && p.z > c.minZ - 0.2 && p.z < c.maxZ + 0.2 && c.minY < p.y + 0.5 && c.topY > p.y + 0.35), `${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});
