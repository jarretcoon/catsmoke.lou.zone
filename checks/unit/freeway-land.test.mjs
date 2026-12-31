// The desert beside the freeways (data/street/freeway-land.json): up to date with the map, off the Strip, and its shrubs off every road.
import test from 'node:test';
import { nearestBoulevard } from '../../src/world/boulevardLine.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freewayLand, homeLand, HOMES, LAND, OPEN, openLand, PLAINS, TILE } from '../../scripts/freeway-land.mjs';
import { HOLES } from '../../src/world/airportTunnel.ts';
import { sunkDepth } from '../../src/world/tunnelLevels.ts';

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
    // (by the resorts nothing west of their blocks is a plain; south of Mandalay Bay the desert comes up to the street's walks)
    if (t.z > -1500 && t.z < 4400) for (let i = 0; i < o.length; i += 2) assert.ok(o[i + 1] < 3200 ? o[i] > 150 : nearestBoulevard(o[i], o[i + 1]).d > 20, `${o[i]},${o[i + 1]}`);
  }
  assert.ok(all > 3e5 && all < 12e5, `${all}`);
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

test('none of the ground lies over the airport tunnel\'s four open ramps: they are open from wall to wall', () => {
  // (the strip beside the freeway was cut to the lanes on a 5 m grid: from above, half of each ramp was under sand and cars came out of it, 12-28)
  const over = [];
  let looked = 0;
  for (const [name, file] of [['freeway', LAND], ['homes', HOMES], ['plains', OPEN]]) for (const t of JSON.parse(readFileSync(file, 'utf8'))) for (const [o, ...holes] of t.polys) {
    const hit = (x, z, r) => { let n = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) n = !n; return n; };
    for (const h of HOLES) for (let i = 0; i + 1 < h.length; i++) for (let z = h[i][0] + 1; z < h[i + 1][0]; z += 2) {
      if (sunkDepth(z) === 0) continue; // (the hole reaches a step past where the road leaves the ground)
      const f = (z - h[i][0]) / (h[i + 1][0] - h[i][0]);
      const [w, e] = [1, 2].map((k) => h[i][k] + (h[i + 1][k] - h[i][k]) * f);
      for (let x = w + 0.4; x < e - 0.3; x += 1) {
        looked++;
        if (hit(x, z, o) && !holes.some((q) => hit(x, z, q))) over.push(`${name} ${x.toFixed(0)},${z.toFixed(0)}`);
      }
    }
  }
  assert.ok(looked > 3000, `${looked}`);
  assert.deepEqual(over.slice(0, 8), [], `${over.length} square metres or so`);
});
