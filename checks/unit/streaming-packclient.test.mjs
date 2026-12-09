// The pack client (streaming PR 5: src/streaming/packClient.ts) against a fake server. Plain node --test, no browser, no network.
// What it proves: the index comes in as the rows that went out; a tile blob is ONE range request with the right `Range` header and the
// right bytes come back (also when the row is the first or the last of the pack); a server that ignores `Range` and sends the whole file is
// refused before its body is read, a `Content-Range` or a length that is not what was asked for is refused; a network error, 408, 429 and
// 5xx are retried with a doubling wait and give up after the retries, a 404 or a refused body is not retried at all; blobs are kept in a
// least-recently-used cache, a second ask while the first is in the air shares its request, a failure is not remembered, a tile whose
// version changed is fetched again; the meta of a tile is read from the blob it was built from (one request for both); a map tile that
// the pack does not have is an empty tile; and nothing is parsed from a body that is not what was asked for.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../../src/streaming/pack.ts';
import * as C from '../../src/streaming/packClient.ts';
import * as W from '../../src/streaming/rows.ts';
import * as T from '../../src/streaming/tiles.ts';
import { checkMeta } from '../../src/streaming/meta.ts';

const grid = T.makeGrid(402.3);
const SIZE = T.tileSize(grid, 0);
let seed = 5;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const within = (half) => (rnd() * 2 - 1) * half;

// ---- a pack: 40 tiles, their index, three map tiles --------------------------------------------------------------------------------
function makePack() {
  const rowsIn = [];
  const blobs = [];
  let offset = 0;
  for (let i = 0; i < 40; i++) {
    const nb = 5 + ((rnd() * 60) | 0);
    const buildings = [];
    for (let b = 0; b < nb; b++) buildings.push(within(SIZE / 2), within(SIZE / 2), 4 + (b % 20), 4 + (b % 17), 6 + b, b % 8);
    const meta = i % 4 === 0 ? { zones: [{ name: `Flats ${i}`, minX: -50, maxX: 50, minZ: -50, maxZ: 50 }] } : undefined;
    const blob = P.encodeTile({ meta, buildings, roads: [-100, 0, 100, 0, 8] }, SIZE);
    blobs.push(blob);
    rowsIn.push({ level: 0, x: i % 8, z: (i / 8) | 0, version: 2, kind: W.ROW_GENERATED, buildings: nb, roads: 1, heightM: 40, packOffset: offset, packLength: blob.length });
    offset += blob.length;
  }
  const pack = new Uint8Array(offset);
  let at = 0;
  for (const b of blobs) {
    pack.set(b, at);
    at += b.length;
  }
  const index = P.encodeIndex(W.packRows(grid, rowsIn));
  const maps = new Map([
    ['map/0/3/2.bin', P.encodeMapTile({ features: [{ kind: 'road', x: 10, z: 20, w: 400, d: 12, color: '#999' }], markers: [{ x: 5, z: 6, color: '#f00', shape: 'dot' }] })],
    ['map/1/0/0.bin', P.encodeMapTile({ features: [{ kind: 'water', x: 0, z: 0, w: 900, d: 600, color: '#36a', label: 'Lake' }] })],
    ['map/0/9/9.bin', new Uint8Array([7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])],
  ]);
  return { pack, index, maps, rows: W.packRows(grid, rowsIn), blobs };
}

const BASE = 'https://tiles.example/v1/';
const hdrs = (o) => ({ get: (n) => o[n.toLowerCase()] ?? null });
const res = (status, body, headers = {}) => ({ status, headers: hdrs(headers), arrayBuffer: async () => { res.read++; return body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength); } });
res.read = 0;

