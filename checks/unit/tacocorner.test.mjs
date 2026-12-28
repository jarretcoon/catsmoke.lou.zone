// Tacos El Gordo's corner and plaza (heroTacoCorner.district.ts) and the Diamond Inn's pink elephant (pinkElephant.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { CORNER, PLAZA, TACOS } from '../../src/districts/tacoCornerPlan.ts';
import { pinkElephant } from '../../src/world/pinkElephant.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
for (const f of fs.readdirSync('data/osm/areas/strip')) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/strip/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
const out = await solidsOf(['heroTacoCorner'], '?map=real', ['districts/laneClear.ts', 'shopCatalogs.ts']);
const lanes = await out.game.lanes();
const [solids, b] = [out.get(TACOS.id), out.builders.get(TACOS.id)];

test('TC1 both houses stand on their mapped outlines, and only this district draws them', () => {
  for (const { way, ring } of [CORNER, PLAZA]) {
    assert.ok(HERO_IDS.has(way), way);
    const map = areas.get(way).polys[0].o;
    for (const [x, z] of ring) assert.ok(map.some(([p, q]) => Math.hypot(p - x, q - z) < 0.2), `${way}: ${x}, ${z}`);
  }
  for (const [name, [l, r], ring] of [['the white front', CORNER.west, CORNER.ring], ['its north side', CORNER.north, CORNER.ring], ['the first length', PLAZA.first, PLAZA.ring], ['the second', PLAZA.second, PLAZA.ring], ['the lot side', PLAZA.lot, PLAZA.ring]]) {
    const [i, j] = [l, r].map((p) => ring.findIndex((q) => q[0] === p[0] && q[1] === p[1]));
    assert.ok(i >= 0 && j >= 0 && (Math.abs(i - j) === 1 || Math.abs(i - j) === ring.length - 1), `${name} is one wall of the house`);
  }
});
test('TC2 every counter has a menu and room before it, out of the lanes', () => {
  assert.deepEqual(b.shopSpots.map((s) => s.label).sort(), ['Luna Lounge', 'Strip Food Mart', 'Strip Gifts & Moccasins', 'Tacos El Gordo', 'Tacos El Gordo Plaza', 'Tacos el Pastor']);
  for (const s of b.shopSpots) {
    if (s.catalog) assert.ok(out.game.CATALOGS[s.catalog]?.items.length >= 2, `${s.label}: ${s.catalog}`);
    const { x, z } = s.position;
    const by = solids.filter((c) => c.topY > 0.5 && c.minY < 1 && x > c.minX - 0.28 && x < c.maxX + 0.28 && z > c.minZ - 0.28 && z < c.maxZ + 0.28);
    assert.equal(by.length, 0, `${s.label}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(!lanes.blocks(x, z, 0.2), `${s.label} is in a lane`);
  }
  for (const c of solids) if (c.minY < 3) assert.ok(!lanes.blocks((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, 0.2), `a solid in a lane at ${c.minX.toFixed(1)}, ${c.minZ.toFixed(1)}`);
});
test('TC3 the elephant is 13 and a half feet to its ears, stands on the ground and has its skin on the outside', () => {
  const p = { pos: [], nrm: [], uv: [], col: [], idx: [] };
  pinkElephant(p, 10, 20, [-1, 0.35]);
  assert.ok(p.pos.every(Number.isFinite) && p.nrm.every(Number.isFinite));
  assert.ok(p.pos.length === p.nrm.length && p.pos.length === p.col.length && p.idx.every((i) => i < p.pos.length / 3));
  const y = p.pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.min(...y) > -0.15 && Math.abs(Math.max(...y) - 4.1) < 0.35, `${Math.min(...y).toFixed(2)} to ${Math.max(...y).toFixed(2)} m`);
  assert.ok(p.pos.length / 3 < 3000, `${p.pos.length / 3} corners`);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  g.setIndex(p.idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  const ray = new THREE.Raycaster();
  // looked at from all round, its body is never seen through
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    ray.set(new THREE.Vector3(10 + Math.cos(a) * 9, 2.35, 20 + Math.sin(a) * 9), new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a)));
    const near = ray.intersectObject(m)[0];
    m.material.side = THREE.DoubleSide;
    const any = ray.intersectObject(m)[0];
    m.material.side = THREE.FrontSide;
    assert.ok(near && Math.abs(near.distance - any.distance) < 0.15, `from ${Math.round((a * 180) / Math.PI)} degrees: ${near?.distance.toFixed(2)} and ${any?.distance.toFixed(2)}`);
  }
});
