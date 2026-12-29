// The questions every small casino off the Strip has to answer (oyo, mardigras, stagedoor, goldspike, dottys, cabana .test.mjs): it stands on the map's
// outlines and nobody draws them twice; nothing of it is in a street; its doors are shut until the rooms are there and open then; every counter has a menu,
// every game, counter and chair is in reach; there is no way out but the doors, and the rooms lie in the house and under its roof.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HERO_IDS } from '../../../src/districts/heroIds.ts';
import { splitSolid } from '../../../src/gameplay/carve.ts';
import { INSIDES } from '../../../src/gameplay/insides.ts';
import { DOORS } from '../../../src/realMap/doors.ts';
import { solidsOf } from './districts-headless.mjs';
import { eastRoadsIn, pavement, roadsIn } from './paved.mjs';
import { reach } from './reach.mjs';
import { valleyPlace } from './valley-place.mjs';

const areas = ['south', 'strip', 'strat', 'downtown'].flatMap((a) => fs.readdirSync(`data/osm/areas/${a}`).filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${a}/${f}`, 'utf8')).areas ?? []));
const onStrip = (id) => areas.find((a) => a.id === id)?.polys[0].o;
export const within = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const at = (d, s, out) => [d.x + d.out[1] * s + d.out[0] * out, d.z - d.out[0] * s + d.out[1] * out];

/**
 * `o`: name; hero and room: [file, district id]; row; outlines: [[ring, map id]]; claims: other map ids; box: [x0, x1, z0, z1] round all of it; posts:
 * [[what, x, z, radius]]; doors: [{ d, start (metres before it), into: [[name, x, z]] }]; rooms: [{ x0, x1, z0, z1, h, name }]; inHouse: [[ring, height]] for
 * those rooms; ways: boxes [x0, x1, z0, z1] between rooms; catalogs; games; seats; floor (square metres); alley: how far the map itself lets an alley run
 * under the outline (metres). A casino of the valley has `valley` { place, x, z } instead of hero (valley-place.mjs).
 */
export async function smallCasino(test, o) {
  const [x0, x1, z0, z1] = o.box;
  const there = o.valley ? await valleyPlace({ ...o.valley, room: o.room }) : null;
  const paved = there?.paved ?? pavement([...roadsIn(x0, x1, z0, z1), ...eastRoadsIn(x0, x1, z0, z1)]);
  const mapped = there?.mapped ?? onStrip;
  const claimed = there?.claims ?? HERO_IDS;
  const street = (x, z, r) => paved(x, z).length > 0 || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => paved(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length > 0);
  const built = there?.built ?? (await solidsOf([o.hero[0], o.room[0]], '?district=strip&map=real', ['shopCatalogs.ts']));
  const hero = there?.hero ?? built.builders.get(o.hero[1]);
  const room = built.builders.get(o.room[1]);
  const open = [...hero.colliders.flatMap((c) => splitSolid(c, o.row.rooms)?.out ?? [c]), ...room.colliders];
  const step = ({ d }) => Array.from({ length: Math.ceil((d.half * 2 + 1) / 0.2) + 1 }, (_, i) => {
    const [x, z] = at(d, -d.half - 0.5 + i * 0.2, 0.1);
    return { minX: x - 0.12, maxX: x + 0.12, minZ: z - 0.12, maxZ: z + 0.12, minY: 0, topY: 3 };
  });
  const doorstep = o.doors.flatMap(step);
  const [first] = o.doors;
  const [ix, iz] = first.inside ?? at(first.d, 0, -2.6);

  test('1 it stands on the map’s outlines, and nobody draws them twice', () => {
    for (const id of [...o.outlines.map((l) => l[1]), ...(o.claims ?? [])]) assert.ok(claimed.has(id), id);
    for (const [ring, id] of o.outlines) {
      const real = mapped(id);
      assert.ok(real, id);
      for (const [x, z] of ring) assert.ok(real.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${id}: ${x}, ${z}`);
    }
  });

  test('2 nothing that stands on the ground is in a street', () => {
    let some = 0;
    for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) if (paved(x, z).length) some++;
    assert.ok(some > 40, `the streets are known here (${some})`);
    assert.deepEqual((o.posts ?? []).filter(([, x, z, r]) => street(x, z, r)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
    const bad = [];
    const alley = o.alley ?? 0;
    for (const s of hero.colliders) {
      if (s.minY > 2.5 || s.topY < 0.2) continue;
      const c = { minX: s.minX + alley, maxX: s.maxX - alley, minZ: s.minZ + alley, maxZ: s.maxZ - alley };
      if (c.maxX <= c.minX || c.maxZ <= c.minZ) continue;
      const [nx, nz] = [Math.max(1, Math.ceil((c.maxX - c.minX) / 0.7)), Math.max(1, Math.ceil((c.maxZ - c.minZ) / 0.7))];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
        const [x, z] = [c.minX + ((c.maxX - c.minX) * i) / nx, c.minZ + ((c.maxZ - c.minZ) * j) / nz];
        if (paved(x, z).length) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
    assert.deepEqual(bad.slice(0, 5), []);
  });

  test('3 the doors are where the phone says, shut until the rooms are there, and open then', () => {
    assert.ok(INSIDES.includes(o.row));
    const mark = DOORS.find((d) => d.inside === o.room[1]);
    assert.ok(o.doors.some(({ d }) => Math.hypot(mark.x - d.x, mark.z - d.z) < 1.5), 'the phone’s mark');
    for (const door of o.doors) {
      const { d, start = 1.4, into } = door;
      const [sx, sz] = at(d, 0, start);
      assert.ok(!paved(sx, sz).length, `he would wait for the door in the street, at ${sx.toFixed(1)}, ${sz.toFixed(1)}`);
      const shut = reach(hero.colliders, sx, sz, o.box);
      // (the other doors shut: he comes in by this one)
      const now = reach([...open, ...o.doors.filter((q) => q !== door).flatMap(step)], sx, sz, o.box);
      for (const [n, x, z] of into) {
        assert.ok(shut.from(x, z) > 1, `${n} is open before it is there`);
        assert.ok(now.from(x, z) < 0.5, `into ${n}`);
      }
    }
  });

  test('4 every counter sells something, and he can get to every counter, game and chair', () => {
    const near = o.doors.map(({ d, start = 1.4 }) => reach([...open], ...at(d, 0, start), o.box));
    const now = { from: (x, z) => Math.min(...near.map((n) => n.from(x, z))) };
    const own = new Set(room.shopSpots.map((s) => s.catalog));
    for (const c of o.catalogs) assert.ok(own.has(c), `the counter of ${c}`);
    for (const s of room.shopSpots) {
      // (somebody to talk to has something to say instead)
      if (s.kind === 'talk') { assert.ok(s.say().length > 10, s.label); assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`); continue; }
      // (a lane is a game of its own, src/bowling.ts: it has no menu)
      assert.ok(s.kind === 'bowling' || built.game.CATALOGS[s.catalog]?.items.length > 1, `${s.label} has a menu`);
      assert.ok(now.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
    }
    const games = new Set(room.gamblingSpots.map((s) => s.gameType));
    for (const g of o.games) assert.ok(games.has(g), g);
    assert.equal(o.games.length > 0, games.size > 0);
    // (a table's spot is its middle)
    for (const s of room.gamblingSpots) assert.ok(now.from(s.position.x, s.position.z) < 1.8, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
    assert.ok(room.seats.length >= o.seats, `${room.seats.length} seats`);
    for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.3, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  });

  test('5 there is no way out but the doors, and the rooms lie in the house, under its roof', () => {
    const now = reach([...open, ...doorstep], ix, iz, o.box);
    const ways = [...(o.ways ?? []), ...o.doors.map(({ d }) => {
      // (all four corners: a door may lean out of north and south)
      const pts = [-d.half - 0.3, d.half + 0.3].flatMap((u) => [at(d, u, 0.2), at(d, u, -3)]);
      const [xs, zs] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
      return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    })];
    const out = now.cells.filter(([x, z]) => !o.rooms.some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7) && !ways.some((w) => x > w[0] && x < w[1] && z > w[2] && z < w[3]));
    assert.deepEqual(out.slice(0, 5), []);
    assert.ok(now.cells.length * 0.0625 > o.floor, `${Math.round(now.cells.length * 0.0625)} square metres of floor he can walk on`);
    for (const r of o.rooms) for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]) assert.ok(o.inHouse.some(([ring, h]) => within(ring, x, z) && r.h + 0.4 < h), `${r.name}: ${x}, ${z}`);
  });
  return { hero, room, open, built, paved, street, there };
}
