// The landmarks of the valley (src/metro/landmarks.ts, valleyIds.ts): each comes with the square it stands in, each outline it has taken over is on the map, and the plain
// town (metroTown.ts) raises nothing where one stands, and parks nothing on the drives a landmark has laid over a mapped car park.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { cellAt, cellName } from '../../src/metro/cells.ts';
import { VALLEY_IDS, VALLEY_KEPT, keptGround } from '../../src/metro/valleyIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { outlinesOf, squareAt } from './lib/valley-place.mjs';

const text = fs.readFileSync('src/metro/landmarks.ts', 'utf8');
const places = [...text.matchAll(/'(c-?\d+_-?\d+)': \[([^\]]*)\]/g)].flatMap(([, cell, list]) => [...list.matchAll(/places\/(\w+)\.ts/g)].map((m) => ({ cell, name: m[1] })));
const plans = await Promise.all(places.map(async ({ cell, name }) => ({ cell, name, plan: Object.values(await import(`../../src/metro/places/${name}Plan.ts`)).find((v) => v?.origin) })));

test('every landmark is listed with the square its middle is in', () => {
  assert.ok(plans.length > 0);
  for (const { cell, name, plan } of plans) assert.equal(cellName(...cellAt(plan.origin.x, plan.origin.z)), cell, name);
});

const claimed = plans.flatMap(({ plan, name }) => {
  const { file } = squareAt(plan.origin.x, plan.origin.z);
  return [...outlinesOf(file)].filter(([id]) => VALLEY_IDS.has(id)).map(([id, a]) => ({ id, name, ring: a.polys[0].o, k: a.k }));
});

test('every outline a landmark has taken over is a building of its square', () => {
  assert.deepEqual([...VALLEY_IDS].filter((id) => !claimed.some((c) => c.id === id)), []);
  for (const c of claimed) assert.equal(c.k, 'building', c.id);
});

test('the plain town raises nothing on them', async () => {
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const within = (ring, x, z) => ring.reduce((hit, [ax, az], i) => {
    const [bx, bz] = ring[(i + ring.length - 1) % ring.length];
    return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !hit : hit;
  }, false);
  const bad = [];
  let seen = 0;
  const done = new Set();
  for (const { plan } of plans) {
    const { name, file } = squareAt(plan.origin.x, plan.origin.z);
    if (done.has(name)) continue;
    done.add(name);
    const mine = claimed.filter((c) => outlinesOf(file).has(c.id));
    const near = (d) => mine.some(({ ring }) => ring.some(([x, z]) => x > d.bounds.minX - 5 && x < d.bounds.maxX + 5 && z > d.bounds.minZ - 5 && z < d.bounds.maxZ + 5));
    for (const d of game.townRows(file, index, game.lanesOf([game.streetsOf(file)])).filter(near)) {
      const b = new game.DistrictBuilder(new THREE.Scene(), { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: 0 }, true);
      for (const _ of d.build(b)) void _;
      for (const c of b.colliders) {
        if (c.topY < 3) continue;
        seen++;
        const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
        const on = mine.find(({ ring }) => within(ring, x, z));
        if (on) bad.push(`${on.id} (${on.name}): ${x.toFixed(0)}, ${z.toFixed(0)}, ${c.topY.toFixed(1)} high`);
      }
    }
  }
  assert.ok(seen > 50, `the town is there (${seen})`);
  assert.deepEqual(bad.slice(0, 6), []);
});

test('no parked car, lamp or tree of the plain town stands on a drive of a landmark', async () => {
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const [bad, done] = [[], new Set()];
  let beside = 0;
  for (const [x0, x1, z0, z1] of VALLEY_KEPT) {
    const { name, file } = squareAt((x0 + x1) / 2, (z0 + z1) / 2);
    if (done.has(name)) continue;
    done.add(name);
    const near = (d) => VALLEY_KEPT.some((k) => k[1] > d.bounds.minX && k[0] < d.bounds.maxX && k[3] > d.bounds.minZ && k[2] < d.bounds.maxZ);
    for (const d of game.townRows(file, index, game.lanesOf([game.streetsOf(file)])).filter(near)) {
      const b = new game.DistrictBuilder(new THREE.Scene(), { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: 0 }, true);
      for (const _ of d.build(b)) void _;
      for (const c of b.colliders) {
        const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
        if (keptGround(x, z)) bad.push(`${x.toFixed(0)}, ${z.toFixed(0)}, ${c.topY.toFixed(1)} high`);
        else if (c.topY < 3) beside++;
      }
    }
  }
  assert.ok(beside > 100, `cars are parked beside them (${beside})`);
  assert.deepEqual(bad.slice(0, 6), []);
});
