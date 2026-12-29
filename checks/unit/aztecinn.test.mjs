// The Aztec Inn across from the Strat (src/districts/heroAztecInnPlan.ts, heroAztecInn.district.ts, src/world/aztecInnInterior.ts): see lib/small-casino.mjs
// for what is asked of it. Two doors, one room behind each, and a doorway between the rooms.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as G from '../../src/districts/heroAztecInnPlan.ts';
import { AZTEC_INN } from '../../src/gameplay/insides.ts';
import { BETWEEN, CAFE, CAFE_DOOR, CASINO, DOOR } from '../../src/realMap/aztecInnFacts.ts';
import { smallCasino, within } from './lib/small-casino.mjs';

const pillars = G.PILLARS.map((a) => ['pillar', ...G.onRound(G.DRUM, a, -G.BACK + 0.12), 0.3]);
const { hero, open, street } = await smallCasino(test, {
  hero: ['heroAztecInn', 'hero-aztec-inn'],
  room: ['insideAztecInn', 'inside-aztec-inn'],
  row: AZTEC_INN,
  outlines: [[G.MOTEL, 'relation/6138874']],
  box: [1408, 1520, -3490, -3436],
  posts: [...pillars, ...G.PALMS.map(([x, z]) => ['palm', x, z, 0.3]), ...G.ROCKS.map(([x, z, r]) => ['rock', x, z, r * 0.75]), ...G.WAITING.map(([x, z]) => ['somebody', x, z, 0.3])],
  doors: [
    { d: DOOR, into: [['the bar', 1488, -3471], ['the machines', 1484, -3464.4], ['the cafe, from the casino', 1482, -3457.6]] },
    { d: CAFE_DOOR, into: [['the tables', 1486, -3452.8]] },
  ],
  rooms: [{ ...CASINO, name: 'casino' }, { ...CAFE, name: 'cafe' }],
  ways: [[BETWEEN.x - 1, BETWEEN.x + 1, CASINO.z1 - 0.8, CAFE.z0 + 0.6]],
  inHouse: [[G.HOUSE, G.HIGH.south]],
  catalogs: ['az-bar', 'az-thai', 'az-breakfast'],
  games: ['slots'],
  seats: 5,
  floor: 170,
  // (the alley south of the motel is mapped up to two feet into its back wall)
  alley: 1,
});

test('6 the casino keeps to the map’s second outline, and only its small round front comes out of it', () => {
  const area = fs.readdirSync('data/osm/areas/strat').filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/strat/${f}`, 'utf8')).areas ?? []).find((a) => a.id === 'relation/6138874');
  const real = area.polys[1].o;
  for (const [x, z] of G.CASINO_RING) assert.ok(real.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${x}, ${z}`);
  // (a foot and a half for the drum, whose outline on the map has corners)
  const near = (x, z) => [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].some(([a, c]) => within(G.CASINO_RING, x + a, z + c));
  assert.deepEqual(G.HOUSE.filter(([x, z]) => !near(x, z)), []);
});

test('7 the walk before both doors is open, and the way under the round front is as high as he can jump', () => {
  // nothing of his size or higher in a lane two metres wide from the sidewalk to each door
  for (const [d, x1] of [[DOOR, 1504], [CAFE_DOOR, 1498]]) {
    const bad = open.filter((c) => c.topY > 0.6 && c.minY < 2 && c.minX < x1 && c.maxX > d.x + 0.4 && c.minZ < d.z + 0.8 && c.maxZ > d.z - 0.8);
    assert.deepEqual(bad.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ].map((v) => +v.toFixed(1))), [], `before the door at ${d.x}, ${d.z}`);
  }
  assert.ok(!street(G.STALL.stand[0], G.STALL.stand[1], 0.6), 'who buys sunglasses stands off the street');
  assert.ok(hero.shopSpots.some((s) => s.catalog === 'az-shades'));
});
