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
