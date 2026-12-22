// Lou on real ground (terrain PR 11b-2): src/catPhysics.ts `moveCat` with a ground function, and src/world/standOn.ts, which hands it over only while
// `?terrain=` has a ground in. What it proves: without a ground nothing changed (floor 0, a box's top, no sticking); with one the floor is the ground where
// he ends up after the sideways move, a box below the ground is not a floor and a box above it is, walking down a slope keeps him on it up to 0.3 m a step
// and no further, a jump is not pulled back down, and the walls and steps work in absolute heights as before.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CAT_RADIUS, moveCat } from '../../src/catPhysics.ts';
import { setTerrainActive } from '../../src/streaming/terrainState.ts';
import * as R from '../../src/world/realScale.ts';
import { playerGround } from '../../src/world/standOn.ts';

const box = (minX, maxX, minZ, maxZ, minY, topY, isWall = false) => ({ minX, maxX, minZ, maxZ, minY, topY, isWall });
const cat = (x, y, z) => ({ pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } });
const slope = (x, z) => 10 + 0.1 * z; // rises 0.1 m per metre to the south

test('moveCat without a ground is the flat world: floor 0, a box top, and he does not stick to anything', () => {
  const c = cat(0, 0.2, 0);
  assert.equal(moveCat(c.pos, c.vel, 1 / 60, []), 0);
  assert.equal(c.pos.y, 0.2, 'not pulled down');
  const stand = cat(0, 0.5, 0);
  assert.equal(moveCat(stand.pos, stand.vel, 1 / 60, [box(-1, 1, -1, 1, 0, 0.5)]), 0.5);
  assert.equal(moveCat(cat(0, 0.2, 0).pos, { x: 0, y: 0, z: 0 }, 1 / 60, [], undefined), 0);
});

test('moveCat with a ground: the floor is the ground where he ends up, and a box is a floor only when it is above it', () => {
  const c = cat(0, 10, 0);
  c.vel.z = 6; // 0.1 m this step
  const f = moveCat(c.pos, c.vel, 1 / 60, [], slope);
  assert.ok(Math.abs(f - slope(0, c.pos.z)) < 1e-12, 'asked at the new z, not the old one');
  assert.ok(f > 10.0, 'the ground rose under the move');
  // a box whose top is below the ground is not a floor; one above it is
  const low = cat(0, 20.2, 0);
  assert.equal(moveCat(low.pos, low.vel, 1 / 60, [box(-1, 1, -1, 1, 0, 3)], () => 20), 20);
  const high = cat(0, 20.3, 0);
  assert.equal(moveCat(high.pos, high.vel, 1 / 60, [box(-1, 1, -1, 1, 20, 20.4)], () => 20), 20.4);
  // a negative ground works too (Mandalay's end is below the datum)
  const deep = cat(0, -7.9, 0);
  assert.equal(moveCat(deep.pos, deep.vel, 1 / 60, [], () => -8), -8);
});

test('moveCat with a ground: walking downhill he stays on it up to 0.3 m a step; further, a jump, or leaving the ground, he does not', () => {
  const down = (x, z) => 10 - 0.1 * z; // falls 0.1 m per metre to the south
  const walk = cat(0, 10, 0);
  walk.vel.z = 6;
  walk.vel.y = -0.3; // gravity's first frame
  const f = moveCat(walk.pos, walk.vel, 1 / 60, [], down);
  assert.ok(walk.pos.y - f < 0.02, `he is on the ground (${walk.pos.y} vs ${f})`);
  // a big drop in one step: not stuck (0.5 m)
  const cliff = cat(0, 10.5, 0);
  cliff.vel.y = -0.3;
  moveCat(cliff.pos, cliff.vel, 1 / 60, [], () => 10);
  assert.ok(cliff.pos.y > 10.4, 'falls on its own');
  // a jump rising is not pulled back
  const jump = cat(0, 10.1, 0);
  jump.vel.y = 7.4;
  moveCat(jump.pos, jump.vel, 1 / 60, [], () => 10);
  assert.ok(jump.pos.y > 10.1, 'rising');
  // standing on a box above the ground: the box is the floor, he is not pulled to the ground
  const roof = cat(0, 12.1, 0);
  const rf = moveCat(roof.pos, roof.vel, 1 / 60, [box(-1, 1, -1, 1, 10, 12)], () => 10);
  assert.equal(rf, 12);
  assert.ok(roof.pos.y > 12, 'still on the roof');
  // without a ground the same small drop does not stick
  const flatDrop = cat(0, 0.2, 0);
  flatDrop.vel.y = -0.3;
  moveCat(flatDrop.pos, flatDrop.vel, 1 / 60, []);
  assert.ok(flatDrop.pos.y > 0.19, 'the flat world still drops him');
});

test('moveCat with a ground: walls stop him and steps work at absolute heights, as before', () => {
  const wall = cat(0, 20, 0);
  wall.vel.x = 6;
  moveCat(wall.pos, wall.vel, 0.1, [box(0.5, 1, -1, 1, 20, 22, true)], () => 20);
  assert.ok(wall.pos.x <= 0.5 - CAT_RADIUS + 1e-9, `stopped at the wall (${wall.pos.x})`);
  assert.equal(wall.vel.x, 0);
  const step = cat(0, 20, 0);
  step.vel.x = 6;
  moveCat(step.pos, step.vel, 0.1, [box(0.5, 2, -1, 1, 20, 20.4)], () => 20);
  assert.ok(step.pos.x > 0.5, 'a 0.4 m step is walked onto');
});

test('playerGround: nothing in the flat world, the ground function once ?terrain has plugged one in', () => {
  assert.equal(playerGround(), undefined);
  try {
    R.setGround((x, z) => 3 + 0.01 * x);
    setTerrainActive(true);
    const g = playerGround();
    assert.equal(typeof g, 'function');
    assert.equal(g(100, 5), 4);
  } finally {
    setTerrainActive(false);
    R.setGround(null);
  }
  assert.equal(playerGround(), undefined);
});
