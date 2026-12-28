// Las Vegas Harley-Davidson by the Welcome sign (heroHarley.district.ts): on its mapped outlines, both doors reachable, every bike free to ride off, the walk and the drives open.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BIKES, HARLEY } from '../../src/districts/harleyPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { frontageOf } from '../../src/districts/s1Frontage.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
const lanes = new Map();
for (const f of fs.readdirSync('data/osm/areas/south')) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
for (const f of fs.readdirSync('data/osm/chunks/south')) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/south/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') lanes.set(w.id, w);
const off = (x, z, r) => Math.min(...r.map(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));
const out = await solidsOf(['heroHarley'], '?map=real', []);
const solids = out.get(HARLEY.id);
const at = (x, z, r, skip = () => false) => solids.filter((c) => !skip(c) && c.minY < 1.2 && c.topY > 0.3 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);

test('HD1 the store and the Recharge Zone stand on their mapped outlines, and only here', () => {
  for (const w of HARLEY.ways) assert.ok(HERO_IDS.has(w), w);
  // (the Boulevard's own houses are made from the same map: none of them here)
  const plain = frontageOf({ x0: 0, x1: 200, z0: 3480, z1: 3600 }, { x: 0, z: 0 }, [{ areas: HARLEY.ways.map((w) => areas.get(w)) }]);
  assert.equal(plain.stats.buildings, 0);
  for (const [ring, way] of [[HARLEY.store, HARLEY.ways[0]], [HARLEY.zoneHall, HARLEY.ways[1]]]) {
    const o = areas.get(way).polys[0].o;
    // (the store's glass front stands back under its roofs, which is what the map draws there)
    for (const [x, z] of ring) assert.ok(off(x, z, o) < 0.6 || (way === HARLEY.ways[0] && x === HARLEY.front.x), `${way}: ${x}, ${z} is ${off(x, z, o).toFixed(1)} m off`);
  }
});
test('HD2 he can walk up to both doors', () => {
  const doors = out.builders.get(HARLEY.id).shopSpots;
  assert.deepEqual(doors.map((d) => d.label), ['Las Vegas Harley-Davidson', 'Recharge Zone']);
  for (const { label, position: p } of doors) for (let x = p.x; x > 58; x -= 0.5) assert.deepEqual(at(x, p.z, 0.28).map((c) => [c.minX, c.minZ]), [], `${label}: something at ${x.toFixed(1)}, ${p.z.toFixed(1)}`);
});
test('HD3 every bike in the row has its nose free, and none stands in another', () => {
  for (const [i, b] of BIKES.entries()) {
    for (const [j, c] of BIKES.entries()) if (j > i) assert.ok(Math.hypot(b.x - c.x, b.z - c.z) > 1.7, `${i} and ${j}`);
    if (b.rope) continue; // (its ropes go when he takes it)
    for (let d = 1.6; d < 4; d += 0.4) { const [x, z] = [b.x + Math.sin(b.yaw) * d, b.z + Math.cos(b.yaw) * d]; assert.deepEqual(at(x, z, 0.3, (c) => Math.hypot((c.minX + c.maxX) / 2 - b.x, (c.minZ + c.maxZ) / 2 - b.z) < 2.6).map((c) => [c.minX, c.minZ]), [], `bike ${i}, ${d} m on`); }
  }
});
test('HD4 the walk along the Strip and the drives stay open', () => {
  for (let z = 3485; z < 3567; z += 0.5) for (const x of [12.6, 14, 15.4]) assert.equal(at(x, z, 0.25).length, 0, `the walk at ${x}, ${z}`);
  let seen = 0;
  for (const w of lanes.values()) {
    for (let i = 1; i < w.pts.length; i++) {
      const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let k = 0; k <= n; k++) { const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]; if (x < -40 || x > 170 || z < 3470 || z > 3590) continue; seen++; assert.equal(at(x, z, 1.4).length, 0, `way ${w.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
    }
  }
  assert.ok(seen > 40, `${seen} points of road`);
});
