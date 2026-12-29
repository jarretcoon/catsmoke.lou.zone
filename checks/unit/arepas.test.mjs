// Viva Las Arepas and its row of shops on Oakey's corner (heroArepas.district.ts), and Luv-It Frozen Custard down the block (heroLuvIt.district.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { AREPAS } from '../../src/districts/arepasPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { LUVIT } from '../../src/districts/luvitPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const out = await solidsOf(['heroArepas', 'heroLuvIt'], '?map=real', ['districts/laneClear.ts', 'shopCatalogs.ts']);
const lanes = await out.game.lanes();
const [solids, b] = [out.get(AREPAS.id), out.builders.get(AREPAS.id)];
const areas = fs.readdirSync('data/osm/areas').flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []));
const area = areas.find((a) => a.id === AREPAS.way);

test('AR1 it stands on its mapped outline, every front is one of its walls, and only this district draws it', () => {
  assert.ok(HERO_IDS.has(AREPAS.way));
  const { ring } = AREPAS;
  for (const [x, z] of ring) assert.ok(area.polys[0].o.some(([p, q]) => Math.hypot(p - x, q - z) < 0.2), `${x}, ${z}`);
  for (const name of ['patio', 'shops', 'oakey', 'wing', 'wingEast']) {
    const [i, j] = AREPAS[name].map((p) => ring.findIndex((q) => q[0] === p[0] && q[1] === p[1]));
    assert.ok(i >= 0 && j >= 0 && (Math.abs(i - j) === 1 || Math.abs(i - j) === ring.length - 1), name);
  }
});
test('AR2 its five counters have menus, and Lou walks from the sidewalk to each, the patio too', () => {
  assert.deepEqual(b.shopSpots.map((s) => s.label).sort(), ['Art of Flavors', 'Oakey Liquor', 'Oakey Smoke & Vape', 'Second Hand Rose', 'Viva Las Arepas']);
  const low = solids.filter((c) => c.minY < 1 && c.topY > 0.3);
  const way = reach(low, 1819, -4062, [1794, 1830, -4120, -4036]);
  for (const s of b.shopSpots) {
    assert.ok(out.game.CATALOGS[s.catalog]?.items.length >= 2, `${s.label}: ${s.catalog}`);
    const { x, z } = s.position;
    assert.ok(way.from(x, z), `no way to ${s.label} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(!lanes.blocks(x, z, 0.2), `${s.label} is in a lane`);
  }
  assert.ok(way.from(1808.9, -4045.5) || way.from(1808.3, -4048), 'no way onto the patio');
});
test('AR3 nothing of it stands in a lane', () => {
  for (const c of solids) if (c.minY < 3) for (const [x, z] of [[c.minX, c.minZ], [c.maxX, c.maxZ], [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2]]) assert.ok(!lanes.blocks(x, z, 0.1), `at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});
test('AR4 the custard stand is on its outline, open on two sides under its porch, and Lou walks up to its window', () => {
  assert.ok(HERO_IDS.has(LUVIT.way));
  const map = areas.find((a) => a.id === LUVIT.way).polys[0].o;
  for (const [x, z] of LUVIT.ring) assert.ok(map.some(([p, q]) => Math.hypot(p - x, q - z) < 0.2), `${x}, ${z}`);
  const boxes = out.get(LUVIT.id);
  const shops = out.builders.get(LUVIT.id).shopSpots;
  assert.deepEqual(shops.map((s) => s.label), ['Luv-It Frozen Custard']);
  assert.ok(out.game.CATALOGS[shops[0].catalog]?.items.length >= 2);
  const way = reach(boxes, 1911, -4060, [1894, 1916, -4072, -4046]);
  assert.ok(way.from(shops[0].position.x, shops[0].position.z), 'no way to the window');
  assert.ok(way.from(1903, -4053.4), 'no way under the arches on Oakey');
  assert.ok(!lanes.blocks(shops[0].position.x, shops[0].position.z, 0.2));
  for (const c of boxes) if (c.minY < 3) assert.ok(!lanes.blocks((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, 0.1), `in a lane at ${c.minX.toFixed(1)}, ${c.minZ.toFixed(1)}`);
});
