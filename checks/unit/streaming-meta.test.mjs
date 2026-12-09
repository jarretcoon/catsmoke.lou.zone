// The meta layer (streaming PR 4): district meta (src/streaming/meta.ts), the packed tile rows (rows.ts), the coarse index (coarse.ts) and the
// meta store (metaStore.ts) with its range-loaded fine meta. Plain node --test, no browser: node scripts/check.mjs runs it in shard 1,
// `bun run unit` runs it by hand.
// What it proves: a meta that would draw a hole in the map is refused and the copy kept cannot change; 10,000 packed rows answer "which
// tiles are near here" exactly as a brute-force scan does (negative tiles, the nearest-first order, every level); the coarse cells add up;
// hero meta is on whether or not anything was built; fine meta is fetched nearest first, a few at a time, only when a focus point enters
// another tile (the ring is not recomputed while it stays), for a SET of focus points, and the least recently used tiles go first but
// never a tile that is wanted or waited for; `ensureLoaded` jumps the queue and answers with what loaded and what failed; a fetch that
// returns after a reset is ignored; and the registry carries a district's meta.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from '../../src/streaming/meta.ts';
import * as W from '../../src/streaming/rows.ts';
import * as C from '../../src/streaming/coarse.ts';
import * as S from '../../src/streaming/metaStore.ts';
import * as T from '../../src/streaming/tiles.ts';
import { createRegistry } from '../../src/streaming/registry.ts';

const TILE = 400;
const grid = T.makeGrid(TILE);
const flush = () => new Promise((r) => setImmediate(r));

const row = (x, z, o = {}) => ({ level: 0, x, z, version: 1, kind: W.ROW_GENERATED, buildings: 10, roads: 5, heightM: 12, packOffset: 0, packLength: 100, ...o });
const squareRows = (n, o = {}) => {
  const out = [];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) out.push(row(x, z, { packOffset: (z * n + x) * 100, ...o }));
  return out;
};
const tileMeta = (id) => {
  const k = T.parseTileId(id);
  const b = T.tileBounds(grid, k);
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  return { id, bounds: b, zones: [{ name: `Zone ${id}`, ...b }], features: [{ kind: 'building', x: cx, z: cz, w: 10, d: 10, color: '#fff' }], stops: [{ id: `stop ${id}`, name: 'Stop', kind: 'bus', x: cx, z: cz }], markers: [{ x: cx, z: cz, color: '#f00' }] };
};
const centre = (x, z) => ({ x: (x + 0.5) * TILE, z: (z + 0.5) * TILE });

/** A fetcher the test controls: every call is recorded and waits until the test answers it. */
function manual() {
  const calls = [];
  const pending = new Map();
  const fetch = (id) => {
    calls.push(id);
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject, done: false }));
  };
  const answered = new Set();
  const settle = (id, how) => {
    const q = pending.get(id);
    if (!q || q.done) throw new Error('no open fetch for ' + id);
    q.done = true;
    how(q);
  };
  return {
    fetch,
    calls,
    ok: (id) => settle(id, (q) => q.resolve(tileMeta(id))),
    bad: (id, e = new Error('no')) => settle(id, (q) => q.reject(e)),
    open: () => [...pending.keys()].filter((id) => !pending.get(id).done),
    /** Answers every open fetch until none is left (an answer may open the next). */
    async drain() {
      for (let k = 0; k < 200; k++) {
        const o = [...pending.keys()].filter((id) => !pending.get(id).done);
        if (o.length === 0) return;
        for (const id of o) settle(id, (q) => q.resolve(tileMeta(id)));
        await flush();
      }
      throw new Error('drain: fetches keep coming');
    },
    answered,
  };
}
const makeStore = (n, o = {}) => {
  const f = manual();
  const store = S.createMetaStore({ fetchFine: f.fetch, ...o });
  store.setRows(W.packRows(grid, squareRows(n)));
  return { store, f };
};

