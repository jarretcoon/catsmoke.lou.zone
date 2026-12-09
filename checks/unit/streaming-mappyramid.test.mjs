// The map tile pyramid (streaming PR 4b, src/streaming/mapPyramid.ts). Plain node --test, no browser: node scripts/check.mjs runs it in shard 1,
// `bun run unit` runs it by hand.
// What it proves: a zoom reads the right level and a view never needs more tiles than the screen can show; the bake puts a shape in every tile
// it touches (a tile edge belongs to the tile it ends in), each level keeps less than the one below and nothing it has not got, markers
// only where a dot is still readable, and the bake is the same every time; a query asks for the missing tiles nearest the centre first, a few
// at a time, forgets the ones the view has left, keeps the ones it is looking at, never asks twice, and treats a failed tile and a late answer after
// a reset as what they are; a shape that crosses tiles comes out once; and the same array comes back while nothing changed.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../../src/streaming/mapPyramid.ts';
import * as T from '../../src/streaming/tiles.ts';

const TILE = 400;
const grid = T.makeGrid(TILE);
const flush = () => new Promise((r) => setImmediate(r));
const f = (kind, x, z, w, d, extra = {}) => ({ kind, x, z, w, d, color: '#888', ...extra });

function manual() {
  const calls = [];
  const pending = new Map();
  return {
    calls,
    fetch: (id) => {
      calls.push(id);
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject, done: false }));
    },
    ok: (id, input = { features: [f('road', 0, 0, 10, 10)] }) => {
      const q = pending.get(id);
      if (!q || q.done) throw new Error('no open fetch for ' + id);
      q.done = true;
      q.resolve(input);
    },
    bad: (id) => {
      const q = pending.get(id);
      if (!q || q.done) throw new Error('no open fetch for ' + id);
      q.done = true;
      q.reject(new Error('404'));
    },
    open: () => [...pending.keys()].filter((id) => !pending.get(id).done),
  };
}
const view = (cx, cz, wPx, hPx, mpp) => ({ minX: cx - (wPx / 2) * mpp, maxX: cx + (wPx / 2) * mpp, minZ: cz - (hPx / 2) * mpp, maxZ: cz + (hPx / 2) * mpp, mpp });

test('levelFor: the finest level whose tile is at least 96 pixels wide on screen; nonsense reads level 0', () => {
  const p = P.createMapPyramid({ grid });
  assert.equal(p.levelFor(0.12), 0);
  assert.equal(p.levelFor(0.8), 0);
  assert.equal(p.levelFor(4.1), 0, '400 m / 4.1 = 97.5 px');
  assert.equal(p.levelFor(4.2), 1, '400 m / 4.2 = 95.2 px: too small, a mile-wide tile is 381 px');
  assert.equal(p.levelFor(6), 1);
  assert.equal(p.levelFor(60), 2);
  assert.equal(p.levelFor(1000), 3);
  assert.equal(p.levelFor(1e9), 3, 'the coarsest level is the last resort');
  for (const bad of [0, -1, NaN, Infinity]) assert.equal(p.levelFor(bad), 0, `mpp ${bad}`);
  assert.equal(P.createMapPyramid({ grid, minTilePx: 400 }).levelFor(1), 0);
  assert.equal(P.createMapPyramid({ grid, minTilePx: 400 }).levelFor(1.5), 1);
  assert.throws(() => P.createMapPyramid({ grid, minTilePx: 0 }), /minTilePx/);
  assert.throws(() => P.createMapPyramid({ grid, maxTiles: 0 }), /maxTiles/);
  assert.throws(() => P.createMapPyramid({ grid, maxInFlight: 1.5 }), /maxInFlight/);
});

