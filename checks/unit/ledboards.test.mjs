// The moving LED signs (src/districts/ledPlan.ts) and the traced letters (src/districts/glyphTrace.ts): the parts that need no browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHANGE_S, LOOP_S, PAD, pack, showing } from '../../src/districts/ledPlan.ts';
import { trace } from '../../src/districts/glyphTrace.ts';

test('pages are packed apart from each other and inside the picture', () => {
  const sizes = [[300, 200], [300, 200], [180, 500], [600, 60], [600, 60], [90, 90]];
  const { boxes, w, h } = pack(sizes, 1024);
  assert.equal(boxes.length, sizes.length);
  boxes.forEach((a, i) => {
    assert.deepEqual([a.w, a.h], sizes[i]);
    assert.ok(a.x >= PAD && a.y >= PAD && a.x + a.w + PAD <= w && a.y + a.h + PAD <= h, `page ${i} inside`);
    boxes.slice(i + 1).forEach((c, j) => {
      const apart = a.x + a.w + 2 * PAD <= c.x || c.x + c.w + 2 * PAD <= a.x || a.y + a.h + 2 * PAD <= c.y || c.y + c.h + 2 * PAD <= a.y;
      assert.ok(apart, `pages ${i} and ${i + 1 + j} keep their distance`);
    });
  });
  assert.throws(() => pack([[1100, 10]], 1024), /does not fit/);
});

test('a sign holds a page, changes to the next, and comes round', () => {
  assert.deepEqual(showing(0, 3, 7, 0), { page: 0, next: 1, change: 0 });
  assert.deepEqual(showing(7 - CHANGE_S - 0.01, 3, 7, 0).change, 0);
  const mid = showing(7 - CHANGE_S / 2, 3, 7, 0);
  assert.equal(mid.page, 0);
  assert.ok(Math.abs(mid.change - 0.5) < 1e-6);
  assert.deepEqual(showing(7, 3, 7, 0), { page: 1, next: 2, change: 0 });
  assert.equal(showing(14, 3, 7, 0).next, 0);
  assert.deepEqual(showing(999, 1, 7, 0), { page: 0, next: 0, change: 0 });
});

test('the clock can start again without any sign jumping', () => {
  for (const hold of [6, 7, 8]) for (let n = 1; n <= 6; n++) assert.equal(LOOP_S % (hold * n), 0, `${n} pages of ${hold} s`);
});

test('a letter O is traced as one outline with one hole', () => {
  const n = 40;
  const alpha = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x - 19.5, y - 19.5);
    alpha[y * n + x] = Math.round(255 * Math.min(1, Math.max(0, Math.min(16.5 - d, d - 7.5))));
  }
  const found = trace(alpha, n, n);
  assert.equal(found.length, 1);
  assert.equal(found[0].holes.length, 1);
  for (const [x, y] of found[0].outer) assert.ok(Math.abs(Math.hypot(x - 19.5, y - 19.5) - 16) < 0.6);
  for (const [x, y] of found[0].holes[0]) assert.ok(Math.abs(Math.hypot(x - 19.5, y - 19.5) - 8) < 0.6);
  assert.ok(found[0].outer.length < 60, 'thinned');
});

test('letters that touch the edge and two letters side by side', () => {
  const w = 20;
  const h = 8;
  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (const [a, b] of [[0, 6], [10, 20]]) for (let x = a; x < b; x++) alpha[y * w + x] = 255;
  const found = trace(alpha, w, h);
  assert.equal(found.length, 2);
  assert.ok(found.every((o) => o.holes.length === 0 && o.outer.length === 4 || o.outer.length <= 9));
});
