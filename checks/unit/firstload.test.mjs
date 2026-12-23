// A file in src/world/ that uses the true-size map's code must not be in a chunk the default page loads: the chunk would bring that code along, and the
// Game check's first-load proof (scripts/true-size.mjs) only says so after a whole build and an hour of views.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const config = readFileSync('vite.config.ts', 'utf8');
const groups = [...config.matchAll(/\{ name: '([^']+)', test: \/((?:\\.|\[[^\]]*\]|[^/])+)\//g)].map((m) => ({ name: m[1], test: new RegExp(m[2]) }));
const files = readdirSync('src/world', { recursive: true }).map((f) => `src/world/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith('.ts'));
const usesNewMap = (f) => /^(?:import|export) (?!type\b)[^;]*?from '(?:\.\.?\/)+(?:districts|gameplay)\//m.test(readFileSync(f, 'utf8'));

test('the chunk groups are found in vite.config.ts', () => {
  assert.ok(groups.some((g) => g.name === 'districts' && g.test.test('src/world/casino.ts')));
  assert.ok(files.length > 50);
});

test('no file of src/world/ that uses the true-size map is in a chunk of the first load', () => {
  const caught = files.filter(usesNewMap);
  assert.ok(caught.length > 0, 'the search finds nothing: has the import style changed?');
  assert.deepEqual(caught.filter((f) => groups.some((g) => g.test.test(f))), []);
});