test('keepAtLevel: buildings by area, roads by width, everything else by area; level 0 keeps all, and a coarser level keeps a subset', () => {
  const sample = [f('building', 0, 0, 5, 5), f('building', 0, 0, 20, 20), f('building', 0, 0, 100, 50), f('building', 0, 0, 300, 300), f('road', 0, 0, 4, 900), f('road', 0, 0, 9, 900), f('road', 0, 0, 16, 900), f('water', 0, 0, 30, 30), f('park', 0, 0, 60, 60), f('plaza', 0, 0, 300, 300)];
  for (const s of sample) assert.ok(P.keepAtLevel(s, 0));
  const counts = [0, 1, 2, 3].map((l) => sample.filter((s) => P.keepAtLevel(s, l)).length);
  assert.deepEqual(counts, [10, 9, 6, 3], 'level 1 drops the 25 m2 hut, level 2 the 400 m2 house, the narrow road and the pond, level 3 all but the big block, the avenue and the plaza');
  for (let l = 1; l < 4; l++) for (const s of sample) assert.ok(!P.keepAtLevel(s, l) || P.keepAtLevel(s, l - 1), 'a coarser level never keeps what a finer one dropped');
  assert.ok(P.keepAtLevel(sample[0], -3) && P.keepAtLevel(sample[0], 0.9), 'a level below zero or a fraction reads level 0');
  assert.ok(!P.keepAtLevel(sample[0], 99), 'a level past the table reads the coarsest');
});

test('bakeLevel: a shape is in every tile it touches, a tile edge belongs to the tile it ends in, and the result is the same every time', () => {
  const road = f('road', 400, 0, 20, 1000); // x 390..410 (tiles 0 and 1), z -500..500 (tiles -2, -1, 0, 1)
  const exact = f('building', 200, 200, 400, 400); // exactly tile (0, 0): 0..400 x 0..400
  const neg = f('plaza', -10, -10, 4, 4);
  const t = P.bakeLevel(grid, [road, exact, neg], [{ x: 5, z: 5, color: '#f00' }, { x: -5, z: 405, color: '#0f0' }], 0);
  assert.deepEqual([...t.keys()], ['0/-1/-1', '0/-1/1', '0/0/-2', '0/0/-1', '0/0/0', '0/0/1', '0/1/-2', '0/1/-1', '0/1/0', '0/1/1'].sort(), 'the road is in eight tiles, the plaza and a marker in their own');
  assert.equal(t.get('0/0/0').features.length, 2, 'the road and the exact building, nothing of the plaza');
  assert.equal(t.get('0/1/0').features.length, 1, 'the exact building ends at x 400: tile 1 does not hold it');
  assert.equal(t.get('0/1/0').features[0], road);
  assert.equal(t.get('0/-1/-1').features[0], neg);
  assert.equal(t.get('0/0/0').markers.length, 1);
  assert.equal(t.get('0/-1/1').markers.length, 1, 'a marker is in the tile that holds it, negative x included');
  const again = P.bakeLevel(grid, [road, exact, neg], [{ x: 5, z: 5, color: '#f00' }, { x: -5, z: 405, color: '#0f0' }], 0);
  assert.deepEqual([...again.keys()], [...t.keys()]);
  assert.throws(() => P.bakeLevel(grid, [], [], 4), /no level 4/);
  assert.throws(() => P.bakeLevel(grid, [], [], -1), /no level -1/);
  assert.equal(P.bakeLevel(grid, [], [], 2).size, 0, 'nothing in, no tiles out');
});

test('bakePyramid: each level keeps a subset of the one below, markers stop where a dot is not readable, and level 3 tiles are 16 miles wide', () => {
  const feats = [];
  for (let i = 0; i < 60; i++) feats.push(f(i % 3 === 0 ? 'road' : 'building', (i * 137) % 5000, (i * 251) % 5000, 3 + ((i * 7) % 90), 3 + ((i * 11) % 400)));
  const marks = [{ x: 100, z: 100, color: '#fff' }, { x: 3000, z: 3000, color: '#fff' }];
  const all = P.bakePyramid(grid, feats, marks);
  const at = (level) => [...all].filter(([id]) => id.startsWith(level + '/'));
  const uniq = (level) => new Set(at(level).flatMap(([, t]) => t.features));
  assert.ok(uniq(0).size === 60);
  for (let l = 1; l < 4; l++) {
    assert.ok(uniq(l).size <= uniq(l - 1).size, `level ${l} keeps no more than level ${l - 1}`);
    for (const s of uniq(l)) assert.ok(uniq(l - 1).has(s), `level ${l} keeps a shape that level ${l - 1} lacks`);
  }
  assert.ok(uniq(3).size < uniq(0).size);
  assert.equal(at(0).flatMap(([, t]) => t.markers).length, 2);
  assert.equal(at(1).flatMap(([, t]) => t.markers).length, 2);
  assert.equal(at(2).flatMap(([, t]) => t.markers).length, 0);
  assert.equal(at(3).flatMap(([, t]) => t.markers).length, 0);
  for (const [id] of all) assert.ok(T.parseTileId(id), `${id} is a tile id`);
  assert.ok(at(3).length <= 4, 'a 5 km square needs at most 2 x 2 tiles of 16 miles');
});

