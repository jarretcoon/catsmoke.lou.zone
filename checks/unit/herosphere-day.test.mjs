// The true-size Sphere district patches the shared skin shader by day (src/districts/heroSphereDay.ts): the lines it hangs on are there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DAY_ANCHORS } from '../../src/districts/heroSphereDay.ts';

test('the skin shader still has the lines the day lattice hangs on, each once', () => {
  const shader = fs.readFileSync(new URL('../../src/world/sphere/skinShaders.ts', import.meta.url), 'utf8');
  for (const anchor of DAY_ANCHORS) assert.equal(shader.split(anchor).length, 2, anchor);
  for (const name of ['float u =', 'float H =', 'float W =', 'float k =', 'float v =', 'float steelM', 'float lit =', 'float sky =']) assert.ok(shader.includes(name), name);
});

test('every picture on the dome is a shader of its own, in the order of the list', () => {
  const text = fs.readFileSync(new URL('../../src/world/sphere/skinShows.ts', import.meta.url), 'utf8');
  const names = [...text.slice(text.indexOf('REAL_SHOWS')).matchAll(/\{ name: '(\w+)', spill/g)].map((m) => m[1]);
  const draws = [...text.slice(text.indexOf('const DRAW')).matchAll(/, 'show(\w+)\(n/g)].map((m) => m[1].toLowerCase());
  assert.ok(names.length >= 14);
  assert.deepEqual(draws, names);
});
