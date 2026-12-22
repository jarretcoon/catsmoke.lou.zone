// The small Game check: which run a change gets (scripts/check-plan.mjs), the golden views, and the first-load proof
// (scripts/true-size.mjs). node --test checks/unit/check-plan.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { FULL_SHARDS, GOLDEN_SHARDS, labFiles, planCheck } from '../../scripts/check-plan.mjs';
import { loadPostcards, viewsFor } from '../../scripts/postcards-config.mjs';
import { firstLoadProblems, staticClosure } from '../../scripts/true-size.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const files = { s1: 36, 's1-life': 6, s2: 48, 's2-life': 2 };
const pr = (...changed) => planCheck({ event: 'pull_request', changed, files });
const names = (p) => p.lab.map((l) => l.name);

test('a pull request of true-size files takes the small run', () => {
  const p = pr('src/districts/s1Trees.ts', 'checks/unit/x.test.mjs');
  assert.equal(p.mode, 'golden');
  assert.equal(p.count, GOLDEN_SHARDS);
  assert.deepEqual(p.shards, [1, 2, 3]);
  assert.deepEqual(names(p), ['s1-1', 's1-2', 's1-life']);
  assert.deepEqual(p.lab[1], { flag: 's1', views: 's1', part: '2/2', name: 's1-2' });
});

test('any other file, a push, a manual run and an unknown change take the full run', () => {
  for (const p of [
    pr('src/districts/s1Trees.ts', 'src/main.ts'),
    pr('src/world/strip.ts'),
    pr('src/streaming/loader.ts'),
    pr('checks/golden.json'),
    pr('checks/postcards.d/new.json'),
    pr('scripts/check-plan.mjs'),
    pr('notes/src/districts/a.ts'),
    pr(),
    planCheck({ event: 'push', changed: ['src/districts/s1Trees.ts'], files }),
    planCheck({ event: 'workflow_dispatch', changed: [], files }),
  ]) {
    assert.equal(p.mode, 'full');
    assert.equal(p.count, FULL_SHARDS);
    assert.deepEqual(p.lab, []);
  }
});

test('lab views follow the touched districts', () => {
  assert.deepEqual(names(pr('src/districts/s2TownSquare.district.ts')), ['s2-1', 's2-2', 's2-life']);
  assert.deepEqual(names(pr('checks/rebuild-lab/s2-life.json')), ['s2-life']);
  assert.deepEqual(names(pr('checks/unit/a.test.mjs')), []);
  // shared helpers, the map data and the generic buildings can change any district
  for (const f of ['src/districts/shifted.ts', 'data/osm/manifest.json', 'src/world/realBuildings.ts']) assert.equal(pr(f).lab.length, 6, f);
  // a new district without lab views is said out loud, not silently skipped
  const p = pr('src/districts/heroNew.district.ts');
  assert.deepEqual(p.lab, []);
  assert.match(p.notes[0], /heroNew/);
});

test('a manual golden run takes the lab views asked for', () => {
  const p = planCheck({ event: 'workflow_dispatch', changed: [], mode: 'golden', lab: 's2', files });
  assert.equal(p.mode, 'golden');
  assert.deepEqual(names(p), ['s2-1', 's2-2', 's2-life']);
});

test('the lab view files of the repository are found', () => {
  const f = labFiles(ROOT);
  assert.ok(f.s1 > 0 && f.s2 > 0);
});

test('every golden view exists, and they are about forty', () => {
  const cfg = loadPostcards(ROOT);
  const golden = viewsFor(ROOT, cfg, 'golden');
  assert.ok(golden.length >= 30 && golden.length <= 50, `${golden.length} views`);
  assert.equal(golden[0].id, cfg.views[0].id, 'the new-game view comes first');
  assert.equal(viewsFor(ROOT, cfg, 'full'), cfg.views);
});

const build = (mainModules, extra = {}) => ({
  'assets/index.js': { isEntry: true, imports: ['assets/shared.js'], modules: ['src/main.ts'] },
  'assets/shared.js': { isEntry: false, imports: [], modules: mainModules },
  'assets/s1.district.js': { isEntry: false, imports: ['assets/shared.js'], modules: ['src/districts/s1.district.ts'] },
  ...extra,
});

test('the first-load proof passes when true-size files stay lazy', () => {
  const b = build(['src/world/strip.ts']);
  assert.deepEqual(staticClosure(b), ['assets/index.js', 'assets/shared.js']);
  assert.deepEqual(firstLoadProblems({ live: b, check: b, requested: ['index.html', 'assets/index.js', 'assets/shared.js'] }), []);
});

test('the first-load proof fails on a true-size file in the first load, or when it can prove nothing', () => {
  const good = build(['src/world/strip.ts']);
  const bad = build(['src/districts/s1Trees.ts']);
  const requested = ['assets/index.js', 'assets/shared.js'];
  assert.match(firstLoadProblems({ live: bad, check: good, requested }).join('\n'), /First load \(live build\): assets\/shared\.js holds src\/districts\/s1Trees\.ts/);
  assert.match(firstLoadProblems({ live: good, check: bad, requested }).join('\n'), /Default page: assets\/shared\.js holds/);
  // fetched later by the default page (not a static import): still an offence
  assert.equal(firstLoadProblems({ live: good, check: good, requested: [...requested, 'assets/s1.district.js'] }).length, 1);
  assert.equal(firstLoadProblems({ live: null, check: good, requested }).length, 1);
  assert.ok(firstLoadProblems({ live: good, check: good, requested: ['index.html'] }).length > 0);
  const none = { 'assets/index.js': { isEntry: true, imports: [], modules: ['src/main.ts'] } };
  assert.match(firstLoadProblems({ live: none, check: none, requested }).join('\n'), /proves nothing/);
});
