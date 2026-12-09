// The tile layer (src/streaming/tileLayer.ts): the class a device starts in, the governor that steps it, and the radii the loader is told, with the REAL
// registry, loader, tile source and governor, a fake host, a fake network and no three.js. What it proves: the starting class follows the device facts
// unless one is named; the loader is given the radii of the class the layer is in, and again whenever the class steps; slow frames step the class down
// (and only down, and the ceiling goes with it), fast frames step it up toward the ceiling; with no governor the class never moves; a step changes the
// pace the source adds tiles at (the class's uploadPerFrame); the layer keeps the loader building what the source registers; and `reset` empties it.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as B from '../../src/streaming/budget.ts';
import * as L from '../../src/streaming/loader.ts';
import * as G from '../../src/streaming/registry.ts';
import * as R from '../../src/streaming/rows.ts';
import * as T from '../../src/streaming/tiles.ts';
import * as Y from '../../src/streaming/tileLayer.ts';

const TILE = 402.336;
const GRID = T.makeGrid(TILE, { levels: 1 });
const SIDE = 16; // 16 x 16 tiles: 4 miles square
const rows = [];
for (let z = 0; z < SIDE; z++) for (let x = 0; x < SIDE; x++) rows.push({ level: 0, x, z, version: 1, kind: R.ROW_GENERATED, buildings: 400, roads: 120, heightM: 30, packOffset: 0, packLength: 100 });
const tid = (x, z) => `0/${x}/${z}`;
const tick = () => new Promise((r) => setImmediate(r));
const at = (x, z) => ({ id: 'cat', x, z, vx: 0, vz: 0 });
const MIDDLE = at(8 * TILE, 8 * TILE);
/** A governor that looks after 10 frames, with no warm-up and no hold: the tests need not run 10 seconds of frames. */
const QUICK = { warmupFrames: 0, span: 10, severeFrames: 5, upFrames: 10, holdFrames: 0 };

function setup(opts = {}) {
  const registry = G.createRegistry();
  const radiiCalls = [];
  const host = {
    open: (def) => ({ id: def.id }),
    finish: () => ({ vertices: 10, geometryMB: 0, canvasMB: 0 }),
    abort() {},
    unload() {},
  };
  const inner = L.createLoader(registry, host, { loadM: 50, keepM: 50, lookAheadS: 0, stepsPerUpdate: 64, cellM: 10, unloadsPerUpdate: 100 });
  const held = new Set(); // ids the loader is made to say it still holds
  const loader = {
    state: (id) => (held.has(id) ? 'loaded' : inner.state(id)),
    setTileRadii(r) {
      radiiCalls.push(r);
      inner.setTileRadii(r);
    },
  };
  const calls = [];
  const layer = Y.createTileLayer({
    registry,
    loader,
    rows: R.packRows(GRID, rows),
    blob: (r) => {
      calls.push(tid(r.x, r.z));
      return Promise.resolve(new Uint8Array([r.x, r.z]));
    },
    makeInput: (r) => ({ id: tid(r.x, r.z), bounds: T.tileBounds(GRID, r), estimate: { vertices: 10 }, build: function* () { yield 1; } }),
    ...opts,
  });
  const w = {
    registry,
    loader: inner,
    held,
    layer,
    radiiCalls,
    calls,
    async frame(ms = 16, ...focuses) {
      layer.update(ms, focuses.length ? focuses : [MIDDLE]);
      inner.update(focuses.length ? focuses : [MIDDLE]);
      await tick();
    },
    async frames(n, ms = 16, ...focuses) {
      for (let i = 0; i < n; i++) await w.frame(ms, ...focuses);
    },
  };
  return w;
}

test('the class a device starts in follows what the browser says, unless one is named', () => {
  assert.equal(setup({ facts: { cores: 2 } }).layer.cls, 'low');
  assert.equal(setup({ facts: { cores: 4, memoryGB: 8 } }).layer.cls, 'mid');
  assert.equal(setup({ facts: { cores: 8, memoryGB: 8 } }).layer.cls, 'high');
  assert.equal(setup({}).layer.cls, 'mid', 'a browser that says nothing starts in the middle');
  assert.equal(setup({ facts: { cores: 2 }, cls: 'high' }).layer.cls, 'high', 'a named class wins over the facts');
  for (const cls of B.DEVICE_CLASSES) assert.deepEqual(setup({ cls }).layer.source.budget, B.budgetFor(cls));
});

test('the loader is told how far tiles reach as soon as the layer exists, and the radii are the ones of the class', () => {
  for (const cls of B.DEVICE_CLASSES) {
    const w = setup({ cls });
    assert.equal(w.radiiCalls.length, 1);
    assert.deepEqual(w.radiiCalls[0], w.layer.source.radii());
    assert.equal(w.radiiCalls[0].loadM, B.budgetFor(cls).lightRadiusM, `${cls}: the light radius`);
    assert.ok(w.radiiCalls[0].keepM > w.radiiCalls[0].loadM, `${cls}: a margin to keep`);
  }
});

