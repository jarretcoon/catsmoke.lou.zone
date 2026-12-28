// A file in src/world/ that uses the true-size map's code must not be in a chunk the default page loads: the chunk would bring that code along, and the
// Game check's first-load proof (scripts/true-size.mjs) only says so after a whole build and an hour of views.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path/posix';
import { isTrueSize } from '../../scripts/true-size.mjs';

const config = readFileSync('vite.config.ts', 'utf8');
const groups = [...config.matchAll(/\{ name: '([^']+)', test: \/((?:\\.|\[[^\]]*\]|[^/])+)\//g)].map((m) => ({ name: m[1], test: new RegExp(m[2]) }));
const files = readdirSync('src/world', { recursive: true }).map((f) => `src/world/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith('.ts'));
const usesNewMap = (f) => /^(?:import|export) (?!type\b)[^;]*?from '(?:\.\.?\/)+(?:districts|gameplay|data\/(?:street|osm))\//m.test(readFileSync(f, 'utf8'));

test('the chunk groups are found in vite.config.ts', () => {
  assert.ok(groups.some((g) => g.name === 'districts' && g.test.test('src/world/casino.ts')));
  assert.ok(files.length > 50);
});

test('no file of src/world/ that uses the true-size map is in a chunk of the first load', () => {
  const caught = files.filter(usesNewMap);
  assert.ok(caught.length > 0, 'the search finds nothing: has the import style changed?');
  assert.deepEqual(caught.filter((f) => groups.some((g) => g.test.test(f))), []);
});

// (the rest of src/world/ that only the true-size map uses: a few hundred KB of drawing kits it needs in its first minute anyway)
test('rooms that wait behind a door are not in a chunk of the first load', () => {
  const first = new Set(['src/main.ts']);
  for (const f of first) for (const m of readFileSync(f, 'utf8').matchAll(/^(?:import|export) (?!type\b)(?:[^;']*? from )?'(\.[^']+)'/gm)) {
    const to = join(f, '..', m[1]);
    const file = [to, `${to}.ts`, `${to}/index.ts`].find((p) => p.endsWith('.ts') && existsSync(p));
    if (file) first.add(file);
  }
  const rooms = files.filter((f) => /Interior\.ts$|Rooms\.ts$/.test(f) && !first.has(f));
  assert.ok(rooms.length > 10, `only ${rooms.length} found`);
  assert.deepEqual(rooms.filter((f) => groups.some((g) => g.test.test(f))), [], 'add them to what the districts group leaves out in vite.config.ts');
});

test('nothing the first page imports, directly or through other files, is a file of the true-size map', () => {
  const from = new Map([['src/main.ts', null]]);
  for (const f of from.keys()) {
    for (const m of readFileSync(f, 'utf8').matchAll(/^(?:import|export) (?!type\b)(?:[^;']*? from )?'(\.[^']+)'/gm)) {
      const to = join(f, '..', m[1]);
      const file = [to, `${to}.ts`, `${to}/index.ts`].find((p) => p.endsWith('.ts') && existsSync(p));
      if (file && !from.has(file)) from.set(file, f);
    }
  }
  assert.ok(from.size > 100, `only ${from.size} files found: has the import style changed?`);
  assert.deepEqual([...from].filter(([f]) => isTrueSize(f)).map(([f, by]) => `${f}, imported by ${by}`), []);
});
