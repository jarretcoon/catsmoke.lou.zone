// Tile ids and the tile grid (src/streaming/tiles.ts), the seeded generator (rng.ts), the sampler (sample.ts) and the sparse entity
// state (entityState.ts). Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
// What it proves: a tile id writes and reads back exactly; a point is inside the tile that tileAt names (the min edge in, the max edge
// out) at 0, 6, 20 and 40 miles from the origin and on the negative side; the levels are 4 times as wide and each tile is exactly
// partitioned by its children; the generator and the sampler give the same numbers every time; entity state keeps its order and its
// meaning across a snapshot; and every one of these modules keeps streaming rule 0.2.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as T from '../../src/streaming/tiles.ts';
import * as R from '../../src/streaming/rng.ts';
import * as S from '../../src/streaming/sample.ts';
import * as E from '../../src/streaming/entityState.ts';

const MILE = 1609.34;
const QUARTER = MILE / 4; // a stand-in for the real tile size: only PR 7's realScale.ts decides that

test('makeGrid: a positive size, sane levels, a frozen result', () => {
  const g = T.makeGrid(QUARTER);
  assert.equal(g.levels, 4);
  assert.equal(g.ratio, 4);
  assert.ok(Object.isFrozen(g));
  for (const bad of [0, -1, NaN, Infinity]) assert.throws(() => T.makeGrid(bad), /positive size/);
  assert.throws(() => T.makeGrid(100, { levels: 0 }), /levels/);
  assert.throws(() => T.makeGrid(100, { ratio: 1 }), /ratio/);
  assert.throws(() => T.makeGrid(100, { originX: NaN }), /finite/);
});

test('tile ids: written as level/x/z, read back exactly, anything else is refused', () => {
  assert.equal(T.tileId(0, -3, 12), '0/-3/12');
  assert.deepEqual({ ...T.parseTileId('2/-17/0') }, { level: 2, x: -17, z: 0 });
  for (const k of [
    [0, 0, 0],
    [3, -123456, 98765],
    [1, 7, -7],
  ]) assert.deepEqual({ ...T.parseTileId(T.tileId(...k)) }, { level: k[0], x: k[1], z: k[2] });
  for (const bad of ['', '0/0', '0/0/0/0', '00/0/0', '0/-0/0', '0/+1/0', '0/1.5/0', ' 0/0/0', '0/0/0 ', '-1/0/0', 'mandalay-bay', '0/0/x'])
    assert.equal(T.parseTileId(bad), null, `refuses ${JSON.stringify(bad)}`);
  assert.throws(() => T.tileId(0, 1.5, 0), /not a tile/);
  assert.throws(() => T.tileId(-1, 0, 0), /not a tile/);
});

