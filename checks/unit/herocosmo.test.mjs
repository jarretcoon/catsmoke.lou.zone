// The Cosmopolitan's hand-built podium: on the map's outline, claimed from the generic builder, over the casino, and solid only where it stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COSMO_OSM_IDS, DECK, FIN_TOP, GROUND, MARQUEE, PODIUM, POOL, PYLON, RIBBON_NORTH, RIBBON_SOUTH, RIBBON_TOP, SHOP_H, SITE, SOLIDS, STRIP } from '../../src/districts/heroCosmoPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { COSMO } from '../../src/gameplay/insides.ts';

const areas = new Map(JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/south/e-01_n+01.json', import.meta.url))).areas.map((a) => [a.id, a]));
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, zi], [xj, zj]] = [ring[i], ring[j]];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const LENGTH = Math.hypot(STRIP[1][0] - STRIP[0][0], STRIP[1][1] - STRIP[0][1]);

test('the outlines it draws are mapped and claimed', () => {
  for (const id of COSMO_OSM_IDS) {
    assert.ok(areas.has(id), id);
    assert.ok(HERO_IDS.has(id), id);
  }
});

test('the podium keeps to the mapped outline and leaves the Jockey Club standing free', () => {
  const lot = areas.get('way/1212809711').polys[0].o;
  for (const [x, z] of PODIUM) assert.ok(lot.some(([a, c]) => Math.hypot(a - x, c - z) < 4) || inside(lot, x, z), `${x}, ${z}`);
  for (const id of ['way/27897904', 'way/699020450']) for (const [x, z] of areas.get(id).polys[0].o) assert.ok(!inside(PODIUM, x, z), `${id} at ${x}, ${z}`);
  for (const [x, z] of PODIUM) assert.ok(x >= SITE.x0 && x <= SITE.x1 && z >= SITE.z0 && z <= SITE.z1);
});

test('nothing solid stands more than a foot outside its walls', () => {
  for (const [x0, x1, z0, z1] of SOLIDS) {
    assert.ok(x0 < x1 && z0 < z1);
    for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) {
      const near = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([i, j]) => inside(PODIUM, x + i, z + j));
      assert.ok(near, `solid at ${x}, ${z}`);
    }
  }
});

test('the storeys stack up, and the ground floor is told once from end to end', () => {
  assert.ok(SHOP_H < FIN_TOP && FIN_TOP < RIBBON_TOP && RIBBON_TOP <= DECK && DECK < PYLON.y0);
  assert.ok(RIBBON_SOUTH + RIBBON_NORTH < LENGTH - 20, 'there is a terrace between the two screens');
  let last = 0;
  for (const p of GROUND) {
    assert.ok(p.at >= last && p.to > p.at && p.to < LENGTH);
    last = p.to;
  }
  for (const [x, z] of POOL) assert.ok(inside(PODIUM, x, z), 'the pool is on the deck');
  for (const [, y] of MARQUEE) assert.ok(y >= DECK && y < 50.5, 'the map gives the Marquee building 50 m');
});

test('the casino under it stays under the shops and its door is in the plain stretch of the front', () => {
  for (const r of COSMO.rooms) assert.ok(r.y1 < FIN_TOP, 'the rooms are under the ribbon');
  const door = STRIP[0][1] - 570;
  const plain = GROUND.find((p) => p.is === 'wall');
  assert.ok(door - 5 > plain.at && door + 5 < plain.to, `the door is ${door} m along`);
});
