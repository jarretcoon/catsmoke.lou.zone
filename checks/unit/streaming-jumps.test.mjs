// Jumps (src/streaming/jumps.ts): the focus points that wait for a place the player is about to be at. What it proves: a jump is a focus point in the
// caller's array for exactly as long as it waits; it answers when ready, or when its updates run out (and only updates with dt above 0 count); the same
// place asked for again shares the answer, a bigger radius or another place does not; releaseAll answers everything; time is the update count.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as J from '../../src/streaming/jumps.ts';

const cat = { id: 'cat', x: 0, z: 0, vx: 0, vz: 0 };
const settled = (p) => Promise.race([p.then(() => true), new Promise((r) => setImmediate(() => r(false)))]);

function make(over = {}) {
  const focuses = [cat];
  const state = { ready: false, asked: [] };
  const jumps = J.createJumps({
    focuses,
    ready: (x, z, r) => {
      state.asked.push([x, z, r]);
      return state.ready;
    },
    ...over,
  });
  return { focuses, state, jumps };
}

test('a jump is a focus point for as long as it waits, and answers when the tiles are ready', async () => {
  const { focuses, state, jumps } = make();
  const p = jumps.add(500, -300, 800);
  assert.equal(jumps.size, 1);
  assert.equal(focuses.length, 2);
  assert.deepEqual({ ...focuses[1], id: undefined }, { id: undefined, x: 500, z: -300, vx: 0, vz: 0 });
  assert.equal(focuses[0], cat, 'the player stays first');
  jumps.settle(0.016);
  assert.equal(await settled(p), false, 'not ready: still waiting');
  assert.equal(focuses.length, 2);
  state.ready = true;
  jumps.settle(0.016);
  assert.equal(await settled(p), true);
  assert.equal(jumps.size, 0);
  assert.deepEqual(focuses, [cat], 'the point is gone');
  assert.deepEqual(state.asked.at(-1), [500, -300, 800], 'ready is asked with the place and the radius');
});

test('time is the update count: it answers after timeoutUpdates updates with dt above 0, and a paused update (dt 0) does not count', async () => {
  const { jumps } = make({ timeoutUpdates: 5 });
  const p = jumps.add(0, 0, 100);
  for (let i = 0; i < 20; i++) jumps.settle(0);
  assert.equal(jumps.size, 1, 'twenty paused updates do not run the clock');
  for (let i = 0; i < 4; i++) jumps.settle(0.016);
  assert.equal(jumps.size, 1, 'four updates of five');
  assert.equal(await settled(p), false);
  jumps.settle(0.016);
  assert.equal(jumps.size, 0, 'the fifth answers');
  assert.equal(await settled(p), true, 'and the answer is not an error');
});

test('a jump that is ready is answered by the first update, even a paused one', async () => {
  const { state, jumps } = make();
  state.ready = true;
  const p = jumps.add(1, 2, 3);
  jumps.settle(0);
  assert.equal(await settled(p), true);
});

test('the same place asked for again shares the answer; a bigger radius or another place is another jump', async () => {
  const { focuses, jumps } = make();
  const a = jumps.add(100, 100, 800);
  assert.equal(jumps.add(100.5, 99.5, 800), a, 'within a metre, same radius');
  assert.equal(jumps.add(100, 100, 500), a, 'a smaller radius is covered by the first');
  assert.equal(jumps.size, 1);
  assert.notEqual(jumps.add(100, 100, 900), a, 'a bigger radius is not');
  assert.notEqual(jumps.add(102, 100, 800), a, 'two metres away is another place');
  assert.equal(jumps.size, 3);
  assert.equal(focuses.length, 4);
  assert.equal(new Set(focuses.map((f) => f.id)).size, 4, 'every point has its own id');
});

test('releaseAll answers every jump and empties the focus array; settle on nothing does nothing', async () => {
  const { focuses, jumps } = make();
  const ps = [jumps.add(0, 0, 10), jumps.add(50, 0, 10), jumps.add(100, 0, 10)];
  jumps.releaseAll();
  assert.equal(jumps.size, 0);
  assert.deepEqual(focuses, [cat]);
  for (const p of ps) assert.equal(await settled(p), true);
  jumps.settle(0.016);
  jumps.releaseAll();
  assert.equal(jumps.size, 0);
});

test('each waiting jump is asked about its own place, once an update', () => {
  const { state, jumps } = make();
  jumps.add(10, 20, 30);
  jumps.add(1000, 2000, 40);
  jumps.settle(0.016);
  assert.deepEqual(state.asked, [[10, 20, 30], [1000, 2000, 40]]);
  jumps.settle(0.016);
  assert.equal(state.asked.length, 4);
});

test('a jump that finished can be asked for again as a new one', async () => {
  const { state, focuses, jumps } = make();
  state.ready = true;
  const a = jumps.add(5, 5, 100);
  jumps.settle(0.016);
  await a;
  state.ready = false;
  const b = jumps.add(5, 5, 100);
  assert.notEqual(b, a);
  assert.equal(focuses.length, 2);
});

test('the default timeout is 900 updates', async () => {
  const { jumps } = make();
  const p = jumps.add(0, 0, 10);
  for (let i = 0; i < 899; i++) jumps.settle(0.016);
  assert.equal(jumps.size, 1, '899 updates');
  assert.equal(await settled(p), false);
  jumps.settle(0.016);
  assert.equal(jumps.size, 0, 'the 900th');
});

test('places are told apart by z as well as by x', () => {
  const { jumps } = make();
  const a = jumps.add(100, 100, 800);
  assert.notEqual(jumps.add(100, 103, 800), a, 'three metres south is another place');
  assert.notEqual(jumps.add(100, 110, 800), a);
  assert.equal(jumps.add(100, 100.9, 800), a, 'under a metre is the same');
  assert.equal(jumps.size, 3);
});

test('several jumps that are ready in one update all end in that update', async () => {
  const { focuses, state, jumps } = make();
  const ps = [jumps.add(0, 0, 10), jumps.add(100, 0, 10), jumps.add(200, 0, 10), jumps.add(300, 0, 10)];
  state.ready = true;
  jumps.settle(0.016);
  assert.equal(jumps.size, 0, 'none is skipped because the one before it left the list');
  assert.deepEqual(focuses, [cat]);
  for (const p of ps) assert.equal(await settled(p), true);
});

test('bad options are refused', () => {
  assert.throws(() => J.createJumps({ focuses: [], ready: () => true, timeoutUpdates: 0 }), /timeoutUpdates/);
  assert.throws(() => J.createJumps({ focuses: [], ready: () => true, timeoutUpdates: NaN }), /timeoutUpdates/);
});

test('jumps stays pure: no clock, no random, no browser, and its only imports are its siblings', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../../src/streaming/jumps.ts', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(src, /Math\.random|Date\.now|performance\.|setTimeout|window|document|navigator|localStorage/);
  for (const m of src.matchAll(/from '([^']+)'/g)) assert.match(m[1], /^\.\/[A-Za-z]+\.ts$/);
});
