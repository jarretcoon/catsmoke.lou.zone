// AREA15 (src/districts/heroArea15Plan.ts, heroArea15.district.ts, src/world/area15Interior.ts): on its mapped outline, nothing of it in a street; doors that
// are shut until the rooms are there; behind them every counter, seat and thing that answers in reach; a fourth freezer that is shut until he tries it and
// never shuts him in; and no way out through a wall.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as G from '../../src/districts/heroArea15Plan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { ADDED_LOTS } from '../../src/districts/addedLots.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { AREA_FIFTEEN, INSIDES } from '../../src/gameplay/insides.ts';
import { ALONG, COLD, DOOR, FREEZER, FRONT, MART, PASSAGE, SPINE, TO_MART, atFront } from '../../src/realMap/area15Facts.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';
import { reach } from './lib/reach.mjs';

const areas = ['downtown', 'south', 'strat', 'strip'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []));
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const at = pavement();
const street = (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);

test('A1 it stands on the map’s outline and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(G.AREA15_ID));
  const real = areas.find((a) => a.id === G.AREA15_ID).polys[0].o;
  for (const [x, z] of G.HOUSE) assert.ok(real.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${x}, ${z}`);
  // seven times as wide as it is high, as the photographs have it
  const wide = Math.hypot(FRONT[1][0] - FRONT[0][0], FRONT[1][1] - FRONT[0][1]);
  assert.ok(wide / G.TALL > 6.4 && wide / G.TALL < 7.6, `${(wide / G.TALL).toFixed(2)}`);
});

test('A2 nothing that stands in its yard or its lots is in a street', () => {
  const Y = G.YARD;
  const corners = [Y.south, Y.north].flatMap((r) => [[r.s0, r.out0], [r.s1, r.out0], [r.s0, r.out1], [r.s1, r.out1]]);
  const posts = [...G.PALMS.map((p) => ['palm', p[0], p[1], 0.4]), ...G.LAMPS.map((p) => ['lamp', ...p, 0.2]), ...G.FOLK.map((p) => ['somebody', p[0], p[1], 0.3]), ...G.CATS.map((p) => ['cat', ...p, 1]), ...corners.map((p) => ['wall', ...p, 0.3]), ['ears', G.EARS.s, G.EARS.out, 3], ['sleeper', G.SLEEPER.s, G.SLEEPER.out, 4]];
  assert.deepEqual(posts.filter(([, s, o, r]) => street(...atFront(s, o), r)).map(([n, s, o]) => `${n} at ${s}, ${o}`), []);
  const lots = ADDED_LOTS.filter((a) => a.id.includes('area15'));
  assert.ok(lots.length);
  for (const l of lots) for (const [x, z] of l.polys[0].o) assert.ok(!street(x, z, 0.5), `${l.id} reaches a street at ${x}, ${z}`);
});

const built = await solidsOf(['heroAreaFifteen', 'insideArea15'], '?district=strip&map=real', ['shopCatalogs.ts', 'world/builder.ts']);
const cat = built.game.viewer.cat;
const hero = built.builders.get('hero-area15');
const room = built.builders.get('inside-area15');
const open = () => [...hero.colliders.flatMap((c) => splitSolid(c, AREA_FIFTEEN.rooms)?.out ?? [c]), ...room.colliders];
const [sx, sz] = atFront(0, 8);
const box = [-842, -776, -1958, -1862];
const tick = (secs) => { for (let i = 0; i < secs * 20; i++) for (const f of room.updaters) f(0.05, i * 0.05, 0); };
const spot = (label) => room.shopSpots.find((s) => s.label === label);

test('A3 the doors stand in the front, where the phone says, and are shut until the rooms are there', () => {
  assert.ok(INSIDES.includes(AREA_FIFTEEN));
  const mark = DOORS.find((d) => d.inside === 'inside-area15');
  assert.ok(Math.hypot(mark.x - DOOR.x, mark.z - DOOR.z) < 1.5);
  assert.ok(Math.abs((DOOR.x - FRONT[0][0]) * ALONG[1] - (DOOR.z - FRONT[0][1]) * ALONG[0]) < 0.01, 'on the front’s line');
  const behind = (r) => r.cells.filter(([x, z]) => (x - DOOR.x) * DOOR.out[0] + (z - DOOR.z) * DOOR.out[1] < -0.5);
  assert.equal(behind(reach(hero.colliders, sx, sz, box)).length, 0, 'he stands behind a shut door');
  const now = reach(open(), sx, sz, box);
  for (const [n, x, z] of [['the Spine', -808, -1886], ['Maybe Mart', TO_MART.x, -1926]]) assert.ok(now.from(x, z) < 0.4, `into ${n}`);
});

test('A4 every counter sells something, and he can get to everything that answers and to every seat', () => {
  const now = reach(open(), -808.3, -1882, box);
  assert.deepEqual([...new Set([...hero.shopSpots, ...room.shopSpots].map((s) => s.catalog).filter(Boolean))].sort(), ['a15-box', 'a15-maybe', 'a15-noodles', 'a15-tree']);
  for (const s of [...hero.shopSpots, ...room.shopSpots].filter((q) => q.catalog)) assert.ok(built.game.CATALOGS[s.catalog]?.items.length > 3, `${s.label} has a menu`);
  for (const s of room.shopSpots.filter((q) => q.label !== 'The moon')) assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  assert.ok(room.seats.length > 12);
  for (const s of room.seats.filter((q) => q.z > MART.z0)) assert.ok(now.from(s.x, s.z) < 1.3, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  // the window outside, from the yard; nobody stands in his place there
  const [wx, wz] = [hero.shopSpots[0].position.x, hero.shopSpots[0].position.z];
  assert.ok(reach(hero.colliders, ...atFront(1, 50), [-830, -790, -1880, -1780]).from(wx, wz) < 0.6, 'the window in the box');
  for (const [s, o] of G.FOLK) assert.ok(Math.hypot(atFront(s, o)[0] - wx, atFront(s, o)[1] - wz) > 1.2, `somebody stands at the window: ${s}, ${o}`);
});

test('A5 the fourth freezer is shut until he tries it, opens on what is behind it, and never shuts on him', () => {
  cat.set(FREEZER.x, 0, -1943);
  tick(3);
  const cold = (r) => r.from(-817, -1950);
  assert.ok(cold(reach(open(), -808.3, -1882, box)) > 3, 'he is in the freezer before he has opened it');
  assert.match(spot('Freezer 4').say(), /opens?|swings/);
  tick(3);
  const now = reach(open(), -808.3, -1882, box);
  assert.ok(cold(now) < 0.4, 'open, and still no way in');
  const moon = spot('The moon');
  assert.ok(now.from(moon.position.x, moon.position.z) < 0.5, 'the moon');
  for (const s of room.seats.filter((q) => q.z < MART.z0)) assert.ok(now.from(s.x, s.z) < 1.3, 'the seat by the trees');
  cat.set(-820.5, 0, -1953.5); // the far corner: however long he stays there, it stays open
  tick(90);
  assert.ok(cold(reach(open(), -808.3, -1882, box)) < 0.4, 'it shut on him');
  cat.set(-808, 0, -1884);
  tick(3);
  assert.ok(cold(reach(open(), -808.3, -1882, box)) > 3, 'when he is well away it is a freezer again');
});

test('A6 things that react say something new each time, short, and nothing here is written with a long dash', () => {
  for (const s of room.shopSpots.filter((q) => q.kind === 'talk')) {
    const said = [s.say(), s.say(), s.say()];
    assert.ok(new Set(said).size > 1, s.label);
    for (const t of said) assert.ok(t.length < 110 && !t.includes('—'), t);
  }
  const menus = JSON.stringify(['a15-box', 'a15-maybe', 'a15-noodles', 'a15-tree'].map((c) => built.game.CATALOGS[c]));
  assert.ok(!menus.includes('—'));
});

test('A7 there is no way out but the doors, and the rooms lie inside the house, under its roof', () => {
  const doorstep = Array.from({ length: 24 }, (_, i) => {
    const [x, z] = atFront(-2.6 + i * 0.226, 0.2);
    return { minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, minY: 0, topY: 3 };
  });
  const now = reach([...open(), ...doorstep], -808.3, -1882, box);
  const rooms = [SPINE, MART, COLD, PASSAGE];
  assert.deepEqual(now.cells.filter(([x, z]) => !rooms.some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7)).slice(0, 5), []);
  assert.ok(now.cells.length * 0.0625 > 1500, 'the floor he can walk on, square metres');
  for (const r of [SPINE, MART, COLD]) {
    for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]) assert.ok(inside(G.HOUSE, x, z), `${x}, ${z}`);
    assert.ok(r.h + 1 < G.TALL);
  }
});
