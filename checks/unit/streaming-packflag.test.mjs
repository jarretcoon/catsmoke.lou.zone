// The `?tilepack=` flag (src/streaming/packFlag.ts): which packs a link may point the game at, and what starting one does. What it proves: no flag is no
// change; a pack may come from the page's own origin, the tile host (https only) or this computer, and from nowhere else (a stranger's server, a
// look-alike host, a user-info trick, a non-http scheme); the folder is a folder (no query or fragment); `synth` is the synthetic pack; `tilecls` fixes
// the class with no governor; starting the pack reads index.bin and hands the streaming code rows, a meta fetcher and a blob fetcher, and nothing
// is handed over when the index is bad.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as F from '../../src/streaming/packFlag.ts';
import * as P from '../../src/streaming/pack.ts';
import * as Y from '../../src/streaming/synthPack.ts';

const HERE = { origin: 'https://catsmoke.lou.zone' };
const parse = (s) => F.parseTilePackFlag(s, HERE);

test('no flag is no change', () => {
  assert.equal(parse(''), null);
  assert.equal(parse('?district=test'), null);
  assert.equal(parse('?tilepacks=https://catsmoke-tiles.lou.zone/'), null, 'another flag that starts the same');
});

test('the tile host, the page itself and this computer are allowed; the folder always ends in a slash', () => {
  assert.deepEqual(parse('?tilepack=https://catsmoke-tiles.lou.zone/tiles/synth-1'), { base: 'https://catsmoke-tiles.lou.zone/tiles/synth-1/' });
  assert.deepEqual(parse('?tilepack=https://catsmoke-tiles.lou.zone/tiles/synth-1/'), { base: 'https://catsmoke-tiles.lou.zone/tiles/synth-1/' });
  assert.deepEqual(parse('?tilepack=/packs/a'), { base: 'https://catsmoke.lou.zone/packs/a/' }, 'a path is the page\'s own origin');
  assert.deepEqual(parse('?tilepack=https://catsmoke.lou.zone/p'), { base: 'https://catsmoke.lou.zone/p/' });
  assert.deepEqual(parse('?tilepack=http://localhost:8123/'), { base: 'http://localhost:8123/' });
  assert.deepEqual(parse('?tilepack=http://127.0.0.1:9000/x/'), { base: 'http://127.0.0.1:9000/x/' });
  assert.deepEqual(parse('?tilepack=http://[::1]:9000/x/'), { base: 'http://[::1]:9000/x/' });
});

test('anywhere else is refused, by name', () => {
  for (const bad of [
    'https://evil.example/tiles/',
    'https://catsmoke-tiles.lou.zone.evil.example/',
    'https://evilcatsmoke-tiles.lou.zone/',
    'https://catsmoke-tiles.lou.zone@evil.example/',
    'https://user:pw@catsmoke-tiles.lou.zone/',
    'http://catsmoke-tiles.lou.zone/tiles/',
    'http://catsmoke.lou.zone/p',
    'ftp://catsmoke-tiles.lou.zone/',
    'ws://localhost:8123/',
    'ftp://127.0.0.1/',
    'https://:pw@catsmoke-tiles.lou.zone/',
    'javascript:alert(1)',
    'data:text/plain,hello',
    '//evil.example/p',
  ]) {
    const r = parse(`?tilepack=${encodeURIComponent(bad)}`);
    assert.ok(r && 'error' in r, `${bad} must be refused (got ${JSON.stringify(r)})`);
  }
  assert.match(parse(`?tilepack=${encodeURIComponent('https://evil.example/')}`).error, /evil\.example/);
});

test('the folder is a folder: no query, no fragment; empty is an error', () => {
  assert.match(parse(`?tilepack=${encodeURIComponent('https://catsmoke-tiles.lou.zone/a/?x=1')}`).error, /no query/);
  assert.match(parse(`?tilepack=${encodeURIComponent('https://catsmoke-tiles.lou.zone/a/#f')}`).error, /no query/);
  assert.match(parse('?tilepack=').error, /needs a folder/);
  assert.match(parse('?tilepack').error, /needs a folder/);
});

test('synth is the synthetic pack', () => {
  assert.equal(F.SYNTH_PACK, 'https://catsmoke-tiles.lou.zone/tiles/synth-1/');
  assert.deepEqual(parse('?tilepack=synth'), { base: F.SYNTH_PACK });
  assert.deepEqual(F.parseTilePackFlag('?tilepack=synth', { origin: 'http://localhost:5173' }), { base: F.SYNTH_PACK }, 'from a dev page too');
});

test('tilecls fixes the class and turns the governor off; anything else is an error', () => {
  for (const cls of ['low', 'mid', 'high']) assert.deepEqual(parse(`?tilepack=synth&tilecls=${cls}`), { base: F.SYNTH_PACK, tiles: { cls, ceiling: cls, governor: false } });
  assert.deepEqual(parse('?tilepack=synth&tilecls='), { base: F.SYNTH_PACK });
  assert.match(parse('?tilepack=synth&tilecls=ultra').error, /low, mid or high/);
  assert.equal(parse('?tilecls=low'), null, 'the class alone is no flag');
});

