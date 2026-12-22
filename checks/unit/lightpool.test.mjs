// The light pool (src/streaming/lightPool.ts): which anchors get a real light, how a light changes hands, and that `?lightpool=` reads right.
// Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
// The pictures themselves (pool on = every light on, pixel for pixel) are measured by scripts/probes/lightpool-compare.mjs, not here.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createLightPool, poolSizeFromSearch, DEFAULT_POOL_SIZE, MAX_POOL_SIZE } from '../../src/streaming/lightPool.ts';

/** An anchor like WorldBuilder.light() makes: a PointLight that is not in any scene. */
const anchor = (x, y, z, range = 30, intensity = 10, color = 0xffffff) => {
  const light = new THREE.PointLight(color, intensity, range, 1.3);
  light.position.set(x, y, z);
  return { light, day: intensity, night: intensity };
};
/** A camera at (x, y, z) turned `yaw` radians about the vertical (0 looks down -z, as three.js cameras do). */
const camAt = (x, y, z, yaw = 0, far = 300) => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, far);
  c.position.set(x, y, z);
  c.rotation.y = yaw;
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
const poolLights = (scene) => scene.children.filter((o) => o.isPointLight && o.name.startsWith('pool-light-'));
const settle = (pool, cams, seconds = 1, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) pool.update(dt, cams);
};

test('?lightpool= reads: the pool is on by default, 0 or off turns it off, a number is that many (2 to 64)', () => {
  assert.equal(poolSizeFromSearch(''), DEFAULT_POOL_SIZE);
  assert.equal(poolSizeFromSearch('?foo=1'), DEFAULT_POOL_SIZE);
  assert.equal(poolSizeFromSearch('?lightpool='), DEFAULT_POOL_SIZE);
  assert.equal(poolSizeFromSearch('?lightpool=banana'), DEFAULT_POOL_SIZE);
  assert.equal(poolSizeFromSearch('?lightpool=0'), 0);
  assert.equal(poolSizeFromSearch('?lightpool=off'), 0);
  assert.equal(poolSizeFromSearch('?lightpool=false'), 0);
  assert.equal(poolSizeFromSearch('?lightpool=-3'), 0);
  assert.equal(poolSizeFromSearch('?lightpool=1'), DEFAULT_POOL_SIZE);
  assert.equal(poolSizeFromSearch('?lightpool=on'), DEFAULT_POOL_SIZE);
  assert.equal(poolSizeFromSearch('?a=b&lightpool=16'), 16);
  assert.equal(poolSizeFromSearch('?lightpool=12.9'), 12);
  assert.equal(poolSizeFromSearch('?lightpool=500'), MAX_POOL_SIZE);
});

test('the pool owns `size` real lights in the scene and never touches the anchors', () => {
  const scene = new THREE.Scene();
  const anchors = [anchor(0, 5, -20), anchor(5, 5, -40)];
  const pool = createLightPool(scene, anchors, 6);
  assert.equal(pool.size, 6);
  assert.equal(poolLights(scene).length, 6);
  assert.ok(anchors.every((a) => a.light.parent === null), 'an anchor stays out of the scene');
  assert.ok(poolLights(scene).every((l) => l.intensity === 0), 'nothing is lent before the first update');
});

test('a light is lent only to an anchor whose range touches the view, with the anchor\'s own colour, place and brightness', () => {
  const scene = new THREE.Scene();
  const anchors = [
    anchor(0, 5, -20, 30, 12, 0xff8800), // in front
    anchor(8, 5, -60, 30, 7, 0x00ccff), // in front, further
    anchor(0, 5, 400, 30, 20), // far behind the camera
    anchor(900, 5, -20, 30, 20), // far to the side
    anchor(0, 5, 12, 10, 20), // just behind the camera, range ends before the camera: outside the view
  ];
  const pool = createLightPool(scene, anchors, 8);
  const cam = camAt(0, 2, 0);
  settle(pool, [cam]);
  assert.deepEqual([...pool.lent()].sort(), [0, 1]);
  const s = pool.stats();
  assert.equal(s.relevant, 2);
  assert.equal(s.dropped, 0);
  assert.equal(s.lent, 2);
  const lit = poolLights(scene).filter((l) => l.intensity > 0);
  assert.equal(lit.length, 2);
  for (const l of lit) {
    const a = anchors.find((x) => x.light.position.equals(l.position));
    assert.ok(a, 'a lent light sits where its anchor is');
    assert.equal(l.intensity, a.light.intensity);
    assert.equal(l.distance, a.light.distance);
    assert.equal(l.decay, a.light.decay);
    assert.ok(l.color.equals(a.light.color));
  }
});

