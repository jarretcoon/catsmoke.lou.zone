// The Mardi Gras Hotel & Casino on Paradise Road (src/districts/heroMardiGrasPlan.ts, heroMardiGras.district.ts, src/world/mardiGrasInterior.ts): see
// lib/small-casino.mjs for what is asked of it. Two doors: under the copper front, and to the court with the pool.
import assert from 'node:assert/strict';
import test from 'node:test';
import { indent } from '../../src/districts/galleryKit.ts';
import * as G from '../../src/districts/heroMardiGrasPlan.ts';
import { MARDI_GRAS } from '../../src/gameplay/insides.ts';
import { ALLEY, CASINO, COURT_DOOR, DOOR } from '../../src/realMap/mardiGrasFacts.ts';
import { smallCasino, within } from './lib/small-casino.mjs';

const core = indent(G.HOUSE, G.SIDES.map((k) => (['court', 'lot', 'street'].includes(k) ? G.DEEP : 0)));

const { hero } = await smallCasino(test, {
  hero: ['heroMardiGras', 'hero-mardi-gras'],
  room: ['insideMardiGras', 'inside-mardi-gras'],
  row: MARDI_GRAS,
  outlines: [[G.HOUSE, 'way/33962963'], [G.CANOPY, 'way/1421907606'], [G.CLUB, 'way/33963206'], [G.POOL, 'way/228889694']].slice(0, 3),
  box: [1604, 1796, -1222, -1126],
  posts: [...G.CANOPY_POSTS.map((p) => ['post', p[0], p[1], 0.2]), ...G.SHRUBS.map((p) => ['shrub', p[0], p[1], p[2]]), ...G.OLIVES.map((p) => ['olive', p[0], p[1], 0.3]), ...G.WAITING.map((p) => ['somebody', p[0], p[1], 0.3])],
  doors: [
    { d: DOOR, into: [['the slot room', 1642, -1174.6], ['Hurricane Alley', 1652.4, -1160.6]] },
    { d: COURT_DOOR, into: [['the slot room', 1658, -1175]] },
  ],
  rooms: [{ ...CASINO, name: 'casino' }, { ...ALLEY, name: 'alley' }],
  // (the rooms stay behind the galleries: nobody may see one through a rail)
  inHouse: [[core, G.EAVES]],
  catalogs: ['mg-bar'],
  games: ['slots'],
  seats: 10,
  floor: 450,
});

test('6 he can walk the galleries, lie by the pool and sit under the umbrellas', () => {
  for (const [x, z] of G.LOUNGERS) assert.ok(!within(G.POOL, x, z) && !within(core, x, z), `${x}, ${z}`);
  assert.ok(hero.seats.filter((s) => s.kind === 'lounger').length >= 10 && hero.seats.filter((s) => s.kind === 'chair').length === G.TABLES.length * 4);
  // a door on the court's side is a step from the rail: the solid ends where the wall is drawn, not at the posts
  const solid = (x, z) => hero.colliders.some((c) => c.minY < 1 && c.topY > 1 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ);
  for (const x of [1682, 1710.5, 1744.3]) {
    assert.ok(!solid(x, -1182.95), `the north wing's gallery at ${x}`);
    assert.ok(solid(x, -1185.4), `the north wing's wall at ${x}`);
    assert.ok(!solid(x, -1163.9), `the south wing's gallery at ${x}`);
    assert.ok(solid(x, -1162), `the south wing's wall at ${x}`);
  }
});
