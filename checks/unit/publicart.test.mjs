// The city's own landmarks (districts/artsDistrict, districts/cityArt) and Chinatown Plaza (metro/places/chinatown): as high as the real ones, clear of every lane, their
// shops within reach, the drive through the gate open for a van, and stairs a cat can climb.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BRUSH, FACTORY, GIRL_H, POSTCARD } from '../../src/districts/artsDistrictPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { DRIVE, GATE, H, STAIRS, STATUE } from '../../src/metro/places/chinatownPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { valleyPlace } from './lib/valley-place.mjs';

const art = await solidsOf(['artsDistrict', 'cityArt'], '?map=real', ['districts/laneClear.ts', 'shopCatalogs.ts']);
const { game } = art;
const lanes = await game.lanes();
const plaza = await valleyPlace({ place: 'chinatown', room: ['heroGateway', 'gateway-arches'], x: -2108, z: -1200 });
const heroes = ['arts-showgirls', 'arts-district', 'art-boats', 'art-eraser'].map((id) => [id, art.builders.get(id)]);
const inside = (c, x, z, r = 0.28) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r;
/** What is in the way of a body from y0 to y1. */
const stops = (list, x, z, y0, y1, r) => list.filter((c) => inside(c, x, z, r) && c.topY > y0 && (c.minY ?? 0) < y1);

const highest = (b) => {
  let top = 0;
  b.root.updateMatrixWorld(true);
  b.root.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    top = Math.max(top, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y);
  });
  return top;
};

test('they are as high as the real ones', () => {
  assert.ok(Math.abs(GIRL_H / 0.3048 - 50) < 0.1);
  assert.ok(Math.abs(BRUSH.long / 0.3048 - 45) < 0.1);
  const [girls, , boats, eraser] = heroes.map(([, b]) => highest(b));
  assert.ok(girls > 17 && girls < 18.5, `the showgirls on their feet: ${girls}`);
  assert.ok(boats > 19 && boats < 25, `the boats: ${boats}`);
  assert.ok(Math.abs(eraser - 5.9) < 0.6, `the eraser: ${eraser}`);
});

test('nothing of them stands in a lane', () => {
  for (const [id, b] of heroes) {
    assert.ok(b.colliders.length > 0, id);
    for (const c of b.colliders) {
      if ((c.minY ?? 0) > 4.5) continue;
      for (const _ of lanes.ready(c.minX - 2, c.maxX + 2, c.minZ - 2, c.maxZ + 2)) void _;
      const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
      assert.equal(lanes.blocks(x, z, Math.min(c.maxX - c.minX, c.maxZ - c.minZ) / 2), false, `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('the two houses they paint are taken from the plain city', () => {
  const have = new Map();
  for (const f of fs.readdirSync('data/osm/areas/downtown')) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/downtown/${f}`, 'utf8')).areas ?? []) have.set(a.id, a);
  for (const { id, ring } of [FACTORY, POSTCARD]) {
    assert.ok(HERO_IDS.has(id), id);
    assert.equal(have.get(id)?.k, 'building', id);
    for (const [x, z] of ring) assert.ok(have.get(id).polys[0].o.some(([a, b]) => Math.hypot(a - x, b - z) < 0.2), `${id}: ${x}, ${z}`);
  }
});

test('every shop has its menu, and Lou can stand where it opens', () => {
  const spots = [...heroes.flatMap(([, b]) => b.shopSpots.map((s) => [b, s])), ...plaza.hero.shopSpots.map((s) => [plaza.hero, s])];
  assert.deepEqual(spots.map(([, s]) => s.catalog).sort(), ['arts-factory', 'ct-gifts', 'ct-market', 'ct-noodle', 'ct-tea']);
  for (const [b, s] of spots) {
    assert.ok((b === plaza.hero ? plaza.built.game : game).CATALOGS[s.catalog], s.catalog);
    const { x, y, z } = s.position;
    assert.deepEqual(stops(b.colliders, x, z, y + 0.1, y + 0.9), [], s.catalog);
    // (upstairs there is a floor to stand on)
    if (y) assert.ok(b.colliders.some((c) => inside(c, x, z, 0) && Math.abs(c.topY - y) < 0.05), s.catalog);
  }
});

test('a van gets through the gate and up to the statue', () => {
  for (let z = GATE.z - 6; z < STATUE.z - STATUE.r - 3; z += 0.5) for (const u of [-2.4, 0, 2.4]) {
    assert.deepEqual(stops(plaza.hero.colliders, DRIVE.x + u, z, 0.2, 3.6, 0.3), [], `${DRIVE.x + u}, ${z}`);
  }
});

test('Lou can walk up both stairs to the walk', () => {
  const list = plaza.hero.colliders;
  for (const s of STAIRS) {
    const way = Math.sign(s.x1 - s.x0);
    const z = -1172.9 - (s.x0 > -2100 ? 1.75 : 0);
    let y = 0;
    for (let x = s.x0 - way * 1.5; way > 0 ? x < s.x1 + 0.9 : x > s.x1 - 0.9; x += way * 0.1) {
      const floor = Math.max(0, ...list.filter((c) => inside(c, x, z, 0) && c.topY <= y + 0.56).map((c) => c.topY));
      assert.deepEqual(stops(list, x, z, floor + 0.57, floor + 0.9, 0.2), [], `blocked at ${x.toFixed(1)}`);
      y = floor;
    }
    assert.ok(Math.abs(y - H.walk) < 0.02, `he stands on the walk (${y})`);
  }
});
