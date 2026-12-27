// The desert beside the freeways (data/street/freeway-land.json): up to date with the map, off the Strip, and its shrubs off every road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freewayLand, LAND, TILE } from '../../scripts/freeway-land.mjs';

const tiles = JSON.parse(readFileSync(LAND, 'utf8'));
const area = (r) => { let s = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s += r[i] * r[j + 1] - r[j] * r[i + 1]; } return Math.abs(s) / 2; };

test('the file is what the script makes of the map (node scripts/freeway-land.mjs)', () => assert.deepEqual(tiles, JSON.parse(JSON.stringify(freewayLand()))));

test('every piece lies in its own tile and has some size; together about half a square mile', () => {
  let all = 0;
  for (const t of tiles) for (const [o, ...holes] of t.polys) {
    for (let i = 0; i < o.length; i += 2) assert.ok(o[i] >= t.x - 0.1 && o[i] <= t.x + TILE + 0.1 && o[i + 1] >= t.z - 0.1 && o[i + 1] <= t.z + TILE + 0.1, `${t.x},${t.z}`);
    const size = area(o) - holes.reduce((s, h) => s + area(h), 0);
    assert.ok(size > 20, `${t.x},${t.z}: ${size}`);
    all += size;
  }
  assert.ok(all > 1e6 && all < 2e6, `${all}`);
});

test('none of it is on the Boulevard: the freeway keeps to its side of the resorts', () => {
  for (const t of tiles) if (t.z > -1500 && t.z < 4400) for (const [o] of t.polys) for (let i = 0; i < o.length; i += 2) assert.ok(o[i] < -200 || o[i] > 1900, `${o[i]},${o[i + 1]}`);
});