test('frames fetch the tiles around the player, the loader builds them, and the tiles reach as far as the class says and no farther', async () => {
  const w = setup({ cls: 'mid', governor: false });
  await w.frames(90); // 132 tiles at two an update
  const stats = w.layer.stats();
  assert.ok(stats.wanted > 100 && stats.registered === stats.wanted, `${JSON.stringify(stats)}`);
  assert.equal(stats.cls, 'mid');
  assert.equal(stats.frames, 90);
  const ids = w.layer.source.ids();
  const built = ids.filter((id) => w.loader.state(id) === 'loaded');
  assert.equal(built.length, ids.length, 'every tile the source registered was built by the loader');
  // the farthest built tile is inside the light radius of the player
  const lightM = B.budgetFor('mid').lightRadiusM;
  for (const id of ids) {
    const [, x, z] = id.split('/').map(Number);
    const dx = Math.max(x * TILE - MIDDLE.x, 0, MIDDLE.x - (x + 1) * TILE);
    const dz = Math.max(z * TILE - MIDDLE.z, 0, MIDDLE.z - (z + 1) * TILE);
    assert.ok(Math.hypot(dx, dz) <= lightM + 1, `${id} is ${Math.hypot(dx, dz)} m away, past ${lightM}`);
  }
  assert.ok(!w.layer.idle());
});

test('slow frames step the class down one place, tell the loader the new radii, and lower the ceiling; stepping does not go below low', async () => {
  const w = setup({ cls: 'high', governor: QUICK });
  assert.equal(w.layer.cls, 'high');
  await w.frames(10, 40);
  assert.equal(w.layer.cls, 'mid', 'ten frames of 40 ms step one class down');
  assert.deepEqual(w.layer.source.budget, B.budgetFor('mid'));
  assert.equal(w.radiiCalls.length, 2);
  assert.deepEqual(w.radiiCalls[1], w.layer.source.radii());
  assert.equal(w.radiiCalls[1].loadM, B.budgetFor('mid').lightRadiusM);
  let s = w.layer.stats();
  assert.equal(s.classChanges, 1);
  assert.deepEqual(s.classes, ['mid']);
  assert.equal(s.ceiling, 'mid', 'the class it left is out: the ceiling went down with it');
  await w.frames(10, 40);
  assert.equal(w.layer.cls, 'low');
  await w.frames(40, 40);
  assert.equal(w.layer.cls, 'low', 'low is the floor');
  s = w.layer.stats();
  assert.deepEqual(s.classes, ['mid', 'low']);
  assert.equal(w.radiiCalls.length, 3);
});

test('after a step down the tiles beyond the new light radius go, and the nearest ones stay built', async () => {
  const w = setup({ cls: 'high', governor: QUICK });
  await w.frames(120);
  const before = w.layer.source.ids();
  assert.ok(before.length > 100, `${before.length} tiles at high`);
  await w.frames(10, 40); // down to mid
  await w.frames(120);
  const after = w.layer.source.ids();
  assert.ok(after.length < before.length, `${after.length} tiles at mid against ${before.length} at high`);
  const under = tid(8, 8);
  assert.ok(after.includes(under) && w.loader.state(under) === 'loaded', 'the tile under the player stays');
  for (const id of before.filter((i) => !after.includes(i))) assert.notEqual(w.loader.state(id), 'loaded', `${id} was dropped from the registry and is still built`);
});

test('fast frames step the class up one place at a time, toward the ceiling and not past it', async () => {
  const w = setup({ cls: 'low', ceiling: 'high', governor: QUICK });
  await w.frames(12, 5);
  assert.equal(w.layer.cls, 'mid');
  assert.equal(w.layer.stats().ceiling, 'high');
  await w.frames(30, 5);
  assert.equal(w.layer.cls, 'high');
  await w.frames(60, 5);
  assert.equal(w.layer.cls, 'high', 'the ceiling holds');
  assert.deepEqual(w.layer.stats().classes, ['mid', 'high']);
  assert.deepEqual(w.radiiCalls.map((r) => r.loadM), [B.budgetFor('low').lightRadiusM, B.budgetFor('mid').lightRadiusM, B.budgetFor('high').lightRadiusM]);
  const tiny = setup({ cls: 'low', ceiling: 'mid', governor: QUICK });
  await tiny.frames(12, 1);
  assert.equal(tiny.layer.cls, 'mid', 'a frame of 1 ms is a very fast frame, not a missing one');
  const noCeiling = setup({ cls: 'low', governor: QUICK });
  await noCeiling.frames(60, 5);
  assert.equal(noCeiling.layer.cls, 'low', 'with no ceiling named the start class is the ceiling');
});

