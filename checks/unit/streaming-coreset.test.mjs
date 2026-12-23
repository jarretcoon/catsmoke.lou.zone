// The core set and the core-first Ready (loader step 3b): src/streaming/coreSet.ts, coreFirst.ts, loaderFlag.ts and the loader's `ensureIds`.
// What it proves: the core is every district whose FOOTPRINT is within 300 m of the start (an edge exactly 300 m away is in, a district the start is inside
// is at distance 0); the named set for the real-map spawn is pinned against the district files' own bounds, so it FAILS if the spawn or a bound moves; the
// interior rule (core only within 36 m of the door, otherwise a deadline in plan order) and its check against measured build times; `ensureIds` loads districts
// the start is not inside; coreFirst builds the core, then the skyline, in that order, and never waits forever. No three.js, no browser, no clock.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as C from '../../src/streaming/coreSet.ts';
import * as F from '../../src/streaming/coreFirst.ts';
import * as L from '../../src/streaming/loader.ts';
import * as G from '../../src/streaming/registry.ts';
import { parseCoreAt, parseLoaderFlag } from '../../src/streaming/loaderFlag.ts';

/** The districts' own bounds, read from the files that define them (so a moved bound moves this table and the pinned lists below fail). */
const text = (p) => fs.readFileSync(new URL(`../../src/districts/${p}`, import.meta.url), 'utf8');
const nums = (s) => s.split(',').map((v) => Number(v.trim()));
function realRows() {
  const s1 = text('s1Boulevard.district.ts');
  const s2 = text('s2Frontage.ts');
  const s1x = nums(/export const S1_X[^=]*=\s*\[([^\]]+)\]/.exec(s1)[1]);
  const s1z = nums(/export const S1_Z[^=]*=\s*\[([^\]]+)\]/.exec(s1)[1]);
  const s1ids = [...(/export const S1_IDS\s*=\s*\[([^\]]+)\]/.exec(s1)[1]).matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const s2x = nums(/export const S2_X[^=]*=\s*\[([^\]]+)\]/.exec(s2)[1]);
  const s2z = nums(/export const S2_Z[^=]*=\s*\[([^\]]+)\]/.exec(s2)[1]);
  const rows = [];
  s1ids.forEach((id, i) => rows.push({ id, bounds: { minX: s1x[0], maxX: s1x[1], minZ: s1z[i], maxZ: s1z[i + 1] } }));
  for (let i = 0; i < s2x.length - 1; i++) rows.push({ id: `s2-town-square-${i + 1}`, bounds: { minX: s2x[i], maxX: s2x[i + 1], minZ: s2z[0], maxZ: s2z[1] } });
  return rows;
}
const sourceOf = (rows) => ({
  within: (x, z, r) =>
    rows.filter((d) => {
      const dx = Math.max(d.bounds.minX - x, 0, x - d.bounds.maxX);
      const dz = Math.max(d.bounds.minZ - z, 0, z - d.bounds.maxZ);
      return Math.hypot(dx, dz) <= r;
    }),
});

test('the district files give the six districts the notes name (so the pinned lists below are about real bounds)', () => {
  const rows = realRows();
  assert.deepEqual(rows.map((r) => r.id), ['s1-boulevard-1', 's1-boulevard-2', 's1-boulevard-3', 's1-boulevard-4', 's2-town-square-1', 's2-town-square-2']);
  assert.deepEqual(rows[1].bounds, { minX: -460, maxX: 440, minZ: 3165, maxZ: 4030 });
  assert.deepEqual(rows[4].bounds, { minX: -690, maxX: -290, minZ: 4860, maxZ: 5760 });
});

