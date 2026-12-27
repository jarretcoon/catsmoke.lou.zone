// The Michelob Ultra Arena (src/districts/ultraArenaPlan.ts, heroUltraArena.district.ts): on its mapped outline, its garden, palms and walk clear of the roads,
// the sign on the roof within the roof, and a box office Lou can walk up to.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as U from '../../src/districts/ultraArenaPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const at = pavement(roadsIn(-700, -440, 2560, 2860));
const street = (x, z, r) => at(x, z).length || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);
const inside = (ring, x, z) => ring.reduce((h, [ax, az], i) => {
  const [bx, bz] = ring[(i + ring.length - 1) % ring.length];
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !h : h;
}, false);
const out = await solidsOf(['heroUltraArena'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(U.ARENA.id);
const solids = out.get(U.ARENA.id);
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && c.topY > 0.5);

test('UA1 the arena stands on the map’s outline and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(U.ARENA_ID));
  const mapped = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []).find((a) => a.id === U.ARENA_ID).polys[0].o;
  assert.deepEqual(U.RING.map((p) => [...p]), mapped.map((p) => [...p]));
});

test('UA2 garden, palms, lamps and the walk keep off the roads, and the palms are really there', () => {
  const things = [
    ...U.GARDEN.flatMap((r) => r.map((p, i) => [[p[0], p[1]], [(p[0] + r[(i + 1) % r.length][0]) / 2, (p[1] + r[(i + 1) % r.length][1]) / 2]]).flat().map((p) => ['bed', ...p, 0.12])),
    ...U.PALMS.map((p) => ['palm', ...p, 0.45]), ...U.SHRUBS.map((p) => ['shrub', ...p, 0.4]), ...U.LAMPS.map((p) => ['lamp', ...p, 0.3]),
    ...[U.WALK.x0, U.WALK.x1].flatMap((x) => [U.WALK.z0, U.WALK.z1].map((z) => ['walk', x, z, 0])),
  ];
  assert.deepEqual(things.filter(([, x, z, r]) => street(x, z, r)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
  for (const [x, z] of U.PALMS) assert.ok(solids.some((c) => c.topY > 4 && c.topY < 14 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), `no palm at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  for (const [x, z] of [...U.PALMS, ...U.SHRUBS]) assert.ok(U.GARDEN.some((r) => inside(r, x, z)) && !inside(U.RING, x, z), `it grows outside its bed at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('UA3 the neon lies within the roof', () => {
  const { x, z, wide, tall, under, low } = U.ROOF_SIGN;
  for (const [px, pz] of [[x - wide / 2 - 0.5, z - tall - 1.5], [x + wide / 2 + 0.5, z - tall - 1.5], [x - wide / 2 - 0.5, z + 1], [x + wide / 2 + 0.5, z + 1], [x - under / 2 - 1.5, z + low + 1.5], [x + under / 2 + 1.5, z + low + 1.5]]) assert.ok(inside(U.RING, px, pz), `${px}, ${pz}`);
});

test('UA4 the box office has a menu and nothing stands in the way to it', () => {
  assert.deepEqual(b.shopSpots.map((s) => s.catalog), ['ultra-arena']);
  assert.ok(out.game.CATALOGS['ultra-arena'].items.length > 3);
  const { x, z } = b.shopSpots[0].position;
  for (let d = 0; d <= 8; d += 0.25) assert.ok(!hit(x, z + d, 0.22), `something ${d} m before the doors`);
});