test('tileAt and tileBounds agree: the min edge is in, the max edge is out, at 0, 6, 20 and 40 miles and on the negative side', () => {
  const g = T.makeGrid(QUARTER, { originX: -8, originZ: 3644 });
  let n = 0;
  for (const level of [0, 1, 2, 3]) {
    for (const [mx, mz] of [[0, 0], [6, -6], [-20, 14], [40, -28], [-28, 28]]) {
      const x0 = -8 + mx * MILE;
      const z0 = 3644 + mz * MILE;
      for (let i = 0; i < 25; i++) {
        const x = x0 + (i % 5) * 97.3 - 120;
        const z = z0 + Math.floor(i / 5) * 61.1 - 80;
        const k = T.tileAt(g, level, x, z);
        const b = T.tileBounds(g, k);
        assert.ok(x >= b.minX && x < b.maxX && z >= b.minZ && z < b.maxZ, `(${x}, ${z}) is inside ${T.tileId(k.level, k.x, k.z)}`);
        n++;
      }
    }
  }
  assert.equal(n, 4 * 5 * 25);
  // a point exactly on a shared edge belongs to the east / south tile; just inside the min corner is that tile, just short of it the one before
  const b = T.tileBounds(g, { level: 0, x: 5, z: -3 });
  assert.deepEqual({ ...T.tileAt(g, 0, b.minX, b.minZ) }, { level: 0, x: 5, z: -3 });
  assert.deepEqual({ ...T.tileAt(g, 0, b.minX - 1e-6, b.minZ) }, { level: 0, x: 4, z: -3 });
  assert.deepEqual({ ...T.tileAt(g, 0, b.maxX, b.maxZ) }, { level: 0, x: 6, z: -2 });
  // every tile's own min corner is that tile, and its max corner is the next one: rounding in the division must not move an edge point
  for (const level of [0, 1, 2, 3]) {
    for (let x = -60; x <= 60; x += 3) {
      for (let z = -60; z <= 60; z += 3) {
        const bb = T.tileBounds(g, { level, x, z });
        assert.deepEqual({ ...T.tileAt(g, level, bb.minX, bb.minZ) }, { level, x, z }, `min corner of ${T.tileId(level, x, z)}`);
        assert.deepEqual({ ...T.tileAt(g, level, bb.maxX, bb.maxZ) }, { level, x: x + 1, z: z + 1 }, `max corner of ${T.tileId(level, x, z)}`);
        assert.equal(bb.maxX, T.tileBounds(g, { level, x: x + 1, z }).minX, 'a tile ends exactly where its east neighbour starts');
      }
    }
  }
});

test('levels: each is 4 times as wide as the one below, and every tile is exactly its children', () => {
  const g = T.makeGrid(QUARTER, { originX: 3, originZ: -5 });
  for (let l = 0; l < 4; l++) assert.equal(T.tileSize(g, l), QUARTER * 4 ** l);
  assert.throws(() => T.tileSize(g, 4), /not in this grid/);
  assert.throws(() => T.tileSize(g, -1), /not in this grid/);
  for (const k of [{ level: 3, x: 0, z: 0 }, { level: 2, x: -5, z: 7 }, { level: 1, x: 12, z: -9 }]) {
    const kids = T.childrenOf(g, k);
    assert.equal(kids.length, 16);
    const pb = T.tileBounds(g, k);
    let area = 0;
    for (const c of kids) {
      const cb = T.tileBounds(g, c);
      assert.ok(cb.minX >= pb.minX - 1e-9 && cb.maxX <= pb.maxX + 1e-9 && cb.minZ >= pb.minZ - 1e-9 && cb.maxZ <= pb.maxZ + 1e-9, 'child inside parent');
      area += (cb.maxX - cb.minX) * (cb.maxZ - cb.minZ);
      assert.deepEqual({ ...T.parentOf(g, c) }, k, 'a child names its parent');
    }
    assert.ok(Math.abs(area - (pb.maxX - pb.minX) * (pb.maxZ - pb.minZ)) < 1e-3, 'the children cover the parent exactly');
  }
  assert.deepEqual(T.childrenOf(g, { level: 0, x: 0, z: 0 }), []);
  assert.equal(T.parentOf(g, { level: 3, x: 0, z: 0 }), null);
  const c = T.tileCentre(g, { level: 0, x: 0, z: 0 });
  assert.ok(Math.abs(c.x - (3 + QUARTER / 2)) < 1e-9 && Math.abs(c.z - (-5 + QUARTER / 2)) < 1e-9);
});

test('distanceToBounds: 0 inside, straight to an edge, diagonal to a corner', () => {
  const b = { minX: 0, maxX: 10, minZ: 0, maxZ: 20 };
  assert.equal(T.distanceToBounds(b, 5, 5), 0);
  assert.equal(T.distanceToBounds(b, 10, 20), 0);
  assert.equal(T.distanceToBounds(b, -4, 5), 4);
  assert.equal(T.distanceToBounds(b, 5, 26), 6);
  assert.equal(T.distanceToBounds(b, 13, 24), 5);
});

