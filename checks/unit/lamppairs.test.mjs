// Street lamps that stood side by side (src/districts/verge.ts pairPosts): every road plants its own, so a divided street had two rows down one median.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf([], '?map=real', ['districts/roadPlan.ts', 'districts/laneClear.ts', 'districts/stripTiles.ts', 'districts/verge.ts', 'metro/cells.ts']);
const finish = (steps) => {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
};
/** A lamp post at x, z with its arm to the side `to` (along x). */
const post = (id, x, z, to, more = {}) => ({ id, kind: 'pole', at: [x, 0, z], lamp: [x + to * 2.4, 10, z], height: 10.5, ...more });
const paired = (posts, masts) => game.pairPosts({ entities: posts, parts: posts.map((e) => ({ id: `${e.id}/steel`, entity: e.id, positions: [e.at[0], 0, e.at[2]] })), colliders: [] }, masts);

test('two lamps back to back become one post with two arms, and its steel goes with it', () => {
  const { entities, parts } = paired([post('a', 0, 0, -1), post('b', 1, 6, 1)]);
  assert.deepEqual(entities.map((e) => e.at), [[0, 0, 0], [0, 0, 0]]);
  assert.deepEqual(entities.map((e) => Math.sign(e.lamp[0])), [-1, 1]);
  assert.deepEqual(parts[1].positions, [0, 0, 0]);
});

test('of two that light the same way one is left, a third never joins a pair, and a post beside a signal\'s own lamp goes', () => {
  assert.deepEqual(paired([post('a', 0, 0, 1), post('b', 0.5, 4, 1)]).entities.map((e) => e.id), ['a']);
  assert.deepEqual(paired([post('a', 0, 0, -1), post('b', 1, 6, 1), post('c', 1, 3, 1)]).entities.map((e) => e.id), ['a', 'b']);
  assert.deepEqual(paired([post('a', 0, 0, 1)], [post('mast', 1, 1, -1)]).entities, []);
});

test('the lamps of a narrow street\'s two curbs stay, and so do two on different levels', () => {
  const across = [post('a', 0, 0, 1), post('b', 9, 0, -1)];
  assert.deepEqual(paired(across).entities, across);
  const levels = [post('a', 0, 0, 1), post('b', 0, 1, 1, { at: [0, 7, 1] })];
  assert.deepEqual(paired(levels).entities, levels);
});

test('along the Strip and in the valley no two posts stand together', () => {
  const read = (area, pick = /^e.*\.json$/) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
  const strip = game.oneOwner(game.oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip')), read('strat'));
  const cell = JSON.parse(fs.readFileSync('data/metro/c-2_3.json', 'utf8'));
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const valley = [game.streetsOf(cell)];
  const plans = [
    ...game.stripTiles(2300).filter((t) => t.x0 <= 0 && t.x1 > 0).slice(0, 3).map((t) => [t, strip, game.lanesOf(strip), { life: false }]),
    ...game.roadTiles(index, cell.cell).slice(0, 4).map((t) => [t, valley, game.lanesOf(valley), { valley: true, life: false }]),
  ].map((a) => finish(game.planRoads(...a)));
  let twins = 0;
  for (const { entities } of plans) {
    const posts = entities.filter((e) => e.kind === 'pole' && e.lamp && !e.curb && !/signal/.test(e.id));
    assert.ok(posts.length > 15, `${posts.length} lamps`);
    for (const [i, p] of posts.entries()) for (const q of posts.slice(0, i)) {
      const m = Math.hypot(p.at[0] - q.at[0], p.at[2] - q.at[2]);
      if (m < 0.01) twins++;
      else assert.ok(m > 6 || Math.abs(p.at[1] - q.at[1]) > 2, `${p.id} and ${q.id} stand ${m.toFixed(1)} m apart at ${p.at.map(Math.round)}`);
    }
  }
  assert.ok(twins > 20, `${twins} posts with two arms`);
});
