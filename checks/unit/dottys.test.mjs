// The two Dotty's (src/districts/dottysKit.ts, heroDottysWestPlan.ts, heroDottysEastPlan.ts, src/world/dottysInterior.ts): see lib/small-casino.mjs for what
// is asked of each.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAN as EAST } from '../../src/districts/heroDottysEastPlan.ts';
import { PLAN as WEST } from '../../src/districts/heroDottysWestPlan.ts';
import { DOTTYS_EAST, DOTTYS_WEST } from '../../src/gameplay/insides.ts';
import { smallCasino, within } from './lib/small-casino.mjs';

for (const [name, p, row, id, box] of [
  ['West', WEST, DOTTYS_WEST, 'way/943068964', [-812, -756, -3262, -3186]],
  ['East', EAST, DOTTYS_EAST, 'way/1001527858', [4770, 4832, 1410, 1466]],
]) await test(`the Dotty’s in the ${name.toLowerCase()}`, async (t) => {
  const all = [];
  const { door: d, room: r } = p.tavern;
  const [ux, uz] = p.sign.read;
  const { hero } = await smallCasino((n, run) => all.push([n, run]), {
    hero: [`heroDottys${name}`, `hero-dottys-${name.toLowerCase()}`],
    room: [`insideDottys${name}`, `inside-dottys-${name.toLowerCase()}`],
    row,
    outlines: [[p.house, id]],
    box,
    posts: [...p.piers.map((q) => ['pier', q[0], q[1], 0.3]), ...[-1.1, 1.1].map((s) => ['the sign’s foot', p.sign.x + ux * s, p.sign.z + uz * s, 0.3]), ...p.people.map((q) => ['somebody', q[0], q[1], 0.3])],
    doors: [{ d, into: [['the counter', d.x - 11, d.z + 0.6], ['the machines', d.x - 5.4, d.z - 7.8], ['the tables', d.x - 4.8, d.z + 1.9]] }],
    rooms: [{ ...r, name: 'room' }],
    inHouse: [[p.body ?? p.house, p.top]],
    catalogs: ['dt-bar'],
    games: ['slots'],
    seats: 3,
    floor: 120,
  });
  all.push(['6 the roof of the walk is over his head and stands on its piers', () => {
    assert.ok(p.walk.under > 3 && p.walk.top < p.top && p.crown.top > p.top);
    const roof = [[d.x, p.walk.z0], [d.x + p.walk.out, p.walk.z0], [d.x + p.walk.out, p.walk.z1], [d.x, p.walk.z1]];
    for (const [x, z] of p.piers) assert.ok(within(roof, x, z) && Math.abs(z - d.z) > d.half + 0.5, `the pier at ${x}, ${z}`);
    for (const [i, [x, z]] of (p.body ?? p.house).entries()) assert.ok(Math.hypot(x - p.house[i][0], z - p.house[i][1]) < 1.5, `corner ${i}`);
    assert.deepEqual(hero.colliders.filter((c) => c.minY > 0.5 && c.minY < p.walk.under - 0.01), []);
  }]);
  for (const [n, run] of all) await t.test(n, run);
});