test('rng: the same (id, version, seed) gives the same numbers, anything else gives different ones, all in [0, 1)', () => {
  const a = R.districtRng('0/1/2', 1, 7);
  const b = R.districtRng('0/1/2', 1, 7);
  const seq = Array.from({ length: 1000 }, () => a());
  assert.deepEqual(seq, Array.from({ length: 1000 }, () => b()));
  assert.ok(seq.every((v) => v >= 0 && v < 1));
  assert.notDeepEqual(seq.slice(0, 5), Array.from({ length: 5 }, R.districtRng('0/1/3', 1, 7)));
  assert.notDeepEqual(seq.slice(0, 5), Array.from({ length: 5 }, R.districtRng('0/1/2', 2, 7)));
  assert.notDeepEqual(seq.slice(0, 5), Array.from({ length: 5 }, R.districtRng('0/1/2', 1, 8)));
  // a fixed known value: the numbers must be the same on every machine and in every later version of this file
  assert.equal(R.hashString('0/1/2|1|7'), R.districtSeed('0/1/2', 1, 7));
  assert.equal(R.hashString(''), 0x811c9dc5);
  assert.equal(R.hashString('a'), 0xe40c292c);
  const mean = seq.reduce((s, v) => s + v, 0) / seq.length;
  assert.ok(mean > 0.45 && mean < 0.55, `roughly uniform (mean ${mean})`);
});

test('sampleDistricts: golden and changed ids always, a seeded sample of the rest, the same pick every time', () => {
  const ids = Array.from({ length: 200 }, (_, i) => T.tileId(0, i % 20, Math.floor(i / 20)));
  const golden = ['0/0/0', '0/19/9', 'no-such-tile'];
  const changed = ['0/5/5', '0/5/5'];
  const a = S.sampleDistricts(ids, { count: 10, seed: 'pr-1', golden, changed });
  assert.deepEqual(a, S.sampleDistricts([...ids].reverse(), { count: 10, seed: 'pr-1', golden, changed }), 'the order the ids come in does not matter');
  assert.equal(a.length, 13, '2 golden that exist + 1 changed + 10 more');
  for (const must of ['0/0/0', '0/19/9', '0/5/5']) assert.ok(a.includes(must));
  assert.ok(!a.includes('no-such-tile'));
  assert.deepEqual(a, [...a].sort());
  assert.equal(new Set(a).size, a.length);
  assert.notDeepEqual(a, S.sampleDistricts(ids, { count: 10, seed: 'pr-2', golden, changed }), 'another seed picks others');
  assert.deepEqual(S.sampleDistricts(ids, { count: 0, seed: 'x' }), []);
  assert.equal(S.sampleDistricts(ids, { count: 1000, seed: 'x' }).length, 200, 'it never returns more than there are');
  assert.deepEqual(S.sampleDistricts([], { count: 5, seed: 'x', golden }), []);
  // over many seeds every id turns up: the sample is not stuck on the first few
  const seen = new Set();
  for (let s = 0; s < 400; s++) for (const id of S.sampleDistricts(ids, { count: 5, seed: `s${s}` })) seen.add(id);
  assert.ok(seen.size > 190, `${seen.size} of 200 ids were drawn over 400 seeds`);
});