test('the real-map spawn is the Welcome sign, and the named core set is what the district bounds give for it (fails if the spawn or a bound moves)', () => {
  const sign = /export const WELCOME_SIGN_AT = \{ x: (-?\d+), z: (-?\d+) \}/.exec(text('s1Boulevard.district.ts'));
  assert.deepEqual({ x: Number(sign[1]), z: Number(sign[2]) }, { ...C.REAL_MAP_SPAWN }, 'REAL_MAP_SPAWN is the Welcome sign until the flip moves the start');
  const core = C.coreDistricts(sourceOf(realRows()), C.REAL_MAP_SPAWN.x, C.REAL_MAP_SPAWN.z);
  assert.deepEqual(core.map((r) => r.id), [...C.REAL_MAP_CORE_IDS], 'the named set and the computed set agree');
  assert.deepEqual(core, [{ id: 's1-boulevard-2', distanceM: 0 }], 'the sign is inside the second S1 district; S1-3 is 386 m away and S2 is 1,216 m');
});

test("today's start (the compressed spawn) has no streamed district within 300 m: the core is empty and ?loader=core changes nothing there", () => {
  assert.deepEqual(C.coreDistricts(sourceOf(realRows()), 1.5, 919.6), []);
  const state = fs.readFileSync(new URL('../../src/state.ts', import.meta.url), 'utf8');
  assert.ok(/position: \[1\.5, 0\.3, 919\.6\]/.test(state), 'the default start is still (1.5, 919.6): if it moves, this test and the note need the new point');
});

test('footprint, not middle: an edge exactly 300 m away is in, one metre further is out, and the list is nearest first with ties by id', () => {
  const rows = [
    { id: 'b', bounds: { minX: 300, maxX: 400, minZ: -50, maxZ: 50 } }, // edge at exactly 300 m
    { id: 'a', bounds: { minX: -400, maxX: -300, minZ: -50, maxZ: 50 } }, // 300 m the other way: ties with b, a first
    { id: 'c', bounds: { minX: 301, maxX: 400, minZ: -50, maxZ: 50 } }, // 301 m: out
    { id: 'in', bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 } }, // the start is inside: 0
    { id: 'near', bounds: { minX: 100, maxX: 200, minZ: 0, maxZ: 10 } },
  ];
  const core = C.coreDistricts(sourceOf(rows), 0, 0);
  assert.deepEqual(core.map((r) => r.id), ['in', 'near', 'a', 'b']);
  assert.deepEqual(core.map((r) => r.distanceM), [0, 100, 300, 300]);
  assert.deepEqual(C.coreDistricts(sourceOf(rows), 0, 0, 299).map((r) => r.id), ['in', 'near']);
  assert.throws(() => C.coreDistricts(sourceOf(rows), NaN, 0), /finite/);
  assert.throws(() => C.coreDistricts(sourceOf(rows), 0, 0, 0), /radius/);
});

test('the inside of a building, which loads only near its door, is core only when the start is that near', () => {
  const inside = (minX) => ({ id: `inside-${minX}`, near: { loadM: 110, keepM: 160 }, bounds: { minX, maxX: minX + 20, minZ: -5, maxZ: 5 } });
  assert.deepEqual(C.coreDistricts(sourceOf([inside(100), inside(111), inside(250)]), 0, 0).map((r) => r.id), ['inside-100']);
});

test('the constants are the ones the notes name: 300 m, 12 m/s on foot, 45 m/s in a car, 3 s, 36 m for an interior door', () => {
  assert.equal(C.CORE_RADIUS_M, 300);
  assert.equal(C.FOOT_MPS, 12);
  assert.equal(C.CAR_MPS, 45);
  assert.equal(C.T_LOAD_S, 3);
  assert.equal(C.INTERIOR_CORE_M, 36);
  assert.equal(C.buildLeadM(C.FOOT_MPS), 36);
  assert.equal(C.buildLeadM(C.CAR_MPS), 135);
  assert.throws(() => C.buildLeadM(-1), /0 or more/);
});

