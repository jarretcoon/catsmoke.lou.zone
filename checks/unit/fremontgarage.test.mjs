// The Fremont Street garage (src/districts/fremontGaragePlan.ts, heroFremontGarage.district.ts): on the map's outline, off the roads, every shop's door within reach
// from the sidewalk, and a ground floor he can walk into, take a car from, and drive out of onto 4th Street.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as S from '../../src/districts/fremontGaragePlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { NEONOPOLIS } from '../../src/districts/neonopolisPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const out = await solidsOf(['heroFremontGarage'], '?map=real', ['shopCatalogs.ts']);
const solids = out.get(S.GARAGE.id);
const b = out.builders.get(S.GARAGE.id);
const O = NEONOPOLIS.origin;
const [cu, cv] = [Math.cos(S.GARAGE.yaw), Math.sin(S.GARAGE.yaw)];
const W = (u, v) => [O.x + u * cu + v * cv, O.z - u * cv + v * cu];
const inside = (c, x, z, r = 0) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r;
const hit = (x, z, r, low = 0.3, high = 0.9) => solids.find((c) => inside(c, x, z, r) && (c.minY ?? 0) < high && c.topY > low);

test('G1 the garage stands on the map’s outline, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(S.GARAGE.way));
  const mapped = fs.readdirSync('data/osm/areas/downtown').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/downtown/${f}`, 'utf8')).areas ?? []).find((a) => a.id === S.GARAGE.way).polys[0].o;
  for (const [u, v] of S.RING) { const [x, z] = W(u, v); assert.ok(Math.min(...mapped.map(([a, c]) => Math.hypot(a - x, c - z))) < 0.1, `${u}, ${v}`); }
});

test('G2 nothing solid of it below a truck’s roof stands on the asphalt', () => {
  const at = pavement(roadsIn(2640, 2960, -6120, -5860));
  const bad = [];
  for (const c of solids) if ((c.minY ?? 0) < 4.2) for (const [x, z] of [[c.minX, c.minZ], [c.maxX, c.minZ], [c.minX, c.maxZ], [c.maxX, c.maxZ]]) if (at(x, z).length) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}`);
  assert.deepEqual(bad, []);
});

test('G3 every shop sells something, and he can stand at its door and walk there along the front', () => {
  assert.equal(b.shopSpots.length, 4);
  for (const s of b.shopSpots) {
    assert.ok(out.game.CATALOGS[s.catalog]?.items.length >= 3, s.label);
    assert.ok(!hit(s.position.x, s.position.z, 0.22), `${s.label}: something stands there`);
  }
  for (let u = -52; u < 37; u += 0.4) { const [x, z] = W(u, 74.6); assert.ok(!hit(x, z, 0.22), `Fremont's front is shut at ${u.toFixed(1)}`); }
  for (let v = 76; v < 112; v += 0.4) { const [x, z] = W(37, v); assert.ok(!hit(x, z, 0.22), `the Boulevard's front is shut at ${v.toFixed(1)}`); }
});

test('G4 from 4th Street he walks in past the arms to every parked car, and a car fits out through the lanes', () => {
  const seen = new Set();
  const line = [W(-57, 149.5).map((n) => Math.round(n * 2) / 2)];
  while (line.length) {
    const [x, z] = line.pop();
    const k = `${x},${z}`;
    if (seen.has(k) || seen.size > 60000) continue;
    const [dx, dz] = [x - O.x, z - O.z];
    const [u, v] = [dx * cu - dz * cv, dx * cv + dz * cu];
    if (u < -60 || u > 40 || v < 70 || v > 205 || hit(x, z, 0.22)) continue;
    seen.add(k);
    for (const [a, c] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) line.push([x + a, z + c]);
  }
  const been = [...seen].map((k) => k.split(',').map(Number));
  // (each parked car is a solid thing itself; he has to get within a paw of it)
  for (const [u, v] of S.PARKED) { const [x, z] = W(u, v); assert.ok(been.some(([a, c]) => Math.hypot(a - x, c - z) < 3.4), `the car at ${u}, ${v} is out of reach`); }
  // a car two metres wide, straight out of each lane beside its curb
  const n = 13;
  const w = (190.83 - 76.65) / n;
  for (const j of S.LANES) for (let u = -46.5; u > -58; u -= 0.5) for (const side of [-1, 0, 1]) {
    const [x, z] = W(u, 76.65 + (j + 0.5) * w + 1.2 + side);
    const c = solids.find((q) => inside(q, x, z) && (q.minY ?? 0) < 1.9 && q.topY > 0.35);
    assert.ok(!c, `lane ${j} is shut at ${u}: ${JSON.stringify(c)}`);
  }
});

test('G5 the cars on the ground stand in the aisle, clear of the walls and of each other', () => {
  for (const [i, [u, v]] of S.PARKED.entries()) for (const [p, q] of S.PARKED.slice(i + 1)) assert.ok(Math.hypot(u - p, v - q) > 2.6, `two cars at ${u}, ${v}`);
  for (const [u, v, q] of S.PARKED) {
    const [du, dv] = q % 2 ? [0.95, 2.45] : [2.45, 0.95];
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [x, z] = W(u + a * du, v + c * dv);
      const inCore = solids.find((s) => inside(s, x, z) && s.topY > 3.9 && s.topY < 4.1);
      assert.ok(!inCore, `the car at ${u}, ${v} is in the wall`);
    }
  }
});
