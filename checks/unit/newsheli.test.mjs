// The news helicopter's flight (src/newsFlight.ts): it comes, circles Lou over the roofs, never through a tower, and leaves.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FROM, NewsFlight, OVER_HIM, OVER_STREET, ROUND, STRAPS } from '../../src/newsFlight.ts';

const lou = { x: 100, y: 0, z: -200 };
const fly = (f, secs, each = () => {}, at = () => lou, dt = 1 / 30) => {
  for (let t = 0; t < secs; t += dt) {
    f.step(dt, at(t));
    each(f, t);
  }
};

test('NH1 it comes from far off and is over him within half a minute, at its height', () => {
  const f = new NewsFlight(lou, 0.4, () => false);
  assert.ok(f.away(lou) > FROM - 1);
  fly(f, 30);
  assert.ok(f.away(lou) > ROUND * 0.6 && f.away(lou) < ROUND * 1.4, `${f.away(lou)}`);
  assert.ok(Math.abs(f.y - OVER_STREET) < 4, `${f.y}`);
});

test('NH2 it keeps up with a car, and stays above him when he flies', () => {
  const f = new NewsFlight(lou, 2, () => false);
  let worst = 0;
  fly(f, 90, (g, t) => t > 40 && (worst = Math.max(worst, g.away({ x: 100 + t * 25, z: -200 }))), (t) => ({ x: 100 + t * 25, y: 0, z: -200 }));
  assert.ok(worst < 130, `${worst} m behind a car at 56 mph`);
  const up = { ...lou, y: 90 };
  const g = new NewsFlight(up, 2, () => false);
  fly(g, 40, () => {}, () => up);
  assert.ok(g.y > up.y + OVER_HIM - 5);
});

test('NH3 over a tower, never through it', () => {
  // towers of 60 to 150 m all round him, streets between them
  const tower = (x, z) => {
    const [i, k] = [Math.floor(x / 90), Math.floor(z / 90)];
    const [u, v] = [x - i * 90, z - k * 90];
    return u > 22 && u < 68 && v > 22 && v < 68 ? 60 + ((i * 37 + k * 53) % 7 + 7) % 7 * 15 : 0;
  };
  for (const from of [0, 1.3, 2.9, 4.4, 5.6]) {
    const f = new NewsFlight(lou, from, (x, y, z) => y < tower(x, z));
    let inside = 0;
    fly(f, 80, (g) => (inside += g.y < tower(g.x, g.z) ? 1 : 0));
    assert.equal(inside, 0, `from ${from}: ${inside} frames in a tower`);
    assert.ok(f.away(lou) < 90, `from ${from}: ${f.away(lou)} m off`);
  }
});

test('NH4 it goes home', () => {
  const f = new NewsFlight(lou, 1, () => false);
  fly(f, 30);
  f.leaving = true;
  fly(f, 25);
  assert.ok(f.away(lou) > 400, `${f.away(lou)}`);
});

test('NH5 the lines fit the bottom of a screen', () => {
  for (const lines of Object.values(STRAPS)) for (const l of lines) for (const driving of [true, false]) assert.ok(l({ kind: 'chase', place: 'Las Vegas Boulevard', driving }).length < 74);
});