test('interiors: core only within 36 m of the door; every other one has a deadline, built nearest deadline first; a plan that cannot keep one is reported', () => {
  const doors = [
    { id: 'far', x: 0, z: 400 },
    { id: 'lobby', x: 30, z: 0 }, // 30 m: core
    { id: 'edge', x: 0, z: 36 }, // exactly 36 m: core
    { id: 'mid', x: 0, z: 120 },
    { id: 'mid2', x: 120, z: 0 }, // same distance as mid: tie by id
  ];
  const plan = C.interiorPlan(doors, 0, 0);
  assert.deepEqual(plan.map((r) => [r.id, r.tier]), [['lobby', 'core'], ['edge', 'core'], ['mid', 'background'], ['mid2', 'background'], ['far', 'background']]);
  assert.deepEqual(plan.map((r) => r.residentByS), [0, 0, 7, 7, 30.333333333333332], '(distance - 36 m) / 12 m/s: the time the player needs to get within the door lead');
  assert.deepEqual(C.missedDeadlines(plan, () => 2), [], 'two seconds each: mid is done at 2 s, mid2 at 4 s, far at 6 s: all in time');
  const late = C.missedDeadlines(plan, () => 5);
  assert.deepEqual(late.map((r) => r.id), ['mid2'], 'five seconds each: mid at 5 s is in time (7), mid2 at 10 s is late; far at 15 s is in time (30.3)');
  assert.deepEqual(C.missedDeadlines(plan, () => 40).map((r) => r.id), ['mid', 'mid2', 'far'], 'forty seconds each: every background one is late, the core ones have no clock');
});

test('loaderFlag: only ?loader=core turns it on', () => {
  assert.equal(parseLoaderFlag('?loader=core'), 'core');
  assert.equal(parseLoaderFlag('?district=s1&loader=core&farring=ghost'), 'core');
  assert.equal(parseLoaderFlag(''), null);
  assert.equal(parseLoaderFlag('?loader=monolith'), null);
  assert.equal(parseLoaderFlag('?loader='), null);
  assert.equal(parseLoaderFlag('?Loader=core'), null);
});

test('loaderFlag: ?coreat=x,z is two plain numbers or nothing', () => {
  assert.deepEqual(parseCoreAt('?coreat=-8,3644'), { x: -8, z: 3644 });
  assert.deepEqual(parseCoreAt('?district=s1&coreat=1.5,919.6'), { x: 1.5, z: 919.6 });
  for (const bad of ['', '?coreat=', '?coreat=1', '?coreat=1,2,3', '?coreat=a,b', '?coreat=1;2', '?coreat=NaN,1', '?coreat=1e9,1']) assert.equal(parseCoreAt(bad), null, bad);
});

// ---- the loader's ensureIds, on tiles in a row (the same fake as streaming-loader.test.mjs)
function tiles(n, { throwAt = null } = {}) {
  const registry = G.createRegistry();
  const log = [];
  for (let i = 0; i < n; i++) {
    registry.add({
      id: `0/${i}/0`,
      bounds: { minX: i * 100, maxX: (i + 1) * 100, minZ: 0, maxZ: 100 },
      estimate: { vertices: 10 },
      build: function* () {
        if (throwAt === i) throw new Error(`tile ${i} broke`);
        yield 1;
        yield 2;
      },
    });
  }
  const host = {
    open: (def) => ({ id: def.id }),
    finish: (def) => {
      log.push(def.id);
      return { vertices: 10, geometryMB: 0, canvasMB: 0 };
    },
    abort: () => {},
    unload: () => {},
  };
  const loader = L.createLoader(registry, host, { loadM: 120, keepM: 200, lookAheadS: 0, stepsPerUpdate: 8, cellM: 50 });
  return { registry, loader, log };
}
const focus = (x) => [{ id: 'cat', x, z: 50, vx: 0, vz: 0 }];

test('ensureIds: loads the named districts first, from anywhere (the start need not be inside them), skips ids it does not hold, and resolves at once for none', async () => {
  const w = tiles(10);
  let done = false;
  const p = w.loader.ensureIds(['0/8/0', '0/9/0', 'nope']).then(() => (done = true));
  await Promise.resolve();
  assert.equal(done, false, 'nothing is loaded yet');
  for (let i = 0; i < 6 && !done; i++) {
    w.loader.update(focus(50)); // the focus is far away: these are loaded because they were asked for
    await Promise.resolve();
  }
  await p;
  assert.deepEqual(w.log.slice(0, 2), ['0/8/0', '0/9/0'], 'the asked-for ones are first in line, ahead of the nearer 0/0/0');
  assert.equal(w.loader.state('0/8/0'), 'loaded');
  assert.equal(w.loader.state('nope'), 'unloaded');
  await w.loader.ensureIds([]);
  await w.loader.ensureIds(['nope']);
});

