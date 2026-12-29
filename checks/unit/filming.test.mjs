// People on the sidewalks who stop and film Lou (src/world/walkerLife.ts marvel, films; viewer.spectacle, which main.ts sets).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf([], '?map=real', ['world/walkerLife.ts', 'world/builder.ts']);
const { viewer } = game;
const N = 60;
function crowd(mate = (i) => i) {
  viewer.noises.length = 0;
  Object.assign(viewer.spectacle, { x: 0, z: 0, r: 0, share: 0, caught: 0 });
  const b = { mount: { parent: {} }, res: { onDispose: () => {} }, frame: { x: 0, y: 0, z: 0 } };
  const people = game.walkersOf(b, N, new Uint8Array(N), new Float32Array(N).fill(1), mate);
  const at = (i) => [(i % 10) * 3 - 15, Math.floor(i / 10) * 3 + 4];
  const run = (secs, dt = 0.05) => {
    for (let t = 0; t < secs; t += dt) {
      people.begin(dt);
      for (let i = 0; i < N; i++) {
        people.note(i, at(i)[0], 0, at(i)[1], 1);
        if (viewer.spectacle.r > 0) people.marvel(i, ...at(i));
      }
      people.end(dt);
    }
  };
  const filming = () => [...Array(N).keys()].filter((i) => people.films(i) === 2);
  return { people, run, filming, at };
}

test('FL1 nobody films a cat who does nothing; some film one who does, and most walk on', () => {
  const c = crowd();
  c.run(5);
  assert.equal(c.filming().length, 0);
  Object.assign(viewer.spectacle, { r: 25, share: 0.4 });
  c.run(0.2);
  const now = c.filming();
  assert.ok(now.length > 10 && now.length < 40, `${now.length} of ${N}`);
  assert.equal(viewer.spectacle.caught, now.length);
  for (const i of now) assert.ok(Math.hypot(...c.at(i)) <= 25, 'not from the other end of the street');
});

test('FL2 who films stands still for it, and is late by that long afterwards', () => {
  const c = crowd();
  Object.assign(viewer.spectacle, { r: 60, share: 1 });
  c.run(0.1);
  assert.equal(c.filming().length, N);
  viewer.spectacle.r = 0;
  c.run(13);
  assert.equal(c.filming().length, 0, 'it is over, they have it on the phone');
  for (let i = 0; i < N; i++) assert.ok(c.people.late(i) > 4 && c.people.late(i) < 12, `${c.people.late(i)}`);
  // and not a second time at once
  viewer.spectacle.r = 60;
  c.run(1);
  assert.equal(c.filming().length, 0);
  c.run(16);
  assert.ok(c.filming().length > N / 2);
});

test('FL3 one of a pair films, the other stands and looks', () => {
  const c = crowd((i) => i ^ 1);
  Object.assign(viewer.spectacle, { r: 60, share: 1 });
  c.run(0.1);
  for (let i = 0; i < N; i += 2) assert.deepEqual([c.people.films(i), c.people.films(i + 1)].sort(), [1, 2]);
});

test('FL4 whoever is knocked down drops it', () => {
  const c = crowd();
  Object.assign(viewer.spectacle, { r: 60, share: 1 });
  c.run(0.1);
  const [x, z] = c.at(14);
  viewer.noises.push({ x, z: z - 1, kind: 'blast', r: 3 });
  c.people.react(14, x, 0, z, 0, 0.05);
  assert.equal(c.people.films(14), 0);
});
