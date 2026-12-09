// The tile source (src/streaming/tileSource.ts) with the REAL registry and the REAL loader, a fake network the test answers by hand, and no three.js,
// no browser, no clock (time is the update count). What it proves: the wanted tiles are the ones within the light radius of a focus, dense within the
// dense radius; bytes are asked for nearest first and never more than the budget's in-flight limit; an answer only stores bytes (the registry changes in
// `update`); adds are paced; the +hysteresis margins stop a tile on a border from flapping; a density change removes the tile, waits for the loader to
// let go of it, and adds it again; the resident cap counts dense-tile equivalents and keeps the nearest; failures are retried after a wait; answers for
// tiles nobody wants are ignored; a new budget applies at once and without the margin; the loader built what the source registered out to the light
// radius (`loader.setTileRadii`); two runs of the same script make exactly the same calls.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as B from '../../src/streaming/budget.ts';
import * as L from '../../src/streaming/loader.ts';
import * as G from '../../src/streaming/registry.ts';
import * as R from '../../src/streaming/rows.ts';
import * as T from '../../src/streaming/tiles.ts';
import * as S from '../../src/streaming/tileSource.ts';

const GRID = T.makeGrid(100, { levels: 1 });
const SIDE = 10; // a 10 x 10 block of 100 m tiles, x and z from 0 to 1,000 m
const mid = (over = {}) => ({ cls: 'mid', denseRadiusM: 150, lightRadiusM: 350, maxResidentDTE: 1000, uploadPerFrame: 2, maxInFlight: 3, ...over });
/** A dense tile (400 buildings, 120 roads) is 1 dense-tile equivalent; a light one (60, 40) is 50 / 315. */
const LIGHT_DTE = 50 / 315;
const row = (x, z, extra = {}) => ({ level: 0, x, z, version: 1, kind: R.ROW_GENERATED, buildings: 400, roads: 120, heightM: 30, packOffset: 0, packLength: 100, ...extra });
const allRows = (extra = []) => {
  const rows = [];
  for (let z = 0; z < SIDE; z++) for (let x = 0; x < SIDE; x++) rows.push(row(x, z));
  return rows.concat(extra);
};
const at = (x, z, id = 'cat') => ({ id, x, z, vx: 0, vz: 0 });
const tid = (x, z) => `0/${x}/${z}`;
const tick = () => new Promise((r) => setImmediate(r));

/** What the source should want, worked out here from the distances alone: id -> 'dense' | 'light'. */
function oracle(budget, focuses, side = SIDE) {
  const out = new Map();
  for (let z = 0; z < side; z++) {
    for (let x = 0; x < side; x++) {
      let best = Infinity;
      for (const f of focuses) {
        const dx = Math.max(100 * x - f.x, 0, f.x - (100 * x + 100));
        const dz = Math.max(100 * z - f.z, 0, f.z - (100 * z + 100));
        best = Math.min(best, Math.hypot(dx, dz));
      }
      if (best <= budget.denseRadiusM) out.set(tid(x, z), 'dense');
      else if (best <= budget.lightRadiusM) out.set(tid(x, z), 'light');
    }
  }
  return out;
}

