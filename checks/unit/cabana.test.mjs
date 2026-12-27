// The Cabana Bar & Casino in the Wynn's pool garden and the way to it through the hotel (src/realMap/cabanaFacts.ts, heroCabana, insideWynnPools,
// insideCabana): it stands on the map's outline and not in a pool; the garden's door is shut until the way is there; he walks dry from the Wynn's hall to every
// counter, game and chair of it; and there is no way out of the hotel's foot but the two ends.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { BEDS, BOWLS, CYPRESSES, GUESTS, HIGH, HOUSE, LONG, LOUNGERS, PORCH, POSTS, SHADES, TENTS } from '../../src/districts/heroCabanaPlan.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { CABANA, INSIDES, WYNN, WYNN_POOLS } from '../../src/gameplay/insides.ts';
import { BAR, BLACKJACK, FIRST_STEPS, MACHINES, POOL_DOOR, POOL_WAY, ROULETTE, WAY_IN, at } from '../../src/realMap/cabanaFacts.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { createWater } from '../../src/realMap/water.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';
import { within } from './lib/small-casino.mjs';

const BOX = [604, 760, -1300, -1100];
const water = createWater(JSON.parse(fs.readFileSync('public/realwater.json', 'utf8')));
const wet = (x, z) => !!water.at(x, 0.1, z);
const areas = fs.readdirSync('data/osm/areas/strip').filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/strip/${f}`, 'utf8')).areas ?? []);
const houses = areas.filter((a) => a.k !== 'water' && a.id !== 'way/205501267').flatMap((a) => a.polys.map((p) => [a.id, p.o])).filter(([, o]) => o.some(([x, z]) => x > 640 && x < 780 && z > -1310 && z < -1060));

const built = await solidsOf(['heroCabana', 'heroWynn', 'insideWynn', 'insideWynnPools', 'insideCabana', 'streetPools', 'poolPalms'], '?district=strip&map=real', ['shopCatalogs.ts']);
const of = (id) => built.builders.get(id);
const outside = ['hero-cabana', 'hero-wynn', ...[...built.builders.keys()].filter((k) => /^(street-pool|pool-palm)/.test(k))].map(of).filter(Boolean);
const cut = (list, rows) => rows.reduce((l, r) => l.flatMap((c) => splitSolid(c, r.rooms)?.out ?? [c]), list);
const walls = outside.flatMap((b) => b.colliders);
const shut = [...cut(walls, [WYNN]), ...of('inside-wynn').colliders];
const open = [...cut(walls, [WYNN, WYNN_POOLS, CABANA]), ...['inside-wynn', 'inside-wynn-pools', 'inside-cabana'].flatMap((id) => of(id).colliders)];
const pools = [];
for (let x = 660; x < 760; x += 0.5) for (let z = -1298; z < -1100; z += 0.5) if (wet(x, z)) pools.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25, minY: 0, topY: 3 });
const START = [605.4, -1279.5];
const now = reach([...open, ...pools], ...START, BOX);

test('1 it stands on the map’s outline, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has('way/205501267'));
  const real = areas.find((a) => a.id === 'way/205501267').polys[0].o;
  for (const [x, z] of HOUSE) assert.ok(real.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${x}, ${z}`);
  // the roofs over it reach no farther than an arm past the outline
  for (const ring of [LONG.ring, HIGH.ring]) for (const [x, z] of ring) assert.ok(HOUSE.some(([a, c], i) => {
    const [e, f] = HOUSE[(i + 1) % HOUSE.length];
    const t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (z - c) * (f - c)) / ((e - a) ** 2 + (f - c) ** 2)));
    return Math.hypot(a + (e - a) * t - x, c + (f - c) * t - z) < 1.2;
  }), `a roof’s corner at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('2 nothing of the garden stands in a pool or in a house', () => {
  assert.ok(pools.length > 3000 && houses.length > 3, 'the pools and the houses are known here');
  const things = [
    ...POSTS.map(([p, q]) => ['a post', ...at(p, q), 0.3]), ...BOWLS.map(([p, q, r]) => ['a bowl', ...at(p, q), r]), ...CYPRESSES.map(([x, z]) => ['a cypress', x, z, 0.6]),
    ...LOUNGERS.map(([x, z]) => ['a lounger', x, z, 1]), ...SHADES.map(([x, z]) => ['a parasol', x, z, 0.2]), ...GUESTS.map(([p, q]) => ['a guest', ...at(p, q), 0.3]),
    ...BEDS.flatMap(([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]].map((c) => ['a flower bed', ...c, 0.1])),
    ...TENTS.qs.flatMap((q) => [[TENTS.p0, q - TENTS.half], [TENTS.p1, q - TENTS.half], [TENTS.p1, q + TENTS.half], [TENTS.p0, q + TENTS.half]].map((c) => ['a tent', ...at(...c), 0.1])),
    ...[BAR, BLACKJACK, ROULETTE, { p: MACHINES.p, q: 0 }].map((g) => ['a game', ...at(g.p, g.q), 1]),
  ];
  const bad = things.filter(([, x, z, r]) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
    const [a, c] = [x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r];
    return wet(a, c) || houses.some(([, ring]) => within(ring, a, c));
  }));
  assert.deepEqual(bad.map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
});

test('3 the door to the garden is where the phone says, shut until the way is there, and open then', () => {
  assert.ok(INSIDES.includes(WYNN_POOLS) && INSIDES.includes(CABANA));
  const d = POOL_DOOR;
  const mark = DOORS.find((m) => m.inside === 'inside-wynn-pools');
  assert.ok(Math.hypot(mark.x - d.x, mark.z - d.z) < 1.5);
  assert.ok(DOORS.some((m) => m.inside === 'inside-cabana' && Math.hypot(m.x - at(0, -7)[0], m.z - at(0, -7)[1]) < 4));
  assert.ok(PORCH.x0 < POOL_WAY.x1 && PORCH.top > d.h + 1 && PORCH.z0 < d.z - d.half - 1 && PORCH.z1 > d.z + d.half + 1, 'the porch holds the door');
  const from = reach(shut, d.x + 1.4, d.z, BOX);
  assert.ok(from.from(POOL_WAY.x1 - 3, d.z) > 1, 'the hotel is open before the way is there');
  assert.ok(reach(open, d.x + 1.4, d.z, BOX).from(...START) < 0.4, 'from the garden into the Wynn');
  assert.ok(Math.abs(WAY_IN.z - d.z) < 0.1 && FIRST_STEPS.x1 === POOL_WAY.x0);
});

test('4 he walks dry from the Wynn’s hall to every counter, game and chair', () => {
  for (const id of ['inside-wynn-pools', 'inside-cabana']) {
    const b = of(id);
    for (const s of b.shopSpots) {
      assert.ok(built.game.CATALOGS[s.catalog]?.items.length > 1, `${s.label} has a menu`);
      assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
    }
    for (const s of b.gamblingSpots) assert.ok(now.from(s.position.x, s.position.z) < 1.8, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
    for (const s of b.seats) assert.ok(now.from(s.x, s.z) < 1.3, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  }
  for (const s of of('hero-cabana').seats) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  assert.deepEqual(new Set(of('inside-cabana').gamblingSpots.map((s) => s.gameType)), new Set(['blackjack', 'roulette', 'slots']));
  assert.deepEqual([...new Set([...of('inside-cabana').shopSpots, ...of('inside-wynn-pools').shopSpots].map((s) => s.catalog))].sort(), ['cb-bar', 'wp-shop']);
  assert.ok(of('hero-cabana').seats.length >= 12);
});

test('5 the bar, the tables and the machines are solid, and nobody walks through the hotel’s foot', () => {
  for (const [n, p, q] of [['the bar', BAR.p, BAR.q], ['the blackjack table', BLACKJACK.p, BLACKJACK.q], ['the wheel', ROULETTE.p, ROULETTE.q], ['the machines', MACHINES.p, MACHINES.qs[1]]]) assert.ok(now.from(...at(p, q)) > 0.5, `${n} can be walked through`);
  const hotel = now.cells.filter(([x, z]) => x > FIRST_STEPS.x0 + 0.5 && x < POOL_DOOR.x - 1 && z > -1300 && z < -1270 && !(z > POOL_WAY.z0 && z < POOL_WAY.z1));
  assert.deepEqual(hotel.filter(([x]) => x < 678).slice(0, 5), []);
});