test('a lent light follows its anchor every frame (a flicker or a colour cycle keeps its own timing)', () => {
  const scene = new THREE.Scene();
  const a = anchor(0, 5, -20, 30, 10, 0xffffff);
  const pool = createLightPool(scene, [a], 2);
  const cam = camAt(0, 2, 0);
  settle(pool, [cam], 0.5);
  const lent = poolLights(scene).find((l) => l.intensity > 0);
  a.light.intensity = 3;
  a.light.color.setHex(0x112233);
  a.light.position.x = 4;
  pool.update(1 / 60, [cam]);
  assert.equal(lent.intensity, 3);
  assert.ok(lent.color.equals(a.light.color));
  assert.equal(lent.position.x, 4);
});

test('a spot light among the anchors is never lent: it stays an ordinary scene light', () => {
  const scene = new THREE.Scene();
  const spot = new THREE.SpotLight(0xffffff, 30, 50, 0.5, 0.6, 1.3);
  spot.position.set(0, 8, -20);
  const anchors = [{ light: spot, day: 30, night: 30 }, anchor(0, 5, -25)];
  const pool = createLightPool(scene, anchors, 4);
  settle(pool, [camAt(0, 2, 0)]);
  assert.deepEqual(pool.lent(), [1]);
  assert.equal(pool.stats().relevant, 1);
});

test('with fewer lights than anchors in view the brightest, nearest ones win and `dropped` says how many missed out', () => {
  const scene = new THREE.Scene();
  const intensities = [1, 50, 10, 100, 70];
  const anchors = intensities.map((i, k) => anchor(-8 + k * 4, 5, -30, 40, i));
  const pool = createLightPool(scene, anchors, 3);
  settle(pool, [camAt(0, 2, 0)]);
  assert.deepEqual([...pool.lent()].sort(), [1, 3, 4]);
  const s = pool.stats();
  assert.equal(s.relevant, 5);
  assert.equal(s.dropped, 2);
  assert.equal(s.lent, 3);
});

test('equal anchors tie by index, so two runs agree', () => {
  const run = () => {
    const scene = new THREE.Scene();
    const anchors = [anchor(-10, 5, -30), anchor(10, 5, -30), anchor(-10, 5, -30), anchor(10, 5, -30)];
    const pool = createLightPool(scene, anchors, 2);
    settle(pool, [camAt(0, 2, 0)]);
    return pool.lent();
  };
  assert.deepEqual(run(), run());
  assert.deepEqual([...run()].sort(), [0, 1]);
});

test('a handover fades the old light out over 0.15 s, then the new one in over 0.15 s: never a pop', () => {
  const scene = new THREE.Scene();
  const front = anchor(0, 5, -20, 10, 10, 0xff0000); // seen from the start
  const back = anchor(0, 5, 20, 10, 10, 0x0000ff); // behind the camera (and out of its view) until it turns round
  const pool = createLightPool(scene, [front, back], 1);
  const dt = 1 / 120;
  settle(pool, [camAt(0, 2, 0)], 0.5, dt);
  const real = poolLights(scene)[0];
  assert.equal(pool.lent()[0], 0);
  assert.equal(real.intensity, 10);
  assert.ok(real.color.equals(front.light.color));
  const series = [];
  const turned = camAt(0, 2, 0, Math.PI);
  for (let t = 0; t < 1; t += dt) {
    pool.update(dt, [turned]);
    series.push([real.intensity, real.color.getHex()]);
  }
  const front0 = series.filter(([, c]) => c === 0xff0000);
  const back0 = series.filter(([, c]) => c === 0x0000ff);
  assert.ok(front0.length > 0 && back0.length > 0, 'the light went to the new anchor');
  // down to nothing on the old colour
  for (let k = 1; k < front0.length; k++) assert.ok(front0[k][0] <= front0[k - 1][0] + 1e-9, 'the old light only gets dimmer');
  // and up from nothing on the new one, never above its anchor
  for (let k = 1; k < back0.length; k++) assert.ok(back0[k][0] >= back0[k - 1][0] - 1e-9, 'the new light only gets brighter');
  assert.ok(back0.every(([i]) => i <= 10 + 1e-9));
  // no step bigger than one frame's share of a 0.15 s fade (plus one frame of slack for the re-ranking)
  const stepMax = (10 * dt) / 0.15;
  for (let k = 1; k < series.length; k++) {
    if (series[k][1] !== series[k - 1][1]) continue; // the owner changed: the light is at 0 on both sides
    assert.ok(Math.abs(series[k][0] - series[k - 1][0]) <= stepMax * 1.001, `step at ${k}: ${series[k - 1][0]} -> ${series[k][0]}`);
  }
  assert.equal(series[series.length - 1][0], 10);
  assert.equal(series[series.length - 1][1], 0x0000ff);
  assert.ok(pool.stats().swaps >= 2);
});