test('tilesIn: the tiles that cover the view at its level, nearest the centre first; a view that is not one has none', () => {
  const p = P.createMapPyramid({ grid });
  const v = view(1000, -700, 800, 600, 0.8); // 640 x 480 m: level 0
  const ids = p.tilesIn(v);
  const want = [];
  for (let z = -4; z <= 1; z++) {
    for (let x = -1; x <= 4; x++) {
      const b = T.tileBounds(grid, { level: 0, x, z });
      if (b.maxX > v.minX && b.minX < v.maxX && b.maxZ > v.minZ && b.minZ < v.maxZ) want.push(T.tileId(0, x, z));
    }
  }
  assert.deepEqual([...ids].sort(), want.sort(), 'exactly the tiles the view touches');
  const d = (id) => {
    const b = T.tileBounds(grid, T.parseTileId(id));
    return Math.hypot((b.minX + b.maxX) / 2 - 1000, (b.minZ + b.maxZ) / 2 + 700);
  };
  for (let i = 1; i < ids.length; i++) assert.ok(d(ids[i - 1]) <= d(ids[i]), 'nearest first');
  assert.ok(ids.every((id) => id.startsWith('0/')));
  assert.ok(p.tilesIn(view(0, 0, 800, 600, 6)).every((id) => id.startsWith('1/')));
  assert.ok(p.tilesIn(view(0, 0, 800, 600, 60)).every((id) => id.startsWith('2/')));
  assert.deepEqual(p.tilesIn({ minX: 5, maxX: 5, minZ: 0, maxZ: 10, mpp: 1 }), []);
  assert.deepEqual(p.tilesIn({ minX: NaN, maxX: 5, minZ: 0, maxZ: 10, mpp: 1 }), []);
  assert.deepEqual(p.tilesIn({ minX: 0, maxX: 1e9, minZ: 0, maxZ: 1e9, mpp: 0.1 }), [], 'a view that would need over 1024 tiles is not a view');
  // however far the map is zoomed out, a phone-sized view needs few tiles
  // (past about 260 metres a pixel even the coarsest level is under 96 px wide: the map zooms out to 6 at most)
  for (const mpp of [0.12, 0.5, 1, 4, 6, 20, 100, 250]) assert.ok(p.tilesIn(view(1234, -4321, 430, 900, mpp)).length <= (Math.ceil(430 / 96) + 1) * (Math.ceil(900 / 96) + 1), `mpp ${mpp}`);
});

test('query: missing tiles are asked for centre first, a few at a time, and the queue is thrown away when the view moves', async () => {
  const m = manual();
  const p = P.createMapPyramid({ grid, fetchTile: m.fetch, maxInFlight: 2 });
  const v = view(600, 600, 400, 400, 1); // 400 m square, level 0: tiles x 1..1? (400..800) etc
  const first = p.query(v);
  assert.equal(first.tiles.length, 0);
  const want = p.tilesIn(v);
  assert.ok(want.length >= 4);
  assert.equal(first.loading, want.length);
  assert.deepEqual(m.open(), want.slice(0, 2), 'two in flight, the two nearest the centre');
  // the view moves away before anything arrived: the waiting ones are forgotten, only the two running finish
  const v2 = view(5000, 5000, 400, 400, 1);
  const second = p.query(v2);
  assert.equal(second.loading, p.tilesIn(v2).length);
  m.ok(want[0]);
  await flush();
  assert.equal(p.stats().tiles, 1, 'a tile that arrives after the view left is kept (it was asked for)');
  assert.ok(!m.calls.includes(want[2]), 'a tile the old view had queued is never asked for');
  assert.ok(m.open().every((id) => p.tilesIn(v2).includes(id) || id === want[1]), 'what is open now is the new view (or the old one still running)');
  assert.ok(m.calls.every((id, i) => m.calls.indexOf(id) === i), 'no tile is asked for twice');
});

