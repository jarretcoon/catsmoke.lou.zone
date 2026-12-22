// A junction has no curb, so the curb lamps leave it dark (the ground at Resorts World Ave was black at night): every signal mast carries a lamp.
import assert from 'node:assert/strict';
import test from 'node:test';
import { signalLamps } from '../../src/districts/signalLamps.ts';

const mast = (id, x, z, dx, dz) => ({ id, kind: 'signal', at: [x, 2, z], heads: [0.35, 0.65, 0.95].map((f) => [x + dx * f * 12, 7.2, z + dz * f * 12]) });
const nowhere = () => false;

test('every signal mast gets a lit pole where it stands, its head out along the arm', () => {
  const [a, b, c] = signalLamps({ entities: [mast('node/1/signal', 800, -2100, 1, 0), mast('node/2/signal', 830, -2160, 0, -1), { id: 'x', kind: 'gate', at: [0, 0, 0] }] }, nowhere);
  assert.equal(c, undefined, 'only masts');
  assert.equal(a.kind, 'pole');
  assert.equal(a.lit, true);
  assert.equal(a.id, 'node/1/signal/lamp');
  assert.deepEqual(a.at, [800, 2, -2100]);
  assert.ok(Math.abs(a.lamp[0] - 802.6) < 1e-9 && Math.abs(a.lamp[2] + 2100) < 1e-9, `${a.lamp}`);
  assert.ok(a.lamp[1] > 2 + 7, 'above the arm and its signal heads');
  assert.ok(Math.abs(b.lamp[2] + 2162.6) < 1e-9, `${b.lamp}`);
  assert.equal(b.curb, undefined, 'the mast has its own solid');
});

test('none where the caller says not (under a footbridge deck)', () => {
  const lamps = signalLamps({ entities: [mast('node/3/signal', 1, 2, 1, 0), mast('node/4/signal', 50, 2, 1, 0)] }, (x) => x < 10);
  assert.deepEqual(lamps.map((l) => l.id), ['node/4/signal/lamp']);
});
