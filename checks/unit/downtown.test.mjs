// Downtown's plan (src/districts/downtownPlan.ts): its tiles leave no ground unbuilt and none built twice, and its towers name what the map has.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BUILDING_TILES, DOWNTOWN_BOX, HAND_PARTS, HEIGHTS, LOOKS, ROAD_TILES, ROADS_Z, downtownOwns } from '../../src/districts/downtownPlan.ts';
import { stripTiles } from '../../src/districts/stripTiles.ts';

const holds = (t, x, z) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1;

test('everything downtown owns is in exactly one of its building tiles', () => {
  for (let x = DOWNTOWN_BOX.x0 + 5; x < DOWNTOWN_BOX.x1; x += 50) {
    for (let z = DOWNTOWN_BOX.z0 + 5; z < DOWNTOWN_BOX.z1; z += 50) {
      for (const strip of [false, true]) {
        if (!downtownOwns(x, z, strip)) continue;
        assert.equal(BUILDING_TILES.filter((t) => holds(t, x, z)).length, 1, `${x}, ${z}`);
      }
    }
  }
});

test('downtown road tiles overlap neither each other nor the strip road tiles, and reach the north edge', () => {
  const all = [...stripTiles(2300), ...ROAD_TILES];
  for (const a of ROAD_TILES) {
    for (const b of all) {
      if (a !== b) assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `${a.id} over ${b.id}`);
    }
  }
  assert.equal(Math.min(...ROAD_TILES.map((t) => t.z0)), DOWNTOWN_BOX.z0);
  assert.ok(ROAD_TILES.some((t) => holds(t, 2277, -4886)), 'the Boulevard at Charleston');
  assert.ok(ROAD_TILES.every((t) => t.z1 <= DOWNTOWN_BOX.z1 && (t.z1 <= ROADS_Z || t.x0 >= 2200)));
});

test('every height and look is for something the map has', () => {
  const dir = new URL('../../data/osm/areas/downtown/', import.meta.url);
  const ids = new Set(readdirSync(dir).filter((f) => /^e[+-]/.test(f)).flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).areas.map((a) => a.id)));
  for (const id of [...Object.keys(HEIGHTS), ...Object.keys(LOOKS)]) assert.ok(ids.has(id), id);
  for (const p of HAND_PARTS) assert.ok(!ids.has(p.id) && Number(p.tags.height) > 30);
});