function world({ budget = mid(), rows = allRows(), hysteresisM = 100, cellM = 10, addsPerUpdate = 4, retryAfterUpdates = 5, throwFor = new Set(), loaderCfg = {}, tileRadii = true, wrongId = null } = {}) {
  const registry = G.createRegistry();
  const log = [];
  const built = new Map(); // id -> density the loader built it at
  const host = {
    open(def) {
      log.push(`open ${def.id} ${def.seed ? 'dense' : 'light'}`);
      built.set(def.id, def.seed ? 'dense' : 'light');
      return { id: def.id };
    },
    finish(def) {
      log.push(`finish ${def.id}`);
      return { vertices: 10, geometryMB: 0, canvasMB: 0 };
    },
    abort(def) {
      log.push(`abort ${def.id}`);
      built.delete(def.id);
    },
    unload(def) {
      log.push(`unload ${def.id}`);
      built.delete(def.id);
    },
  };
  const loader = L.createLoader(registry, host, { loadM: 50, keepM: 50, lookAheadS: 0, stepsPerUpdate: 64, cellM: 10, unloadsPerUpdate: 100, ...loaderCfg });
  const pending = [];
  const calls = [];
  const blob = (r) => {
    const id = tid(r.x, r.z);
    calls.push(id);
    return new Promise((resolve, reject) => pending.push({ id, ok: () => resolve(new Uint8Array([r.x, r.z])), no: () => reject(new Error(`net ${id}`)) }));
  };
  const made = [];
  const makeInput = (r, bytes, density) => {
    const id = tid(r.x, r.z);
    made.push(`${id}:${density}:${bytes[0]},${bytes[1]}`);
    if (throwFor.has(id)) {
      throwFor.delete(id);
      throw new Error(`cannot make ${id}`);
    }
    return {
      id: wrongId ?? id,
      bounds: T.tileBounds(GRID, r),
      seed: density === 'dense' ? 1 : 0,
      estimate: { vertices: 10 },
      build: function* () {
        yield 1;
      },
    };
  };
  const source = S.createTileSource({ registry, rows: R.packRows(GRID, rows), blob, makeInput, budget, gone: (id) => loader.state(id) === 'unloaded', hysteresisM, cellM, addsPerUpdate, retryAfterUpdates });
  if (tileRadii) loader.setTileRadii(source.radii());
  const w = {
    registry,
    loader,
    source,
    pending,
    calls,
    made,
    log,
    built,
    /** One frame: the source, then the loader, as the game will call them. */
    frame(...focuses) {
      source.update(focuses);
      loader.update(focuses);
    },
    /** Answers the first `n` fetches in the air (all of them by default), then lets the promises run. */
    async answer(n = Infinity, fail = false) {
      for (const p of pending.splice(0, n)) fail ? p.no() : p.ok();
      await tick();
    },
    /** Frames with an answer to everything in the air after each, until `n` frames are done. */
    async run(focuses, n) {
      for (let i = 0; i < n; i++) {
        w.frame(...focuses);
        await w.answer();
      }
    },
  };
  return w;
}

const registered = (w) => w.source.ids();
const densities = (w) => new Map(w.source.ids().map((id) => [id, w.source.densityOf(id)]));

test('the wanted tiles are those within the light radius of the focus, dense within the dense radius, and nothing else is fetched', async () => {
  const w = world();
  const f = at(50, 50);
  await w.run([f], 12);
  const want = oracle(w.source.budget, [f]);
  assert.deepEqual([...densities(w)].sort(), [...want].sort());
  assert.equal([...want.values()].filter((d) => d === 'dense').length, 6, 'the tile under the focus and its five neighbours within 150 m');
  assert.equal([...want.values()].filter((d) => d === 'light').length, 11);
  assert.equal(w.source.stats().wanted, 17);
  assert.deepEqual([...new Set(w.calls)].sort(), [...want.keys()].sort(), 'each wanted tile was fetched once, and no other');
  assert.equal(w.calls.length, 17);
});

test('tiles are asked for nearest first, ties by id, and never more than maxInFlight at once', async () => {
  const w = world();
  w.frame(at(50, 50));
  assert.deepEqual(w.calls, [tid(0, 0), tid(0, 1), tid(1, 0)], 'the one under the focus, then the two 50 m away (0/0/1 before 0/1/0)');
  assert.equal(w.source.stats().inFlight, 3);
  w.frame(at(50, 50));
  assert.equal(w.calls.length, 3, 'a full pipe asks for nothing more');
  await w.answer(1);
  assert.equal(w.source.stats().inFlight, 2);
  w.frame(at(50, 50));
  assert.equal(w.calls.length, 4, 'one answer frees one place');
  assert.equal(w.calls[3], tid(1, 1), 'the next nearest (70 m)');
  assert.ok(w.source.stats().inFlight <= 3);
  await w.answer();
  for (let i = 0; i < 12; i++) {
    w.frame(at(50, 50));
    assert.ok(w.source.stats().inFlight <= 3);
    await w.answer();
  }
});