function server(files) {
  const seen = [];
  const fetch = async (url, init) => {
    seen.push({ url, range: init?.headers?.Range ?? null });
    const bytes = files.get(url);
    if (!bytes) return { status: 404, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(0) };
    const m = /^bytes=(\d+)-(\d+)$/.exec(init?.headers?.Range ?? '');
    const lo = m ? Number(m[1]) : 0;
    const hi = m ? Number(m[2]) : bytes.length - 1;
    const body = bytes.slice(lo, hi + 1);
    const h = new Map([['content-length', String(body.length)], ...(m ? [['content-range', `bytes ${lo}-${hi}/${bytes.length}`]] : [])]);
    return { status: m ? 206 : 200, headers: { get: (k) => h.get(k.toLowerCase()) ?? null }, arrayBuffer: async () => body.buffer };
  };
  return { fetch, seen };
}

test('starting a pack reads the index and gives the streaming code the rows, a meta fetcher and a blob fetcher (no map tiles)', async () => {
  const pack = Y.buildSynthPack({ side: 4, originX: -100, originZ: -100 });
  const { fetch, seen } = server(new Map([['http://localhost:1/p/index.bin', pack.index], ['http://localhost:1/p/tiles.bin', pack.tiles]]));
  const given = [];
  const client = await F.startTilePack({ setTileData: (d) => given.push(d) }, { base: 'http://localhost:1/p/', tiles: { cls: 'low', ceiling: 'low', governor: false } }, { fetch, sleep: async () => {} });
  assert.equal(given.length, 1);
  const d = given[0];
  assert.equal(d.rows.count, 16);
  assert.equal(typeof d.fetchMeta, 'function');
  assert.equal(d.fetchMapTile, undefined, 'the synthetic pack has no map tiles: none are asked for');
  assert.deepEqual(d.tiles, { cls: 'low', ceiling: 'low', governor: false });
  assert.deepEqual(seen.map((s) => s.url), ['http://localhost:1/p/index.bin'], 'nothing but the index is fetched until a tile is wanted');
  const row = d.rows.row(5);
  const t = P.decodeTile(await d.blob(row), Y.SYNTH_TILE_M);
  assert.equal(t.buildingCount, row.buildings);
  assert.equal(seen.at(-1).range, `bytes=${row.packOffset}-${row.packOffset + row.packLength - 1}`);
  const m = await d.fetchMeta(`0/${row.x}/${row.z}`, row);
  assert.equal(m.id, `0/${row.x}/${row.z}`);
  assert.equal(seen.length, 2, 'the meta came from the blob already in hand: no second request');
  assert.equal(client.stats().requests, 2);
});

test('every tile of a ring around the player is fetched once even when its meta and its build are asked for far apart', async () => {
  const pack = Y.buildSynthPack({ side: 12, originX: -100, originZ: -100 }); // 144 tiles: more than the client default holds, fewer than the ring
  const { fetch, seen } = server(new Map([['http://localhost:1/p/index.bin', pack.index], ['http://localhost:1/p/tiles.bin', pack.tiles]]));
  const given = [];
  const client = await F.startTilePack({ setTileData: (d) => given.push(d) }, { base: 'http://localhost:1/p/' }, { fetch, sleep: async () => {} });
  const d = given[0];
  const rows = Array.from({ length: d.rows.count }, (_, i) => d.rows.row(i));
  for (const r of rows) await d.fetchMeta(`0/${r.x}/${r.z}`, r); // the meta ring, all of it, at once
  for (const r of rows) await d.blob(r); // the build, much later
  assert.equal(rows.length, 144);
  assert.equal(seen.filter((s) => s.range !== null).length, 144, 'one range request a tile: the build found the blob the meta fetch left');
  assert.equal(client.stats().requests, 145, 'the index and 144 tiles');
  assert.ok(F.BLOB_CACHE >= 136, 'the cache holds the whole meta ring (about 136 tiles within a mile and a half)');
});

test('the Content-Security-Policy of the page lets it reach the tile host, and no connect-src host but that and the two it already had', () => {
  const headers = fs.readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8').split('\r\n').join('\n');
  const csp = /^\s*Content-Security-Policy:\s*(.+)$/m.exec(headers)?.[1];
  assert.ok(csp, 'the policy is in public/_headers');
  const connect = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('connect-src '));
  assert.ok(connect, 'there is a connect-src');
  const hosts = connect.split(/\s+/).slice(1);
  assert.ok(hosts.includes(`https://${F.TILE_HOST}`), `connect-src names the tile host (${F.TILE_HOST}): the flag's fetch is blocked without it`);
  assert.deepEqual(hosts.filter((h) => h.startsWith('https://')).sort(), [`https://${F.TILE_HOST}`, 'https://cloudflareinsights.com', 'https://static.cloudflareinsights.com'], 'no other host can be connected to');
  assert.ok(!hosts.includes('*') && !hosts.includes('https:') && !hosts.includes('http:'), 'no wildcard or scheme-wide source');
  // the synthetic pack is on that host, so the flag's own address passes the same policy
  assert.equal(new URL(F.SYNTH_PACK).hostname, F.TILE_HOST);
});

test('a missing or bad index hands nothing over and rejects', async () => {
  const given = [];
  await assert.rejects(F.startTilePack({ setTileData: (d) => given.push(d) }, { base: 'http://localhost:1/none/' }, { fetch: server(new Map()).fetch, sleep: async () => {} }));
  const junk = new Uint8Array(100);
  await assert.rejects(
    F.startTilePack({ setTileData: (d) => given.push(d) }, { base: 'http://localhost:1/junk/' }, { fetch: server(new Map([['http://localhost:1/junk/index.bin', junk]])).fetch, sleep: async () => {} }),
    /index/,
  );
  assert.deepEqual(given, []);
});
