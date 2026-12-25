// Nobody stands between the camera and Lou (src/sightLine.ts). Plain node --test, no browser.
// What it proves: a person right in the way is mostly see-through; one beside him, behind him, behind the camera, on another floor or under a
// high camera's line is whole; the fade is gradual as they step across; and nothing fades in a car, on a ride or in a far shot.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as S from '../../src/sightLine.ts';

const lou = { x: 0, y: 0.1, z: 0 };
const cam = { x: 0, y: 1.6, z: 4.2 };
const at = (x, z, y = 0.1) => S.shownShare({ x, y, z });

test('in the way: see-through; out of it: whole', () => {
  S.setSightLine(cam, lou, true);
  for (const z of [0.9, 2, 3, 3.9]) assert.ok(Math.abs(at(0, z) - S.SIGHT_LEFT) < 1e-6, `z ${z}: ${at(0, z)}`);
  for (const [x, z] of [[1, 2], [-1, 2], [0, -0.6], [0, 0.2], [0, 5], [0.9, 3.8]]) assert.equal(at(x, z), 1, `${x},${z}`);
});

test('it comes on step by step, never in one jump', () => {
  S.setSightLine(cam, lou, true);
  let was = at(-1.2, 2);
  for (let x = -1.2; x <= 1.2; x += 0.02) {
    const now = at(x, 2);
    assert.ok(Math.abs(now - was) < 0.08, `at ${x.toFixed(2)}: ${was} to ${now}`);
    was = now;
  }
});

test('another floor, or a camera looking down over their head: whole', () => {
  S.setSightLine(cam, lou, true);
  assert.equal(at(0, 2, 4), 1);
  assert.equal(at(0, 2, -4), 1);
  S.setSightLine({ x: 0, y: 5.5, z: 3 }, lou, true);
  assert.equal(at(0, 2.4), 1);
});

test('off in a car, on a ride and in a far shot', () => {
  S.setSightLine(cam, lou, false);
  assert.equal(at(0, 2), 1);
  S.setSightLine({ x: 0, y: 3, z: 40 }, lou, true);
  assert.equal(at(0, 2), 1);
});

test('the shader says the same numbers', () => {
  for (const n of [S.SIGHT_LOU, S.SIGHT_IN, S.SIGHT_OUT, S.SIGHT_HEAD, 1 - S.SIGHT_LEFT]) assert.ok(S.SIGHT_GLSL.includes(n.toFixed(3)), String(n));
});

test('a slot machine right in the way is see-through; the ones beside it, and the row he stands along, are whole', () => {
  S.setSightLine(cam, lou, true);
  const slot = (x, z, y = 0) => S.shownShare({ x, y, z }, S.SIGHT_SLOT);
  for (const [x, z] of [[0, 2], [0.4, 2], [-0.4, 1.2]]) assert.ok(Math.abs(slot(x, z) - S.SIGHT_LEFT) < 1e-6, `${x},${z}: ${slot(x, z)}`);
  for (const [x, z] of [[0.95, 2], [-0.95, 2], [0.9, 3], [0, -0.8], [0, 5], [0, 0.2]]) assert.equal(slot(x, z), 1, `${x},${z}`);
  assert.equal(slot(0, 2, 5), 1); // on the floor above
});

test('a shelf opens a window round Lou and stays whole beyond it', () => {
  S.setSightLine(cam, lou, true);
  for (const [x, y, z] of [[0, 1, 2], [0.4, 1, 2], [0, 0.7, 1.2]]) assert.ok(Math.abs(S.windowShare({ x, y, z }) - S.SIGHT_LEFT) < 1e-6, `${x},${y},${z}`);
  for (const [x, y, z] of [[1, 1, 2], [-1.2, 1, 2], [0, 2.4, 2], [0, 0.4, -0.5], [0, 0.4, 0.2]]) assert.equal(S.windowShare({ x, y, z }), 1, `${x},${y},${z}`);
  let was = S.windowShare({ x: -1.2, y: 1, z: 2 });
  for (let x = -1.2; x <= 1.2; x += 0.02) {
    const now = S.windowShare({ x, y: 1, z: 2 });
    assert.ok(Math.abs(now - was) < 0.12, `at ${x.toFixed(2)}`);
    was = now;
  }
  S.setSightLine(cam, lou, false);
  assert.equal(S.windowShare({ x: 0, y: 1, z: 2 }), 1);
  for (const n of [S.SIGHT_WINDOW.in, S.SIGHT_WINDOW.out, S.SIGHT_LOU, S.SIGHT_GAP]) assert.ok(S.SIGHT_WINDOW_GLSL.includes(n.toFixed(3)), String(n));
});

test('the shader reads the same numbers for both sizes', () => {
  for (const [text, size] of [[S.SIGHT_GLSL, { in: S.SIGHT_IN, out: S.SIGHT_OUT, head: S.SIGHT_HEAD }], [S.sightGlsl(S.SIGHT_SLOT), S.SIGHT_SLOT]]) {
    assert.ok(text.includes(`smoothstep(${size.in.toFixed(3)}, ${size.out.toFixed(3)}, off)`));
    assert.ok(text.includes(`p.y + ${size.head.toFixed(3)}`));
  }
});
