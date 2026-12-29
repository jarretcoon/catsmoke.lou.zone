// Lou's head stays out of what is DRAWN in front of a solid wall (src/streaming/drawnWalls.ts, src/catPhysics.ts headRoom).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CAT_RADIUS, HEAD_AHEAD, HEAD_RADIUS, headRoom } from '../../src/catPhysics.ts';
import { DrawnWalls } from '../../src/streaming/drawnWalls.ts';

const REACH = HEAD_AHEAD + HEAD_RADIUS;
const solid = (minX, maxX, minZ, maxZ, minY, topY) => ({ minX, maxX, minZ, maxZ, minY, topY, isWall: true });
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what ?? ''} ${a}, not ${b}`);
const block = (w, h, d, x, z, material = new THREE.MeshStandardMaterial()) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, h / 2, z);
  return m;
};
const read = (...meshes) => {
  const walls = new DrawnWalls();
  const root = new THREE.Group();
  root.add(...meshes);
  for (const _ of walls.read(root, root));
  return { walls, root };
};
const room = (x, z, yaw, cols, walls) => headRoom({ x, y: 0, z }, yaw, cols, { x: 9, z: 9 }, walls);

test('D1 a plinth that reaches further out than its solid box keeps his head out as well', () => {
  const { walls } = read(block(10, 3, 2, 0, 3)); // drawn from z 2, solid from z 2.4
  const cols = [solid(-5, 5, 2.4, 4, 0, 3)];
  const z = 2.4 - CAT_RADIUS;
  near(room(0, z, 0, cols, walls).z, 2 - REACH - z, 'at the box:');
  near(room(0, 2 - REACH - 0.01, 0, cols, walls).z, 0, 'far enough off:');
  assert.ok(room(0, z, 0, cols).z > room(0, z, 0, cols, walls).z);
});

test('D2 a wall at a slant pushes him out along its own way out', () => {
  const m = block(10, 3, 2, 0, 3);
  m.position.set(0, 1.5, 0);
  m.rotation.y = Math.PI / 4;
  const { walls } = read(m);
  const s = Math.SQRT1_2;
  // he stands half a metre in front of the face, looking at it square
  const at = 1 + 0.5;
  const back = room(-s * at, -s * at, Math.PI / 4, [solid(-0.3, 9, -0.3, 9, 0, 3)], walls);
  near(Math.hypot(back.x, back.z), REACH - 0.5);
  near(back.x, back.z);
});

test('D3 what has nothing solid behind it does not hold him back', () => {
  const { walls } = read(block(10, 3, 2, 0, 3));
  assert.deepEqual(room(0, 1.6, 0, [], walls), { x: 0, z: 0 });
  assert.deepEqual(room(0, 1.6, 0, [solid(-5, 5, 9, 10, 0, 3)], walls), { x: 0, z: 0 });
});

test('D4 a curb, a sign over his head, glass and what moves are not walls', () => {
  const sign = block(10, 1, 1, 0, 2);
  sign.position.y = 2;
  const moves = block(10, 3, 1, 0, 2);
  moves.userData.dynamic = true;
  const { walls } = read(block(10, 0.3, 1, 0, 2), sign, moves, block(10, 3, 1, 0, 2, new THREE.MeshStandardMaterial({ transparent: true })));
  assert.equal(walls.size, 0);
});

test('D5 he is never drawn back into something behind him', () => {
  const { walls } = read(block(10, 3, 2, 0, 3));
  const z = 2.4 - CAT_RADIUS;
  const back = room(0, z, 0, [solid(-5, 5, 2.4, 4, 0, 3), solid(-5, 5, 0, z - CAT_RADIUS - 0.01, 0, 3)], walls);
  assert.equal(back.z, 0);
});

test('D6 a district that leaves takes its walls along', () => {
  const { walls, root } = read(block(10, 3, 2, 0, 3));
  assert.ok(walls.size > 0);
  walls.drop(root);
  assert.equal(walls.size, 0);
});
