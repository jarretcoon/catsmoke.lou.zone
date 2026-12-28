// The Veer Towers and the Waldorf Astoria's tower (heroCityTowers.district.ts): on their mapped outlines, leaning towards each other without touching, glass that
// looks outward, a door he can walk up to.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { ROOF, VEER, WALDORF } from '../../src/districts/cityTowersPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const areas = new Map();
for (const d of ['strip', 'south']) for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
const from = (x, z, r) => Math.min(...r.map(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));

test('CT1 each tower stands where the map has it, and only this district draws it', () => {
  for (const [way, ring] of [[VEER.east.way, VEER.east.ring], [VEER.west.way, VEER.west.ring], [WALDORF.way, WALDORF.ring]]) {
    assert.ok(HERO_IDS.has(way), way);
    const map = areas.get(way)?.polys[0].o;
    assert.ok(map, `${way} is on the map`);
    for (const [x, z] of ring) assert.ok(from(x, z, map) < 0.7, `${way}: ${x}, ${z} is ${from(x, z, map).toFixed(2)} m off`);
  }
});
test('CT2 the two lean towards each other, about ten and a half metres each, and do not touch', () => {
  assert.ok(VEER.east.lean < 0 && VEER.west.lean > 0);
  for (const t of [VEER.east, VEER.west]) assert.ok(Math.abs(Math.abs(t.lean) * VEER.top - 10.7) < 0.3, `${(t.lean * VEER.top).toFixed(1)}`);
  const gap = Math.min(...VEER.east.ring.map(([x]) => x)) + VEER.east.lean * VEER.top - (Math.max(...VEER.west.ring.map(([x]) => x)) + VEER.west.lean * VEER.top);
  assert.ok(gap > 1.5 && gap < 12, `${gap.toFixed(1)} m between them at the top`);
  assert.ok(ROOF < VEER.top - 5, 'the screen stands over the roof');
});

const out = await solidsOf(['heroCityTowers', 'heroCrystals', 'heroWaldorf', 'shopfrontsMore'].filter((n) => fs.existsSync(`src/districts/${n}.district.ts`)), '?map=real', []);
test('CT3 from every side one sees the near wall of a tower, not through it', () => {
  const ray = new THREE.Raycaster();
  for (const [id, ring, lean, y] of [[VEER.id, VEER.east.ring, VEER.east.lean, 60], [VEER.id, VEER.west.ring, VEER.west.lean, 60], [WALDORF.id, WALDORF.ring, 0, 100], [VEER.id, VEER.east.ring, VEER.east.lean, 8], [VEER.id, VEER.west.ring, VEER.west.lean, 8]]) {
    const { root } = out.builders.get(id);
    root.updateMatrixWorld(true);
    const drawn = [];
    root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.material.transparent) drawn.push(o); });
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 3) return;
      const [mx, mz] = [(ax + bx) / 2 + lean * y, (az + bz) / 2];
      let area = 0;
      ring.forEach((p, n) => { const q = ring[(n + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1]; });
      const s = area > 0 ? 1 : -1;
      const [nx, nz] = [((bz - az) / l) * s, (-(bx - ax) / l) * s];
      ray.set(new THREE.Vector3(mx + nx * 2.2, y + 0.4, mz + nz * 2.2), new THREE.Vector3(-nx, 0, -nz));
      const hit = ray.intersectObjects(drawn, false)[0];
      assert.ok(hit && hit.distance < 2.8, `${id}: the wall at ${mx.toFixed(1)}, ${mz.toFixed(1)} (${y} m up): ${hit ? hit.distance.toFixed(1) : 'nothing'}`);
    });
  }
});
test('CT4 he can stand at the door of the Veer Towers', () => {
  const s = out.builders.get(VEER.id).shopSpots.find((q) => q.label === 'Veer Towers');
  assert.ok(s, 'the door');
  const { x, z } = s.position;
  const low = [...out.values()].flat().filter((c) => c.topY > 0.5 && c.minY < 1);
  assert.ok(!low.some((c) => x > c.minX - 0.28 && x < c.maxX + 0.28 && z > c.minZ - 0.28 && z < c.maxZ + 0.28), 'something stands in front of the door');
  // from the drive behind Crystals
  const got = reach(low.map((c) => ({ ...c, minY: 0, topY: 2 })), x, z, [x - 60, x + 60, z - 30, z + 60]);
  assert.ok(Math.min(...[[-140, 872], [-120, 880], [-170, 880]].map(([a, c]) => got.from(a, c))) < 1, 'no way from the drive to the door');
});
