// The Bonanza Gift Shop (heroBonanza), Atomic Golf (heroAtomicGolf) and "63" on Harmon Avenue (heroSixtyThree): drawn only here, on their mapped outlines, every
// counter and game within reach of a cat on foot, nothing of them in a lane, the terrace of 63 open to the footbridge and closed to the drop.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { DISCS, DITCH, EDGE, FIELD, FRONT, GOLF_ID, HIGH, LOW_END, PORCH_ID, SITE as GOLF_SITE } from '../../src/districts/atomicGolfPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as P63 from '../../src/districts/sixtyThreePlan.ts';
import { BACK, DOOR, HALL, OUTLINE, PASSAGE, TO_BACK } from '../../src/realMap/bonanzaFacts.ts';
import { inside } from '../../src/world/golfCourses.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const BONANZA = 'way/160585309';
const areas = new Map();
for (const part of ['strat', 'strip', 'south']) for (const f of fs.readdirSync(`data/osm/areas/${part}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${part}/${f}`, 'utf8')).areas ?? []) if ([GOLF_ID, PORCH_ID, BONANZA, P63.SIXTY_THREE_ID].includes(a.id)) areas.set(a.id, a);
const seg = (x, z, p, q) => { const [dx, dz] = [q[0] - p[0], q[1] - p[1]]; const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); };
const from = (x, z, ring) => Math.min(...ring.map((p, i) => seg(x, z, p, ring[(i + 1) % ring.length])));

const out = await solidsOf(['heroBonanza', 'heroAtomicGolf', 'heroSixtyThree', 'streetBridges'], '?map=real', ['districts/laneClear.ts', 'districts/stripBridges.ts', 'shopCatalogs.ts']);
const lanes = await out.game.lanes();
const place = (id) => ({ solids: out.get(id), b: out.builders.get(id) });
const [shop, golf, corner] = ['hero-bonanza', 'hero-atomic-golf', 'hero-sixty-three'].map(place);
/** The world as somebody on a floor at `y` meets it. */
const on = (solids, y) => solids.filter((c) => c.topY > y + 0.5 && c.minY < y + 1).map((c) => ({ ...c, minY: 0, topY: 2 }));