test('an answer only stores bytes: nothing is registered until the next update, and then at most addsPerUpdate', async () => {
  const w = world({ addsPerUpdate: 2 });
  w.frame(at(50, 50));
  await w.answer();
  assert.equal(w.registry.size, 0, 'three answers arrived and the registry is still empty');
  w.frame(at(50, 50));
  assert.equal(w.registry.size, 2, 'two added in this update');
  assert.deepEqual(w.made, ['0/0/0:dense:0,0', '0/0/1:dense:0,1'], 'makeInput got the row, the bytes the network gave and the density');
  w.frame(at(50, 50));
  assert.equal(w.registry.size, 3, 'the third in the next one (and the next fetches have begun)');
  assert.equal(w.source.stats().adds, 3);
});

test('a tile on a border keeps its place and its density until the hysteresis is used up, and does not flap', async () => {
  const w = world();
  await w.run([at(50, 50)], 12);
  // tile 0/4/0 is exactly 350 m away: light. Walk west 10 m at a time: it stays to 450 m, then goes.
  assert.equal(w.source.densityOf(tid(4, 0)), 'light');
  const removes0 = w.source.stats().removes;
  for (let x = 40; x >= -40; x -= 10) {
    await w.run([at(x, 50)], 1);
    assert.equal(w.source.densityOf(tid(4, 0)), 'light', `at x=${x} the tile is ${400 - x} m away and is kept`);
  }
  // tile 0/2/0 is dense at 150 m: at x=-40 it is 240 m away, still dense (150 + 100)
  assert.equal(w.source.densityOf(tid(2, 0)), 'dense');
  await w.run([at(-60, 50)], 3);
  assert.equal(w.source.densityOf(tid(4, 0)), undefined, '460 m away: past 350 + 100, gone');
  assert.equal(w.source.densityOf(tid(2, 0)), 'light', '260 m away: past 150 + 100 and swapped to light');
  // and back again: a tile that is gone does not come back until it is within 350 m
  await w.run([at(-50, 50)], 4);
  assert.equal(w.source.densityOf(tid(4, 0)), undefined, '450 m away: not wanted fresh');
  assert.ok(w.source.stats().removes > removes0);
  // jitter on a border: no adds or removes at all
  const settle = w.source.stats();
  for (let i = 0; i < 20; i++) await w.run([at(i % 2 ? -50 : -42, 50)], 1);
  const after = w.source.stats();
  assert.equal(after.adds, settle.adds, 'no tile was built again');
  assert.equal(after.removes, settle.removes, 'no tile was dropped');
});

test('a density change removes the tile, waits until the loader has let go of it, and adds it again at the new density', async () => {
  const w = world();
  w.loader.setTileRadii(w.source.radii());
  await w.run([at(50, 50)], 20);
  const id = tid(2, 1); // 158 m away: light
  assert.equal(w.source.densityOf(id), 'light');
  assert.equal(w.built.get(id), 'light', 'the loader built it light');
  for (let x = 60; x <= 150; x += 10) {
    await w.run([at(x, 50)], 1);
    // the loader never holds a build that disagrees with a registered tile of the same id
    for (const [bid, bd] of w.built) {
      const sd = w.source.densityOf(bid);
      if (sd !== undefined && w.loader.state(bid) === 'loaded') assert.equal(bd, sd, `${bid} is built ${bd} and registered ${sd}`);
    }
  }
  await w.run([at(150, 50)], 12);
  assert.equal(w.source.densityOf(id), 'dense');
  assert.equal(w.built.get(id), 'dense', 'and the loader built it dense in the end');
  assert.ok(w.made.includes(`${id}:light:2,1`) && w.made.includes(`${id}:dense:2,1`));
  assert.ok(w.made.indexOf(`${id}:light:2,1`) < w.made.indexOf(`${id}:dense:2,1`));
  const mine = w.log.filter((l) => l.includes(id));
  assert.deepEqual(mine.filter((l) => l.startsWith('open') || l.startsWith('unload')), [`open ${id} light`, `unload ${id}`, `open ${id} dense`], 'built, let go, built again: never two builds of one id');
  assert.ok(w.source.stats().swaps >= 1);
  assert.equal(w.calls.filter((c) => c === id).length, 1, 'the bytes of the first fetch served both densities');
});

