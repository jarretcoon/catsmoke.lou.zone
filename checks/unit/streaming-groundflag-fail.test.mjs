// `?terrain=` when the ground cannot be had (src/streaming/groundFlag.ts): a folder that is not there, or a flag that is wrong, leaves every district flat
// and says so once; nothing throws into the district's register. Its own file because the flag's client lives for the process (streaming-groundflag.test.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureTerrain, terrainActive } from '../../src/streaming/groundFlag.ts';
import * as R from '../../src/world/realScale.ts';

test('ensureTerrain: a folder that is not there leaves the ground flat, warns once, and never throws', async () => {
  const warns = [];
  const warn = console.warn;
  console.warn = (...a) => warns.push(a.map(String).join(' '));
  try {
    let asked = 0;
    globalThis.fetch = async () => {
      asked++;
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    };
    globalThis.location = { search: '?terrain=http://127.0.0.1:5219/nothing/', origin: 'https://catsmoke.lou.zone' };
    assert.equal(await ensureTerrain({ minX: 0, minZ: 0, maxX: 10, maxZ: 10 }), false);
    assert.equal(await ensureTerrain({ minX: 0, minZ: 0, maxX: 10, maxZ: 10 }), false);
    assert.equal(asked, 1, 'the manifest is asked for once, not once per district');
    assert.equal(terrainActive(), false);
    assert.equal(R.y(-8, 3644), 0);
    assert.equal(warns.length, 1);
    assert.match(warns[0], /could not be opened.*manifest\.json: HTTP 404/);
  } finally {
    console.warn = warn;
  }
});
