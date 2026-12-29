// How much of a frame the city may be built in (src/streaming/buildPace.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { BuildPace } from '../../src/streaming/buildPace.ts';

const NEAR = { share: 0.25, leastMs: 4 };
const FAR = { share: 0.1, leastMs: 2 };
/** A game whose own work takes `own` ms a frame on a screen with a picture every `beat` ms; a frame that runs over waits for the next one. */
function play(own, beat, pace, frames = 200, jolt = () => 0) {
  const p = new BuildPace();
  let [frame, build] = [beat, 0];
  const took = [];
  for (let i = 0; i < frames; i++) {
    build = p.budget(frame, own + build, build, pace) + jolt(i);
    frame = Math.max(1, Math.ceil((own + build) / beat)) * beat;
    took.push(frame);
  }
  return { build, took: took.slice(20) };
}

test('a screen that shows 30 pictures a second: the idle half of the frame is used, and no frame is longer for it', () => {
  const r = play(12, 1000 / 30, FAR);
  assert.ok(r.build > 11 && r.build < 14, `${r.build.toFixed(1)} ms`);
  assert.ok(r.took.every((t) => t < 34));
});

test('a game that needs the whole frame gives its share and no more', () => {
  const p = new BuildPace();
  for (let i = 0; i < 60; i++) p.budget(22, 21, 2, FAR);
  assert.equal(p.budget(22, 21, 2, FAR).toFixed(2), '2.00');
  assert.equal(p.budget(22, 21, 2, NEAR).toFixed(2), '4.75');
});

test('a step that runs far over does not start a run of long frames', () => {
  const r = play(12, 1000 / 60, NEAR, 400, (i) => (i % 50 === 0 ? 60 : 0));
  const long = r.took.filter((t) => t > 17).length;
  assert.ok(long <= 24, `${long} long frames of ${r.took.length} for 8 long steps`);
});

test('a clock that stands still gives the least, and a very slow machine never more than a tenth of a second', () => {
  const p = new BuildPace();
  assert.equal(p.budget(0, 0, 0, NEAR), 4);
  assert.equal(new BuildPace().budget(900, 890, 0, NEAR), 100);
  const slow = play(100, 1000 / 60, NEAR);
  assert.ok(slow.build >= 25, `${slow.build.toFixed(1)} ms`);
});
