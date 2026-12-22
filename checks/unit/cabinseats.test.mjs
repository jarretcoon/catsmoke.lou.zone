// No seat of an open cabin may stand where Lou's head is. The back bench moves forward on a low or fastback roof so a rider's head stays under
// the glass, and the front seats used to move with it: the driver's through Lou's head, the passenger's through the rider's.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cabinSeats, HEAD_BACK, HEAD_REACH, SEAT_BACK, SEAT_FRONT } from '../../src/world/cabinSeats.ts';

const cases = [];
for (let louZ = -0.8; louZ <= 1.2; louZ += 0.1) for (let zR = louZ - 2.4; zR <= louZ + 0.2; zR += 0.05) cases.push({ louZ, zR });

test('the driver seat stays behind Lou however far forward the bench is', () => {
  for (const { louZ, zR } of cases) {
    const s = cabinSeats(louZ, zR, false);
    assert.ok(s.driverZ + SEAT_FRONT < louZ + HEAD_BACK, `driver seat at ${s.driverZ.toFixed(2)} reaches Lou at ${louZ.toFixed(2)} (bench ${zR.toFixed(2)})`);
  }
});

test('a rider gets a full seat in front only where his head clears it', () => {
  let low = 0;
  let full = 0;
  for (const { louZ, zR } of cases) {
    const s = cabinSeats(louZ, zR, true);
    if (s.passengerLow) low++;
    else {
      full++;
      assert.ok(s.passengerZ - SEAT_BACK >= s.riderZ + HEAD_REACH, `headrest at ${s.passengerZ.toFixed(2)} is in the head of a rider at ${s.riderZ.toFixed(2)}`);
    }
  }
  assert.ok(low > 0 && full > 0);
});

test('the rider sits where he did, and nobody riding means a full passenger seat', () => {
  for (const { louZ, zR } of cases) {
    const s = cabinSeats(louZ, zR, false);
    assert.equal(s.passengerLow, false);
    assert.equal(s.passengerZ, Math.max(louZ - 0.45, zR + 0.55));
    assert.equal(s.riderZ, (s.passengerZ + zR) / 2 - 0.04);
  }
});
