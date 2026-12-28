// 5 Star Helicopter Tours (src/districts/fiveStarPlan.ts, heroFiveStar.district.ts): on its mapped outline, clear of the pads and the road, its desk within reach and
// nobody walking through a wall.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as S from '../../src/districts/fiveStarPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const out = await solidsOf(['heroFiveStar'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(S.FIVE_STAR.id);
const solids = out.get(S.FIVE_STAR.id);
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && c.topY > 0.3);

test('FS1 it stands on the map’s outline, its front along the pads, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(S.FIVE_STAR_ID));
  const mapped = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []).find((a) => a.id === S.FIVE_STAR_ID).polys[0].o;
  for (const [x, z] of mapped) assert.ok(S.RING.some(([u, v]) => Math.hypot(u - x, v - z) < 0.3), `the map's corner ${x}, ${z}`);
  const { x, z, yaw } = S.FRONT;
  const right = [x + Math.cos(yaw) * S.WIDE, z - Math.sin(yaw) * S.WIDE];
  assert.ok(Math.hypot(right[0] - S.RING[1][0], right[1] - S.RING[1][1]) < 0.1, `the front ends at ${right}`);
  const back = [x - Math.sin(yaw) * S.DEEP, z - Math.cos(yaw) * S.DEEP];
  assert.ok(Math.hypot(back[0] - S.RING[3][0], back[1] - S.RING[3][1]) < 0.4, `the back is at ${back}`);
});

test('FS2 its walls keep off the road and off the helicopters, and the bays of the front follow one another', () => {
  const road = pavement(roadsIn(480, 620, 2920, 3040));
  const pads = JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8')).helipads;
  for (const c of solids) {
    assert.deepEqual(road((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2), []);
    for (const [x, z] of pads) assert.ok(Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ)) > 7, `a wall by the pad at ${x}, ${z}`);
  }
  const bays = [S.DOORS, S.PIERS[0], S.BAY, S.PIERS[1], S.WAY_IN, S.PIERS[2], S.LOBBY, S.PIERS[3]];
  for (const [i, [from]] of bays.entries()) if (i) assert.ok(Math.abs(from - bays[i - 1][1]) < 0.001, `a gap at ${from}`);
});

test('FS3 the desk is within reach and has a menu, and people walk round the walls', () => {
  assert.equal(b.shopSpots.length, 1);
  const [s] = b.shopSpots;
  assert.ok(out.game.CATALOGS[s.catalog].items.length > 2 && !hit(s.position.x, s.position.z, 0.25));
  for (const t of b.crowd.tourists) for (const [i, [x, z]] of t.pts.entries()) {
    const [u, v] = t.pts[Math.max(0, i - 1)];
    for (let q = 0; q <= 1; q += 0.1) assert.ok(!hit(u + (x - u) * q, v + (z - v) * q, 0.2), `somebody in a wall by ${x}, ${z}`);
  }
});