test('with no governor the class never moves, whatever the frames cost', async () => {
  const w = setup({ cls: 'mid', governor: false });
  await w.frames(1200, 100); // past the default governor's 600 warm-up frames and its 3 s span: one that was left on would have stepped by now
  assert.equal(w.layer.cls, 'mid');
  assert.equal(w.layer.stats().classChanges, 0);
  assert.equal(w.radiiCalls.length, 1);
  assert.equal(w.layer.stats().ceiling, 'mid');
});

test('a bad frame time is no evidence: NaN, negative and infinite times do not step the class', async () => {
  const w = setup({ cls: 'high', governor: QUICK });
  for (const ms of [NaN, -5, Infinity, NaN, -1, Infinity, NaN, -5, Infinity, NaN, -5, Infinity]) await w.frame(ms);
  assert.equal(w.layer.cls, 'high');
});

test('a frame of no time is a paused game, not a fast one: 0 ms frames never step the class up, and do not push out a slow stretch either', async () => {
  const up = setup({ cls: 'low', ceiling: 'high', governor: QUICK });
  await up.frames(200, 0);
  assert.equal(up.layer.cls, 'low', 'a menu left open does not look like a fast machine');
  // ten slow frames with a paused stretch between each pair still step down: the pauses are not counted as fast samples
  const down = setup({ cls: 'high', governor: QUICK });
  for (let i = 0; i < 10; i++) {
    await down.frame(40);
    await down.frames(5, 0);
  }
  assert.equal(down.layer.cls, 'mid');
});

test('the layer gives the source the loader word for when a tile is gone: a tile swapped to another density is not added again while the loader still holds it', async () => {
  const w = setup({ cls: 'high', governor: QUICK });
  await w.frames(120);
  const ids = w.layer.source.ids();
  const dense = ids.filter((id) => w.layer.source.densityOf(id) === 'dense');
  const edge = dense.sort((a, b) => Math.hypot(...b.split('/').slice(1).map((n) => Number(n) - 8)) - Math.hypot(...a.split('/').slice(1).map((n) => Number(n) - 8)))[0];
  w.held.add(edge);
  await w.frames(10, 40); // down to mid: the dense radius shrinks and the farthest dense tile becomes a light one
  assert.equal(w.layer.cls, 'mid');
  await w.frames(40);
  assert.equal(w.registry.get(edge), undefined, edge + ' is out of the registry while the loader still holds the old one');
  assert.ok(!w.layer.source.ids().includes(edge));
  w.held.delete(edge);
  await w.frames(10);
  assert.equal(w.layer.source.densityOf(edge), 'light', edge + ' came back as a light tile once the loader let go');
  assert.ok(w.registry.get(edge));
});

test('the pace tiles are added at follows the class: its uploadPerFrame, unless the caller fixes one', async () => {
  for (const [cls, per] of [['low', 1], ['mid', 2], ['high', 4]]) {
    const w = setup({ cls, governor: false });
    await w.frames(1); // asks for the first tiles
    await w.frames(1); // they have answered: the first adds
    assert.equal(w.layer.stats().adds, per, `${cls}: ${per} adds in the first frame that has tiles`);
  }
  const fixed = setup({ cls: 'high', governor: false, source: { addsPerUpdate: 1 } });
  await fixed.frames(2);
  assert.equal(fixed.layer.stats().adds, 1);
  const stepping = setup({ cls: 'mid', governor: QUICK });
  await stepping.frames(10, 40); // down to low: one an update from here
  const added = stepping.layer.stats().adds;
  await stepping.frame(16);
  assert.equal(stepping.layer.stats().adds - added, 1, 'one add per update at low');
});

test('reset takes every tile out of the registry and the layer is idle; answers still in the air do not bring them back', async () => {
  const w = setup({ cls: 'mid', governor: false });
  await w.frames(30);
  assert.ok(w.layer.stats().registered > 20);
  w.layer.reset();
  assert.equal(w.layer.stats().registered, 0);
  assert.equal(w.registry.size, 0);
  assert.ok(w.layer.idle());
  await w.frames(2, 16, at(99999, 99999)); // far from every tile
  assert.equal(w.registry.size, 0);
});

test('the layer is a pure function of what it is given: two runs of the same script make the same fetches and the same classes', async () => {
  const run = async () => {
    const w = setup({ cls: 'high', governor: QUICK });
    await w.frames(30);
    await w.frames(20, 40);
    await w.frames(30, 16, at(3 * TILE, 3 * TILE));
    return JSON.stringify({ calls: w.calls, stats: w.layer.stats(), ids: w.layer.source.ids(), radii: w.radiiCalls });
  };
  assert.equal(await run(), await run());
});
