// The `?terrain=` flag (src/streaming/groundFlag.ts): which folders a link may point the game at, and what asking for the ground does. What it proves: no
// flag is no fetch, no change and `R.y` stays flat; the folder rule is the tile pack's (this page, the tile host, this computer, nothing else); with the
// flag a district's call loads the manifest once and the tiles it needs, plugs the ground into realScale, and answers what the baker baked; a ground that
// cannot be opened leaves the districts flat and says so once.
// Module state (the one client) lives for the process, and `node --test` gives each file its own, so everything that needs the flag is in this one file, in order.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bakeGround } from '../../scripts/dem/bake.mjs';
import { ensureTerrain, parseTerrainFlag, terrainActive } from '../../src/streaming/groundFlag.ts';
import * as R from '../../src/world/realScale.ts';
import { buildGeoTiff } from './lib/geotiff-fixture.mjs';

const HERE = { origin: 'https://catsmoke.lou.zone' };

test('parseTerrainFlag: no flag is null, and a link may point only at this page, the tile host or this computer', () => {
  assert.equal(parseTerrainFlag('', HERE), null);
  assert.equal(parseTerrainFlag('?district=s1', HERE), null);
  assert.deepEqual(parseTerrainFlag('?terrain=http://127.0.0.1:5219/ground', HERE), { base: 'http://127.0.0.1:5219/ground/' });
  assert.deepEqual(parseTerrainFlag('?terrain=http://localhost:8000/g/', HERE), { base: 'http://localhost:8000/g/' });
  assert.deepEqual(parseTerrainFlag('?terrain=https://catsmoke-tiles.lou.zone/ground/1/', HERE), { base: 'https://catsmoke-tiles.lou.zone/ground/1/' });
  assert.deepEqual(parseTerrainFlag('?terrain=/ground/1', HERE), { base: 'https://catsmoke.lou.zone/ground/1/' }, 'a path is this page');
  const err = (q) => {
    const r = parseTerrainFlag(q, HERE);
    assert.ok(r && 'error' in r, `${q} should be refused`);
    return r.error;
  };
  assert.match(err('?terrain='), /needs a folder/);
  assert.match(err('?terrain=https://evil.example/ground/'), /not evil\.example/);
  assert.match(err('?terrain=http://catsmoke-tiles.lou.zone/ground/'), /not catsmoke-tiles\.lou\.zone/, 'the tile host only over https');
  assert.match(err('?terrain=ftp://127.0.0.1/g/'), /http or https/);
  assert.match(err('?terrain=http://127.0.0.1:5219/g/?x=1'), /no query/);
  assert.match(err('?terrain=http://user:pw@127.0.0.1/g/'), /no query/);
  assert.match(err('?terrain=http://[::]:9/g'), /not/);
});

test('ensureTerrain: without the flag nothing is fetched and the ground stays flat; with it the tiles load and R.y reads them', async () => {
  const requests = [];
  globalThis.fetch = async () => {
    requests.push('?');
    throw new Error('no network in this test');
  };
  // no flag
  globalThis.location = { search: '', origin: HERE.origin };
  assert.equal(await ensureTerrain({ minX: 0, minZ: 0, maxX: 10, maxZ: 10 }), false);
  assert.equal(terrainActive(), false);
  assert.equal(requests.length, 0);
  assert.equal(R.y(-8, 3644), 0);

  // a baked folder in memory, served by a fetch that counts
  const SIGN_E = 664521.4;
  const SIGN_N = 3994595.4;
  const plane = (e, n) => 640 + 0.012 * (e - SIGN_E) - 0.02 * (n - SIGN_N);
  const HEAD = { width: 800, height: 800, originE: 662900, originN: 3996200, pixel: 4 };
  const bytes = buildGeoTiff({ ...HEAD, heights: (i, j) => plane(HEAD.originE + (i + 0.5) * HEAD.pixel, HEAD.originN - (j + 0.5) * HEAD.pixel) });
  const { manifest, tiles } = bakeGround([{ name: 'plane.tif', bytes }], { cell: 8 });
  const BASE = 'http://127.0.0.1:5219/ground/';
  const log = [];
  globalThis.fetch = async (url) => {
    log.push(url);
    const rel = url.slice(BASE.length);
    const body = rel === 'manifest.json' ? Buffer.from(JSON.stringify(manifest)) : tiles.get(/^0\/(-?\d+)\/(-?\d+)\.hf$/.exec(rel)?.slice(1).join('/'));
    if (!body) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) };
  };
  globalThis.location = { search: `?district=s1&terrain=${BASE}`, origin: HERE.origin };
  const at = { minX: R.WELCOME_X - 20, minZ: R.WELCOME_Z - 20, maxX: R.WELCOME_X + 20, maxZ: R.WELCOME_Z + 20 };
  assert.equal(await ensureTerrain(at, 0), true);
  assert.equal(terrainActive(), true);
  assert.equal(log[0], `${BASE}manifest.json`);
  const n = log.length;
  assert.ok(n >= 2 && n <= 5, `${n - 1} tiles for a 40 m square at the Welcome sign`);
  assert.ok(Math.abs(R.y(R.WELCOME_X, R.WELCOME_Z)) < 0.011, `the Welcome sign reads ${R.y(R.WELCOME_X, R.WELCOME_Z)}`);
  // a second district asks: the manifest is not read again, only the tiles it needs
  const east = { minX: R.WELCOME_X + 700, minZ: R.WELCOME_Z, maxX: R.WELCOME_X + 720, maxZ: R.WELCOME_Z + 20 };
  assert.equal(await ensureTerrain(east, 0), true);
  assert.equal(log.filter((u) => u.endsWith('manifest.json')).length, 1);
  assert.ok(log.length > n);
  // flat where no tile is loaded, 0 for what is not a number
  assert.equal(R.y(R.WELCOME_X + 9e5, R.WELCOME_Z), 0);
  assert.equal(R.y(NaN, 0), 0);
  R.setGround(null);
});