test('SI1 each stands where the map has it, and is drawn once', () => {
  assert.equal(areas.size, 4);
  for (const id of areas.keys()) assert.ok(HERO_IDS.has(id), id);
  const ring = (id) => areas.get(id).polys[0].o;
  for (const [x, z] of [...EDGE, ...HIGH.slice(0, -1), ...FRONT.slice(0, -1), ...LOW_END.slice(1)]) assert.ok(from(x, z, ring(GOLF_ID)) < 0.6, `golf ${x}, ${z}`);
  for (const [x, z] of [...P63.NORTH, ...P63.EAST, ...P63.SOUTH]) assert.ok(from(x, z, ring(P63.SIXTY_THREE_ID)) < 0.3, `63 ${x}, ${z}`);
  for (const [x, z] of OUTLINE) assert.ok(from(x, z, ring(BONANZA)) < 0.3 || inside(x, z, ring(BONANZA)), `bonanza ${x}, ${z}`);
});
test('SI2 no wall, post or planter of theirs stands in a lane', () => {
  for (const { solids, b } of [shop, golf, corner]) for (const c of solids) {
    if (c.minY > 4.4) continue;
    const [nx, nz] = [Math.max(1, Math.ceil((c.maxX - c.minX) / 0.7)), Math.max(1, Math.ceil((c.maxZ - c.minZ) / 0.7))];
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const [x, z] = [c.minX + ((c.maxX - c.minX) * i) / nx, c.minZ + ((c.maxZ - c.minZ) * k) / nz];
      assert.ok(!lanes.blocks(x, z, 0), `${b.def.id} in a lane at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});
test('SI3 at Atomic Golf he walks from the street past the desk to every bay; the targets lie on the grass', () => {
  const got = reach(golf.solids, 1627, -3832.6, [GOLF_SITE.x0, 1650, GOLF_SITE.z0 - 6, GOLF_SITE.z1 + 6]);
  assert.ok(golf.b.shopSpots.filter((s) => s.kind === 'golf').length >= 8);
  for (const s of golf.b.shopSpots) assert.ok(got.from(s.position.x, s.position.z) < 0.6, `${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  const field = [...FIELD, ...EDGE.slice(1, -1)];
  for (const d of DISCS) for (let k = 0; k < 16; k++) assert.ok(inside(d.at[0] + Math.cos(k * 0.3927) * d.metres, d.at[1] + Math.sin(k * 0.3927) * d.metres, field), `${d.name} at ${d.at.map(Math.round)}`);
  for (const [x, z] of DITCH) assert.ok(inside(x, z, field), `ditch ${x}, ${z}`);
});
test('SI4 at the Bonanza the doors and counters are open to the lot', () => {
  const got = reach(shop.solids, 1350, -3240, [1284, 1420, -3300, -3205]);
  assert.ok(shop.b.shopSpots.length >= 2);
  for (const s of shop.b.shopSpots) assert.ok(got.from(s.position.x, s.position.z) < 0.6, s.label);
  for (const w of [-1, 0, 1]) assert.ok(got.from(DOOR.x + DOOR.out[0] * 1.2 - DOOR.out[1] * w, DOOR.z + DOOR.out[1] * 1.2 + DOOR.out[0] * w) < 0.6, 'the main door');
});
test('SI7 the Bonanza is entered by its doors and no other way, and the two halls behind them are one walk', () => {
  const box = [1284, 1420, -3300, -3205];
  const indoors = shop.b.shopSpots.filter((s) => /Gift Shop$|Jewelry/.test(s.label));
  assert.equal(indoors.length, 2);
  const shut = [...shop.solids, { minX: DOOR.x - 1.6, maxX: DOOR.x + 1.6, minZ: DOOR.z - DOOR.half - 0.8, maxZ: DOOR.z + DOOR.half + 0.8, minY: 0, topY: 3 }];
  const [open, closed] = [reach(shop.solids, 1350, -3240, box), reach(shut, 1350, -3240, box)];
  for (const s of indoors) {
    assert.ok(open.from(s.position.x, s.position.z) < 0.6, s.label);
    assert.ok(closed.from(s.position.x, s.position.z) > 3, `${s.label} is reached with the doors shut`);
  }
});
test('SI8 from the middle of each hall of the Bonanza there is a wall, a floor or a ceiling whichever way he looks', () => {
  const { b } = shop;
  b.root.updateMatrixWorld(true);
  const drawn = [];
  b.root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible) drawn.push(o); });
  const ray = new THREE.Raycaster();
  const open = [];
  for (const [name, h] of [['the hall', HALL], ['the back hall', BACK]]) {
    const o = new THREE.Vector3((h.x0 + h.x1) / 2, 2.6, (h.z0 + h.z1) / 2);
    for (let k = 0; k < 180; k++) for (const up of [-0.12, 0, 0.12]) {
      const d = new THREE.Vector3(Math.cos((k * Math.PI) / 90), up, Math.sin((k * Math.PI) / 90)).normalize();
      const flat = Math.min(...[[d.x, h.x0 - o.x, h.x1 - o.x], [d.z, h.z0 - o.z, h.z1 - o.z]].map(([v, a, c]) => (Math.abs(v) < 1e-9 ? Infinity : Math.max(a / v, c / v))));
      const [x, z] = [o.x + d.x * flat, o.z + d.z * flat];
      // (the doors, and the way from one hall to the other)
      if (name === 'the hall' && Math.abs(x - h.x1) < 0.01 && z > PASSAGE.z0 - 0.1 && z < PASSAGE.z1 + 0.1) continue;
      if (Math.abs(z - (name === 'the hall' ? h.z0 : h.z1)) < 0.01 && x > TO_BACK.x0 - 0.1 && x < TO_BACK.x1 + 0.1) continue;
      ray.set(o, d);
      const hit = ray.intersectObjects(drawn, false)[0];
      if (!hit || hit.distance > flat + 0.4) open.push(`${name}: toward ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.deepEqual([...new Set(open)].slice(0, 6), []);
});
test('SI5 from the Harmon footbridge he walks onto the terrace of 63, into the hall and the lobby, and not over the edge', () => {
  const bridge = out.get([...out.builders.keys()].find((k) => /harmon/.test(k)));
  const got = reach(on([...corner.solids, ...bridge], P63.DECK), -74.5, 650, [-160, -56, 640, 736]);
  const [a, z] = P63.EDGE;
  for (const t of [0.15, 0.5, 0.9]) assert.ok(got.from(a[0] + (z[0] - a[0]) * t - 1.6, a[1] + (z[1] - a[1]) * t) < 0.6, `the terrace at ${t}`);
  for (const s of corner.b.shopSpots) if (s.position.y > 1) assert.ok(got.from(s.position.x, s.position.z) < 0.6, s.label);
  assert.equal(corner.b.shopSpots.filter((s) => s.position.y > 1).length, 3);
  // (past the rail there is no floor: only a leap over it leads there)
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const [nx, nz] = [(z[1] - a[1]) / l, -(z[0] - a[0]) / l];
  for (const t of [0.2, 0.4, 0.6, 0.8]) {
    const rail = corner.solids.filter((c) => c.topY > P63.DECK + 1.5 && c.minY < P63.DECK + 0.5);
    const [x, y] = [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t];
    assert.ok(rail.some((c) => x + nx * 0.02 > c.minX - 0.3 && x < c.maxX + 0.3 && y + nz * 0.02 > c.minZ - 0.3 && y < c.maxZ + 0.3), `no rail at ${t}`);
  }
  // the bridge's own parapet does not run across the way onto it
  for (const [x0, z0, x1, z1] of out.game.parapetRuns(out.game.HARMON)) for (let k = 0; k <= 10; k++) {
    const [x, y] = [x0 + ((x1 - x0) * k) / 10, z0 + ((z1 - z0) * k) / 10];
    assert.ok(!(inside(x, y, P63.TERRACE) && from(x, y, P63.TERRACE) > 0.8), `a parapet across the terrace at ${x.toFixed(1)}, ${y.toFixed(1)}`);
  }
});
test('SI6 what they sell has a menu', () => {
  for (const { b } of [shop, golf, corner]) for (const s of b.shopSpots) if (s.catalog) assert.ok(out.game.CATALOGS[s.catalog]?.items.length >= 2, s.catalog);
});