test('entity state: ids are stable names, deltas come back in id order, a snapshot restores exactly', () => {
  assert.equal(E.entityId('way', 123456), 'way:123456');
  assert.equal(E.entityId('tenant', 'the-cosmopolitan'), 'tenant:the-cosmopolitan');
  assert.throws(() => E.entityId('Way', 1), /lower-case/);
  assert.throws(() => E.entityId('way', ''), /without spaces/);
  assert.throws(() => E.entityId('way', 'a b'), /without spaces/);
  const s = E.createEntityState();
  s.set('0/3/4', 'way:9', { open: true });
  s.set('0/3/4', 'way:10', { open: false });
  s.set('mandalay-bay', 'tenant:red-square', { paid: 5 });
  s.set('0/3/4', 'way:9', { open: false }); // an update, not a new one
  assert.equal(s.size, 3);
  assert.deepEqual(s.get('0/3/4', 'way:9'), { open: false });
  assert.equal(s.get('0/3/4', 'way:1'), undefined);
  assert.deepEqual(
    s.forDistrict('0/3/4').map((e) => e[0]),
    ['way:10', 'way:9'],
    'plain string order',
  );
  const snap = s.snapshot();
  assert.deepEqual(Object.keys(snap), ['0/3/4', 'mandalay-bay']);
  const json = JSON.stringify(snap);
  const t = E.createEntityState();
  t.restore(JSON.parse(json));
  assert.equal(JSON.stringify(t.snapshot()), json, 'a snapshot written out and read back is the same');
  assert.equal(t.size, 3);
  assert.equal(s.delete('0/3/4', 'way:10'), true);
  assert.equal(s.delete('0/3/4', 'way:10'), false);
  assert.equal(s.clearDistrict('0/3/4'), 1);
  assert.equal(s.size, 1);
  assert.deepEqual(s.forDistrict('0/3/4'), []);
  assert.throws(() => s.set('', 'way:1', 1), /district id/);
  assert.throws(() => s.set('0/0/0', 'way 1', 1), /entity id/);
});

test('rule 0.2: the pure streaming modules have no Math.random, no clock, no player singleton, no browser global, and only erasable TypeScript', () => {
  for (const f of ['tiles', 'rng', 'sample', 'entityState', 'registry', 'loader', 'meta', 'rows', 'coarse', 'metaStore', 'mapPyramid', 'budget', 'pack', 'packClient', 'tileShape', 'tileSource', 'tileMesh', 'tileLayer', 'synthTile', 'synthPack', 'jumps', 'heroLoader', 'farRing', 'farRingFlag']) {
    const raw = fs.readFileSync(new URL(`../../src/streaming/${f}.ts`, import.meta.url), 'utf8');
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random|Date\.now|new Date|performance\.|\bsetTimeout\b|\bsetInterval\b|requestAnimationFrame/.test(code), `${f}: no random, no clock`);
    assert.ok(!/\bcatHolder\b|\bwindow\b|\bdocument\b|\blocation\b|\bglobalThis\b|\bnavigator\b/.test(code), `${f}: no player singleton or browser global`);
    assert.ok(!/\benum\b|\bnamespace\b|\bdeclare\b/.test(code), `${f}: no enum, namespace or ambient declaration`);
    assert.ok(!/constructor\s*\(\s*(private|public|protected|readonly)\b/.test(code), `${f}: no parameter properties`);
    for (const m of code.matchAll(/\bfrom\s+'([^']+)'/g)) assert.ok(/^\.\/[a-zA-Z]+\.ts$/.test(m[1]), `${f}: imports only sibling .ts files (${m[1]})`);
  }
});

test('isolation: a counter that is the same every run, and Math.random is put back even when the build throws', async () => {
  const I = await import('../../src/streaming/isolation.ts');
  const a = I.counterRandom(5);
  const b = I.counterRandom(5);
  const seq = Array.from({ length: 50 }, () => a());
  assert.deepEqual(seq, Array.from({ length: 50 }, () => b()));
  assert.ok(seq.every((v) => v >= 0 && v < 1));
  assert.equal(new Set(seq).size, 50, 'no repeats in 50 draws');
  const real = Math.random;
  assert.equal(I.withRandom(() => 0.25, () => Math.random()), 0.25);
  assert.equal(Math.random, real, 'put back after a call');
  assert.throws(() => I.withRandom(() => 0.5, () => { throw new Error('boom'); }), /boom/);
  assert.equal(Math.random, real, 'put back after a throw');
  const raw = fs.readFileSync(new URL('../../src/streaming/isolation.ts', import.meta.url), 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random\s*\(/.test(code), 'it replaces Math.random, it never calls it');
  assert.ok(!/\bimport\b|Date\.now|performance\./.test(code), 'no import, no clock');
});
