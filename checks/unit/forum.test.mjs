// Caesars Forum (src/districts/forumPlan.ts, heroForum.district.ts): on its mapped outline, its plaza clear of the roads and of the High Roller's brace, both desks and
// the coffee cart within reach on foot, and every bench one Lou can sit on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as F from '../../src/districts/forumPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const at = pavement(roadsIn(380, 800, -600, -230));
const street = (x, z, r) => at(x, z).length || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);
const inside = (ring, x, z) => ring.reduce((h, [ax, az], i) => {
  const [bx, bz] = ring[(i + ring.length - 1) % ring.length];
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !h : h;
}, false);
const off = ([x, z], [ax, az], [bx, bz]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const out = await solidsOf(['heroForum'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(F.FORUM.id);
const solids = out.get(F.FORUM.id);
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && c.topY > 0.3);

test('CF1 it stands on the map’s outline and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(F.FORUM_ID));
  const mapped = fs.readdirSync('data/osm/areas/strip').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/strip/${f}`, 'utf8')).areas ?? []).find((a) => a.id === F.FORUM_ID).polys[0].o;
  for (const p of mapped) assert.ok(F.RING.some((q, i) => off(p, q, F.RING[(i + 1) % F.RING.length]) < 0.6), `the map's corner ${p} is off the wall`);
});

test('CF2 the plaza and all that stands on it keep off the roads, off the walls and out from under the wheel', () => {
  const things = [
    ...F.PLAZA.map((p) => ['paving', ...p, 0]), ...F.LANTERNS.map((p) => ['lantern', ...p, 2]), ...F.PALMS.map((p) => ['bed', ...p, F.BED * 1.42]),
    ...F.BENCHES.map((p) => ['bench', ...p, 1.2]), ...F.LAMPS.map((p) => ['lamp', ...p, 0.2]), ['cart', ...F.CART, 1.6],
  ];
  assert.deepEqual(things.filter(([, x, z, r]) => street(x, z, r)).map(([n, x, z]) => `${n} at ${x}, ${z}`), []);
  const { x0, x1, z0, z1 } = F.BRACE;
  for (const [n, x, z, r] of things.slice(F.PLAZA.length)) {
    assert.ok(inside(F.PLAZA, x, z), `${n} at ${x}, ${z} is off the paving`);
    assert.ok(!F.RING.some((q, i) => off([x, z], q, F.RING[(i + 1) % F.RING.length]) < r), `${n} at ${x}, ${z} is in the wall`);
    assert.ok(x < x0 || x > x1 || z < z0 || z > z1, `${n} at ${x}, ${z} is under the High Roller's brace`);
  }
  for (const [x, z] of F.PALMS) assert.ok(solids.some((c) => c.topY > 6 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), `no palm at ${x}, ${z}`);
});

test('CF3 from the crossing he walks to both desks and to the cart, and each has a menu', () => {
  assert.deepEqual(b.shopSpots.map((s) => s.catalog).sort(), ['forum-cart', 'forum-desk', 'forum-desk']);
  for (const id of ['forum-cart', 'forum-desk']) assert.ok(out.game.CATALOGS[id].items.length > 3, id);
  // where he can stand, half a metre at a time, from the corner of Winnick Avenue
  const key = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
  const seen = new Set();
  const line = [[440, -288]];
  while (line.length) {
    const [x, z] = line.pop();
    if (seen.has(key(x, z)) || !inside(F.PLAZA, x, z) || hit(x, z, 0.22)) continue;
    seen.add(key(x, z));
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) line.push([x + dx, z + dz]);
  }
  for (const s of b.shopSpots) {
    const { x, z } = s.position;
    assert.ok([...seen].some((k) => { const [u, v] = k.split(',').map((n) => n / 2); return Math.hypot(u - x, v - z) < 0.6; }), `${s.label} at ${x.toFixed(1)}, ${z.toFixed(1)} is out of reach`);
  }
  assert.equal(b.seats.length, F.BENCHES.length * 2);
  for (const s of b.seats) assert.ok(!hit(s.x, s.z + 0.75, 0.2), `no room to get up from ${s.x}, ${s.z}`);
});
