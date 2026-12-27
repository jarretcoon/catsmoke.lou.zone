// How much ground the radar shows (src/radarSpan.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { RadarZoom, radarSpan } from '../../src/radarSpan.ts';

test('on foot the radar stays as it is; in a car and in the air it reaches further ahead', () => {
  for (const v of [0, 3, 8.5]) assert.equal(radarSpan(v), 110);
  // two seconds ahead and more, at any speed a car or a plane has
  for (const v of [15, 27, 40, 60]) assert.ok(radarSpan(v) / 2 > v * 2, `${v} m/s: ${radarSpan(v)} m`);
  assert.ok(radarSpan(60, 150) > 1000 && radarSpan(200, 5000) <= 1600);
});

test('it opens and closes softly, and being put somewhere else is not speed', () => {
  const z = new RadarZoom();
  let [x, t, last] = [0, 0, 110];
  const go = (v, s, height = 0) => {
    for (let i = 0; i < s * 10; i++) {
      x += v * 0.1;
      t += 0.1;
      const now = z.see(x, 0, height, t);
      assert.ok(Math.abs(now - last) < 160, `a jump from ${last} to ${now}`);
      last = now;
    }
  };
  go(2, 3);
  assert.equal(Math.round(last), 110);
  go(30, 5);
  assert.ok(last > 270, `driving: ${last}`);
  x += 5000;
  go(0, 0.1);
  assert.ok(last < 280, 'a jump across town');
  go(0, 5);
  assert.ok(last < 112, 'back on foot');
  go(90, 3, 60);
  go(90, 6, 250);
  assert.ok(last > 1500);
});