test('the resident cap counts dense-tile equivalents and keeps the nearest tiles', async () => {
  const dense = world({ budget: mid({ maxResidentDTE: 3.5 }) });
  await dense.run([at(50, 50)], 10);
  assert.equal(dense.source.stats().wanted, 3, 'three dense tiles are 3.0; the fourth would pass 3.5');
  assert.deepEqual(registered(dense), [tid(0, 0), tid(0, 1), tid(1, 0)]);
  assert.equal(dense.source.stats().capped, 1);
  const exact = world({ budget: mid({ maxResidentDTE: 3 }) });
  await exact.run([at(50, 50)], 10);
  assert.equal(exact.source.stats().wanted, 3, 'a cap of exactly three dense tiles holds three');
  assert.equal(exact.source.stats().capped, 1);
  const light = world({ budget: mid({ denseRadiusM: 0, maxResidentDTE: 2 }) });
  await light.run([at(50, 50)], 20);
  const st = light.source.stats();
  assert.equal(st.wanted, 7, 'the tile under the focus (1.0) and the six nearest light ones (6 x 0.159)');
  assert.ok(Math.abs(st.residentDTE - (1 + 6 * LIGHT_DTE)) < 1e-9);
  assert.ok(st.residentDTE <= 2);
  assert.equal(light.source.densityOf(tid(0, 0)), 'dense');
  assert.equal(light.source.densityOf(tid(1, 0)), 'light');
});

test('a tile that cannot be fetched is left alone for retryAfterUpdates updates and then asked for again; the rest go on', async () => {
  const w = world();
  w.frame(at(50, 50));
  const first = w.pending.splice(0, 1)[0]; // 0/0/0
  assert.equal(first.id, tid(0, 0));
  first.no();
  await w.answer();
  assert.equal(w.source.stats().failures, 1);
  assert.equal(w.source.stats().inFlight, 0, 'the failed fetch and the two that answered have all left the pipe');
  assert.equal(w.calls.filter((c) => c === tid(0, 0)).length, 1);
  for (let i = 0; i < 4; i++) {
    w.frame(at(50, 50));
    await w.answer();
    assert.equal(w.calls.filter((c) => c === tid(0, 0)).length, 1, `update ${i + 1} after the failure: not yet`);
  }
  w.frame(at(50, 50));
  assert.equal(w.calls.filter((c) => c === tid(0, 0)).length, 2, 'the fifth update asks again');
  await w.answer();
  await w.run([at(50, 50)], 12);
  assert.equal(w.source.densityOf(tid(0, 0)), 'dense', 'and it got there');
  assert.equal(w.source.stats().failures, 1);
});

test('a tile whose district cannot be made (makeInput throws, or makes another id) is a failure too and is tried again', async () => {
  const w = world({ throwFor: new Set([tid(0, 1)]) });
  await w.run([at(50, 50)], 4);
  assert.equal(w.registry.has(tid(0, 1)), false);
  assert.equal(w.source.stats().failures, 1);
  await w.run([at(50, 50)], 30);
  assert.equal(w.source.densityOf(tid(0, 1)), 'dense', 'made on the second go, from a second fetch');
  assert.equal(w.calls.filter((c) => c === tid(0, 1)).length, 2);
  const bad = world({ wrongId: '0/9/9' });
  await bad.run([at(50, 50)], 6);
  assert.equal(bad.registry.size, 0, 'a district under another tile\'s name is refused');
  assert.ok(bad.source.stats().failures >= 1);
});

test('an answer for a tile nobody wants any more is ignored, and fetches in the air still fill the pipe', async () => {
  const w = world();
  w.frame(at(50, 50));
  assert.equal(w.source.stats().inFlight, 3);
  w.frame(at(950, 950)); // somewhere else
  assert.equal(w.source.stats().wanted > 0, true);
  assert.equal(w.calls.length, 3, 'the old three still hold every place: nothing new is asked for until they answer');
  await w.answer();
  assert.equal(w.source.stats().stale, 3);
  assert.equal(w.registry.size, 0, 'the stale bytes were not registered');
  await w.run([at(950, 950)], 20);
  assert.deepEqual([...densities(w)].sort(), [...oracle(w.source.budget, [at(950, 950)])].sort());
  // a late FAILURE for such a tile is not a failure of anything either
  const v = world();
  v.frame(at(50, 50));
  v.frame(at(950, 950));
  await v.answer(Infinity, true);
  assert.equal(v.source.stats().stale, 3);
  assert.equal(v.source.stats().failures, 0);
  assert.equal(v.source.stats().inFlight, 0, 'and the places in the pipe are free again');
});

