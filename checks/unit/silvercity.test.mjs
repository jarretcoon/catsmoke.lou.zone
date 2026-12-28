// Silver City Plaza (heroSilverCity.district.ts): Ross, 7-Eleven and its neighbours, Denny's, Walgreens, the tall sign.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { SILVER } from '../../src/districts/silverCityPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const out = await solidsOf(['heroSilverCity'], '?map=real', ['districts/laneClear.ts', 'shopCatalogs.ts']);
const lanes = await out.game.lanes();
const [solids, b] = [out.get(SILVER.id), out.builders.get(SILVER.id)];
const areas = new Map(fs.readdirSync('data/osm/areas/strip').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/strip/${f}`, 'utf8')).areas ?? []).map((a) => [a.id, a]));
const houses = [SILVER.ross, SILVER.shops, SILVER.dennys, SILVER.walgreens];

test('SC1 the four houses stand on their mapped outlines and only this district draws them; every front is one wall', () => {
  for (const { way, ring, west, south } of houses) {
    assert.ok(HERO_IDS.has(way), way);
    const map = areas.get(way).polys[0].o;
    for (const [x, z] of ring) assert.ok(map.some(([p, q]) => Math.hypot(p - x, q - z) < 0.2), `${way}: ${x}, ${z}`);
    for (const f of [west, south]) if (f) {
      const [i, j] = f.map((p) => ring.findIndex((q) => q[0] === p[0] && q[1] === p[1]));
      assert.ok(i >= 0 && j >= 0 && (Math.abs(i - j) === 1 || Math.abs(i - j) === ring.length - 1), way);
    }
  }
});
test('SC2 the six counters have menus, and Lou walks from the Boulevard to each', () => {
  assert.deepEqual(b.shopSpots.map((s) => s.label).sort(), ['#Hashtag Vegas', '7-Eleven', 'Denny’s', 'Las Vegas Discount Tours', 'Ross Dress for Less', 'Walgreens']);
  const way = reach(solids, 772, -2006, [752, 890, -2070, -1955]);
  for (const s of b.shopSpots) {
    const { x, z } = s.position;
    assert.ok(out.game.CATALOGS[s.catalog]?.items.length >= 2, `${s.label}: ${s.catalog}`);
    assert.ok(way.from(x, z), `no way to ${s.label} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(!lanes.blocks(x, z, 0.2), `${s.label} is in a lane`);
  }
});
test('SC3 nothing of it stands in a lane, the tall sign included', () => {
  for (const c of solids) if (c.minY < 3) for (const [x, z] of [[c.minX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ], [c.maxX, c.minZ]]) assert.ok(!lanes.blocks(x, z, 0.1), `at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  for (const u of [-3.2, 0, 3.2]) assert.ok(!lanes.blocks(SILVER.pole.x + u * Math.cos(SILVER.pole.yaw), SILVER.pole.z - u * Math.sin(SILVER.pole.yaw), 0.2), 'the sign hangs over a lane');
});
