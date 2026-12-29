// The Las Vegas South Premium Outlets (src/districts/southOutletsPlan.ts, heroSouthOutlets.district.ts): on its mapped outline, every shop with a menu behind a
// door Lou can walk up to, nothing of it in the drives, and shoppers who do not walk through walls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as S from '../../src/districts/southOutletsPlan.ts';
import { southRoads } from '../../src/districts/southPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const read = (kind, key) => fs.readdirSync(`data/osm/${kind}/south`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/${kind}/south/${f}`, 'utf8'))[key] ?? []);
const off = (x, z, ring) => Math.min(...ring.map(([ax, az], i) => {
  const [bx, bz] = ring[(i + 1) % ring.length];
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
}));
const at = pavement(roadsIn(40, 390, 6500, 7100));
const street = (x, z, r) => at(x, z).length || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);
const out = await solidsOf(['heroSouthOutlets'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(S.OUTLETS.id);
const solids = out.get(S.OUTLETS.id);
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && (c.topY ?? Infinity) > 0.5);

test('SO1 the mall and its three houses stand on the map’s outlines, and nobody draws them twice', () => {
  const areas = new Map(read('areas', 'areas').map((a) => [a.id, a]));
  for (const id of S.IDS) {
    assert.ok(HERO_IDS.has(id), id);
    const mapped = areas.get(id).polys[0].o;
    for (const [x, z] of mapped) assert.ok(off(x, z, S.RINGS[id]) < 0.4, `${id}: the map's ${x}, ${z}`);
    for (const [x, z] of S.RINGS[id]) assert.ok(off(x, z, mapped) < 0.4, `${id}: ours ${x}, ${z}`);
  }
  // every front lies along one of them
  for (const f of S.FRONTS) for (const p of [f.a, f.b, [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2]]) assert.ok(S.IDS.some((id) => off(...p, S.RINGS[id]) < 0.4), `a front at ${p}`);
  // the promenade is for walking: the map's service lanes in it are nobody's road
  const ways = southRoads([{ ways: read('chunks', 'ways'), nodes: [] }]).flatMap((c) => c.ways);
  assert.ok(ways.length > 100 && !ways.some((w) => S.PROMENADE_WAYS.has(w.id)));
});

test('SO2 every shop has its own menu, and Lou walks from the car park to every door', () => {
  const shops = S.FRONTS.flatMap((f) => f.parts).filter((p) => p !== 0);
  assert.equal(b.shopSpots.length, shops.length);
  const menus = b.shopSpots.map((s) => s.catalog);
  assert.equal(new Set(menus).size, menus.length, 'no menu twice');
  const ids = new Set();
  for (const m of menus) {
    const c = out.game.CATALOGS[m];
    assert.ok(c?.items.length, `${m} has a menu`);
    for (const i of c.items) assert.ok(!ids.has(i.id) && ids.add(i.id), `${i.id} twice`);
  }
  // half-metre steps from the drive before the tent
  const STEP = 0.5;
  const key = (i, j) => i * 100000 + j;
  const seen = new Set([key(0, 0)]);
  const next = [[0, 0]];
  const [ox, oz] = [251, 6656];
  while (next.length) {
    const [i, j] = next.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, z] = [ox + (i + di) * STEP, oz + (j + dj) * STEP];
      if (x < 248 || x > 308 || z < 6505 || z > 7100 || seen.has(key(i + di, j + dj)) || hit(x, z, 0.22)) continue;
      seen.add(key(i + di, j + dj));
      next.push([i + di, j + dj]);
    }
  }
  for (const s of b.shopSpots) {
    const [i, j] = [Math.round((s.position.x - ox) / STEP), Math.round((s.position.z - oz) / STEP)];
    assert.ok([0, 1, -1].some((a) => [0, 1, -1].some((c) => seen.has(key(i + a, j + c)))), `nobody gets to ${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  }
});

test('SO3 palms, lamps, beds, benches, the tent, the paving and the sign keep off the drives', () => {
  const { x, z, hx, hz } = S.TENT;
  const things = [
    ...S.PALMS.map((p) => ['palm', ...p, 0.45]), ...S.LAMPS.map((p) => ['lamp', ...p, 0.3]), ...S.BENCHES.map((p) => ['bench', ...p, 1]),
    ...S.BEDS.flatMap(([bx, bz, w, d]) => [-1, 0, 1].flatMap((s) => [-1, 0, 1].map((t) => ['bed', bx + s * w, bz + t * d, 0.2]))),
    ...[-1, 1].flatMap((s) => [-1, 0, 1].map((t) => ['tent post', x + s * hx * 1.06, z + t * hz * 1.03, 0.25])),
    ...[-3.3, 0, 3.3].flatMap((u) => [-0.75, 0.75].map((v) => ['sign', S.PYLON[0] + u, S.PYLON[1] + v, 0.15])),
    ...S.PAVED.flatMap(([x0, x1, z0, z1]) => Array.from({ length: Math.ceil((z1 - z0) / 4) + 1 }, (_, i) => Math.min(z1, z0 + i * 4)).flatMap((pz) => [x0, (x0 + x1) / 2, x1].map((px) => ['paving', px, pz, 0]))),
  ];
  assert.deepEqual(things.filter(([, px, pz, r]) => street(px, pz, r)).map(([n, px, pz]) => `${n} at ${px.toFixed(1)}, ${pz.toFixed(1)}`), []);
  // no palm in a doorway, on a lamp or in another palm
  for (const [i, p] of S.PALMS.entries()) {
    for (const s of b.shopSpots) assert.ok(Math.hypot(s.position.x - p[0], s.position.z - p[1]) > 1.4, `a palm before ${s.label}`);
    for (const q of [...S.PALMS.slice(i + 1), ...S.LAMPS]) assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) > 1.1, `a palm in something at ${p}`);
  }
});

test('SO4 the shoppers walk where there is nothing in the way', () => {
  assert.ok(b.crowd.tourists.length >= 12);
  for (const { pts } of S.SHOPPERS) for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.02) {
    const [x, z] = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    assert.ok(!hit(x, z, 0.25), `somebody walks into something at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(!at(x, z).length, `somebody walks in the drive at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
