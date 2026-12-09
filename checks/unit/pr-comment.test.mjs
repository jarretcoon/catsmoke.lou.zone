// The PR comment of the game check (scripts/pr-comment.mjs). GitHub refuses a comment over 65,536 characters ("GraphQL: Body is too long"):
// it failed the "Post snapshots" job on #225 and #226, because every view is one table row and there are 535 views.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { COMMENT_LIMIT, buildComment } from '../../scripts/pr-comment.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GITHUB_MAX = 65536;
const RUN = 'https://github.com/jarretcoon/catsmoke.lou.zone/actions/runs/47617124481';
const PR_IMG = 'https://raw.githubusercontent.com/jarretcoon/catsmoke.lou.zone/0123456789abcdef0123456789abcdef01234567/pr-226';
const MAIN_IMG = 'https://raw.githubusercontent.com/jarretcoon/catsmoke.lou.zone/0123456789abcdef0123456789abcdef01234567/main';

const views = (n, over = () => 0) =>
  Array.from({ length: n }, (_, i) => ({ id: `view-${String(i).padStart(4, '0')}`, label: `Strip view number ${i}, looking north`, calls: 1000 + i + over(i), maxCalls: 1000 + i, mean: 80.5 + (i % 40), blownPct: 1.25 }));
const metrics = (n, extra = {}) => ({ ok: true, failures: [], warnings: [], loadSeconds: 12.3, firstLoadKB: 2100, firstLoadWireKB: 900, totalKB: 30500, shards: [], views: views(n), ...extra });
const rowIds = (text) => [...text.matchAll(/^\| \*\*Strip view number (\d+),/gm)].map((m) => Number(m[1]));
const build = (m, base = null, extra = {}) => buildComment({ m, base, prImg: PR_IMG, mainImg: base ? MAIN_IMG : '-', runUrl: RUN, ...extra });

test('P1 a run with 535 views and a main baseline: the full table is over 200,000 characters, the comment stays under the limit and says what it left out', () => {
  const m = metrics(535);
  const base = metrics(535, { views: views(535, () => 0) });
  const whole = build(m, base, { limit: Infinity });
  assert.ok(whole.length > 200000, `the whole table is only ${whole.length} characters: this test would not prove anything`);
  const text = build(m, base);
  assert.ok(text.length <= COMMENT_LIMIT, `${text.length} characters`);
  assert.ok(COMMENT_LIMIT < GITHUB_MAX - 4000, 'the limit leaves GitHub a margin');
  assert.ok(text.startsWith('<!-- catsmoke-check -->\n## 🐈 Game check: ✅ passed\n'), 'the marker the workflow looks for comes first, then the summary');
  const shown = rowIds(text);
  assert.ok(shown.length > 50 && shown.length < 535, `${shown.length} rows shown`);
  assert.match(text, new RegExp(`\\n${535 - shown.length} more views in the run: ${RUN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n`));
  assert.equal(text.split('| View | main | this PR |').length, 2, 'one table header');
  // Whole rows only: every row has its three cells and its two pictures.
  for (const row of text.split('\n').filter((l) => l.startsWith('| **'))) assert.ok(/^\| .+ \| <img src="[^"]+" width="320"> \| <img src="[^"]+" width="320"> \|$/.test(row), row);
  // Postcard order is kept among the rows shown.
  assert.deepEqual(shown, [...shown].sort((a, b) => a - b));
  assert.ok(text.endsWith('</sub>\n'), 'the notes end the comment');
});

