// The Gold Spike downtown (src/districts/heroGoldSpikePlan.ts, heroGoldSpike.district.ts, src/world/goldSpikeInterior.ts): see lib/small-casino.mjs for what
// is asked of it. It stands askew: a door on Ogden Avenue, one to the yard, and a yard he can walk into from 4th Street.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroGoldSpikePlan.ts';
import { GOLD_SPIKE } from '../../src/gameplay/insides.ts';
import { DOOR, LOUNGE, PASSAGE, YARD_DOOR, YARD_PASSAGE } from '../../src/realMap/goldSpikeFacts.ts';
import { smallCasino, within } from './lib/small-casino.mjs';
import { reach } from './lib/reach.mjs';

const on = (list, r, name) => list.map((p) => [name, ...G.at(p[0], p[1]), r]);
const { hero, open } = await smallCasino(test, {
  hero: ['heroGoldSpike', 'hero-gold-spike'],
  room: ['insideGoldSpike', 'inside-gold-spike'],
  row: GOLD_SPIKE,
  outlines: [[G.HOUSE, 'way/204714499'], [G.STAGE, 'way/1264221437'], [G.HUT, 'way/1264221438'], [G.YARD, 'way/1264221436']],
  box: [2850, 2950, -6300, -6186],
  posts: [...on(G.TREES, 0.3, 'tree'), ...on(G.POLES, 0.2, 'pole'), ...on(G.WAITING, 0.3, 'somebody'), ...on(G.LINE.map(([p, k]) => [p, -G.DEEP - k]), 0.3, 'somebody'), ...on([[G.SIGN.p, G.SIGN.q]], 0.3, 'sign')],
  doors: [
    { d: DOOR, start: 1.2, inside: [2879.4, -6216], into: [['the lounge', 2889, -6218.6], ['the bar', 2888.6, -6224.6]] },
    { d: YARD_DOOR, into: [['the lounge', 2897.6, -6228]] },
  ],
  rooms: [{ ...LOUNGE, name: 'lounge' }],
  ways: [[PASSAGE.x0 - 0.4, PASSAGE.x1 + 0.4, LOUNGE.z1 - 1, -6208], [YARD_PASSAGE.x0 - 0.4, YARD_PASSAGE.x1 + 0.4, -6238, LOUNGE.z0 + 1]],
  inHouse: [[G.BODY, G.PODIUM_Y]],
  catalogs: ['gs-bar', 'gs-games', 'gs-vend'],
  games: [],
  seats: 8,
  floor: 330,
});

test('6 the yard: in from 4th Street, every game and bench in reach, the letter board over his head', () => {
  const [gx, gz] = G.at(-2, (G.GATE.q0 + G.GATE.q1) / 2);
  const now = reach(hero.colliders, gx, gz, [2850, 2950, -6300, -6186]);
  const spots = hero.shopSpots.filter((s) => s.kind === 'store');
  assert.deepEqual([...new Set(spots.map((s) => s.catalog))].sort(), ['gs-bar', 'gs-yard']);
  assert.equal(spots.length, 7);
  for (const s of spots) assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  assert.equal(hero.seats.length, G.PICNIC.length * 4);
  for (const s of hero.seats) assert.ok(now.from(s.x, s.z) < 1.3, `a bench at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  // and through the house: from Ogden Avenue to the yard
  const [ox, oz] = [DOOR.x + DOOR.out[0] * 1.2, DOOR.z + DOOR.out[1] * 1.2];
  const [yx, yz] = [YARD_DOOR.x + YARD_DOOR.out[0] * 2, YARD_DOOR.z + YARD_DOOR.out[1] * 2];
  assert.ok(reach(open, ox, oz, [2862, 2912, -6246, -6196]).from(yx, yz) < 0.6);
  assert.ok(G.MARQUEE.y0 > 3.3);
  // the house as built keeps to the map's but for the alley's side
  for (const [i, [x, z]] of G.BODY.entries()) assert.ok(Math.hypot(x - G.HOUSE[i][0], z - G.HOUSE[i][1]) < (i === 1 || i === 2 ? 2.3 : 0.01), `corner ${i}`);
  for (const [p, q] of [...G.PICNIC, ...G.PINGPONG, ...G.CUPS]) assert.ok(within(G.YARD, ...G.at(p, q)));
});