/** A fake server. `script` is a list of per-request overrides, used in order for the requests whose URL ends with `on` (default the pack file; '' = every request): a function, an Error, or a status number. */
function server(p, opts = {}) {
  const log = [];
  const script = [...(opts.script ?? [])];
  const fetch = async (url, init) => {
    log.push({ url, range: init.headers?.Range ?? null });
    const step = (opts.on === '' || url.endsWith(opts.on ?? 'tiles.bin')) && script.length ? script.shift() : null;
    if (step instanceof Error) throw step;
    if (typeof step === 'number') return res(step, new Uint8Array(0));
    if (typeof step === 'function') return step(url, init);
    const path = url.startsWith(BASE) ? url.slice(BASE.length) : null;
    if (path === null) return res(404, new Uint8Array(0));
    if (path === 'index.bin') return res(200, p.index, { 'content-length': String(p.index.length) });
    if (path === 'tiles.bin') {
      const m = /^bytes=(\d+)-(\d+)$/.exec(init.headers?.Range ?? '');
      if (!m) return res(200, p.pack, { 'content-length': String(p.pack.length) });
      const a = Number(m[1]);
      const b = Number(m[2]);
      return res(206, p.pack.subarray(a, b + 1), { 'content-range': `bytes ${a}-${b}/${p.pack.length}`, 'content-length': String(b - a + 1) });
    }
    const map = p.maps.get(path);
    return map ? res(200, map, { 'content-length': String(map.length) }) : res(404, new Uint8Array(0));
  };
  return { fetch, log };
}
const client = (p, o = {}, srv = server(p, o.server)) => {
  const waits = [];
  const c = C.createPackClient({ base: BASE, fetch: srv.fetch, sleep: async (ms) => { waits.push(ms); }, ...o.client });
  return { c, srv, waits };
};
const rowOf = (p, i) => p.rows.find(T.tileId(0, i % 8, (i / 8) | 0));

test('the index: loads as the rows that went out, in one request', async () => {
  const p = makePack();
  const { c, srv } = client(p);
  const rows = await c.loadIndex();
  assert.equal(rows.count, 40);
  rows.forEach((r, i) => assert.deepEqual({ ...r }, { ...p.rows.row(i) }));
  assert.deepEqual(srv.log.map((l) => l.url), [`${BASE}index.bin`]);
  assert.equal(c.stats().bytes, p.index.length);
});

test('the index: a base without its trailing slash works, a file that is not an index fails at once and is not retried', async () => {
  const p = makePack();
  const a = client(p, { client: { base: 'https://tiles.example/v1' } });
  assert.equal((await a.c.loadIndex()).count, 40);
  const bad = { ...p, index: new Uint8Array(60) };
  const { c, srv } = client(bad);
  await assert.rejects(c.loadIndex(), /magic/);
  assert.equal(srv.log.length, 1, 'a firm answer is not retried');
  assert.equal(c.stats().failures, 1);
});

test('a blob: ONE range request with the row\'s own bytes, first row, last row and a middle one', async () => {
  const p = makePack();
  const { c, srv } = client(p);
  await c.loadIndex();
  for (const i of [0, 17, 39]) {
    const r = rowOf(p, i);
    const b = await c.blob(r);
    assert.deepEqual(b, p.blobs[i]);
    assert.equal(srv.log.at(-1).range, `bytes=${r.packOffset}-${r.packOffset + r.packLength - 1}`);
    assert.equal(srv.log.at(-1).url, `${BASE}tiles.bin`);
  }
  assert.equal(srv.log.length, 4);
  assert.equal(c.stats().bytes, p.index.length + p.blobs[0].length + p.blobs[17].length + p.blobs[39].length);
  assert.deepEqual(P.decodeTile(await c.blob(rowOf(p, 17)), SIZE).buildingCount, rowOf(p, 17).buildings);
});

test('a blob: a server that ignores Range is refused before its body is read', async () => {
  const p = makePack();
  res.read = 0;
  const { c, srv } = client(p, { server: { script: [(url) => res(200, p.pack, { 'content-length': String(p.pack.length) })] } });
  await c.loadIndex();
  const before = res.read;
  await assert.rejects(c.blob(rowOf(p, 5)), /ignored the Range header and sent the whole file \(\d+ bytes\)/);
  assert.equal(res.read, before, 'the 20 MB body is not read');
  assert.equal(srv.log.length, 2, 'and not asked for again');
});

test('a blob: the first row may be a whole 200 when the file is exactly that tile; any other 200 is refused', async () => {
  const p = makePack();
  const first = rowOf(p, 0);
  const one = { ...p, pack: p.blobs[0] };
  const { c } = client(one, { server: { script: [(u) => res(200, p.blobs[0], { 'content-length': String(p.blobs[0].length) })] } });
  await c.loadIndex();
  assert.deepEqual(await c.blob(first), p.blobs[0]);
  const { c: d } = client(p, { server: { script: [() => res(200, p.blobs[3], { 'content-length': String(p.blobs[3].length) })] } });
  await d.loadIndex();
  await assert.rejects(d.blob(rowOf(p, 3)), /ignored the Range header/);
});

