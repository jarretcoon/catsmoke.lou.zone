// Parking tickets (src/parking.ts): who gets one and who does not, what comes of it when it is not paid, and what a save may say.
import assert from 'node:assert/strict';
import test from 'node:test';
import { laneOff } from '../../src/streaming/laneRoute.ts';
import { booted, clearTickets, FINES, LANE_M, OFF_M, owedFor, PATIENCE_S, PAY_S, readTickets, tickParking } from '../../src/parking.ts';

const car = (o = {}) => ({ id: 'car1', x: 10, z: 20, off: 60, driven: false, wrong: () => 'hydrant', ...o });
/** Goes on for `s` seconds, a quarter at a time, and says what happened. */
const play = (all, stands, c, s) => { const out = []; for (let t = 0; t < s; t += 0.25) out.push(...tickParking(all, stands, [c], 0.25)); return out; };

test('PT1 left at a hydrant while he is off: one ticket, and no second one until it has been moved', () => {
  const all = [], stands = new Map();
  assert.deepEqual(play(all, stands, car(), PATIENCE_S - 2), []);
  assert.deepEqual(play(all, stands, car(), 4), [{ kind: 'ticket', car: 'car1', why: 'hydrant', n: FINES.hydrant }]);
  assert.deepEqual(play(all, stands, car(), PATIENCE_S * 3), []);
  play(all, stands, car({ x: 40, wrong: () => 'lane' }), 1);
  assert.equal(play(all, stands, car({ x: 40, wrong: () => 'lane' }), PATIENCE_S + 1)[0].why, 'lane');
  assert.equal(owedFor(all, 'car1'), FINES.hydrant + FINES.lane);
});
test('PT2 none while he sits in it, stands by it, parked it well, or the valet minds it', () => {
  for (const o of [{ driven: true }, { off: OFF_M - 1 }, { off: Infinity }, { wrong: () => null }, { minded: true }]) {
    const all = [];
    assert.deepEqual(play(all, new Map(), car(o), PATIENCE_S * 3), [], JSON.stringify(o));
    assert.equal(all.length, 0);
  }
});
test('PT2b he walks off and keeps going: the street is not there any more, the ticket is', () => {
  const all = [], stands = new Map();
  play(all, stands, car(), 5);
  assert.equal(play(all, stands, car({ off: Infinity, wrong: () => assert.fail('not asked again') }), PATIENCE_S).length, 1);
});
test('PT3 not paid in time it doubles and the boot goes on, but not under him', () => {
  const all = [], stands = new Map();
  play(all, stands, car(), PATIENCE_S + 1);
  assert.deepEqual(play(all, stands, car({ driven: true }), PAY_S + 5), []);
  assert.equal(booted(all, 'car1'), false);
  const [e] = play(all, stands, car({ wrong: () => null }), 1);
  assert.deepEqual(e, { kind: 'boot', car: 'car1', why: 'hydrant', n: FINES.hydrant * 2 });
  assert.equal(booted(all, 'car1'), true);
  assert.deepEqual(play(all, stands, car({ wrong: () => null }), PAY_S), [], 'it goes on once');
  clearTickets(all, (q) => q === 'car1');
  assert.equal(booted(all, 'car1'), false);
});
test('PT4 a save with nonsense in it, or tickets of a car that is sold', () => {
  const cars = [{ id: 'car1' }];
  assert.deepEqual(readTickets('x', cars), []);
  assert.deepEqual(readTickets([null, 3, { car: 'car9', owed: 5 }, { car: 'car1', owed: -1 }, { car: 'car1', owed: NaN }], cars), []);
  assert.deepEqual(readTickets([{ car: 'car1', owed: 300, left: 1e9, why: 'zzz', boot: 'yes' }], cars), [{ car: 'car1', why: 'hydrant', owed: 300, left: PAY_S, boot: false }]);
  const t = { car: 'car1', why: 'lane', owed: 200, left: 0, boot: true };
  assert.deepEqual(readTickets(JSON.parse(JSON.stringify([t])), cars), [t]);
});
test('PT5 how far from the middle of a lane something stands', () => {
  const seg = (o) => ({ alive: true, closed: false, pts: [0, 0, 0, 100], ...o });
  const net = (...s) => ({ near: (_x, _z, _r, out) => { s.forEach((q, i) => (out[i] = q)); return s.length; } });
  assert.ok(Math.abs(laneOff(net(seg({})), 0.4, 50) - 0.4) < 1e-9 && 0.4 < LANE_M);
  assert.ok(Math.abs(laneOff(net(seg({}), seg({ pts: [3, 0, 3, 100] })), 2, 50) - 1) < 1e-9);
  assert.equal(laneOff(net(seg({ alive: false })), 0, 50), Infinity);
  assert.equal(laneOff(net(), 0, 0), Infinity);
});
