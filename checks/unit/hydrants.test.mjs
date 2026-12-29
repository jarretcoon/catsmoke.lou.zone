// The fire hydrants of the true-size streets (src/districts/hydrantPlan.ts, hydrantKit.ts, src/gushers.ts): where they stand, and what happens to one that is run over.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf([], '?map=real', ['districts/roadPlan.ts', 'districts/laneClear.ts', 'districts/stripTiles.ts', 'metro/cells.ts', 'gushers.ts', 'world/hydrants.ts']);
const read = (area, pick = /^e.*\.json$/) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const finish = (steps) => {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
};
/** Asserts that every hydrant of a tile stands clear, and gives their number. */
function clear(tile, sets, shared, options) {
  const plan = finish(game.planRoads(tile, sets, shared, options));
  const [cx, cz] = [(tile.x0 + tile.x1) / 2, (tile.z0 + tile.z1) / 2];
  const all = plan.hydrants;
  for (const [i, h] of all.entries()) {
    const at = `${tile.id} (${(h.x + cx).toFixed(1)}, ${(h.z + cz).toFixed(1)})`;
    assert.ok(!shared.blocks(h.x + cx, h.z + cz, 0.1), `a hydrant in a lane: ${at}`);
    assert.ok(!shared.paved(h.x + cx, h.z + cz, 0.2), `a hydrant on the asphalt: ${at}`);
    assert.ok(all.slice(i + 1).every((o) => Math.hypot(o.x - h.x, o.z - h.z) > 50), `two hydrants side by side: ${at}`);
    // (where a road splits, the map of the pavement is up to a metre and a half out)
    assert.ok(shared.paved(h.dot[0] + cx, h.dot[2] + cz, 1.5), `the reflector is not on the road: ${at}`);
  }

  return all.length;
}

test('H1 the Strip: hydrants behind the curbs, in nobody\'s way, about a block apart', () => {
  const sets = game.oneOwner(game.oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip')), read('strat'));
  const shared = game.lanesOf(sets);
  const n = game.stripTiles(2300).filter((t) => t.x0 <= 0 && t.x1 > 0).map((t) => clear(t, sets, shared)).reduce((a, b) => a + b, 0);
  assert.ok(n > 60, `${n} hydrants along the Boulevard`);
});

test('H2 the valley: hydrants at the corners of its streets', () => {
  const file = JSON.parse(fs.readFileSync('data/metro/c2_3.json', 'utf8'));
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const sets = [game.streetsOf(file)];
  const shared = game.lanesOf(sets);
  const n = game.roadTiles(index, file.cell).filter((t) => !t.freeways).slice(0, 4).map((t) => clear(t, sets, shared, { valley: true })).reduce((a, b) => a + b, 0);
  assert.ok(n > 10, `${n} hydrants in four blocks`);
});

test('H3 a car reaches what lies in its way within the frame, and nothing beside it', () => {
  const over = (hx, hz, speed) => game.runsOver(0, 0, 0, speed, 2.2, 0.95, hx, hz, 0.033); // (nose to +z)
  assert.ok(over(0.5, 2.3, 10) && over(-1.1, 0, 10));
  assert.ok(over(0, 4, 40) && !over(0, 4, 10));
  assert.ok(!over(1.4, 2, 10));
  assert.ok(over(0, -3.4, -30) && !over(0, -3.4, 30));
});

test('H4 one that is run over gushes, throws Lou up, and stands there again when nobody looks', () => {
  const lou = new game.THREE.Vector3(50, 0, 0);
  const said = [];
  let up = 0;
  const g = new game.Gushers({ scene: new game.THREE.Scene(), lou, blaze: { gush() {} }, shake() {}, broke: () => said.push('broke'), lift: (vy) => ((up = vy), true) });
  const h = { x: 0, y: 0.15, z: 5, yaw: 0, off: false, show(on) { this.there = on; }, box: { minX: -0.2, maxX: 0.2, minZ: 4.8, maxZ: 5.2, minY: 0.15, topY: 1.01, isWall: false } };
  game.hydrants.add([h]);
  const drive = (speed) => g.plough(0, 0.1, 2.6, 0, speed, 2.2, 0.95, 0.016);
  assert.equal(drive(3), false); // it stops against it
  assert.equal(h.off, false);
  assert.equal(drive(12), true);
  assert.deepEqual([h.off, h.there, h.box.topY < 0.15, said.length, g.going.length], [true, false, true, 1, 1]);
  assert.equal(drive(12), false);
  for (let i = 0; i < 60; i++) g.update(1 / 30, 1);
  assert.equal(up, 0);
  lou.set(0.2, 0.15, 5);
  g.update(1 / 30, 1);
  assert.ok(up > 12 && up < 22, `${up} m/s`);
  for (let i = 0; i < 100; i++) g.update(1, 1);
  assert.ok(h.off, 'mended before his eyes');
  lou.set(400, 0, 0);
  g.update(1, 1);
  assert.deepEqual([h.off, h.there, h.box.topY, g.going.length], [false, true, 0.15 + 0.86, 0]);
});