// ---------------------------------------------------------------- meta.ts
test('checkMeta: a good meta is kept as a frozen copy, a bad one is refused with what is wrong', () => {
  const input = { id: 'a', bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, features: [{ kind: 'road', x: 5, z: 5, w: 2, d: 90, color: '#333', label: 'Main' }], zones: [{ name: 'Z', minX: 0, maxX: 10, minZ: 0, maxZ: 10 }], stops: [{ id: 's1', name: 'S', kind: 'bus', x: 1, z: 1 }], markers: [{ x: 1, z: 1, color: '#f00', shape: 'diamond', size: 4, glyph: '*' }] };
  const m = M.checkMeta(input, 'a');
  assert.ok(Object.isFrozen(m) && Object.isFrozen(m.features) && Object.isFrozen(m.features[0]) && Object.isFrozen(m.bounds));
  input.features[0].w = 99;
  input.zones.length = 0;
  assert.equal(m.features[0].w, 2, 'a copy: the caller changing its input afterwards changes nothing');
  assert.equal(m.zones.length, 1);
  assert.equal(M.metaCount(m), 4);
  assert.deepEqual({ ...M.checkMeta({ id: 'b', bounds: input.bounds }) }.features, []);
  const bad = (patch, re) => assert.throws(() => M.checkMeta({ id: 'a', bounds: { minX: 0, maxX: 1, minZ: 0, maxZ: 1 }, ...patch }), re);
  bad({ features: [{ kind: 'lava', x: 0, z: 0, w: 1, d: 1, color: '#000' }] }, /kind/);
  bad({ features: [{ kind: 'road', x: NaN, z: 0, w: 1, d: 1, color: '#000' }] }, /finite/);
  bad({ features: [{ kind: 'road', x: 0, z: 0, w: -1, d: 1, color: '#000' }] }, /negative/);
  bad({ features: [{ kind: 'road', x: 0, z: 0, w: 1, d: 1, color: '' }] }, /color/);
  bad({ zones: [{ name: 'Z', minX: 5, maxX: 1, minZ: 0, maxZ: 1 }] }, /empty rectangle/);
  bad({ zones: [{ name: 7, minX: 0, maxX: 1, minZ: 0, maxZ: 1 }] }, /name/);
  bad({ stops: [{ id: 'x', name: 'A', kind: 'k', x: 0, z: 0 }, { id: 'x', name: 'B', kind: 'k', x: 1, z: 1 }] }, /two stops/);
  bad({ markers: [{ x: 0, z: 0, color: '#000', shape: 'star' }] }, /shape/);
  assert.throws(() => M.checkMeta({ id: 'a', bounds: { minX: 1, maxX: 1, minZ: 0, maxZ: 1 } }), /empty bounds/);
  assert.throws(() => M.checkMeta({ id: '', bounds: input.bounds }), /id/);
  assert.throws(() => M.checkMeta({ id: 'a', bounds: input.bounds }, 'b'), /asked for b and got a/);
});