test('P2 when rows must go, the views over budget and the views changed since main stay, the untouched ones go', () => {
  const m = metrics(800, { ok: false, failures: ['one view is over its draw-call budget'], views: views(800, (i) => (i >= 700 && i < 704 ? 500 : 0)) });
  const base = metrics(800, { views: views(800) });
  base.views[650].calls += 7; // changed since main, not over budget
  m.views[650].calls = base.views[650].calls - 7;
  const text = build(m, base);
  assert.ok(text.length <= COMMENT_LIMIT);
  const shown = new Set(rowIds(text));
  assert.ok(shown.size < 800);
  for (const i of [700, 701, 702, 703]) assert.ok(shown.has(i), `over-budget view ${i} must be shown`);
  assert.ok(shown.has(650), 'a changed view must be shown');
  assert.equal([...text.matchAll(/ ❌ \(budget/g)].length, 4, 'the four over-budget marks are all there');
  assert.ok(![...shown].every((i) => i < shown.size), 'it did not just cut the end off: the important rows came first');
  assert.match(text, /## 🐈 Game check: ❌ 1 problem\n/);
});

test('P3 a huge failure text or thousands of problems cannot push the table out or the comment over the limit', () => {
  const failures = ['x'.repeat(200000), ...Array.from({ length: 5000 }, (_, i) => `Problem number ${i}: a view is darker than it was on main, and the draw calls are up`)];
  const m = metrics(535, { ok: false, failures, warnings: Array.from({ length: 300 }, (_, i) => `warning ${i}`) });
  const text = build(m);
  assert.ok(text.length <= COMMENT_LIMIT, `${text.length} characters`);
  assert.ok(rowIds(text).length >= 20, 'the table still gets its room');
  assert.match(text, /- … \d+ more problems in the run: https:/);
  assert.match(text, /## 🐈 Game check: ❌ 5001 problems\n/);
  const first = text.split('\n').find((l) => l.startsWith('- ❌ xxx'));
  assert.ok(first.length <= 2000 && first.endsWith('…'), 'one long problem is cut, with an ellipsis');
});

test('P4 a small run is not changed: every view, the old order, no "more" line', () => {
  const text = build(metrics(8, { shards: [{ shard: '1/10', wallSeconds: 600, result: 'passed' }, { shard: '2/10', wallSeconds: null, result: 'cancelled' }] }));
  assert.deepEqual(rowIds(text), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.ok(!/more views in the run/.test(text) && !/more problems/.test(text));
  assert.match(text, /Shards: 1\/10 10\.0 min · 2\/10 cancelled\n/);
  assert.match(text, /\| View \| this PR \|\n\|:--\|:--:\|\n/);
});

test('P5 the limit is honoured whatever the input: long labels, a long run URL, a tiny limit', () => {
  const m = metrics(535, { views: views(535).map((v) => ({ ...v, label: v.label + ' ' + 'long label '.repeat(20) })) });
  const longRun = `${RUN}?${'q=1&'.repeat(150)}`;
  const text = buildComment({ m, base: null, prImg: PR_IMG, mainImg: '-', runUrl: longRun });
  assert.ok(text.length <= COMMENT_LIMIT, `${text.length} characters`);
  assert.ok(rowIds(text).length >= 1);
  for (const limit of [3000, 1200, 400]) assert.ok(build(metrics(535), null, { limit }).length <= limit, `limit ${limit}`);
  assert.ok(build(metrics(535), null, { limit: 3000 }).includes('more views in the run'));
});

test('P6 the script itself (what the workflow runs): metrics files whose whole comment would be over 200,000 characters give a comment GitHub accepts', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-comment-'));
  try {
    const m = path.join(dir, 'metrics.json');
    const b = path.join(dir, 'main-metrics.json');
    fs.writeFileSync(m, JSON.stringify(metrics(535)));
    fs.writeFileSync(b, JSON.stringify(metrics(535)));
    assert.ok(fs.statSync(m).size > 50000);
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('NODE_TEST')));
    const out = execFileSync(process.execPath, ['scripts/pr-comment.mjs', m, b, PR_IMG, MAIN_IMG, RUN], { cwd: ROOT, encoding: 'utf8', env, maxBuffer: 10 * 1024 * 1024 });
    assert.ok(out.length <= COMMENT_LIMIT && out.length < GITHUB_MAX, `${out.length} characters`);
    assert.ok(out.startsWith('<!-- catsmoke-check -->'));
    assert.match(out, /\d+ more views in the run: https:/);
    // Without a baseline, as on the first run of a new branch.
    const noBase = execFileSync(process.execPath, ['scripts/pr-comment.mjs', m, '-', PR_IMG, '-', RUN], { cwd: ROOT, encoding: 'utf8', env, maxBuffer: 10 * 1024 * 1024 });
    assert.ok(noBase.length <= COMMENT_LIMIT);
    assert.match(noBase, /\| View \| this PR \|/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