test('query: loaded tiles are returned, a failed tile is counted and not asked again, and retryFailed asks again', async () => {
  const m = manual();
  const p = P.createMapPyramid({ grid, fetchTile: m.fetch, maxInFlight: 9 });
  const v = view(200, 200, 300, 300, 1); // tile (0,0) and a bit of its neighbours
  const ids = p.tilesIn(v);
  p.query(v);
  assert.deepEqual(m.open().sort(), [...ids].sort());
  m.ok(ids[0], { features: [f('building', 200, 200, 40, 40)], markers: [{ x: 200, z: 200, color: '#fff' }] });
  for (const id of ids.slice(1)) m.bad(id);
  await flush();
  const q = p.query(v);
  assert.equal(q.tiles.length, 1);
  assert.equal(q.tiles[0].id, ids[0]);
  assert.equal(q.failed, ids.length - 1);
  assert.equal(q.loading, 0);
  assert.equal(m.calls.length, ids.length, 'a failed tile is not asked for again by the next query');
  assert.equal(p.features(v).length, 1);
  assert.equal(p.markers(v).length, 1);
  p.retryFailed();
  p.query(v);
  assert.equal(m.calls.length, 2 * ids.length - 1, 'after retryFailed the failed ones are asked for again');
  assert.equal(p.stats().failures, ids.length - 1);
});

test('features: a shape that crosses tiles comes out once, the same array comes back while nothing changed, and a new tile changes it', async () => {
  const p = P.createMapPyramid({ grid });
  const road = f('road', 400, 200, 20, 800, { label: 'Main' }); // crosses tiles (0,0), (1,0), (0,1), (1,1)
  const baked = P.bakeLevel(grid, [road], [], 0);
  assert.ok(baked.size >= 4);
  const v = view(400, 400, 780, 780, 1);
  for (const [id, t] of baked) p.put(id, t);
  const a = p.features(v);
  assert.equal(a.length, 1, 'once, though four tiles hold it');
  assert.equal(a[0].label, 'Main');
  assert.equal(p.features(v), a, 'the same array while nothing changed');
  assert.equal(p.features(view(400.5, 400, 780, 780, 1)), a, 'also after a move inside the same tiles');
  p.put('0/0/0', { features: [road, f('building', 100, 100, 30, 30)] });
  const b = p.features(v);
  assert.notEqual(b, a);
  assert.equal(b.length, 2);
  assert.throws(() => p.put('9/0/0', {}), /not a tile of this grid/);
  assert.throws(() => p.put('nonsense', {}), /not a tile of this grid/);
  assert.throws(() => p.put('0/0/0', { features: [{ kind: 'lava', x: 0, z: 0, w: 1, d: 1, color: '#000' }] }), /kind/);
});

test('the cache keeps what the view is looking at and drops the least recently used, past its limit', async () => {
  const p = P.createMapPyramid({ grid, maxTiles: 3 });
  const here = view(200, 200, 600, 600, 1); // tiles (0,0)..(1,1)
  p.query(here); // no fetcher: nothing is asked for, but these are the tiles the view is looking at
  for (const id of p.tilesIn(here)) p.put(id, { features: [f('road', 0, 0, 10, 10)] });
  p.put('0/50/50', {});
  p.put('0/51/51', {});
  assert.equal(p.stats().tiles, p.tilesIn(here).length + 0, 'the tiles of the view stay, the others are dropped');
  assert.equal(p.query(here).tiles.length, p.tilesIn(here).length);
  assert.ok(p.stats().evictions >= 2);
  const there = view(20000, 20000, 200, 200, 1);
  p.query(there);
  p.put('0/50/50', {});
  p.put('0/51/50', {});
  p.put('0/52/50', {});
  p.put('0/53/50', {});
  assert.ok(p.stats().tiles <= 3 + p.tilesIn(there).length, 'a soft limit: the tiles of the view on top of the limit');
});