test('zoneIn: the smallest zone that holds the point wins, edges count, no zone is null', () => {
  const m = M.checkMeta({ id: 'a', bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, zones: [{ name: 'Big', minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, { name: 'Small', minX: 10, maxX: 20, minZ: 10, maxZ: 20 }, { name: 'Mid', minX: 5, maxX: 50, minZ: 5, maxZ: 50 }] });
  assert.equal(M.zoneIn(m, 15, 15).name, 'Small');
  assert.equal(M.zoneIn(m, 30, 30).name, 'Mid');
  assert.equal(M.zoneIn(m, 90, 90).name, 'Big');
  assert.equal(M.zoneIn(m, 10, 20).name, 'Small', 'edges are inside');
  assert.equal(M.zoneIn(m, 101, 0), null);
});

// ---------------------------------------------------------------- rows.ts
test('packRows: rows come back as they went in (sorted by level, z, x), twenty bytes each, and the limits are checked', () => {
  const rows = [row(3, -2, { version: 7, kind: W.ROW_HERO, heightM: 123.46, packOffset: 4294967295, packLength: 65535 }), row(-4, -2), row(0, 0, { level: 1 }), row(-4, 5), row(2, -2)];
  const p = W.packRows(grid, rows);
  assert.equal(p.count, 5);
  assert.equal(p.byteLength, 5 * W.ROW_BYTES);
  assert.equal(W.ROW_BYTES, 20);
  const order = [];
  p.forEach((r) => order.push(`${r.level}/${r.x}/${r.z}`));
  assert.deepEqual(order, ['0/-4/-2', '0/2/-2', '0/3/-2', '0/-4/5', '1/0/0']);
  const r = p.find('0/3/-2');
  assert.deepEqual({ ...r }, { level: 0, x: 3, z: -2, version: 7, kind: W.ROW_HERO, buildings: 10, roads: 5, heightM: 123.5, packOffset: 4294967295, packLength: 65535 });
  assert.equal(p.find('0/9/9'), undefined);
  assert.equal(p.find('not an id'), undefined);
  assert.equal(p.indexOf(0, -4, 5), 3);
  assert.equal(p.indexOf(0, -4, 6), -1);
  assert.throws(() => p.row(5), /no row/);
  assert.throws(() => W.packRows(grid, [row(1, 1), row(1, 1)]), /listed twice/);
  for (const [patch, re] of [[{ x: 40000 }, /x must/], [{ level: 9 }, /level/], [{ packLength: 70000 }, /packLength/], [{ heightM: 7000 }, /heightM/], [{ version: -1 }, /version/], [{ kind: 3 }, /kind/], [{ buildings: 1.5 }, /buildings/]]) {
    assert.throws(() => W.packRows(grid, [row(0, 0, patch)]), re, JSON.stringify(patch));
  }
  assert.equal(W.packRows(grid, []).count, 0);
});

test('rows.within: 10,000 tiles answer exactly as a brute-force scan does, nearest first, at every level and on the negative side', () => {
  const n = 100;
  const rows = [];
  for (let z = -50; z < 50; z++) for (let x = -50; x < 50; x++) rows.push(row(x, z, { kind: (x * 7 + z * 13) % 5 === 0 ? W.ROW_NOTHING : W.ROW_GENERATED }));
  for (let z = -13; z < 13; z++) for (let x = -13; x < 13; x++) rows.push(row(x, z, { level: 1 }));
  const p = W.packRows(grid, rows);
  assert.equal(p.count, n * n + 26 * 26);
  assert.equal(p.byteLength, p.count * 20);
  let seed = 12345;
  const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
  for (let q = 0; q < 60; q++) {
    const x = (rnd() * 2 - 1) * 50 * TILE;
    const z = (rnd() * 2 - 1) * 50 * TILE;
    const r = [0, 100, 500, 1500, 4000, 16000][q % 6];
    const level = q % 3 === 2 ? 1 : 0;
    const got = p.within(x, z, r, level);
    const want = [];
    p.forEach((rw, i) => {
      if (rw.level !== level) return;
      const d = T.distanceToBounds(T.tileBounds(grid, rw), x, z);
      if (d <= r) want.push({ i, d });
    });
    want.sort((a, b) => a.d - b.d || a.i - b.i);
    assert.deepEqual(got, want.map((w) => w.i), `query ${q}: (${x.toFixed(0)}, ${z.toFixed(0)}) radius ${r} level ${level}`);
  }
  // a window taller than 256 tiles takes the one-pass route and gives the same answer
  const tall = W.packRows(grid, [row(-100, -300), row(100, 300), row(0, 0), row(99, 299)]);
  assert.deepEqual(tall.within(0, 0, 130000, 0).map((i) => tall.row(i).x + '/' + tall.row(i).z), ['0/0', '99/299', '-100/-300', '100/300'].sort((a, b) => {
    const d = (k) => { const [x, z] = k.split('/').map(Number); return T.distanceToBounds(T.tileBounds(grid, { level: 0, x, z }), 0, 0); };
    return d(a) - d(b) || (a < b ? -1 : 1);
  }), 'a window taller than 256 tiles: all four, nearest first');
  assert.equal(tall.within(0, 0, 130000, 0).length, 4);
  assert.equal(tall.within(0, 0, 10, 0).length, 1);
  assert.deepEqual(p.within(0, 0, 100, 7), [], 'a level the grid does not have has no rows');
  assert.throws(() => p.within(0, 0, -1), /radius/);
});

// ---------------------------------------------------------------- coarse.ts
test('buildCoarse: tiles roll up into cells of 4, 16 and 64 tiles a side-squared, negative tiles included, and every number adds up', () => {
  const rows = [row(0, 0, { buildings: 10, heightM: 20, packLength: 100 }), row(3, 3, { buildings: 5, roads: 1, heightM: 80, packLength: 50 }), row(4, 0, { kind: W.ROW_HERO, buildings: 7, heightM: 5, packLength: 10 }), row(-1, -1, { buildings: 2, heightM: 1, packLength: 7 }), row(2, 2, { kind: W.ROW_NOTHING, buildings: 999 }), row(15, 15, { heightM: 30, packLength: 1 }), row(16, 0, { packLength: 4 })];
  const c = C.buildCoarse(W.packRows(grid, rows));
  const l1 = c.cells(1);
  assert.deepEqual(l1.map((x) => `${x.x},${x.z}`), ['-1,-1', '0,0', '1,0', '3,3', '4,0'].sort(), 'cell ids in id order');
  const cell = (l, x, z) => c.cells(l).find((k) => k.x === x && k.z === z);
  assert.deepEqual({ ...cell(1, 0, 0) }, { level: 1, x: 0, z: 0, tiles: 2, heroes: 0, buildings: 15, roads: 6, maxHeightM: 80, packBytes: 150 });
  assert.equal(cell(1, 1, 0).heroes, 1);
  assert.equal(cell(1, -1, -1).tiles, 1, 'a tile west and north of the origin has its own cell');
  assert.equal(cell(2, 0, 0).tiles, 4, 'level 2 cell (0,0) holds x,z in 0..15: (0,0) (3,3) (4,0) (15,15); (2,2) is nothing');
  assert.equal(cell(2, 0, 0).maxHeightM, 80, 'the tallest of the cell, not the last one listed');
  assert.equal(cell(3, 0, 0).maxHeightM, 80);
  assert.equal(cell(2, 1, 0).tiles, 1);
  assert.equal(cell(3, 0, 0).tiles, 5, 'level 3 cell (0,0) holds x,z in 0..63: all five of them');
  assert.equal(cell(3, -1, -1).tiles, 1);
  assert.equal(c.cells(0).length, 0);
  assert.equal(c.cells(9).length, 0);
  assert.equal(c.count, 5 + 3 + 2);
  assert.equal(c.count, c.cells(1).length + c.cells(2).length + c.cells(3).length);
  assert.equal(c.byteLength, c.count * 32);
  assert.equal(c.atWorld(1, 2 * TILE, 3 * TILE).tiles, 2, 'a point inside the first cell');
  assert.equal(c.atWorld(1, -10, -10).tiles, 1, 'a point just north-west of the origin');
  assert.equal(c.atWorld(1, 1e6, 1e6), undefined);
  assert.equal(c.atWorld(0, 0, 0), undefined);
  assert.ok(Object.isFrozen(l1[0]));
  const nothing = C.buildCoarse(W.packRows(grid, []));
  assert.equal(nothing.count, 0);
});

// ---------------------------------------------------------------- metaStore.ts: hero meta
test('hero meta is always on: zone names, shapes, stops and markers answer whether or not anything was built', () => {
  const store = S.createMetaStore({});
  assert.ok(store.idle());
  assert.equal(store.zoneAt(5, 5), null);
  store.setHero({ id: 'mandalay', bounds: { minX: 0, maxX: 1000, minZ: 0, maxZ: 1000 }, zones: [{ name: 'Mandalay Bay', minX: 0, maxX: 1000, minZ: 0, maxZ: 1000 }, { name: 'Pool', minX: 100, maxX: 200, minZ: 100, maxZ: 200 }], features: [{ kind: 'plaza', x: 500, z: 500, w: 200, d: 200, color: '#aaa', label: 'Plaza' }], stops: [{ id: 'm1', name: 'Front', kind: 'ride', x: 500, z: 20 }], markers: [{ x: 510, z: 510, color: '#fa0' }] });
  store.setHero({ id: 'luxor', bounds: { minX: 2000, maxX: 3000, minZ: 0, maxZ: 1000 }, zones: [{ name: 'Luxor', minX: 2000, maxX: 3000, minZ: 0, maxZ: 1000 }], features: [{ kind: 'building', x: 2500, z: 500, w: 100, d: 100, color: '#000' }], stops: [{ id: 'l1', name: 'Pyramid', kind: 'ride', x: 2500, z: 20 }] });
  assert.ok(!store.idle());
  assert.equal(store.zoneAt(150, 150), 'Pool');
  assert.equal(store.zoneAt(700, 700), 'Mandalay Bay');
  assert.equal(store.zoneAt(2500, 500), 'Luxor');
  assert.equal(store.zoneAt(1500, 500), null);
  assert.deepEqual(store.featuresWithin({ minX: 0, maxX: 3000, minZ: 0, maxZ: 1000 }).map((f) => f.kind), ['building', 'plaza'], 'heroes in id order: luxor, then mandalay');
  assert.equal(store.featuresWithin({ minX: 2400, maxX: 2600, minZ: 400, maxZ: 600 }).length, 1);
  assert.equal(store.featuresWithin({ minX: 5000, maxX: 6000, minZ: 0, maxZ: 10 }).length, 0);
  assert.deepEqual(store.stopsNear(500, 0, 100).map((s) => s.id), ['m1']);
  assert.deepEqual(store.stopsNear(1500, 0, 5000).map((s) => s.id), ['l1', 'm1'], 'every stop within range, in district id order');
  assert.equal(store.markersWithin({ minX: 0, maxX: 1000, minZ: 0, maxZ: 1000 }).length, 1);
  assert.equal(store.stats().heroes, 2);
  assert.equal(store.hero('luxor').zones[0].name, 'Luxor');
  assert.ok(store.removeHero('luxor'));
  assert.ok(!store.removeHero('luxor'));
  assert.equal(store.zoneAt(2500, 500), null);
  store.reset();
  assert.equal(store.zoneAt(150, 150), 'Pool', 'reset forgets fine meta, never hero meta');
});

// ---------------------------------------------------------------- metaStore.ts: range loading
test('fine meta: the ring is fetched nearest first, a few at a time, and the focus tile comes before its neighbours', async () => {
  const { store, f } = makeStore(11, { fineRadiusM: 1.5 * TILE, maxInFlight: 2 });
  const p = centre(5, 5);
  store.setFocus([p]);
  assert.equal(f.calls.length, 2, 'two in flight, no more');
  assert.equal(f.calls[0], '0/5/5', 'the tile the player stands in is first');
  assert.ok(['0/4/5', '0/6/5', '0/5/4', '0/5/6'].includes(f.calls[1]), 'then a tile next to it');
  const wanted = store.rows.within(p.x, p.z, 1.5 * TILE, 0);
  assert.equal(store.stats().wanted, wanted.length);
  assert.ok(wanted.length >= 9 && wanted.length <= 21, `a ring of ${wanted.length} tiles`);
  // answer them one by one: each answer starts the next, never more than two at once
  let guard = 0;
  while (store.stats().loads < wanted.length && guard++ < 100) {
    const open = f.calls.filter((id) => !store.stats().loading || true).slice(-store.stats().loading);
    assert.ok(store.stats().loading <= 2);
    f.ok(open[0]);
    await flush();
  }
  const s = store.stats();
  assert.equal(s.loads, wanted.length);
  assert.equal(s.fine, wanted.length);
  assert.equal(s.failures, 0);
  assert.equal(s.recomputes, 1);
  assert.equal(store.zoneAt(p.x, p.z), 'Zone 0/5/5', 'a loaded tile gives its zone name');
  assert.equal(store.zoneAt(9 * TILE, 9 * TILE), null, 'a tile outside the ring has none');
  assert.deepEqual(store.stopsNear(p.x, p.z, 10).map((x) => x.id), ['stop 0/5/5']);
  assert.equal(f.calls.length, wanted.length, 'every tile fetched exactly once');
});

test('the ring is recomputed only when a focus point enters another tile, and a set of points is the union of their rings', async () => {
  const { store, f } = makeStore(30, { fineRadiusM: TILE / 2, maxInFlight: 100 });
  const rowsSpy = { within: 0 };
  const real = store.rows;
  const spied = new Proxy(real, { get: (t, k) => (k === 'within' ? (...a) => (rowsSpy.within++, t.within(...a)) : t[k]) });
  store.setRows(spied);
  store.setFocus([{ x: 5 * TILE + 10, z: 5 * TILE + 10 }]);
  assert.equal(store.stats().recomputes, 1);
  const before = rowsSpy.within;
  for (let i = 0; i < 1000; i++) store.setFocus([{ x: 5 * TILE + 10 + (i % 300), z: 5 * TILE + 20 + (i % 200) }]);
  assert.equal(store.stats().recomputes, 1, 'a thousand frames inside one tile: no new ring');
  assert.equal(rowsSpy.within, before, 'and no query of the rows');
  store.setFocus([{ x: 6 * TILE + 5, z: 5 * TILE + 5 }]);
  assert.equal(store.stats().recomputes, 2, 'one tile east: a new ring');
  const calls = f.calls.length;
  store.setFocus([{ x: 6 * TILE + 5, z: 5 * TILE + 5 }, { x: 20 * TILE + 5, z: 20 * TILE + 5 }]);
  assert.equal(store.stats().recomputes, 3, 'a second focus point is a new set');
  assert.ok(f.calls.slice(calls).includes('0/20/20'), 'the second point got its own tiles');
  store.setFocus([{ x: 20 * TILE + 9, z: 20 * TILE + 9 }, { x: 6 * TILE + 9, z: 5 * TILE + 9 }]);
  assert.equal(store.stats().recomputes, 3, 'the same two tiles in another order are the same set');
  for (const id of [...f.calls]) f.ok(id);
  await flush();
  assert.equal(store.zoneAt(20 * TILE + 5, 20 * TILE + 5), 'Zone 0/20/20');
});

test('the least recently used tiles go first, but a tile that is wanted now is never dropped', async () => {
  const { store, f } = makeStore(40, { fineRadiusM: 0.9 * TILE, maxFine: 6, maxInFlight: 50 });
  const settle = async () => {
    for (let k = 0; k < 5; k++) {
      for (const id of f.calls) {
        try {
          f.ok(id);
        } catch {}
      }
      await flush();
    }
  };
  store.setFocus([centre(5, 5)]);
  await settle();
  const a = store.stats();
  assert.ok(a.fine >= 4 && a.fine <= 9, `the ring around (5,5) is ${a.fine} tiles`);
  assert.equal(a.evictions, 0, 'nothing is dropped while everything is wanted');
  store.setFocus([centre(30, 30)]);
  await settle();
  const b = store.stats();
  assert.ok(b.fine <= 6 || b.fine === b.wanted, `kept ${b.fine} tiles with a limit of 6 and ${b.wanted} wanted`);
  assert.ok(b.evictions >= a.fine - 6, 'the old ring was let go');
  assert.equal(store.zoneAt(30.5 * TILE, 30.5 * TILE), 'Zone 0/30/30', 'the tile the player is in survived');
  assert.equal(store.zoneAt(5.5 * TILE, 5.5 * TILE), null, 'the old one is gone');
});

test('ensureLoaded: jumps the queue, answers with what loaded and what failed, and answers at once when nothing is missing', async () => {
  const { store, f } = makeStore(20, { fineRadiusM: 2 * TILE, maxInFlight: 1 });
  store.setFocus([centre(2, 2)]);
  assert.deepEqual(f.calls, ['0/2/2']);
  assert.ok(store.needs(centre(15, 15).x, centre(15, 15).z, 10) === 1);
  let answer = null;
  const p = store.ensureLoaded(centre(15, 15).x, centre(15, 15).z, 10).then((r) => (answer = r));
  f.ok('0/2/2');
  await flush();
  assert.equal(f.calls[1], '0/15/15', 'the jump target is next, ahead of the rest of the ring around the player');
  assert.equal(answer, null, 'not answered until it is in');
  f.bad('0/15/15');
  await p;
  assert.deepEqual(answer, { wanted: 1, loaded: 0, failed: 1 });
  assert.equal(store.needs(centre(15, 15).x, centre(15, 15).z, 10), 0, 'a failed tile is not asked for again');
  assert.deepEqual(await store.ensureLoaded(centre(15, 15).x, centre(15, 15).z, 10), { wanted: 1, loaded: 0, failed: 1 });
  store.retryFailed();
  const again = store.ensureLoaded(centre(15, 15).x, centre(15, 15).z, 10);
  // one slot: the fetch that retryFailed started is answered first, then the jump target is next
  const busy = f.open();
  assert.equal(busy.length, 1);
  assert.notEqual(busy[0], '0/15/15');
  f.ok(busy[0]);
  await flush();
  assert.deepEqual(f.open(), ['0/15/15'], 'the jump target goes ahead of the rest of the ring');
  assert.equal(f.calls.filter((id) => id === '0/15/15').length, 2, 'after retryFailed it is fetched again');
  f.ok('0/15/15');
  assert.deepEqual(await again, { wanted: 1, loaded: 1, failed: 0 });
  assert.deepEqual(await S.createMetaStore({}).ensureLoaded(0, 0, 1000), { wanted: 0, loaded: 0, failed: 0 }, 'a store with nothing answers at once');
  const bare = S.createMetaStore({});
  bare.setRows(W.packRows(grid, squareRows(3)));
  assert.deepEqual(await bare.ensureLoaded(centre(1, 1).x, centre(1, 1).z, 10), { wanted: 1, loaded: 0, failed: 0 }, 'no fetcher: nothing can be loaded, and it does not wait for ever');
});

test('ensureLoaded: the newest jump is fetched first, and tiles someone waits for are kept even past the limit', async () => {
  // the newest request goes to the front: A is asked, then B, and B is fetched before A
  const { store, f } = makeStore(30, { fineRadiusM: 0.4 * TILE, maxInFlight: 1 });
  store.setFocus([centre(2, 2)]);
  assert.deepEqual(f.open(), ['0/2/2']);
  const A = store.ensureLoaded(centre(20, 20).x, centre(20, 20).z, 10);
  const B = store.ensureLoaded(centre(25, 25).x, centre(25, 25).z, 10);
  f.ok('0/2/2');
  await flush();
  assert.deepEqual(f.open(), ['0/25/25'], 'B was asked last: it is first');
  f.ok('0/25/25');
  await flush();
  assert.deepEqual(f.open(), ['0/20/20']);
  f.ok('0/20/20');
  assert.deepEqual(await Promise.all([A, B]), [{ wanted: 1, loaded: 1, failed: 0 }, { wanted: 1, loaded: 1, failed: 0 }]);

  // a waiter that wants more tiles than the store keeps still gets all of them in before it is answered
  const small = makeStore(20, { fineRadiusM: 0, maxFine: 3, maxInFlight: 9 });
  const at = centre(10, 10);
  const wait = small.store.ensureLoaded(at.x, at.z, 1.1 * TILE);
  await small.f.drain();
  const r = await wait;
  assert.ok(r.wanted >= 9, `a plus-shaped or square ring of ${r.wanted} tiles`);
  assert.deepEqual(r, { wanted: r.wanted, loaded: r.wanted, failed: 0 }, 'every tile it waited for was kept until it was answered');
  assert.equal(small.store.stats().evictions, 0, 'nothing was dropped while someone waited');
  assert.equal(small.store.zoneAt(at.x, at.z), 'Zone 0/10/10');

  // a later jump replaces what the store keeps for the latest call, but the call still waiting keeps its tiles until it is answered
  const two = makeStore(20, { fineRadiusM: 0, maxFine: 1, maxInFlight: 9 });
  const p1 = centre(5, 5);
  const p2 = centre(15, 15);
  const first = two.store.ensureLoaded(p1.x, p1.z, 1.1 * TILE);
  const second = two.store.ensureLoaded(p2.x, p2.z, 10);
  await two.f.drain();
  const r1 = await first;
  assert.deepEqual(r1, { wanted: r1.wanted, loaded: r1.wanted, failed: 0 }, 'the first call got all its tiles although a second call came after it');
  assert.equal(r1.wanted, 9);
  assert.deepEqual(await second, { wanted: 1, loaded: 1, failed: 0 });
});

test('a fetch that throws, rejects or returns the wrong tile counts as failed and never reaches the map', async () => {
  const calls = [];
  const store = S.createMetaStore({
    fetchFine: (id) => {
      calls.push(id);
      if (id === '0/0/0') throw new Error('sync boom');
      if (id === '0/1/0') return Promise.reject(new Error('404'));
      if (id === '0/0/1') return Promise.resolve(tileMeta('0/9/9'));
      if (id === '0/1/1') return Promise.resolve({ id, bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 1 } });
      return Promise.resolve(tileMeta(id));
    },
    maxInFlight: 8,
  });
  store.setRows(W.packRows(grid, squareRows(3)));
  const r = await store.ensureLoaded(1.5 * TILE, 1.5 * TILE, 3 * TILE);
  assert.equal(r.wanted, 9);
  assert.equal(r.failed, 4);
  assert.equal(r.loaded, 5);
  assert.equal(store.stats().failures, 4);
  assert.equal(store.zoneAt(0.5 * TILE, 0.5 * TILE), null, 'the tile that threw has no zone');
  assert.equal(store.zoneAt(2.5 * TILE, 2.5 * TILE), 'Zone 0/2/2');
});