test('a blob: a Content-Range or a length that is not what was asked for is refused', async () => {
  const p = makePack();
  const r = rowOf(p, 9);
  const exact = p.blobs[9];
  const cases = [
    ['a Content-Range of other bytes', () => res(206, exact, { 'content-range': `bytes ${r.packOffset + 1}-${r.packOffset + r.packLength}/${p.pack.length}` }), /not bytes/],
    ['a Content-Range that is not one', () => res(206, exact, { 'content-range': 'items 0-5' }), /not bytes/],
    ['a short body', () => res(206, exact.subarray(0, exact.length - 1), { 'content-range': `bytes ${r.packOffset}-${r.packOffset + r.packLength - 1}/${p.pack.length}` }), /the body is \d+ bytes, the row says/],
    ['a long body', () => res(206, p.pack.subarray(r.packOffset, r.packOffset + r.packLength + 5), {}), /the body is \d+ bytes, the row says/],
    ['a 416', () => res(416, new Uint8Array(0)), /answered 416/],
    ['a 403', () => res(403, new Uint8Array(0)), /answered 403/],
  ];
  for (const [what, make, rx] of cases) {
    const { c, srv } = client(p, { server: { script: [make] } });
    await c.loadIndex();
    await assert.rejects(c.blob(r), rx, what);
    assert.equal(srv.log.length, 2, `${what}: one try`);
  }
  const { c } = client(p, { server: { script: [() => res(206, exact, {})] } });
  await c.loadIndex();
  assert.deepEqual(await c.blob(r), exact, 'a 206 without a readable Content-Range (CORS does not show it) is accepted when the length is right');
});

test('a blob: a pack file that is not there (404) and a row with no data fail at once', async () => {
  const p = makePack();
  const { c, srv } = client(p, { server: { script: [404] } });
  await c.loadIndex();
  await assert.rejects(c.blob(rowOf(p, 2)), /404/);
  assert.equal(srv.log.length, 2);
  await assert.rejects(c.blob({ ...rowOf(p, 2), packLength: 0 }), /has no data in the pack/);
});

test('retries: a network error, 408, 429 and 5xx are tried again with a doubling wait, then give up', async () => {
  const p = makePack();
  const a = client(p, { server: { on: '', script: [new Error('offline'), 503] } });
  await a.c.loadIndex();
  assert.equal(a.srv.log.length, 3, 'the index came on the third request');
  assert.deepEqual(a.waits, [250, 500]);
  assert.equal(a.c.stats().retries, 2);
  const b = client(p, { server: { script: [429, 429, 429] } });
  await b.c.loadIndex();
  const r = rowOf(p, 4);
  await assert.rejects(b.c.blob(r), /the server answered 429, 3 tries/);
  assert.deepEqual(b.waits, [250, 500]);
  assert.equal(b.c.stats().retries, 2);
  assert.equal(b.c.stats().failures, 1);
  assert.deepEqual(await b.c.blob(r), p.blobs[4], 'a failure is not remembered: the next ask tries again and works');
  const ok = client(p, { server: { on: '', script: [408, 500] }, client: { backoffMs: 40 } });
  await ok.c.loadIndex();
  assert.deepEqual(ok.waits, [40, 80]);
  const none = client(p, { server: { on: '', script: [503] }, client: { retries: 0 } });
  await assert.rejects(none.c.loadIndex(), /1 tries/);
  assert.equal(none.srv.log.length, 1);
  assert.throws(() => C.createPackClient({ base: BASE, fetch: a.srv.fetch, retries: -1 }), /retries/);
});

test('retries: a body that cannot be read is tried again', async () => {
  const p = makePack();
  const broken = () => ({ status: 200, headers: hdrs({}), arrayBuffer: async () => { throw new Error('connection reset'); } });
  const { c, srv } = client(p, { server: { on: '', script: [broken] } });
  const rows = await c.loadIndex();
  assert.equal(rows.count, 40);
  assert.equal(srv.log.length, 2);
});

test('the cache: a blob asked for twice is fetched once; the least recently used goes first; a second ask in the air shares the request', async () => {
  const p = makePack();
  const { c, srv } = client(p, { client: { blobCache: 3 } });
  await c.loadIndex();
  const [a, b, d, e] = [rowOf(p, 1), rowOf(p, 2), rowOf(p, 3), rowOf(p, 4)];
  await c.blob(a);
  await c.blob(a);
  assert.equal(srv.log.length, 2);
  assert.equal(c.stats().cacheHits, 1);
  const x = c.blob(b);
  const y = c.blob(b);
  assert.equal(x, y, 'the same promise');
  await Promise.all([x, y]);
  assert.equal(srv.log.length, 3);
  await c.blob(d);
  await c.blob(a); // a is now the most recently used; b is the oldest
  await c.blob(e); // evicts b
  assert.equal(c.stats().cached, 3);
  const n = srv.log.length;
  await c.blob(a);
  await c.blob(d);
  await c.blob(e);
  assert.equal(srv.log.length, n, 'a, d and e are still in');
  await c.blob(b);
  assert.equal(srv.log.length, n + 1, 'b was the one evicted');
});

