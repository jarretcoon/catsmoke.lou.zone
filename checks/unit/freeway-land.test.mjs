// The desert beside the freeways (data/street/freeway-land.json): up to date with the map, off the Strip, and its shrubs off every road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freewayLand, homeLand, HOMES, LAND, OPEN, openLand, PLAINS, TILE } from '../../scripts/freeway-land.mjs';

const tiles = JSON.parse(readFileSync(LAND, 'utf8'));
const area = (r) => { let s = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s += r[i] * r[j + 1] - r[j] * r[i + 1]; } return Math.abs(s) / 2; };

test('the file is what the script makes of the map (node scripts/freeway-land.mjs)', () => assert.deepEqual(tiles, JSON.parse(JSON.stringify(freewayLand()))));

test('every piece lies in its own tile and has some size; together about four fifths of a square mile', () => {
  let all = 0;
  for (const t of tiles) for (const [o, ...holes] of t.polys) {
    for (let i = 0; i < o.length; i += 2) assert.ok(o[i] >= t.x - 0.1 && o[i] <= t.x + TILE + 0.1 && o[i + 1] >= t.z - 0.1 && o[i + 1] <= t.z + TILE + 0.1, `${t.x},${t.z}`);
    const size = area(o) - holes.reduce((s, h) => s + area(h), 0);
    assert.ok(size > 20, `${t.x},${t.z}: ${size}`);
    all += size;
  }
  assert.ok(all > 1.6e6 && all < 2.4e6, `${all}`);
});

test('none of it is on the Boulevard: the freeway keeps to its side of the resorts', () => {
  for (const t of tiles) if (t.z > -1500 && t.z < 4400) for (const [o] of t.polys) for (let i = 0; i < o.length; i += 2) assert.ok(o[i] < -200 || o[i] > 1900, `${o[i]},${o[i + 1]}`);
});

test('the open plains are up to date (node scripts/freeway-land.mjs), each point named is on one, and none reaches the Boulevard', () => {
  const plains = JSON.parse(readFileSync(OPEN, 'utf8'));
  assert.deepEqual(plains, JSON.parse(JSON.stringify(openLand())));
  let all = 0;
  for (const t of plains) for (const [o, ...holes] of t.polys) {
    all += area(o) - holes.reduce((s, h) => s + area(h), 0);
    if (t.z > -1500 && t.z < 4400) for (let i = 0; i < o.length; i += 2) assert.ok(o[i] > 150, `${o[i]},${o[i + 1]}`);
  }
  assert.ok(all > 3e5 && all < 9e5, `${all}`);
  for (const [x, z] of PLAINS) assert.ok(plains.some((t) => t.polys.some(([o]) => { let near = false; for (let i = 0; i < o.length; i += 2) near ||= Math.hypot(o[i] - x, o[i + 1] - z) < 400; return near; })), `${x},${z}`);
});

test('the ground of the neighbourhoods is up to date too, lies in its tiles, and is there under the houses north of the Strip', () => {
  const homes = JSON.parse(readFileSync(HOMES, 'utf8'));
  assert.deepEqual(homes, JSON.parse(JSON.stringify([...homeLand()])));
  let all = 0;
  for (const t of homes) for (const [o, ...holes] of t.polys) {
    for (let i = 0; i < o.length; i += 2) assert.ok(o[i] >= t.x - 0.1 && o[i] <= t.x + TILE + 0.1 && o[i + 1] >= t.z - 0.1 && o[i + 1] <= t.z + TILE + 0.1, `${t.x},${t.z}`);
    all += area(o) - holes.reduce((s, h) => s + area(h), 0);
  }
  assert.ok(all > 3e6 && all < 9e6, `${all}`);
  const inside = (x, z) => homes.some((t) => t.polys.some(([o, ...holes]) => {
    const hit = (r) => { let n = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) n = !n; return n; };
    return hit(o) && !holes.some(hit);
  }));
  for (const [x, z] of [[-624, -3852], [-648, -4093], [3685, -4845]]) assert.ok(inside(x, z), `${x},${z}`);
  assert.ok(!inside(0, 0) && !inside(383, -1363), 'on the Boulevard');
});
