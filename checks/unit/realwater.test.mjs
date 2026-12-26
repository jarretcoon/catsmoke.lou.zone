// `?map=real`: Lou and the cars stay out of every mapped body of water (public/realwater.json, src/realMap/water.ts).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { createWater, WATER_TOP } from '../../src/realMap/water.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';

const data = JSON.parse(readFileSync('public/realwater.json', 'utf8'));
const water = createWater(data);

const mapped = new Map();
for (const area of readdirSync('data/osm/areas')) {
  for (const file of readdirSync(`data/osm/areas/${area}`).filter((f) => /^e[+-]/.test(f))) {
    for (const a of JSON.parse(readFileSync(`data/osm/areas/${area}/${file}`, 'utf8')).areas) if (a.k === 'water') mapped.set(a.id, a);
  }
}

const inRing = (x, z, r) => {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
  return hit;
};
const wet = (x, z) => data.bodies.some((b) => inRing(x, z, b.r) && !b.h?.some((h) => inRing(x, z, h)));
/** Points inside a body, on a grid fine enough for the smallest hot tub. */
function samples(body) {
  const xs = body.r.filter((_, i) => i % 2 === 0);
  const zs = body.r.filter((_, i) => i % 2 === 1);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const step = Math.max(0.4, Math.max(x1 - x0, z1 - z0) / 14);
  const out = [];
  for (let x = x0 + step / 2; x < x1; x += step) {
    for (let z = z0 + step / 2; z < z1; z += step) if (inRing(x, z, body.r) && !body.h?.some((h) => inRing(x, z, h))) out.push([x, z]);
  }
  return out;
}

test('the file holds every water area of the map data (run scripts/real-map-draw.mjs after it changes)', () => {
  const held = new Set(data.bodies.map((b) => b.id));
  // the map still has a harbour round New York-New York's statue; it has been a lawn since 2013 (src/districts/heroNynyCorner.ts)
  const LAWN = 'way/115544403';
  assert.ok(mapped.has(LAWN), 'the map has caught up: take the exception out here and in scripts/real-map-draw.mjs');
  assert.ok(!wet(-68, 1512), 'the lawn is dry');
  assert.deepEqual([...mapped.keys()].filter((id) => !held.has(id)), [LAWN]);
  assert.ok(mapped.size > 300);
});

test('in every body of water: he is in it, and he and a car are put on dry ground', () => {
  let tried = 0;
  const failed = [];
  for (const body of data.bodies) {
    const points = samples(body);
    if (!points.length) failed.push(`${body.id}: no point inside`);
    for (const [x, z] of points) {
      // (a road over the water is road: nobody is in it there)
      if (!water.at(x, 0, z)) continue;
      tried++;
      const [sx, sz] = water.shore(x, z);
      if (wet(sx, sz)) failed.push(`${body.id}: shore of ${x.toFixed(1)},${z.toFixed(1)} is wet`);
      const out = water.push(x, 0, z, 0.9);
      if (!out || wet(x + out[0], z + out[1])) failed.push(`${body.id}: a car at ${x.toFixed(1)},${z.toFixed(1)} stays in`);
    }
  }
  assert.ok(tried > 3000, `only ${tried} points tried`);
  assert.deepEqual(failed.slice(0, 10), []);
});

test('the shore stops him without jitter: put back, he is out and stays out', () => {
  // Fountains of Bellagio: walk east from the Boulevard side until wet, then be put back
  const lake = data.bodies.find((b) => b.n === 'Fountains of Bellagio');
  const [x, z] = samples(lake)[0];
  const [sx, sz] = water.shore(x, z);
  assert.equal(water.at(sx, 0, sz), null);
  assert.equal(water.push(sx, 0, sz, 0.02), null);
});

test('high up (a roof, a bridge deck, the air) is not in the water, and the crossings are', () => {
  const lake = data.bodies.find((b) => b.n === 'Fountains of Bellagio');
  const [x, z] = samples(lake)[0];
  assert.equal(water.at(x, WATER_TOP + 0.1, z), null);
  for (const [ax, az, bx, bz, , minY] of data.cross) assert.equal(water.at((ax + bx) / 2, Math.max(0, minY), (az + bz) / 2), null);
});

test('every start spot and the car beside it are dry', () => {
  for (const p of REAL_PLACES) {
    assert.equal(wet(...p.lou), false, `${p.id}: Lou`);
    assert.equal(water.push(p.car[0], 0, p.car[1], 1.5), null, `${p.id}: car`);
  }
});
