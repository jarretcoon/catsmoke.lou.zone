// The speed streaks (src/speedLines.ts) are a picture painted once: clear round the car, thin rays towards the corners.
import test from 'node:test';
import assert from 'node:assert/strict';
import { streakAlpha } from '../../src/speedLines.ts';

test('the middle of the picture, where the car is, stays clear', () => {
  for (let x = 380; x <= 580; x += 5) for (let y = 220; y <= 340; y += 5) assert.equal(streakAlpha(x, y), 0, `${x}, ${y}`);
});

test('rays reach the corners, never stronger than a third, with clear air between them', () => {
  let lit = 0;
  let all = 0;
  let top = 0;
  for (let x = 0; x < 960; x += 2) {
    const a = streakAlpha(x + 0.5, 2.5);
    all++;
    if (a > 0) lit++;
    top = Math.max(top, a);
  }
  assert.ok(top > 0.2 && top <= 0.34, `strongest ${top}`);
  assert.ok(lit / all > 0.03 && lit / all < 0.2, `${lit} of ${all} lit`);
});