test('a new budget applies at once and without the margin; the same budget changes nothing', async () => {
  const w = world();
  const f = at(50, 50);
  await w.run([f], 20);
  const before = w.source.stats().recomputes;
  w.source.setBudget(w.source.budget);
  w.frame(f);
  assert.equal(w.source.stats().recomputes, before, 'the same budget object is not a change');
  const low = mid({ cls: 'low', denseRadiusM: 60, lightRadiusM: 160, maxResidentDTE: 100, maxInFlight: 2 });
  w.source.setBudget(low);
  await w.run([f], 25);
  assert.equal(w.source.stats().recomputes, before + 1);
  assert.deepEqual([...densities(w)].sort(), [...oracle(low, [f])].sort(), 'exactly what the smaller budget wants: the dense ones past 60 m are light, those past 160 m are gone');
  assert.equal(w.source.budget, low);
  assert.deepEqual(w.source.radii(), { loadM: 160, keepM: 260 });
});

test('reset takes every tile out of the registry and forgets the answers still in the air', async () => {
  const w = world();
  await w.run([at(50, 50)], 3);
  const some = w.source.stats().registered;
  assert.ok(some > 0);
  w.frame(at(50, 50));
  const inAir = w.pending.length;
  assert.ok(inAir > 0);
  w.source.reset();
  assert.equal(w.source.stats().registered, 0);
  assert.equal(w.source.ids().length, 0);
  assert.equal(w.registry.size, 0);
  await w.answer();
  assert.equal(w.source.stats().stale, inAir);
  assert.equal(w.registry.size, 0);
  await w.run([at(50, 50)], 20);
  assert.equal(w.source.stats().registered, 17, 'and it starts again from nothing');
});

test('only generated rows are wanted: hero rows and empty rows are never fetched', async () => {
  const w = world({ rows: allRows([]).filter((r) => !(r.x < 2 && r.z < 2)).concat([row(0, 0, { kind: R.ROW_HERO, buildings: 0, roads: 0 }), row(1, 0, { kind: R.ROW_NOTHING, buildings: 0, roads: 0 })]) });
  await w.run([at(50, 50)], 12);
  assert.ok(!w.calls.includes(tid(0, 0)) && !w.calls.includes(tid(1, 0)));
  assert.ok(!w.calls.includes(tid(0, 1)) && !w.calls.includes(tid(1, 1)), 'tiles missing from the table are not fetched either');
  assert.ok(w.calls.includes(tid(2, 0)));
});

test('several focus points: a tile takes the density of the nearest of them', async () => {
  const w = world();
  // tile 0/3/0 is 250 m from the first (light) and 150 m from the second (dense)
  const fs = [at(50, 50, 'a'), at(550, 50, 'b')];
  await w.run(fs, 40);
  assert.deepEqual([...densities(w)].sort(), [...oracle(w.source.budget, fs)].sort());
  assert.equal(w.source.densityOf(tid(3, 0)), 'dense');
  assert.equal(w.source.densityOf(tid(0, 0)), 'dense');
  const far = world();
  const gs = [at(50, 50, 'a'), at(850, 850, 'b')];
  await far.run(gs, 50);
  assert.deepEqual([...densities(far)].sort(), [...oracle(far.source.budget, gs)].sort());
  assert.ok(far.source.densityOf(tid(8, 8)) === 'dense' && far.source.densityOf(tid(0, 0)) === 'dense');
});

test('a quiet frame does nothing: the wanted set is worked out again only when a focus point enters another cell', async () => {
  const w = world({ cellM: 64 });
  await w.run([at(10, 10)], 30);
  const st = w.source.stats();
  assert.equal(st.recomputes, 1);
  const calls = w.calls.length;
  for (let i = 0; i < 50; i++) w.frame(at(10 + (i % 40), 10 + (i % 30)));
  assert.equal(w.source.stats().recomputes, 1, 'the focus never left its 64 m cell');
  assert.equal(w.calls.length, calls);
  w.frame(at(70, 10));
  assert.equal(w.source.stats().recomputes, 2, 'a step into the next cell');
  w.frame(at(70, 70));
  assert.equal(w.source.stats().recomputes, 3, 'and one in the other direction');
});

