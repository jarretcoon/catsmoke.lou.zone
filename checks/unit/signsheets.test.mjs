// Every sign inside a building is a piece of one picture (SignSheet, src/world/walkinKit.ts). A sheet that is too small only says so in the console, and
// the signs past its end are drawn from the wrong place. Builds every inside without a browser and counts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { solidsOf } from './lib/districts-headless.mjs';

globalThis.Path2D ??= class {
  constructor() {
    return new Proxy(this, { get: () => () => {} });
  }
};

test('no inside has more signs than its picture holds', async () => {
  const dir = fileURLToPath(new URL('../../src/districts', import.meta.url));
  const names = fs.readdirSync(dir).filter((f) => /^inside.*\.district\.ts$/.test(f)).map((f) => f.replace('.district.ts', ''));
  assert.ok(names.length > 40, `${names.length} insides`);
  const lost = [];
  const warn = console.warn;
  console.warn = (...a) => (String(a[0]).startsWith('SignSheet') ? lost.push(a[0]) : warn(...a));
  try {
    await solidsOf(names);
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(lost, []);
});
