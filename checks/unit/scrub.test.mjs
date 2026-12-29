// The desert between the houses, the lots and the streets of the valley (src/metro/scrubPlan.ts): on bare ground and nowhere else.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { onHandGround } from '../../src/districts/handGround.ts';
import { areasOf, homesOf, streetsOf } from '../../src/metro/cells.ts';
import { NUMBERS, STONE, bareOf, lotOf, scrubIn } from '../../src/metro/scrubPlan.ts';
import { VALLEY_KEPT, keptGround } from '../../src/metro/valleyIds.ts';
import { ringsAt } from '../../src/world/buildingGen.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroScrub.ts', 'districts/laneClear.ts', 'world/builder.ts']);
const run = (gen) => { for (;;) { const s = gen.next(); if (s.done) return s.value; } };
/** A square of the valley with its plants in a box. */
function grown(name, box) {
  const file = JSON.parse(fs.readFileSync(`data/metro/${name}.json`, 'utf8'));
  const road = game.lanesOf([streetsOf(file)]);
  const [areas, homes] = [areasOf(file), homesOf(file)];
  run(road.ready(box.x0, box.x1, box.z0, box.z1));
  const t = performance.now();
  const plants = run(scrubIn(box, bareOf(areas, homes, (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, r), (x, z) => keptGround(x, z) || onHandGround(x, z))));
  return { file, road, areas, homes, ms: performance.now() - t, at: Array.from({ length: plants.length / NUMBERS }, (_, i) => ({ x: plants[i * NUMBERS], z: plants[i * NUMBERS + 1], r: plants[i * NUMBERS + 2], kind: plants[i * NUMBERS + 3] })) };
}

test('SC1 nothing grows in a street, on its walk, in a yard, a lot, a house or on the ground a landmark keeps', () => {
  // the southeast by the airport, the houses west of the Strat, and round Sam's Town
  for (const [name, box] of [['c1_1', { x0: 4800, x1: 5600, z0: 4800, z1: 5600 }], ['c-1_-2', { x0: -800, x1: 0, z0: -4800, z1: -4000 }], ['c3_0', { x0: 9600, x1: 10400, z0: 0, z1: 800 }]]) {
    const g = grown(name, box);
    assert.ok(g.at.length > 20, `${name}: only ${g.at.length} plants`);
    const built = ringsAt([...g.areas.filter((a) => ['building', 'part', 'parking', 'yard', 'water', 'grass', 'pitch'].includes(a.k)).flatMap((a) => a.polys.map((p) => p.o)), ...g.homes.map(lotOf)]);
    for (const p of g.at) {
      const where = `${name} ${p.x.toFixed(1)},${p.z.toFixed(1)}`;
      assert.ok(!built(p.x, p.z), `${where} stands on a lot`);
      assert.ok(!g.road.paved(p.x, p.z, p.r + 3) && !g.road.blocks(p.x, p.z, p.r), `${where} stands in a street`);
      assert.ok(!keptGround(p.x, p.z) && !onHandGround(p.x, p.z), `${where} stands on somebody else's ground`);
      assert.ok(p.r < 1.3 && (p.kind === STONE || p.r >= 0.25), `${where} is ${p.r} m`);
    }
    assert.ok(g.ms < 900, `${name}: ${g.ms.toFixed(0)} ms`);
  }
  assert.ok(VALLEY_KEPT.length > 10);
});

test('SC2 bare desert has thickets and open places, the same every time', () => {
  const box = { x0: 0, x1: 480, z0: 0, z1: 480 };
  const all = run(scrubIn(box, () => true));
  assert.deepEqual(run(scrubIn(box, () => true)), all);
  const per = 480 * 480 / (all.length / NUMBERS);
  assert.ok(per > 35 && per < 65, `one to ${per.toFixed(0)} square metres`);
  const squares = new Map();
  for (let i = 0; i < all.length; i += NUMBERS) { const k = `${Math.floor(all[i] / 40)},${Math.floor(all[i + 1] / 40)}`; squares.set(k, (squares.get(k) ?? 0) + 1); }
  const n = [...squares.values()].sort((a, b) => a - b);
  assert.ok(n[n.length - 1] > 2.5 * Math.max(1, n[Math.floor(n.length * 0.1)]), 'it is all equally thick');
});

test('SC3 only what is near the camera is drawn, whole beside it and simple further out, and none of it is solid', () => {
  const box = { x0: 4800, x1: 5600, z0: 4800, z1: 5600 };
  const g = grown('c1_1', box);
  const def = game.scrubRows(g.file, g.road).find((d) => d.bounds.minX === box.x0 && d.bounds.minZ === box.z0);
  const one = g.at.reduce((a, b) => (Math.hypot(a.x - 5200, a.z - 5200) < Math.hypot(b.x - 5200, b.z - 5200) ? a : b));
  game.viewer.cam.set(one.x, 2, one.z);
  const b = new game.DistrictBuilder(new THREE.Scene(), { ...def, frame: { x: def.origin.x, y: 0, z: def.origin.z }, seed: 0 }, true);
  run(def.build(b));
  assert.equal(b.colliders.length, 0);
  const drawn = [];
  b.mount.traverse((o) => { if (/^metro.scrub/.test(o.name) && o.visible) drawn.push(o); });
  assert.ok(drawn.length >= 2 && drawn.length <= 5, drawn.map((o) => `${o.name} ${o.count}`).join(', '));
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  let vertices = 0;
  for (const o of drawn) {
    vertices += o.count * o.geometry.attributes.position.count;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      v.setFromMatrixPosition(m);
      const off = Math.hypot(v.x + def.origin.x - one.x, v.z + def.origin.z - one.z);
      assert.ok(/far/.test(o.name) ? off < 291 : off < 71, `${o.name} at ${off.toFixed(0)} m`);
    }
  }
  assert.ok(vertices < 120000, `${vertices} vertices`);
  console.log('scrub:', drawn.map((o) => `${o.name} ${o.count}`).join(', '), vertices, 'vertices');
});
