// [C] on a ride of the true-size Strip: dark, the ride ends as if it had arrived, and light again once the place is there (src/realMap/rideSkip.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRideSkip } from '../../src/realMap/rideSkip.ts';

const to = { name: 'Luxor', x: 1, z: 2 };
function run({ readyAt = 0, endsAt = Infinity }) {
  const skip = createRideSkip();
  const log = [];
  let t = 0;
  skip.start(to);
  while (t < 15) {
    t += 1 / 30;
    skip.update(1 / 30, {
      still: () => t < endsAt,
      leave: (a) => log.push(['leave', t, a.name, skip.dark]),
      ready: () => t >= readyAt,
      land: (a) => log.push(['land', t, a.name, skip.dark]),
    });
    if (!skip.busy && !skip.dark) break;
  }
  return { log, t, skip };
}

test('a skipped ride ends in the dark, and Lou stands there within two seconds', () => {
  const { log, t, skip } = run({});
  assert.deepEqual(log.map((l) => [l[0], l[2], l[3]]), [['leave', 'Luxor', 1], ['land', 'Luxor', 1]]);
  assert.ok(t < 2, `${t.toFixed(1)} s`);
  assert.equal(skip.at, null);
});

test('it stays dark until the place is there, but not for good', () => {
  assert.ok(run({ readyAt: 4 }).log[1][1] >= 4);
  const never = run({ readyAt: Infinity });
  assert.ok(never.log[1][1] < 11 && never.t < 12, 'after ten seconds the light comes back anyway');
});

test('a ride that ends by itself while it gets dark is not ended twice', () => {
  const { log, skip } = run({ endsAt: 0.2 });
  assert.deepEqual(log, []);
  assert.equal(skip.dark, 0);
});