test('reset ignores a fetch that comes back after it, setRows drops tiles whose version moved, and hero tiles are not fetched', async () => {
  const { store, f } = makeStore(6, { fineRadiusM: 0.5 * TILE, maxInFlight: 4 });
  store.setFocus([centre(2, 2)]);
  const id = f.calls[0];
  store.reset();
  f.ok(id);
  await flush();
  assert.equal(store.stats().fine, 0, 'a late answer after reset is ignored');
  assert.equal(store.stats().loading, 0);
  store.setFocus([centre(2, 2)]);
  assert.ok(f.open().includes('0/2/2'), 'fetched again after the reset');
  f.ok('0/2/2');
  await flush();
  assert.equal(store.stats().fine, 1);
  assert.equal(store.zoneAt(centre(2, 2).x, centre(2, 2).z), 'Zone 0/2/2');
  store.setRows(W.packRows(grid, squareRows(6, { version: 2 })));
  assert.equal(store.stats().fine, 0, 'a new version of the tile means the old meta is dropped');
  const heroRows = squareRows(3).map((r) => (r.x === 1 && r.z === 1 ? { ...r, kind: W.ROW_HERO } : r));
  const h = makeStore(3, { fineRadiusM: 5 * TILE, maxInFlight: 50 });
  h.store.setRows(W.packRows(grid, heroRows));
  h.store.setFocus([centre(1, 1)]);
  assert.ok(!h.f.calls.includes('0/1/1'), 'a hero district has its meta already, it is not a tile to fetch');
  assert.equal(h.f.calls.length, 8);
});