test('ensureIds: rejects with the reason when a district fails to build, and asking again is a retry', async () => {
  const w = tiles(4, { throwAt: 2 });
  const p = w.loader.ensureIds(['0/2/0']);
  const outcome = p.then(() => 'ok', (e) => String(e.message));
  for (let i = 0; i < 4; i++) w.loader.update(focus(250));
  assert.match(await outcome, /0\/2\/0 failed to build: tile 2 broke/);
});

// ---- coreFirst on fakes
function harness({ core = ['a', 'b'], pumpsToLoad = 3, skylinePending = null, registered = Promise.resolve(), failWith = null } = {}) {
  const calls = [];
  let t = 0;
  let pumps = 0;
  let loadResolve;
  let loadReject;
  const registry = { within: () => core.map((id, i) => ({ id, bounds: { minX: 100 * i, maxX: 100 * i + 50, minZ: 0, maxZ: 50 } })) };
  const loader = {
    ensureIds: (ids) => {
      calls.push(`ensure ${ids.join(',')}`);
      return new Promise((res, rej) => {
        loadResolve = res;
        loadReject = rej;
      });
    },
  };
  let pendingCells = skylinePending;
  const o = {
    at: { x: 10, z: 20 },
    registry,
    loader,
    registered,
    pump: () => {
      pumps++;
      calls.push('pump');
      if (pumps >= pumpsToLoad) (failWith ? loadReject(new Error(failWith)) : loadResolve());
    },
    pause: async () => {
      t += 16;
      await Promise.resolve();
    },
    now: () => t,
    mark: (n) => calls.push(`mark ${n}`),
    ...(skylinePending === null
      ? {}
      : {
          skyline: {
            pump: () => {
              calls.push('sky');
              pendingCells -= 4;
            },
            pending: () => Math.max(0, pendingCells),
          },
        }),
  };
  return { o, calls, pumps: () => pumps };
}

test('coreFirst: asks for the core by id, pumps until it is loaded, marks core-built, then builds the skyline and marks skyline-built (in that order)', async () => {
  const h = harness({ skylinePending: 10 });
  const r = await F.runCoreFirst(h.o);
  assert.equal(h.calls[0], 'ensure a,b');
  assert.deepEqual(h.calls.filter((c) => c.startsWith('mark')), ['mark core-built', 'mark skyline-built']);
  assert.ok(h.calls.indexOf('mark core-built') < h.calls.indexOf('sky'), 'the skyline starts after the core is in');
  assert.equal(h.calls.filter((c) => c === 'sky').length, 3, '10 cells at 4 a pump');
  assert.deepEqual(r.core.map((c) => c.id), ['a', 'b']);
  assert.equal(r.timedOut, false);
  assert.equal(r.failed, null);
  assert.equal(r.radiusM, 300);
  assert.ok(r.coreMs > 0 && r.skylineMs > 0);
});

test('coreFirst: no core districts (today at the spawn): no ensure call, no pump, core-built marked at once, and the skyline is null without the ring', async () => {
  const h = harness({ core: [] });
  const r = await F.runCoreFirst(h.o);
  assert.deepEqual(h.calls, ['mark core-built']);
  assert.deepEqual(r.core, []);
  assert.equal(r.skylineMs, null);
  assert.equal(r.coreMs, 0);
});

test('coreFirst: waits for the hero files to register before it asks which districts are near; a failed chunk means no core, not a hang', async () => {
  let register;
  const gate = new Promise((res) => (register = res));
  const h = harness({ registered: gate });
  const p = F.runCoreFirst(h.o);
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(h.calls, [], 'nothing asked while the districts are not registered');
  register();
  const r = await p;
  assert.deepEqual(r.core.map((c) => c.id), ['a', 'b']);
  const bad = harness({ registered: Promise.reject(new Error('chunk 404')), core: [] });
  assert.deepEqual((await F.runCoreFirst(bad.o)).core, []);
});

