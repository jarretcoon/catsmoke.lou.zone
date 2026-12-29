// The radar gun (src/realMap/speeding.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fineFor, limitOf, MPH, tooFast } from '../../src/realMap/speeding.ts';

test('SP1 a limit is a number that is on a sign, and a little over it is nobody’s business', () => {
  for (const mph of [25, 35, 45, 65]) assert.equal(limitOf(mph / MPH), mph);
  assert.equal(limitOf(43 / MPH), 45);
  assert.ok(!tooFast(55 / MPH, 45 / MPH));
  assert.ok(tooFast(57 / MPH, 45 / MPH));
  assert.ok(tooFast(77 / MPH, 65 / MPH), 'an old sedan flat out on a freeway is too fast');
});
test('SP2 the faster the dearer, up to a thousand', () => {
  assert.equal(fineFor(67, 45), 325);
  assert.ok(fineFor(90, 45) > fineFor(70, 45));
  assert.equal(fineFor(190, 25), 1000);
});