test('two stores fed the same moves ask for the same tiles in the same order', async () => {
  const run = async () => {
    const { store, f } = makeStore(25, { fineRadiusM: 1.2 * TILE, maxInFlight: 3 });
    for (const [x, z] of [[3, 3], [4, 3], [10, 12], [3, 3]]) {
      store.setFocus([centre(x, z)]);
      for (const id of [...f.calls]) {
        try {
          f.ok(id);
        } catch {}
      }
      await flush();
      await flush();
    }
    return { calls: f.calls, stats: store.stats() };
  };
  assert.deepEqual(await run(), await run());
});

// ---------------------------------------------------------------- the registry carries meta
test('the registry carries a district meta: id and bounds default to the district, a meta of another district is refused', () => {
  const reg = createRegistry();
  const build = function* () {};
  const def = reg.add({ id: 'mandalay-bay', bounds: { minX: 0, maxX: 500, minZ: 0, maxZ: 500 }, build, meta: { zones: [{ name: 'Mandalay Bay', minX: 0, maxX: 500, minZ: 0, maxZ: 500 }] } });
  assert.equal(def.meta.id, 'mandalay-bay');
  assert.deepEqual({ ...def.meta.bounds }, { minX: 0, maxX: 500, minZ: 0, maxZ: 500 });
  assert.ok(Object.isFrozen(def.meta));
  assert.equal(reg.add({ id: 'plain', bounds: { minX: 0, maxX: 5, minZ: 0, maxZ: 5 }, build }).meta, undefined, 'meta is optional');
  assert.throws(() => reg.add({ id: 'other', bounds: { minX: 0, maxX: 5, minZ: 0, maxZ: 5 }, build, meta: { id: 'mandalay-bay' } }), /asked for other and got mandalay-bay/);
  assert.throws(() => reg.add({ id: 'bad', bounds: { minX: 0, maxX: 5, minZ: 0, maxZ: 5 }, build, meta: { features: [{ kind: 'x', x: 0, z: 0, w: 1, d: 1, color: '#000' }] } }), /kind/);
});

