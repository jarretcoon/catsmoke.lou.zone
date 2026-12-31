// The car parks drawn by hand (src/districts/addedLots.ts): real outlines, none where the map has one of its own by now, no tree through a roof.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ADDED_LAWNS, ADDED_LOTS, ADDED_TREES, withAddedLots } from '../../src/districts/addedLots.ts';
import { centroid, inRing, polyArea } from '../../src/world/buildingGen.ts';

const areas = ['south', 'strip', 'strat'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []));
const rings = (k) => areas.filter((a) => a.k === k).flatMap((a) => a.polys.map((p) => p.o));

test('every added lot is a car park of its own, on ground the map has none on', () => {
  const lots = rings('parking');
  assert.equal(new Set([...ADDED_LOTS, ...ADDED_LAWNS].map((a) => a.id)).size, ADDED_LOTS.length + ADDED_LAWNS.length);
  for (const a of ADDED_LOTS) {
    const size = polyArea(a.polys[0]);
    assert.ok(size > 400 && size < 17000, `${a.id}: ${Math.round(size)} m2`);
    assert.ok(!lots.some((r) => inRing(centroid(a.polys[0].o), r)), `${a.id}: the map has a car park there now`);
  }
});

test('no added tree stands in a building or in a car park', () => {
  const solid = [...rings('building'), ...ADDED_LOTS.map((a) => a.polys[0].o)];
  for (const [x, z] of ADDED_TREES) assert.ok(!solid.some((r) => inRing([x, z], r)), `tree at ${x}, ${z}`);
});

test('the map keeps everything it had', () => {
  const had = [{ areas: areas.slice(0, 5) }];
  const now = withAddedLots(had);
  assert.equal(now[0], had[0]);
  assert.equal(now.length, 2);
});

test('the lots of the shops on the south Strip are up to date, and none runs under a building or over a street', async () => {
  const { shopYards } = await import('../../scripts/shop-yards.mjs');
  const file = JSON.parse(fs.readFileSync('data/street/shop-yards.json', 'utf8'));
  assert.deepEqual(file, JSON.parse(JSON.stringify(shopYards())));
  const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
  const on = (x, z) => file.some(([o, ...h]) => inRing(x, z, o) && !h.some((q) => inRing(x, z, q)));
  // before the shop at the Shell, at the pumps, behind Terrible's; the middle of the Boulevard, the open desert
  for (const [x, z] of [[92, 2800], [-80, 4534]]) assert.ok(on(x, z), `${x}, ${z}`);
  for (const [x, z] of [[-9, 3000], [-9, 4500], [-200, 4660]]) assert.ok(!on(x, z), `${x}, ${z}`);
});