test('a camera that is moved more than 30 m (a ride, Continue, a check view) gets every light at once', () => {
  const scene = new THREE.Scene();
  const near = [anchor(0, 5, -20), anchor(6, 5, -40)];
  const far = [anchor(0, 5, -1020), anchor(6, 5, -1040)];
  const pool = createLightPool(scene, [...near, ...far], 4);
  settle(pool, [camAt(0, 2, 0)], 0.5);
  assert.deepEqual([...pool.lent()].sort(), [0, 1]);
  pool.update(1 / 60, [camAt(0, 2, -1000)]);
  assert.deepEqual([...pool.lent()].sort(), [2, 3]);
  const lit = poolLights(scene).filter((l) => l.intensity > 0);
  assert.equal(lit.length, 2);
  assert.ok(lit.every((l) => l.intensity === 10), 'the lights are at full brightness on the very next frame, not fading in');
  assert.equal(pool.stats().jumps, 2);
});

test('the pool takes a SET of views: a light near either one is lent', () => {
  const scene = new THREE.Scene();
  const anchors = [anchor(0, 5, -20), anchor(0, 5, -1020), anchor(500, 5, 500)];
  const pool = createLightPool(scene, anchors, 4);
  settle(pool, [camAt(0, 2, 0), camAt(0, 2, -1000)]);
  assert.deepEqual([...pool.lent()].sort(), [0, 1]);
});

test('reset() takes every light back; the next update hands them out fresh', () => {
  const scene = new THREE.Scene();
  const pool = createLightPool(scene, [anchor(0, 5, -20), anchor(5, 5, -30)], 3);
  settle(pool, [camAt(0, 2, 0)]);
  assert.equal(pool.stats().lent, 2);
  pool.reset();
  assert.equal(pool.stats().lent, 0);
  assert.ok(poolLights(scene).every((l) => l.intensity === 0));
  pool.update(1 / 60, [camAt(0, 2, 0)]);
  assert.equal(pool.stats().lent, 2);
  assert.ok(poolLights(scene).filter((l) => l.intensity > 0).every((l) => l.intensity === 10));
});

test('rebind(): anchors removed from the middle of the array (an unloaded district) darken their light and the rest keep theirs, by object not by position', () => {
  const scene = new THREE.Scene();
  const a = anchor(0, 5, -20, 30, 11);
  const b = anchor(3, 5, -30, 30, 12);
  const c = anchor(-3, 5, -40, 30, 13);
  const anchors = [a, b, c];
  const pool = createLightPool(scene, anchors, 4);
  settle(pool, [camAt(0, 2, 0)]);
  assert.equal(pool.stats().lent, 3);
  const before = new Map(poolLights(scene).filter((l) => l.intensity > 0).map((l) => [l.intensity, l]));
  anchors.splice(1, 1); // b goes: c moves from index 2 to index 1
  pool.rebind();
  assert.equal(pool.stats().lent, 2, 'the light that lit b is free');
  assert.deepEqual([...pool.lent()].sort(), [0, 1], 'a and c are held at their new indices');
  assert.equal(before.get(12).intensity, 0, 'b\'s light went dark at once');
  // nothing was handed over: the other two keep the very same real lights, still at full brightness
  pool.update(1 / 60, [camAt(0, 2, 0)]);
  assert.equal(before.get(11).intensity, 11);
  assert.equal(before.get(13).intensity, 13);
  assert.ok(pool.stats().swaps === 3, 'no new handover happened (3 were made in the beginning)');
  // an anchor added at the end is picked up at the next re-ranking without any call
  anchors.push(anchor(0, 5, -50, 30, 14));
  settle(pool, [camAt(0, 2, 0)], 0.5);
  assert.equal(pool.stats().lent, 3);
  // removing every anchor leaves every light free and the pool still works
  anchors.length = 0;
  pool.rebind();
  assert.equal(pool.stats().lent, 0);
  settle(pool, [camAt(0, 2, 0)], 0.5);
  assert.equal(pool.stats().lent, 0);
});

