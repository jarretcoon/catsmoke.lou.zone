// What is drawn as a wall stops whoever walks into it (src/streaming/shutWalls.ts), also where nobody wrote a solid box for it.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { headRoom, openSpot } from '../../src/catPhysics.ts';
import { DrawnWalls } from '../../src/streaming/drawnWalls.ts';
import { ShutWalls } from '../../src/streaming/shutWalls.ts';
import { RaisedRoads } from '../../src/world/raisedRoads.ts';

const stone = () => new THREE.MeshStandardMaterial();
const box = (w, h, d, x, y, z, yaw = 0, m = stone()) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.rotation.y = yaw;
  return o;
};
const solid = (minX, maxX, minZ, maxZ, minY = 0, topY = 5) => ({ minX, maxX, minZ, maxZ, minY, topY, isWall: false });
/** What `things` and the boxes beside them come to: the walls that were shut, and where each stands. */
const shut = (things, boxes = [], raised = []) => {
  const root = new THREE.Group();
  root.add(...things);
  const drawn = new DrawnWalls();
  const walls = new ShutWalls({ minX: -50, maxX: 50, minZ: -50, maxZ: 50 });
  for (const _ of drawn.read(root, root, walls.take)) void _;
  let step = null;
  const g = walls.shut(boxes, raised);
  while (!(step = g.next()).done);
  const answer = new RaisedRoads();
  if (step.value) answer.add(root, [step.value]);
  return { answer, drawn, n: step.value ? step.value.walls.length / 9 : 0 };
};
const out = { x: 0, z: 0 };
/** Whether Lou, his feet at `y`, is stopped at (x, z). */
const stops = (a, x, z, y = 0) => a.push(x, z, y + 0.56, y + 0.65, 0.28, out);

test('S1 a wall that nobody made solid stops him from outside, at any slant', () => {
  const { answer } = shut([box(10, 4, 1, 0, 2, 0, 0.6)]);
  const [nx, nz] = [Math.sin(0.6), Math.cos(0.6)];
  for (const s of [-4, 0, 4]) {
    const [x, z] = [nx * 0.7 + nz * s, nz * 0.7 - nx * s];
    assert.ok(stops(answer, x, z), `${s} m along`);
    assert.ok(out.x * nx + out.z * nz > 0, 'and he is put back outside');
    assert.ok(!stops(answer, nx * 1.2 + nz * s, nz * 1.2 - nx * s), 'a step away he is free');
  }
});

test('S2 where a box stands at the wall, before it or up to a metre behind it, nothing is added', () => {
  assert.equal(shut([box(10, 4, 1, 0, 2, 0)], [solid(-5, 5, -0.5, 0.5)]).n, 0);
  assert.equal(shut([box(10, 4, 3, 0, 2, 0)], [solid(-4.4, 4.4, -0.9, 0.9), solid(-4.9, 4.9, -1.2, 1.2)]).n, 0);
  const side = (...at) => [...at, 0.05, 0, 4, 0, 4];
  const road = { floors: [], walls: [...side(-5, 0.5, 5, 0.5), ...side(-5, -0.5, 5, -0.5), ...side(-5, -0.5, -5, 0.5), ...side(5, -0.5, 5, 0.5)] };
  assert.equal(shut([box(10, 4, 1, 0, 2, 0)], [], [road]).n, 0, 'a wall that is listed already');
});

test('S3 only the part with nothing solid is shut: a passage between two boxes stays as open as it is drawn', () => {
  // a front of 12 m, solid but for its last 4 m
  const { answer } = shut([box(12, 4, 1, 0, 2, 0)], [solid(-6, 2, -0.5, 0.5)]);
  assert.ok(stops(answer, 4, 0.6));
  assert.ok(!stops(answer, -3, 0.6), 'the box is there already');
  // two pillars with a way between them
  const gate = shut([box(1, 4, 1, -2, 2, 0), box(1, 4, 1, 2, 2, 0)]).answer;
  for (let z = -3; z <= 3; z += 0.1) assert.ok(!stops(gate, 0, z), `through the gate at ${z}`);
  assert.ok(stops(gate, 2, 0.6));
});

test('S4 plants, roads, glass, the panels of a doorway and what moves are not shut', () => {
  const soft = box(4, 2, 1, 0, 1, 0);
  soft.material.userData.soft = true;
  const road = box(4, 2, 1, 0, 1, 0);
  road.name = 'road:wall';
  const plug = box(4, 2, 1, 0, 1, 0);
  plug.name = 'plug';
  const moves = box(4, 2, 1, 0, 1, 0);
  moves.userData.dynamic = true;
  const glass = box(4, 2, 1, 0, 1, 0, 0, new THREE.MeshStandardMaterial({ transparent: true }));
  // the blades of a shrub: sheets, seen from both sides, each less than a step wide
  const blades = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
    m.position.y = 0.6;
    m.rotation.y = i * 0.8;
    return m;
  });
  const lift = new THREE.Group();
  lift.userData.dynamic = true;
  lift.add(box(4, 2, 1, 0, 1, 0));
  const waits = box(4, 2, 1, 300, 1, 0);
  for (const o of [soft, road, plug, moves, lift, waits, glass, ...blades]) assert.equal(shut([o]).n, 0, o.name || 'one');
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
  sheet.position.y = 1;
  const { answer } = shut([sheet]);
  assert.ok(stops(answer, 0, 0.2) && stops(answer, 0, -0.2), 'a panel of three metres does stop him, from both sides');
});

test('S5 he can jump over a thin low wall, and never into something low and wide', () => {
  const low = shut([box(6, 1, 0.3, 0, 0.5, 0)]).answer;
  assert.ok(stops(low, 0, 0.4, 0), 'on foot');
  for (let z = 1; z >= -1; z -= 0.1) assert.ok(!stops(low, 0, z, 1.2), 'over it');
  const planter = shut([box(6, 1, 4, 0, 0.5, 0)]).answer;
  assert.ok(stops(planter, 0, 2.2, 0));
  assert.ok(stops(planter, 0, 2.2, 1.4), 'at the top of his jump');
});

test('S6 his head stays out of a wall like that as it does out of a box', () => {
  const { answer, drawn } = shut([box(10, 4, 1, 0, 2, 0, 0.6)]);
  const [nx, nz] = [Math.sin(0.6), Math.cos(0.6)];
  const at = { x: nx * 0.84, y: 0, z: nz * 0.84 };
  const yaw = 0.6 + Math.PI;
  assert.deepEqual({ ...headRoom(at, yaw, [], out, drawn) }, { x: 0, z: 0 }, 'without the wall he hangs back from nothing');
  const back = headRoom(at, yaw, [], out, drawn, answer);
  assert.ok(back.x * nx + back.z * nz > 0.1, `${back.x}, ${back.z}`);
});

test('S7 out of a car he hops on the side that is not behind a wall', () => {
  const { answer } = shut([box(10, 4, 1, 0, 2, 0)]);
  const car = { x: 0, y: 0, z: 1.8 };
  const [wrong, right, behind] = [{ x: 0, y: 0, z: -0.1 }, { x: 0, y: 0, z: 3.7 }, { x: 3.4, y: 0, z: 1.8 }];
  assert.equal(openSpot(car, [right, wrong], [], answer), right, 'the driver\'s side, when it is free');
  assert.equal(openSpot(car, [wrong, right], [], answer), right);
  assert.equal(openSpot(car, [wrong, right, behind], [solid(-5, 5, 2.9, 3.2)], answer), behind, 'between a wall and a solid box');
  assert.equal(openSpot(car, [wrong], [], answer), wrong, 'with nowhere to go, where he always went');
});
