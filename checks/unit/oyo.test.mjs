// The OYO Las Vegas (src/districts/heroOyoPlan.ts, heroOyo.district.ts, src/world/oyoInterior.ts): see lib/small-casino.mjs for what is asked of it. Its three
// doors: the casino's behind the drive, Steak 'n Shake's on the car park, the Indian kitchen's in the pavilion.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroOyoPlan.ts';
import { OYO } from '../../src/gameplay/insides.ts';
import { CASINO, DOOR, LOBBY, PAVILION, STEAK, STEAK_DOOR, TAJ, TAJ_DOOR } from '../../src/realMap/oyoFacts.ts';
import { smallCasino } from './lib/small-casino.mjs';

await smallCasino(test, {
  hero: ['heroOyo', 'hero-oyo'],
  room: ['insideOyo', 'inside-oyo'],
  row: OYO,
  outlines: [[G.PODIUM, 'way/118361200'], [G.NORTH, 'way/118376294'], [G.SOUTH, 'way/118376296']],
  claims: ['way/118353929'],
  box: [384, 516, 1572, 1768],
  posts: [...G.PALMS.map((p) => ['palm', p[0], p[1], 0.35]), ...G.WAITING.map((p) => ['somebody', p[0], p[1], 0.3]), ...[-1, 1].flatMap((s) => [-1, 1].map((t) => ['mast', G.MAST.x + (s * G.MAST.thick) / 2, G.MAST.z + (t * G.MAST.wide) / 2, 0.1])), ...G.BEDS.flatMap(([x, z, a, c]) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([s, t]) => ['bed', x + s * a, z + t * c, 0]))],
  doors: [
    { d: DOOR, into: [['the lobby', 447.8, 1622], ['the casino', 447.8, 1650], ['Steak ’n Shake', 479.4, 1629]] },
    { d: STEAK_DOOR, into: [['Steak ’n Shake', 474.6, 1622.4], ['the casino', 479.4, 1650]] },
    { d: TAJ_DOOR, into: [['the Indian kitchen', 450, 1589.3]] },
  ],
  rooms: [{ ...LOBBY, name: 'lobby' }, { ...CASINO, name: 'casino' }, { ...STEAK, name: 'steak' }, { ...TAJ, name: 'taj' }],
  inHouse: [[G.PODIUM, G.PODIUM_Y], [[[PAVILION.x0, PAVILION.z0], [PAVILION.x1, PAVILION.z0], [PAVILION.x1, PAVILION.z1], [PAVILION.x0, PAVILION.z1]], G.PORCH_Y.under]],
  catalogs: ['oyo-bar', 'oyo-steak', 'oyo-shop', 'oyo-taj'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 20,
  floor: 1500,
});

test('6 a bus goes under the roof over the drive, and the towers are ten and nineteen floors tall', () => {
  assert.ok(G.PORCH_Y.under >= 4.6);
  for (const [y, floors] of [[G.NORTH_Y, 10], [G.SOUTH_Y, 19]]) assert.ok(y.roof / floors > 2.8 && y.roof / floors < 3.6, `${y.roof} for ${floors}`);
});