test('reference(true) puts the anchors in the scene and silences the pool; reference(false) undoes it', () => {
  const scene = new THREE.Scene();
  const spot = new THREE.SpotLight(0xffffff, 30, 50, 0.5, 0.6, 1.3);
  const anchors = [anchor(0, 5, -20), anchor(5, 5, -30), { light: spot, day: 30, night: 30 }];
  const pool = createLightPool(scene, anchors, 3);
  settle(pool, [camAt(0, 2, 0)]);
  pool.reference(true);
  assert.ok(anchors[0].light.parent === scene && anchors[1].light.parent === scene);
  assert.equal(spot.parent, null, 'the spot is not the pool\'s business');
  assert.ok(poolLights(scene).every((l) => l.visible === false));
  pool.reference(false);
  assert.ok(anchors[0].light.parent === null && anchors[1].light.parent === null);
  assert.ok(poolLights(scene).every((l) => l.visible === true));
});

test('rule 0.2: no Math.random, no clock; the pool\'s lights draw no numbers from the shared random stream', () => {
  // everything three.js makes for the test is made first: only the pool's own work is counted
  const scene = new THREE.Scene();
  const anchors = [anchor(0, 5, -20), anchor(5, 5, -30)];
  const cam = camAt(0, 2, 0);
  const realRandom = Math.random;
  const realNow = performance.now;
  let draws = 0;
  Math.random = () => {
    draws++;
    return 0.5;
  };
  performance.now = () => {
    throw new Error('the pool read the clock');
  };
  try {
    const pool = createLightPool(scene, anchors, 24);
    settle(pool, [cam], 0.5);
    pool.reset();
    pool.update(1 / 60, [cam]);
    pool.reference(true);
    pool.reference(false);
    assert.equal(draws, 0);
  } finally {
    Math.random = realRandom;
    performance.now = realNow;
  }
});

test('the pool\'s lights get distinct ids', () => {
  const scene = new THREE.Scene();
  createLightPool(scene, [], 24);
  createLightPool(scene, [], 24);
  const ids = new Set(poolLights(scene).map((l) => l.uuid));
  assert.equal(ids.size, 48);
});

// A district's spotlight (the Welcome sign's) went into the scene with its district and out again with it, and three.js builds every shader again
// when the number of lights changes: unloading it froze the game for 12 s on the way north.
const spotAnchor = (x, y, z) => {
  const light = new THREE.SpotLight(0xfff2d8, 6, 14, 0.42, 0.55, 1.3);
  light.position.set(x, y, z);
  light.target.position.set(x, y + 3, z - 3);
  return { light, day: 0, night: 6 };
};
const spotsIn = (scene) => scene.children.filter((o) => o.isSpotLight);

test('the number of spot lights in the scene is the same with a district\'s spot and without it, and the spot lights what it aims at', () => {
  const scene = new THREE.Scene();
  const anchors = [anchor(0, 5, -20)];
  const pool = createLightPool(scene, anchors, 3);
  assert.equal(spotsIn(scene).length, 1, 'there before any district has one');
  const [real] = spotsIn(scene);
  settle(pool, [camAt(0, 2, 0)]);
  assert.equal(real.intensity, 0);
  anchors.push(spotAnchor(1, 0.25, -8));
  settle(pool, [camAt(0, 2, 0)], 0.3);
  assert.equal(spotsIn(scene).length, 1);
  assert.equal(real.intensity, 6);
  assert.deepEqual(real.position.toArray(), [1, 0.25, -8]);
  assert.deepEqual(real.target.position.toArray(), [1, 3.25, -11]);
  assert.ok(real.target.parent === scene, 'the renderer places the target');
  assert.equal(real.angle, 0.42);
  assert.equal(real.distance, 14);
  anchors.pop(); // the district is unloaded
  pool.rebind();
  settle(pool, [camAt(0, 2, 0)], 0.1);
  assert.equal(spotsIn(scene).length, 1);
  assert.equal(real.intensity, 0);
});

test('a spot the world itself put in the scene is left alone', () => {
  const scene = new THREE.Scene();
  const mine = spotAnchor(0, 0.25, -8);
  scene.add(mine.light);
  const pool = createLightPool(scene, [mine], 3);
  settle(pool, [camAt(0, 2, 0)]);
  assert.equal(spotsIn(scene).find((l) => l !== mine.light).intensity, 0);
});