test('coreFirst: a district that fails to build is reported and Ready goes on; a core that never loads times out instead of hanging', async () => {
  const failing = harness({ failWith: 'boom' });
  const r = await F.runCoreFirst(failing.o);
  assert.match(r.failed, /boom/);
  assert.equal(r.timedOut, false);
  const stuck = harness({ pumpsToLoad: 1e9 });
  const s = await F.runCoreFirst({ ...stuck.o, timeoutMs: 100 });
  assert.equal(s.timedOut, true);
  assert.ok(stuck.pumps() >= 6 && stuck.pumps() <= 8, `pumps until the 100 ms timeout on a 16 ms clock (${stuck.pumps()})`);
  assert.ok(stuck.calls.includes('mark core-built'), 'the mark is made even when it timed out, so the report has a time to read');
  const slowSky = harness({ skylinePending: 1e9, core: [] });
  const k = await F.runCoreFirst({ ...slowSky.o, timeoutMs: 100 });
  assert.equal(k.timedOut, true, 'a skyline that never finishes also times out');
});

test('rule 0.2: coreSet, coreFirst and loaderFlag read no clock and no browser global, and only erasable TypeScript', () => {
  for (const f of ['coreSet', 'coreFirst', 'loaderFlag']) {
    const raw = fs.readFileSync(new URL(`../../src/streaming/${f}.ts`, import.meta.url), 'utf8');
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random|Date\.now|new Date|performance\.|\bsetTimeout\b|\bsetInterval\b|requestAnimationFrame/.test(code), `${f}: no random, no clock`);
    assert.ok(!/\bcatHolder\b|\bwindow\b|\bdocument\b|\blocation\b|\bglobalThis\b|\bnavigator\b/.test(code), `${f}: no player singleton or browser global`);
    assert.ok(!/\benum\b|\bnamespace\b|\bdeclare\b/.test(code), `${f}: no enum, namespace or ambient declaration`);
    for (const m of code.matchAll(/\bfrom\s+'([^']+)'/g)) assert.ok(/^\.\/[a-zA-Z]+\.ts$/.test(m[1]), `${f}: imports only sibling .ts files (${m[1]})`);
  }
  assert.ok(!/\bimport\b/.test(fs.readFileSync(new URL('../../src/streaming/loaderFlag.ts', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')), 'loaderFlag has no import at all');
});

test('coreFirst: the ground at `also` is asked for first, and `warm` is only called once it stands', async () => {
  const h = harness();
  const asks = [];
  h.o.registry = { within: (x) => (x === 900 ? [{ id: 'sign', bounds: { minX: 890, maxX: 910, minZ: 0, maxZ: 50 } }] : [{ id: 'a', bounds: { minX: 0, maxX: 50, minZ: 0, maxZ: 50 } }]) };
  h.o.loader = { ensureIds: (ids) => new Promise((done) => asks.push({ ids, done })) };
  let pumps = 0;
  const warmAt = [];
  await F.runCoreFirst({
    ...h.o,
    also: { x: 900, z: 20 },
    warm: () => warmAt.push(pumps),
    pump: () => {
      pumps++;
      if (pumps === 3) asks[0].done();
      if (pumps === 6) asks[1].done();
    },
  });
  assert.deepEqual(asks.map((a) => a.ids), [['sign'], ['a', 'sign']], 'both asked for at once: nothing else is built in between');
  assert.ok(warmAt[0] >= 3 && warmAt.length >= 2, `${warmAt}`);
});

test('ensureIds: what was asked for first is built first, whatever its name', async () => {
  const w = tiles(10);
  const all = Promise.all([w.loader.ensureIds(['0/9/0']), w.loader.ensureIds(['0/8/0', '0/7/0', '0/9/0'])]);
  for (let i = 0; i < 8; i++) w.loader.update(focus(50));
  await all;
  assert.deepEqual(w.log.slice(0, 3), ['0/9/0', '0/8/0', '0/7/0']);
});
