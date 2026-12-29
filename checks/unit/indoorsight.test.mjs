// What the walls of a room hide from the camera (src/realMap/indoorSight.ts): the arithmetic, and that hiding is undone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { boxIn, Counted, holeIn, viewIn } from '../../src/realMap/sightMath.ts';
import { PartCull } from '../../src/streaming/partCull.ts';

const rect = () => ({ x0: 0, y0: 0, x1: 0, y1: 0 });
const AHEAD = [1, 0, 0, 0, 1, 0, 0, 0, 1]; // looking along -z
const box = (x0, y0, z0, x1, y1, z1) => [x0, y0, z0, x1, y1, z1];

test('counts the holes in any rectangle', () => {
  const c = new Counted(8, 4);
  const is = (i) => i === 0 || i === 8 * 2 + 5 || i === 8 * 3 + 7;
  c.take(is);
  for (let x0 = 0; x0 <= 8; x0++) for (let x1 = x0; x1 <= 8; x1++) for (let y0 = 0; y0 <= 4; y0++) for (let y1 = y0; y1 <= 4; y1++) {
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (is(y * 8 + x)) n++;
    assert.equal(c.in(x0, y0, x1, y1), n);
  }
});

test('a hole counts from a few pixels away, and not from farther', () => {
  const c = new Counted(100, 100);
  c.take((i) => i === 50 * 100 + 50);
  assert.ok(holeIn(c, { x0: -0.02, x1: 0.04, y0: -0.02, y1: 0.04 }, 0));
  assert.ok(holeIn(c, { x0: 0.06, x1: 0.5, y0: 0, y1: 0.1 }, 3));
  assert.ok(!holeIn(c, { x0: 0.1, x1: 0.5, y0: 0, y1: 0.1 }, 3));
  assert.ok(!holeIn(c, { x0: 1.5, x1: 2, y0: 0, y1: 0.1 }, 3), 'beside the picture there is nothing');
});

test('the view lies in the middle of its own wider picture, and leaves it when the camera has turned too far', () => {
  const turned = (deg) => {
    const e = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(deg)).elements;
    return [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => e[c * 4 + r]));
  };
  const v = viewIn(turned(0), 1, 0.5, 2, 1, rect());
  for (const [k, want] of Object.entries({ x0: -0.5, x1: 0.5, y0: -0.5, y1: 0.5 })) assert.ok(Math.abs(v[k] - want) < 1e-9);
  assert.ok(viewIn(turned(10), 1, 0.5, 2, 1, rect()).x1 < 0.5, 'turned left, it looks at the left of it');
  assert.equal(viewIn(turned(40), 1, 0.5, 2, 1, rect()), null);
  assert.equal(viewIn(turned(180), 1, 0.5, 2, 1, rect()), null);
});

test('where a box is seen: before the camera, behind it, round it, and the floor under it', () => {
  const at = (b) => boxIn(AHEAD, 0, 2, 0, b, 1, 1, rect());
  const wall = at(box(-1, 1, -11, 1, 3, -10));
  assert.ok(Math.abs(wall.x0 + 0.1) < 1e-9 && Math.abs(wall.x1 - 0.1) < 1e-9 && Math.abs(wall.y1 - 0.1) < 1e-9);
  assert.equal(at(box(-1, 0, 5, 1, 3, 9)), null);
  const round = at(box(-5, 0, -5, 5, 5, 5));
  assert.ok(round.x0 < -1 && round.x1 > 1 && round.y0 < -1 && round.y1 > 1);
  const floor = at(box(-500, -0.1, -500, 500, 0, 500));
  assert.ok(floor.y1 < 0 && floor.y1 > -0.01, 'its far edge is just under the horizon');
  assert.ok(floor.y0 < -1 && floor.x0 < -1 && floor.x1 > 1);
});

test('against points thrown into the box: every one that is in front of the camera is in the rectangle', () => {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let n = 0; n < 400; n++) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r() * 1.5, r() * 3, r()));
    const e = m.elements;
    const axes = [0, 1, 2].flatMap((i) => [e[i * 4], e[i * 4 + 1], e[i * 4 + 2]]);
    const cam = [r() * 10, r() * 10, r() * 10];
    const c = [r() * 20, r() * 20, r() * 20];
    const h = [Math.abs(r()) * 15, Math.abs(r()) * 15, Math.abs(r()) * 15];
    const out = boxIn(axes, ...cam, [c[0] - h[0], c[1] - h[1], c[2] - h[2], c[0] + h[0], c[1] + h[1], c[2] + h[2]], 1, 0.6, rect());
    for (let k = 0; k < 40; k++) {
      const p = c.map((v, i) => v + r() * h[i] - cam[i]);
      const [right, up, back] = [0, 1, 2].map((i) => axes[i * 3] * p[0] + axes[i * 3 + 1] * p[1] + axes[i * 3 + 2] * p[2]);
      if (-back < 0.1) continue;
      assert.ok(out, 'something of it is in front');
      const [u, v] = [right / -back, up / -back / 0.6];
      assert.ok(u >= out.x0 - 1e-6 && u <= out.x1 + 1e-6 && v >= out.y0 - 1e-6 && v <= out.y1 + 1e-6);
    }
  }
});

