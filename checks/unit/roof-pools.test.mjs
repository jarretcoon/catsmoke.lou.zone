// The pool gardens on the resorts' roofs (src/districts/roofPoolsPlan.ts): each pool is the map's own, each deck lies on its building's real roof, and
// nothing on it stands in the water, over the edge or in the way of somebody in the rooms underneath.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { ROOF_DECKS, inside, toEdge } from '../../src/districts/roofPoolsPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
for (const part of ['south', 'strip', 'strat', 'downtown']) {
  const dir = new URL(`../../data/osm/areas/${part}/`, import.meta.url);
  for (const f of readdirSync(dir)) if (f !== 'index.json') for (const a of JSON.parse(readFileSync(new URL(f, dir), 'utf8')).areas ?? []) areas.set(a.id, a);
}
const between = (ring) => ring.flatMap(([x, z], i) => [0, 0.25, 0.5, 0.75].map((t) => [x + (ring[(i + 1) % ring.length][0] - x) * t, z + (ring[(i + 1) % ring.length][1] - z) * t]));

test('every deck lies inside the outline of the building it is on', () => {
  assert.equal(new Set(ROOF_DECKS.map((d) => d.id)).size, ROOF_DECKS.length);
  for (const d of ROOF_DECKS) {
    const on = areas.get(d.on);
    assert.equal(on?.k, 'building', `${d.id}: ${d.on} is not a building of the map`);
    for (const [x, z] of between(d.outline)) assert.ok(on.polys.some((p) => inside(p.o, x, z)), `${d.id} hangs over the edge at ${x}, ${z}`);
  }
});

test("every pool is one of the map's, where the map has it, and on its deck", () => {
  const seen = new Set();
  for (const d of ROOF_DECKS) for (const w of d.water) {
    for (const [x, z] of between(w.ring)) assert.ok(inside(d.outline, x, z) && toEdge(d.outline, x, z) > 1, `${d.id}: water at the edge, ${x}, ${z}`);
    for (const id of w.ids) {
      assert.ok(!seen.has(id), `${id} twice`);
      seen.add(id);
      assert.equal(areas.get(id)?.cls, 'swimming_pool', id);
      for (const [x, z] of areas.get(id).polys[0].o) assert.ok(inside(w.ring, x, z) || toEdge(w.ring, x, z) < 0.05, `${id}: ${x}, ${z}`);
    }
  }
  for (const id of ['way/470413985', 'way/142896419', 'way/142896416', 'way/142896417', 'way/128266114', 'way/128266113', 'way/543638213', 'way/543638214', 'way/543638157', 'way/115774708', 'way/115774709', 'way/543638221', 'way/115772754', 'way/114717155']) assert.ok(seen.has(id), `${id} has no deck`);
});

test('what stands on a deck stands on its paving: not in the water, not in a wall, not over the edge', () => {
  for (const d of ROOF_DECKS) {
    const things = { beds: 0.9, parasols: 0.3, cabanas: 1.7, daybeds: 1.2, tubs: 1, palms: 1, trees: 0.3, cones: 0.5, arches: 0.5 };
    for (const [kind, r] of Object.entries(things)) for (const [x, z] of d[kind] ?? []) {
      const at = `${d.id}: ${kind} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
      assert.ok(inside(d.outline, x, z) && toEdge(d.outline, x, z) >= r, `${at} off the deck`);
      for (const w of d.water) assert.ok(!inside(w.ring, x, z) && toEdge(w.ring, x, z) >= r, `${at} in the water`);
      for (const h of d.houses ?? []) assert.ok(!inside(h.ring, x, z) && toEdge(h.ring, x, z) >= r * 0.9, `${at} in a house`);
      for (const h of d.rounds ?? []) assert.ok(Math.hypot(h.x - x, h.z - z) >= h.r + r, `${at} in a pavilion`);
    }
    for (const [x, z] of [...(d.courts?.at ?? []), ...(d.courts?.masts ?? [])]) assert.ok(inside(d.courts.ground, x, z) || toEdge(d.courts.ground, x, z) < 0.01, `${d.id}: a court at ${x}, ${z} off its ground`);
    for (const [x, z] of d.courts ? between(d.courts.ground) : []) {
      assert.ok(inside(d.outline, x, z) && toEdge(d.outline, x, z) > 1, `${d.id}: the courts reach the edge at ${x}, ${z}`);
      for (const h of d.houses ?? []) assert.ok(!inside(h.ring, x, z), `${d.id}: the courts run into a house at ${x}, ${z}`);
    }
    d.beds.forEach(([x, z], i) => { for (const [p, q] of d.beds.slice(i + 1)) assert.ok(Math.hypot(p - x, q - z) > 1, `${d.id}: two loungers in one place at ${x}, ${z}`); });
    for (const [x, z] of d.pads ?? []) assert.ok(d.water.some((w) => inside(w.ring, x, z) && toEdge(w.ring, x, z) > 1.5), `${d.id}: the bed at ${x}, ${z} is not in the water`);
  }
});

test('the decks lie on the roofs, cost what they may, and put nothing solid in the rooms below', async () => {
  const built = await solidsOf(['heroParis', 'heroWynn', 'heroVenetian', 'heroHarrahs', 'heroBellagio', 'downtown', 'roofPools'], '?map=real&district=downtown');
  for (const d of ROOF_DECKS) {
    assert.equal(built.get(d.id).length, 0, `${d.id} has solids`);
    const b = built.builders.get(d.id);
    let [corners, meshes, low] = [0, 0, Infinity];
    b.mount.updateWorldMatrix(true, true);
    b.mount.traverse((o) => {
      if (!o.geometry) return;
      meshes++;
      corners += o.geometry.attributes.position.count;
      o.geometry.computeBoundingBox();
      low = Math.min(low, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).min.y);
    });
    assert.ok(corners > 3000 && corners < 36000, // (Paris' 55 trees in full leaf)
      `${d.id}: ${corners} corners`);
    assert.ok(meshes <= 8, `${d.id}: ${meshes} meshes`);
    assert.ok(low > d.roof - 0.6, `${d.id} reaches down to ${low}`);
    // the building's own solid top under the deck, the deck's paving on it
    const under = [...built].flatMap(([id, list]) => (id === d.id ? [] : list));
    for (const [x, z] of [...d.beds, ...(d.trees ?? []), ...(d.cabanas ?? []), ...(d.tubs ?? [])]) {
      const top = Math.max(0, ...under.filter((k) => x >= k.minX && x <= k.maxX && z >= k.minZ && z <= k.maxZ).map((k) => k.topY));
      assert.ok(Math.abs(top - d.roof) <= 1, `${d.id}: the roof at ${x}, ${z} is ${top} high, not ${d.roof}`);
    }
  }
});