test('the cache: a tile whose version changed is a different tile', async () => {
  const p = makePack();
  const { c, srv } = client(p);
  await c.loadIndex();
  const r = rowOf(p, 6);
  await c.blob(r);
  await c.blob({ ...r, version: 3 });
  assert.equal(srv.log.length, 3);
  await c.blob(r);
  assert.equal(srv.log.length, 3, 'the old version is still held');
});

test('the meta: read from the blob, checkMeta takes it, and building the same tile afterwards costs no second request', async () => {
  const p = makePack();
  const { c, srv } = client(p);
  await c.loadIndex();
  const id = T.tileId(0, 0, 0);
  const m = await c.fetchMeta(id, rowOf(p, 0));
  assert.equal(m.id, id);
  assert.deepEqual(m.bounds, T.tileBounds(grid, { level: 0, x: 0, z: 0 }));
  assert.equal(m.zones[0].name, 'Flats 0');
  const checked = checkMeta(m);
  assert.equal(checked.id, id);
  assert.equal(checked.zones.length, 1);
  const blob = await c.blob(rowOf(p, 0));
  assert.deepEqual(blob, p.blobs[0]);
  assert.equal(srv.log.length, 2, 'index + one range');
  const none = await c.fetchMeta(T.tileId(0, 1, 0), rowOf(p, 1));
  assert.deepEqual(Object.keys(none).sort(), ['bounds', 'id'], 'a tile with no meta is an id and bounds');
  assert.deepEqual(none.bounds, T.tileBounds(grid, { level: 0, x: 1, z: 0 }));
  await assert.rejects(c.fetchMeta(T.tileId(0, 5, 5), rowOf(p, 1)), /not the tile/);
  await assert.rejects(c.fetchMeta('nonsense', rowOf(p, 1)), /not the tile/);
  const fresh = client(p);
  await assert.rejects(fresh.c.fetchMeta(id, rowOf(p, 0)), /index is not loaded/);
});

test('a map tile: decoded, an absent one is an empty tile, a broken one fails, a bad id is refused', async () => {
  const p = makePack();
  const { c, srv } = client(p);
  const t = await c.fetchMapTile('0/3/2');
  assert.equal(t.features[0].kind, 'road');
  assert.equal(t.markers[0].shape, 'dot');
  assert.equal(srv.log.at(-1).url, `${BASE}map/0/3/2.bin`);
  assert.equal(srv.log.at(-1).range, null, 'a map tile is a whole file, no Range');
  assert.equal((await c.fetchMapTile('1/0/0')).features[0].label, 'Lake');
  assert.deepEqual(await c.fetchMapTile('0/-4/7'), { features: [], markers: [] });
  assert.equal(srv.log.at(-1).url, `${BASE}map/0/-4/7.bin`, 'negative tile numbers are in the path');
  assert.equal(c.stats().missing, 1);
  await assert.rejects(c.fetchMapTile('0/9/9'), /map tile 0\/9\/9: .*format 7/);
  await assert.rejects(c.fetchMapTile('west'), /not a tile id/);
  const flaky = client(p, { server: { on: '', script: [500] } });
  assert.equal((await flaky.c.fetchMapTile('0/3/2')).features.length, 1, 'a 500 is retried');
  const gone = client(p, { server: { on: '', script: [403] } });
  await assert.rejects(gone.c.fetchMapTile('0/3/2'), /answered 403/);
});

test('open: the tile data the streaming code takes, with working fetchers', async () => {
  const p = makePack();
  const { c } = client(p);
  const d = await c.open();
  assert.equal(d.rows.count, 40);
  const { fetchMeta, fetchMapTile } = d; // used detached, as setTileData hands them on
  assert.equal((await fetchMeta(T.tileId(0, 0, 0), d.rows.find(T.tileId(0, 0, 0)))).zones[0].name, 'Flats 0');
  assert.equal((await fetchMapTile('0/3/2')).features.length, 1);
});

test('the index: only a plain 200 is an index (a 404, a 206 and a 403 are firm answers)', async () => {
  const p = makePack();
  for (const [status, rx] of [[404, /the index answered 404/], [206, /the index answered 206/], [403, /the index answered 403/]]) {
    const { c, srv } = client(p, { server: { on: 'index.bin', script: [status] } });
    await assert.rejects(c.loadIndex(), rx);
    assert.equal(srv.log.length, 1, `${status}: one try`);
  }
});