test('the loader builds what the source registered out to the light radius, and lets go of what it drops', async () => {
  const on = world({ tileRadii: true });
  await on.run([at(50, 50)], 30);
  assert.equal(on.loader.loadedIds().length, 17, 'all the registered tiles, dense and light');
  const off = world({ tileRadii: false });
  await off.run([at(50, 50)], 30);
  assert.deepEqual(off.loader.loadedIds(), [tid(0, 0), tid(0, 1), tid(1, 0)], 'without tile radii the street band (50 m) decides, and only the tiles within it are built');
  await on.run([at(950, 950)], 40);
  assert.ok(on.loader.loadedIds().every((id) => on.source.densityOf(id) !== undefined), 'nothing is built that the source no longer holds');
  assert.equal(on.loader.loadedIds().length, on.source.stats().registered);
  assert.ok(!on.loader.loadedIds().includes(tid(0, 0)));
});

test('two runs of the same script make exactly the same fetches, districts and loader calls', async () => {
  const script = async () => {
    const w = world({ throwFor: new Set([tid(1, 1)]) });
    let k = 0;
    for (const f of [at(50, 50), at(60, 50), at(150, 50), at(450, 450), at(450, 460), at(950, 950)]) {
      for (let i = 0; i < 6; i++) {
        w.frame(f);
        if (k++ % 4 === 3) await w.answer(1, true);
        else await w.answer();
      }
    }
    return JSON.stringify([w.calls, w.made, w.log, w.source.ids(), w.source.stats()]);
  };
  assert.equal(await script(), await script());
});

test('a blob() that throws at once fails that tile and the update goes on', async () => {
  const registry = G.createRegistry();
  let n = 0;
  const s = S.createTileSource({
    registry,
    rows: R.packRows(GRID, allRows()),
    blob: (r) => {
      if (n++ === 0) throw new Error('no data in the pack');
      return Promise.resolve(new Uint8Array(2));
    },
    makeInput: (r) => ({ id: tid(r.x, r.z), bounds: T.tileBounds(GRID, r), build: function* () {} }),
    budget: mid(),
    cellM: 10,
    retryAfterUpdates: 3,
  });
  s.update([at(50, 50)]);
  await tick();
  assert.equal(s.stats().failures, 1, 'the first tile failed, and update() did not throw');
  assert.equal(s.stats().inFlight, 0);
  s.update([at(50, 50)]);
  assert.equal(s.stats().registered, 2, 'the two that answered are in');
  for (let i = 0; i < 2; i++) s.update([at(50, 50)]);
  await tick();
  for (let i = 0; i < 20; i++) {
    s.update([at(50, 50)]);
    await tick();
  }
  assert.equal(s.densityOf(tid(0, 0)), 'dense', 'asked again after the wait, and it got there');
  assert.equal(n, 18, 'seventeen tiles and the one asked for twice');
});

test('bad options are refused', () => {
  const registry = G.createRegistry();
  const base = { registry, rows: R.packRows(GRID, allRows()), blob: async () => new Uint8Array(0), makeInput: () => null, budget: mid() };
  assert.throws(() => S.createTileSource({ ...base, hysteresisM: -1 }), /tileSource/);
  assert.throws(() => S.createTileSource({ ...base, cellM: 0 }), /tileSource/);
  assert.throws(() => S.createTileSource({ ...base, addsPerUpdate: 0 }), /tileSource/);
  assert.throws(() => S.createTileSource({ ...base, retryAfterUpdates: 0 }), /tileSource/);
  const s = S.createTileSource(base);
  assert.equal(s.idle(), true);
  assert.deepEqual(s.radii(), { loadM: 350, keepM: 350 + S.DEFAULT_HYSTERESIS_M });
});

