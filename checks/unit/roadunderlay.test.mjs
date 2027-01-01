// The plain asphalt under the streets (src/districts/roadUnderlay.ts): where two pieces of a street miss each other there is asphalt and not the desert floor.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { roadGrid } from '../../src/districts/stripClip.ts';
import { roadUnderlay } from '../../src/districts/roadUnderlay.ts';
import { cellName, roadTiles, streetsOf } from '../../src/metro/cells.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf([], '?map=real', ['districts/roadPlan.ts', 'districts/laneClear.ts']);
const INDEX = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
const finish = (steps) => { let r = steps.next(); while (!r.done) r = steps.next(); return r.value; };
/** The plan of the valley's road tile at a spot. */
function planAt(x, z) {
  for (const [i, j] of INDEX.cells) for (const t of roadTiles(INDEX, [i, j])) {
    if (t.freeways || x < t.x0 || x >= t.x1 || z < t.z0 || z >= t.z1) continue;
    const sets = [streetsOf(JSON.parse(fs.readFileSync(`data/metro/${cellName(i, j)}.json`, 'utf8')))];
    return { t, plan: finish(game.planRoads(t, sets, game.lanesOf(sets), { valley: true })) };
  }
  throw new Error(`no tile at ${x}, ${z}`);
}

test('U1 it looks up, goes round a bend in one piece and ends under the curb', () => {
  const p = roadUnderlay([[0, 0, 50, 0, 6], [50, 0, 85, 35, 6], [200, 0, 200, 40, 4]], 0, 0);
  assert.equal(p.indices.length, 18);
  for (let n = 0; n < p.indices.length; n += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => p.indices[n + k] * 3), v = p.positions;
    assert.ok((v[b + 2] - v[a + 2]) * (v[c] - v[a]) - (v[b] - v[a]) * (v[c + 2] - v[a + 2]) > 0, 'a face looks down');
  }
  const on = roadGrid({ parts: [p], origin: { x: 0, y: 0, z: 0 } }, () => true);
  for (const r of [-5.5, -3, 0, 3, 5.5]) assert.ok(on(50 + r * Math.sin(-Math.PI / 8), r * Math.cos(Math.PI / 8)), `nothing in the bend ${r} m out`);
  assert.ok(!on(20, 6.5) && !on(200 + 4.5, 20), 'it looks out beside the road');
});

test('U2 on Warm Springs Road no desert shows between the pieces of a street', () => {
  const bare = [];
  let shut = 0, asked = 0;
  for (const [x, z] of [[2590, 6390], [2590, 6410]]) {
    const { t, plan } = planAt(x, z), [cx, cz] = [(t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2];
    // (between two freeway ramps that run together there is a wedge of ground, as there should be)
    const [street, under, any] = [roadGrid(plan.drawn, (m) => m.startsWith('road/') || m === 'corner'), roadGrid({ ...plan.drawn, parts: [plan.under] }, () => true), roadGrid(plan.drawn, () => true)];
    for (let px = t.x0 + 5; px < t.x1 - 5; px += 0.7) for (let pz = t.z0 + 0.3; pz < t.z1 - 0.3; pz += 0.7) {
      const [lx, lz] = [px - cx, pz - cz];
      if (street(lx, lz)) { asked++; continue; }
      // a slit: nothing drawn, and the street on both sides of it
      const slit = [[0.5, 0], [0, 0.5], [0.35, 0.35], [0.35, -0.35]].some(([a, b]) => street(lx + a, lz + b) && street(lx - a, lz - b));
      if (slit && !any(lx, lz)) under(lx, lz) ? shut++ : bare.push(`${px.toFixed(1)},${pz.toFixed(1)}`);
    }
    for (let i = 1; i < plan.under.positions.length; i += 3) assert.ok(plan.under.positions[i] < -0.03);
  }
  assert.ok(asked > 100000, `${asked} spots`);
  assert.deepEqual(bare, []);
  assert.ok(shut > 3, `${shut} slits`);
});
