// The small Game check: which run a change gets (scripts/check-plan.mjs), the golden views, and the first-load proof
// (scripts/true-size.mjs). node --test checks/unit/check-plan.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { FULL_SHARDS, GOLDEN_SHARDS, importGraph, importsOf, labFiles, planCheck } from '../../scripts/check-plan.mjs';
import { loadPostcards, viewsFor } from '../../scripts/postcards-config.mjs';
import { firstLoadProblems, staticClosure } from '../../scripts/true-size.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const files = { s1: 36, 's1-life': 6, s2: 48, 's2-life': 2 };
const d = (name) => `src/districts/${name}`;
/** Who imports whom: two districts, a helper each, one they share, and the strip-wide district that loads S1. */
const graph = new Map([
  [d('s1Boulevard.district.ts'), [d('s1Kit.ts'), d('s1Trees.ts'), d('shifted.ts')]],
  [d('s2TownSquare.district.ts'), [d('s2Kit.ts'), d('shifted.ts')]],
  [d('strip.district.ts'), [d('s1Boulevard.district.ts'), d('stripKit.ts')]],
  [d('heroNew.district.ts'), []],
  [d('s1Kit.ts'), [d('s1Deep.ts')]],
  [d('s1Deep.ts'), []],
  [d('s2Kit.ts'), []],
  [d('s1Trees.ts'), []],
  [d('shifted.ts'), []],
  [d('stripKit.ts'), []],
  [d('menu.ts'), []],
  [d('lonely.ts'), []],
  ['src/main.ts', [d('menu.ts')]],
]);
const pr = (...changed) => planCheck({ event: 'pull_request', changed, files, graph });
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
  // a helper only one district imports (through another helper too) is that district's
  assert.deepEqual(names(pr('src/districts/s1Deep.ts')), ['s1-1', 's1-2', 's1-life']);
  assert.deepEqual(names(pr('src/districts/s2Kit.ts')), ['s2-1', 's2-2', 's2-life']);
  // shared helpers, the map data and the generic buildings can change any district; so can a file the graph cannot place:
  // one nothing imports, one the rest of the game imports, one that is gone
  for (const f of ['src/districts/shifted.ts', 'data/osm/manifest.json', 'src/world/realBuildings.ts', 'src/districts/lonely.ts', 'src/districts/menu.ts', 'src/districts/gone.ts']) assert.equal(pr(f).lab.length, 6, f);
  assert.equal(planCheck({ event: 'pull_request', changed: ['src/districts/s2Kit.ts'], files }).lab.length, 6, 'no graph');
  // a new district without lab views is said out loud, not silently skipped
  const p = pr('src/districts/heroNew.district.ts');
  assert.deepEqual(p.lab, []);
  assert.match(p.notes[0], /heroNew/);
});

test('a strip-wide view runs for what the strip loads, and not for what it does not', () => {
  const wide = { ...files, strip: 3 };
  const of = (...changed) => names(planCheck({ event: 'pull_request', changed, files: wide, graph }));
  assert.deepEqual(of('src/districts/s1Kit.ts'), ['s1-1', 's1-2', 's1-life', 'strip']);
  assert.deepEqual(of('src/districts/stripKit.ts'), ['strip']);
  assert.deepEqual(of('src/districts/s2Kit.ts'), ['s2-1', 's2-2', 's2-life']);
});

test('the imports that load code are read, type-only ones are not', () => {
  const source = [
    "import * as THREE from 'three';",
    "import './side.ts';",
    "import type { A } from './types.ts';",
    "export type { B } from './more-types.ts';",
    "import {",
    "  one,",
    "  type Two,",
    "} from '../world/one';",
    "export * from './star.ts';",
    "// import { old } from './gone.ts';",
    "const lazy = () => import('./lazy.ts');",
  ].join('\n');
  assert.deepEqual(importsOf(source).sort(), ['../world/one', './lazy.ts', './side.ts', './star.ts']);
});

test("in the repository, Circus Circus's own files run its views only, and the road network runs everything", () => {
  const real = importGraph(ROOT);
  const all = labFiles(ROOT);
  const plan = (...changed) => planCheck({ event: 'pull_request', changed, files: all, graph: real });
  assert.deepEqual(names(plan('src/districts/heroCircus.district.ts', 'src/districts/heroCircusFront.ts', 'src/districts/heroCircusMap.ts')), ['heroCircus']);
  // a kit many districts use still runs everything
  assert.equal(plan('src/districts/heroNynyKit.ts').lab.length, plan('src/districts/nothing-here.ts').lab.length);
  assert.equal(plan('checks/unit/roadgen-doors.test.mjs', 'src/world/roadgen/network.ts').mode, 'full');
});

test('a manual golden run takes the lab views asked for', () => {
  const p = planCheck({ event: 'workflow_dispatch', changed: [], mode: 'golden', lab: 's2', files });
  assert.equal(p.mode, 'golden');
  assert.deepEqual(names(p), ['s2-1', 's2-2', 's2-life']);
});

test('the plan job checks src out: without it no file can be placed and every lab view runs', () => {
  const yml = fs.readFileSync(`${ROOT}.github/workflows/check.yml`, 'utf8').replaceAll('\r\n', '\n');
  const job = yml.slice(yml.indexOf('\n  plan:'), yml.indexOf('\n  shard:'));
  assert.match(job, /sparse-checkout: \|\n(?: {12}.+\n)*? {12}src\n/);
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

test('a change to the night ground light has the ground measured, on a full run too', () => {
  const withNight = { ...files, 'stripRoads-dark': 4 };
  for (const f of ['src/vegasWorld.ts', 'src/world/nightGround.ts']) {
    const p = planCheck({ event: 'pull_request', changed: [f], files: withNight });
    assert.ok(names(p).includes('stripRoads-dark'), f);
  }
  assert.equal(planCheck({ event: 'pull_request', changed: ['src/vegasWorld.ts'], files: withNight }).mode, 'full');
  assert.ok(!names(planCheck({ event: 'pull_request', changed: ['src/main.ts'], files: withNight })).includes('stripRoads-dark'));
});