// ---------------------------------------------------------------- what the map layer reads (streaming PR 4b)
test('rows.extent: the rectangle of the level-0 tiles that hold something; nothing, or only holes and coarse rows, is null', () => {
  const p = W.packRows(grid, [row(0, 0), row(-3, 2, { kind: W.ROW_HERO }), row(5, 5, { kind: W.ROW_NOTHING }), row(9, 9, { level: 1 })]);
  assert.deepEqual({ ...p.extent }, { minX: -3 * TILE, maxX: 1 * TILE, minZ: 0, maxZ: 3 * TILE });
  assert.ok(Object.isFrozen(p.extent));
  assert.equal(W.packRows(grid, []).extent, null);
  assert.equal(W.packRows(grid, [row(1, 1, { kind: W.ROW_NOTHING }), row(0, 0, { level: 2 })]).extent, null);
});

test('hero-only reads: heroFeaturesWithin, heroMarkersWithin and heroBounds never include range-loaded tile meta', async () => {
  const { store, f } = makeStore(4, { fineRadiusM: 5 * TILE, maxInFlight: 50 });
  assert.equal(store.heroBounds(), null);
  store.setHero({ id: 'hero-a', bounds: { minX: 100000, maxX: 100100, minZ: 0, maxZ: 100 }, features: [{ kind: 'plaza', x: 100050, z: 50, w: 50, d: 50, color: '#aaa' }], markers: [{ x: 100010, z: 10, color: '#fa0' }] });
  store.setHero({ id: 'hero-b', bounds: { minX: 100200, maxX: 100300, minZ: -400, maxZ: -300 }, features: [{ kind: 'park', x: 100250, z: -350, w: 20, d: 20, color: '#080' }] });
  store.setFocus([centre(1, 1)]);
  for (const id of f.open()) f.ok(id);
  await flush();
  assert.ok(store.stats().fine > 0);
  const everything = { minX: -1e6, maxX: 1e6, minZ: -1e6, maxZ: 1e6 };
  assert.equal(store.featuresWithin(everything).length, store.stats().fine + 2, 'featuresWithin has the tiles too');
  assert.deepEqual(store.heroFeaturesWithin(everything).map((x) => x.kind), ['plaza', 'park'], 'heroes only, in district id order');
  assert.equal(store.heroFeaturesWithin({ minX: 100000, maxX: 100100, minZ: 0, maxZ: 100 }).length, 1);
  assert.equal(store.heroFeaturesWithin({ minX: 0, maxX: 1000, minZ: 0, maxZ: 1000 }).length, 0);
  assert.equal(store.heroMarkersWithin(everything).length, 1);
  assert.equal(store.heroMarkersWithin({ minX: 0, maxX: 10, minZ: 0, maxZ: 10 }).length, 0);
  assert.deepEqual({ ...store.heroBounds() }, { minX: 100000, maxX: 100300, minZ: -400, maxZ: 100 });
  store.removeHero('hero-b');
  assert.deepEqual({ ...store.heroBounds() }, { minX: 100000, maxX: 100100, minZ: 0, maxZ: 100 });
});