test('reset forgets everything and ignores a late answer; a store with no fetcher asks for nothing and never fails', async () => {
  const m = manual();
  const p = P.createMapPyramid({ grid, fetchTile: m.fetch });
  const v = view(200, 200, 300, 300, 1);
  p.query(v);
  const id = m.open()[0];
  p.reset();
  m.ok(id);
  await flush();
  assert.equal(p.stats().tiles, 0, 'a late answer after reset is ignored');
  assert.equal(p.stats().loading, 0);
  const none = P.createMapPyramid({ grid });
  const q = none.query(v);
  assert.deepEqual({ tiles: q.tiles.length, failed: q.failed, level: q.level }, { tiles: 0, failed: 0, level: 0 });
  assert.equal(none.stats().requests, 0);
  none.setFetcher(m.fetch);
  none.query(v);
  assert.ok(none.stats().requests > 0, 'a fetcher given later is used');
});

test('a tile that comes back wrong counts as failed and never reaches the map', async () => {
  const m = manual();
  const p = P.createMapPyramid({ grid, fetchTile: m.fetch, maxInFlight: 9 });
  const v = view(200, 200, 100, 100, 1);
  const [id] = p.tilesIn(v);
  p.query(v);
  m.ok(id, { features: [{ kind: 'road', x: 0, z: 0, w: -5, d: 1, color: '#000' }] });
  await flush();
  assert.equal(p.stats().failures, 1);
  assert.equal(p.query(v).tiles.length, 0);
  assert.equal(p.query(v).failed, 1);
});

test('idle: nothing to show means the pyramid does no work; a grid, a tile or a fetcher wakes it; setGrid forgets the tiles of the old one', () => {
  const none = P.createMapPyramid({});
  assert.ok(none.idle());
  assert.deepEqual(none.tilesIn(view(0, 0, 400, 400, 1)), [], 'no grid, no tiles');
  assert.equal(none.query(view(0, 0, 400, 400, 1)).tiles.length, 0);
  assert.throws(() => none.put('0/0/0', {}), /no grid yet/);
  const p = P.createMapPyramid({ grid });
  assert.ok(p.idle(), 'a grid alone has nothing to show');
  p.put('0/0/0', { features: [f('road', 0, 0, 10, 10)] });
  assert.ok(!p.idle());
  p.setGrid(T.makeGrid(1000, { originX: 5000 }));
  assert.ok(p.idle(), 'the tiles of the old grid are gone');
  assert.equal(p.stats().tiles, 0);
  assert.ok(!P.createMapPyramid({ grid, fetchTile: () => Promise.resolve({}) }).idle(), 'a fetcher means there may be tiles to ask for');
  p.setGrid(null);
  assert.ok(p.idle());
  assert.deepEqual(p.tilesIn(view(0, 0, 400, 400, 1)), []);
});

test('createMapLayer: heroes and tiles together, each source skipped while it is empty, the extent from the source, idle only when both are', () => {
  const p = P.createMapPyramid({ grid });
  const hero = [f('building', 0, 0, 100, 100, '#111', 'Hero')];
  let heroes = hero;
  let extent = null;
  const asked = [];
  const layer = P.createMapLayer({
    pyramid: p,
    heroFeatures: (b) => (asked.push(b), heroes),
    heroMarkers: () => [{ x: 1, z: 1, color: '#0f0' }],
    noHeroes: () => heroes.length === 0,
    extent: () => extent,
  });
  const v = view(0, 0, 400, 400, 1);
  assert.ok(!layer.idle(), 'a hero district is something to draw');
  assert.deepEqual(layer.features(v), hero, 'heroes alone: the heroes themselves');
  assert.deepEqual({ ...asked[0] }, { minX: v.minX, maxX: v.maxX, minZ: v.minZ, maxZ: v.maxZ }, 'the heroes are asked for the view\'s own rectangle');
  assert.equal(layer.markers(v).length, 1);
  heroes = [];
  assert.ok(layer.idle(), 'no heroes and an idle pyramid: idle');
  assert.deepEqual(layer.features(v), []);
  assert.equal(asked.length, 1, 'with no heroes the hero source is not asked');
  p.put('0/0/0', { features: [f('road', 50, 50, 10, 80, '#222')], markers: [{ x: 3, z: 3, color: '#f0f' }] });
  assert.ok(!layer.idle());
  assert.equal(layer.features(v).length, 1);
  heroes = hero;
  assert.deepEqual(layer.features(v).map((x) => x.kind), ['road', 'building'], 'tiles first, heroes on top');
  assert.equal(layer.markers(v).length, 2);
  assert.equal(layer.bounds(), null);
  extent = { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
  assert.deepEqual(layer.bounds(), extent);
});
