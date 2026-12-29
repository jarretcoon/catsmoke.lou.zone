// The golf courses (scripts/golf.mjs, golf.district.ts): the baked layout is the map's, nothing grows where the ball runs, and the clubhouse serves.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GOLF, golf, golfText } from '../../scripts/golf.mjs';
import { COURSES, courseAt, inside, isCartPath } from '../../src/world/golfCourses.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const made = golf();

test('data/street/golf.json is up to date', () => {
  assert.equal(fs.readFileSync(GOLF, 'utf8').replace(/\r\n/g, '\n'), golfText(made), 'run node scripts/golf.mjs');
});

test('each course has its holes and its trees: eighteen of them, nine short ones at the golf center', () => {
  assert.deepEqual(made.map((c) => c.id), COURSES.map((c) => c.id));
  for (const c of made) {
    const short = c.id === 'las-vegas';
    assert.ok(c.pins.length >= (short ? 9 : 18), `${c.id}: ${c.pins.length} flags`);
    assert.ok(c.fairway.length >= (short ? 9 : 16), `${c.id}: ${c.fairway.length} fairways`);
    assert.ok(c.trees.length > (short ? 250 : 1000), `${c.id}: ${c.trees.length} trees`);
    assert.ok(c.carts.length >= 3, `${c.id}: ${c.carts.length} carts`);
  }
});

test('no tree or stone on a fairway, a green, a tee, or a cart path', () => {
  for (const [i, c] of made.entries()) {
    const play = [...c.fairway, ...c.green, ...c.tee, ...c.bunker].map((p) => p.o);
    for (const [, x, z] of c.trees) {
      assert.ok(inside(x, z, COURSES[i].ring), `${c.id}: a tree outside at ${x}, ${z}`);
      assert.ok(!play.some((o) => inside(x, z, o)), `${c.id}: a tree in play at ${x}, ${z}`);
    }
    for (const [x, z] of [...c.trees.map((t) => t.slice(1)), ...c.stones]) for (const p of c.paths) for (const [u, v] of p) assert.ok(Math.hypot(x - u, z - v) > 1.3, `${c.id}: something on the cart path at ${x}, ${z}`);
  }
});

test('cart paths are no roads, the drive to the clubhouse is one', () => {
  const pts = [[-300, 3600], [-310, 3610], [-320, 3620]];
  assert.ok(courseAt(-310, 3610));
  assert.ok(isCartPath({ cls: 'service', tags: { access: 'private' }, pts }));
  assert.ok(!isCartPath({ cls: 'service', tags: { oneway: 'yes', service: 'driveway' }, pts }));
  assert.ok(!isCartPath({ cls: 'service', tags: { access: 'private' }, pts: [[0, 0], [1, 1], [2, 2]] }));
});

test('the clubhouse serves at its bar and its shop, and there are carts to take', async () => {
  const d = await solidsOf(['golf']);
  const b = d.builders.get('golf-bali-hai');
  for (const label of ['Bali Hai Tiki Bar', 'Bali Hai Golf Shop']) {
    const s = b.shopSpots.find((q) => q.label === label);
    assert.ok(s, `no ${label}`);
    assert.ok(Math.hypot(s.position.x + 248, s.position.z - 3534) < 60, `${label} is at ${s.position.x}, ${s.position.z}`);
  }
  assert.equal(d.builders.size, 3);
});