test('districts and their pieces go out of the way and all come back; the room itself, lights and what was hidden before are left as they are', () => {
  const parts = new PartCull();
  const district = (minX, ...meshes) => {
    const g = new THREE.Group();
    for (const m of meshes) g.add(m);
    g.updateMatrixWorld(true);
    parts.add(g, { minX, maxX: 110, minZ: 0, maxZ: 10 });
    return g;
  };
  const mesh = (x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    m.position.x = x;
    return m;
  };
  const [near, far, off] = [mesh(1), mesh(105), mesh(105)];
  off.visible = false;
  const room = district(90, mesh(100));
  const lit = district(90, new THREE.PointLight(), mesh(100));
  const gone = district(90, mesh(105));
  const half = district(0, near, far, off);
  for (let i = 0; i < 4; i++) parts.measure();
  const camera = new THREE.PerspectiveCamera();
  const [track, other] = [mesh(100), mesh(105)];
  const into = district(90, track, other);
  const train = mesh(100);
  train.userData.dynamic = true;
  const visited = district(90, train, mesh(105));
  parts.measure();
  parts.measure();
  const spaces = [new THREE.Box3(new THREE.Vector3(98, -2, -8), new THREE.Vector3(102, 2, 8))];
  parts.sight = { room: { mount: room, spaces }, behind: () => (b) => b.min.x > 50 };
  parts.hideBehind(camera, true);
  assert.deepEqual([room, lit, gone, half, near, far, off].map((o) => o.visible), [true, true, false, true, true, false, false]);
  assert.equal(lit.children[0].visible, true);
  assert.deepEqual([into, track, other].map((o) => o.visible), [true, true, false], 'what comes into the room stays');
  assert.deepEqual([visited.visible, train.visible, visited.children[1].visible], [true, true, false], 'the train in the station stays, the rest of its district goes');
  parts.showBehind();
  // a big frame around the room comes near it, and yet nowhere into it: known once its triangles are looked at
  const frame = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([90, 0, 0, 91, 0, 0, 91, 1, 0, 110, 0, 0, 111, 0, 0, 111, 1, 0], 3)));
  const around = district(90, frame);
  parts.measure();
  parts.hideBehind(camera, true);
  assert.ok(around.visible, 'not known yet: it is drawn');
  parts.showBehind();
  parts.measure();
  parts.hideBehind(camera, true);
  assert.ok(!around.visible && into.visible);
  parts.showBehind();
  assert.deepEqual([room, lit, gone, half, near, far, off].map((o) => o.visible), [true, true, true, true, true, true, false]);
  // what was moved since it was measured counts as moving from then on
  near.position.x = 1;
  far.position.x = 60;
  far.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) {
    parts.hideBehind(camera, true);
    assert.ok(far.visible, 'it moves, and is not hidden for where it was');
    parts.showBehind();
  }
  parts.sight = { room: null, behind: () => null };
  parts.hideBehind(camera, true);
  assert.ok(gone.visible, 'nothing known: everything is drawn');
});

test('a district is asked after with a box as large as it is: a mile of road is not 600 m high, and what moves in it has its sphere', () => {
  const parts = new PartCull();
  const asked = [];
  const add = (...meshes) => {
    const g = new THREE.Group();
    g.add(...meshes);
    g.updateMatrixWorld(true);
    parts.add(g, { minX: 0, maxX: 1200, minZ: 0, maxZ: 10 });
    parts.measure();
    return g;
  };
  const road = new THREE.Mesh(new THREE.BoxGeometry(1200, 0.2, 10));
  const flat = add(road);
  const wheel = new THREE.Mesh(new THREE.BoxGeometry(100, 1, 1));
  wheel.userData.dynamic = true;
  const turning = add(wheel);
  const holder = new THREE.Mesh(new THREE.BoxGeometry(100, 1, 1));
  holder.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
  const holds = add(holder);
  const room = add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
  parts.sight = { room: { mount: room, spaces: [] }, behind: () => (b, moves) => (asked.push([b.clone(), moves]), b.max.y < 20) };
  parts.hideBehind(new THREE.PerspectiveCamera());
  assert.equal(flat.visible, false, 'the road lies below the window');
  assert.deepEqual([turning.visible, holds.visible], [true, true], 'a wheel may stand upright by now, and so may what carries something');
  assert.ok(asked[0][0].max.x >= 600 && asked[0][0].min.x <= -600 && asked[0][0].max.y >= 0.1, 'all of the road is in its box');
  assert.equal(asked[1][1], true);
  parts.showBehind();
  // a moving thing that goes up takes the box with it
  const lift = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  lift.userData.dynamic = true;
  const shaft = add(lift);
  parts.hideBehind(new THREE.PerspectiveCamera());
  assert.equal(shaft.visible, false);
  parts.showBehind();
  lift.position.y = 90;
  lift.updateMatrixWorld(true);
  for (let i = 0; i < 8; i++) parts.measure();
  parts.hideBehind(new THREE.PerspectiveCamera());
  assert.equal(shaft.visible, true, 'it is up at the window now');
});