test('near() lists the wanted tiles within a radius of a point, nearest first, and says how far each has come', async () => {
  const w = world({ budget: mid({ maxInFlight: 8 }), addsPerUpdate: 2 });
  assert.deepEqual(w.source.near(50, 50, 500), [], 'before the first update nothing is wanted');
  w.frame(at(50, 50));
  const all = w.source.near(50, 50, 1e9);
  assert.equal(all.length, 17, 'every wanted tile');
  assert.ok(all.every((t) => t.state === 'pending'), 'bytes are asked for but none has answered');
  assert.deepEqual(w.source.near(50, 50, 0).map((t) => t.id), [tid(0, 0)], 'radius 0 is the tile the point is in');
  assert.deepEqual(w.source.near(50, 50, 120).map((t) => t.id), [tid(0, 0), tid(0, 1), tid(1, 0), tid(1, 1)], 'the tile itself (0 m), its two edge neighbours (50 m) and the corner (71 m): in the order they are wanted');
  assert.deepEqual(w.source.near(50, 50, 50).map((t) => t.id), [tid(0, 0), tid(0, 1), tid(1, 0)], 'a tile exactly at the radius is in');
  assert.deepEqual(w.source.near(50, 50, 49.9).map((t) => t.id), [tid(0, 0)]);
  assert.deepEqual(w.source.near(900, 900, 100), [], 'a point far from the focus has no wanted tiles near it');
  await w.answer();
  w.frame(at(50, 50));
  const some = w.source.near(50, 50, 1e9);
  assert.equal(some.filter((t) => t.state === 'registered').length, 2, 'bytes are in for eight tiles, and the first frame adds two (addsPerUpdate)');
  assert.equal(some.filter((t) => t.state === 'pending').length, 15, 'six more have their bytes but are not in the registry yet, the rest are being fetched: all pending');
  assert.deepEqual(some.filter((t) => t.state === 'registered').map((t) => t.id).sort(), w.source.ids());
  await w.run([at(50, 50)], 12);
  assert.ok(w.source.near(50, 50, 1e9).every((t) => t.state === 'registered'), 'all in');
  assert.deepEqual(w.source.near(50, 50, 1e9).map((t) => t.id).sort(), w.source.ids());
});

test('near() measures from the point it is given: x and z are not swapped', () => {
  const w = world();
  w.frame(at(50, 450));
  assert.deepEqual(w.source.near(50, 450, 0).map((t) => t.id), [tid(0, 4)]);
  assert.deepEqual(w.source.near(450, 50, 0), [], 'the mirror image of the focus is not wanted');
});

test('near() reports a tile that failed as failed, not as pending', async () => {
  const w = world();
  w.frame(at(50, 50));
  const first = w.pending.splice(0, 1)[0];
  first.no();
  await w.answer();
  const n = w.source.near(50, 50, 0);
  assert.deepEqual(n, [{ id: tid(0, 0), state: 'failed' }]);
  await w.run([at(50, 50)], 6); // the retry is asked again after 5 updates, answered
  assert.deepEqual(w.source.near(50, 50, 0), [{ id: tid(0, 0), state: 'registered' }]);
});

test('near() counts several focus points: a tile wanted for either is listed', async () => {
  const w = world();
  w.frame(at(50, 50), at(850, 850, 'demand'));
  const far = w.source.near(850, 850, 0);
  assert.deepEqual(far.map((t) => t.id), [tid(8, 8)]);
  await w.run([at(50, 50), at(850, 850, 'demand')], 14);
  assert.equal(w.source.near(850, 850, 150).every((t) => t.state === 'registered'), true);
  assert.ok(w.source.near(850, 850, 150).length >= 4);
});

test('the tile source stays pure: no clock, no random, no browser, and its only imports are its siblings', async () => {
  const fs = await import('node:fs');
  for (const f of ['tileSource', 'tileShape']) {
    const src = fs.readFileSync(new URL(`../../src/streaming/${f}.ts`, import.meta.url), 'utf8');
    assert.ok(!/Math\.random|Date\.now|performance\.now|window\.|document\.|setTimeout|requestAnimationFrame/.test(src.replace(/\/\/.*$/gm, '')), `${f} touches the clock, the random generator or the browser`);
    for (const m of src.matchAll(/from '([^']+)'/g)) assert.ok(/^\.\/[A-Za-z]+\.ts$/.test(m[1]), `${f} imports ${m[1]}`);
  }
});
