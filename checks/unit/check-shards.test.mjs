// How the Game check deals its views over the machines (scripts/check-report.mjs shardViews), and which of the new map's own
// files take the small run (scripts/true-size.mjs). node --test checks/unit/check-shards.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { planCheck } from '../../scripts/check-plan.mjs';
import { shardViews } from '../../scripts/check-report.mjs';
import { loadPostcards, viewsFor } from '../../scripts/postcards-config.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const deal = (views, n, seconds, head) => Array.from({ length: n }, (_, k) => shardViews(views, { i: k + 1, n }, seconds, head));
const ids = (list) => list.map((v) => v.id);
const total = (list, seconds) => list.reduce((a, v) => a + seconds[v.id], 0);

// every third view is slow, as some corners of the Strip are: dealt round-robin over three machines, one machine gets them all
const views = Array.from({ length: 12 }, (_, k) => ({ id: `v${k}` }));
const seconds = Object.fromEntries(views.map((v, k) => [v.id, k % 3 === 0 ? 90 : 30]));

test('without times the views are dealt round-robin, as before', () => {
  assert.deepEqual(deal(views, 3).map(ids)[0], ['v0', 'v3', 'v6', 'v9']);
});

test('with times the machines finish together, and every view runs exactly once', () => {
  const shards = deal(views, 3, seconds);
  assert.deepEqual(shards.flatMap(ids).sort(), ids(views).sort());
  const loads = shards.map((s) => total(s, seconds));
  assert.ok(Math.max(...loads) - Math.min(...loads) <= 30, `loads ${loads}`);
  for (const s of shards) assert.deepEqual(ids(s), ids(views).filter((id) => ids(s).includes(id)), 'a machine keeps the order of the list');
});

test('the first machine takes fewer view seconds, by what else it has to do', () => {
  const loads = deal(views, 3, seconds, 120).map((s) => total(s, seconds));
  assert.ok(loads[0] < loads[1] && loads[0] < loads[2], `loads ${loads}`);
});

test('a view that has never been timed counts as a usual one', () => {
  const some = [...views, { id: 'new1' }, { id: 'new2' }];
  const shards = deal(some, 3, seconds);
  assert.deepEqual(shards.flatMap(ids).sort(), ids(some).sort());
  assert.equal(shards.filter((s) => ids(s).includes('new1') || ids(s).includes('new2')).length, 2, 'not both on one machine');
});

test('every view of the repository is dealt once, and the times file holds seconds', () => {
  const all = viewsFor(ROOT, loadPostcards(ROOT), 'full');
  const times = JSON.parse(fs.readFileSync(new URL('../view-seconds.json', import.meta.url), 'utf8')).seconds;
  assert.ok(Object.values(times).every((s) => Number.isFinite(s) && s > 0));
  assert.deepEqual(deal(all, 10, times, 1600).flatMap(ids).sort(), ids(all).sort());
});

test('a main run that a newer push cancelled leaves nothing waiting for a machine, and a pull request\'s check always reports', () => {
  const yml = fs.readFileSync(new URL('../../.github/workflows/check.yml', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const job = (name) => new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  \\w+:\\n|$)`).exec(yml)[1];
  const when = (name) => /^ {4}if: (.*)$/m.exec(job(name))[1];
  // a skipped required check counts as a pass, so only a push to main (which nothing is held back by) may skip it
  assert.equal(when('check'), "always() && !(github.event_name == 'push' && cancelled())");
  assert.match(when('report'), /^\$\{\{ !cancelled\(\) && /);
});

test('the new map\'s far view and the notes take the small run; files the old map loads do not', () => {
  const mode = (...changed) => planCheck({ event: 'pull_request', changed, files: {} }).mode;
  assert.equal(mode('src/realMap/farView.ts', 'README.md'), 'golden');
  for (const f of ['src/realMap/places.ts', 'src/realMap/streets.ts', 'src/realMap/water.ts', 'src/realMap/mapDrawing.ts', 'src/world/sphere/base.ts']) assert.equal(mode(f), 'full', f);
});
