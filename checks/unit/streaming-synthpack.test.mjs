// The synthetic pack (src/streaming/synthPack.ts): the two files the game is measured with before the real valley exists. What it proves: the same
// arguments give the same bytes (and the two files of the default pack have the hashes the uploaded version folder was checked against); the index
// decodes to the rows that made it; every row's slice of tiles.bin is exactly one tile that decodes to the counts the row says; the slices tile the file
// with no gap and no overlap; the pack is under the size the plan allows; and the real pack client reads it through range requests.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import * as P from '../../src/streaming/pack.ts';
import * as C from '../../src/streaming/packClient.ts';
import * as Y from '../../src/streaming/synthPack.ts';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const SPAWN = { x: 1.5, z: 919.6 };
const DEFAULT = () => Y.buildSynthPack({ side: 28, seed: 0, ...Y.originCentredOn(28, Y.SYNTH_TILE_M, SPAWN.x, SPAWN.z) });

test('the same arguments make the same two files; another seed or place makes other ones', () => {
  const a = DEFAULT();
  const b = DEFAULT();
  assert.equal(sha(a.index), sha(b.index));
  assert.equal(sha(a.tiles), sha(b.tiles));
  const o = Y.originCentredOn(6, Y.SYNTH_TILE_M, 0, 0);
  const small = Y.buildSynthPack({ side: 6, seed: 0, ...o });
  assert.notEqual(sha(small.tiles), sha(Y.buildSynthPack({ side: 6, seed: 1, ...o }).tiles), 'the seed changes the tiles');
  assert.equal(sha(small.tiles), sha(Y.buildSynthPack({ side: 6, seed: 0, originX: 123, originZ: 456 }).tiles), 'the origin moves the field and does not change a tile');
  assert.notEqual(sha(small.index), sha(Y.buildSynthPack({ side: 6, seed: 0, originX: 123, originZ: 456 }).index), 'but the index carries it');
  assert.equal(sha(Y.buildSynthPack({ side: 6, ...o }).tiles), sha(small.tiles), 'no seed is seed 0');
});

test('the default pack is the one served as tiles/synth-1: 784 tiles, 2.2 MB, these two hashes (a change here means a NEW version folder, never an overwrite)', () => {
  const p = DEFAULT();
  assert.equal(p.rows.length, 784);
  assert.equal(p.index.length, 48 + 784 * 20);
  assert.equal(p.tiles.length, 2317373);
  assert.equal(sha(p.index), '47872007176cb76caefde2b3b105fd4baa6775324fdfc40f114adf7e90bc5152');
  assert.equal(sha(p.tiles), '086df05291a639b9ba46cd914418d1a6586504d67c32edf648ff89aafa6ac865');
  assert.ok(p.index.length + p.tiles.length < 3 * 1048576, 'under the 3 MB the plan allows for a pack in a version folder of its own');
});

test('the index decodes to the rows that made it, and the grid carries the origin', () => {
  const p = DEFAULT();
  const back = P.decodeIndex(p.index);
  assert.equal(back.count, p.packed.count);
  assert.deepEqual(back.grid, p.grid);
  p.packed.forEach((r, i) => assert.deepEqual(back.row(i), r));
  const half = (28 * Y.SYNTH_TILE_M) / 2;
  assert.ok(Math.abs(back.grid.originX + half - SPAWN.x) < 1e-9 && Math.abs(back.grid.originZ + half - SPAWN.z) < 1e-9, 'centred on the spawn');
  assert.equal(back.grid.levels, 1);
});

test('every row is a slice of tiles.bin that decodes to that tile, and the slices cover the file exactly', () => {
  const p = DEFAULT();
  const sorted = [...p.rows].sort((a, b) => a.packOffset - b.packOffset);
  let at = 0;
  for (const r of sorted) {
    assert.equal(r.packOffset, at, `tile ${r.x},${r.z} starts where the one before ended`);
    at += r.packLength;
    const t = P.decodeTile(p.tiles.subarray(r.packOffset, r.packOffset + r.packLength), Y.SYNTH_TILE_M);
    assert.equal(t.buildingCount, r.buildings);
    assert.equal(t.roadCount, r.roads);
    let tallest = 0;
    for (let i = 4; i < t.buildings.length; i += P.BUILDING_STRIDE) tallest = Math.max(tallest, t.buildings[i]);
    assert.ok(Math.abs(tallest - r.heightM) <= 0.1, `tile ${r.x},${r.z}: the row says ${r.heightM} m, the tile's tallest is ${tallest}`);
    assert.ok(r.packLength <= P.MAX_BLOB_BYTES);
  }
  assert.equal(at, p.tiles.length, 'nothing after the last tile');
  const counts = p.rows.map((r) => r.buildings);
  assert.ok(Math.min(...counts) >= 100 && Math.max(...counts) <= 400, 'the plan counts: 100 to 400 buildings a tile');
});

test('the pack client reads the pack through the same requests a CDN would see: one for the index, one range for each tile', async () => {
  const p = DEFAULT();
  const files = new Map([
    ['https://tiles.test/tiles/synth-1/index.bin', p.index],
    ['https://tiles.test/tiles/synth-1/tiles.bin', p.tiles],
  ]);
  const seen = [];
  const fetch = async (url, init) => {
    const bytes = files.get(url);
    seen.push({ url, range: init.headers?.Range ?? null });
    if (!bytes) return { status: 404, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(0) };
    const m = /^bytes=(\d+)-(\d+)$/.exec(init.headers?.Range ?? '');
    const lo = m ? Number(m[1]) : 0;
    const hi = m ? Number(m[2]) : bytes.length - 1;
    const body = bytes.slice(lo, hi + 1);
    const h = new Map([['content-length', String(body.length)], ...(m ? [['content-range', `bytes ${lo}-${hi}/${bytes.length}`]] : [])]);
    return { status: m ? 206 : 200, headers: { get: (k) => h.get(k.toLowerCase()) ?? null }, arrayBuffer: async () => body.buffer };
  };
  const client = C.createPackClient({ base: 'https://tiles.test/tiles/synth-1', fetch });
  const data = await client.open();
  assert.equal(data.rows.count, 784);
  assert.deepEqual(seen.map((s) => s.url), ['https://tiles.test/tiles/synth-1/index.bin'], 'opening reads the index and nothing else');
  const row = data.rows.row(300);
  const bytes = await client.blob(row);
  const t = P.decodeTile(bytes, Y.SYNTH_TILE_M);
  assert.equal(t.buildingCount, row.buildings);
  const last = seen[seen.length - 1];
  assert.equal(last.url, 'https://tiles.test/tiles/synth-1/tiles.bin');
  assert.equal(last.range, `bytes=${row.packOffset}-${row.packOffset + row.packLength - 1}`);
  assert.equal(seen.length, 2, 'one range request for one tile');
});

test('bad sizes are refused', () => {
  for (const side of [0, -1, 1.5, 101, NaN, '4']) assert.throws(() => Y.buildSynthPack({ side, originX: 0, originZ: 0 }), /side is a whole number from 1 to 100/);
  assert.equal(Y.buildSynthPack({ side: 1, originX: 0, originZ: 0 }).rows.length, 1);
});
