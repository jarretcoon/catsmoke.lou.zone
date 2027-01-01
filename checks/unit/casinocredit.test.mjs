// Markers: what a casino lends Lou at its cage, and what happens when he does not pay (src/casinoCredit.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newBank, openAccount } from '../../src/bank.ts';
import { BOUNCE_FEE, CALL_S, HELD_S, KNOWN_S, NOTICE_S, barred, creditLine, payMarker, readMarkers, sign, tickMarkers } from '../../src/casinoCredit.ts';

const rich = (n, score = 640) => { const b = newBank(); openAccount(b); b.checking = n; b.score = score; return b; };
/** Plays for `s` seconds, a second a time. */
const play = (b, all, s, free = true) => { const out = []; for (let t = 0; t < s; t++) out.push(...tickMarkers(b, all, 1, free)); return out; };

test('CC1 the house lends to a cat with a bank account and a fair name, and more to one who plays there', () => {
  assert.equal(creditLine(newBank(), 9000, []).most, 0);
  assert.equal(creditLine(rich(0), 0, []).most, 500);
  assert.equal(creditLine(rich(0), 3000, []).most, 2000);
  assert.ok(creditLine(rich(0, 760), 3000, []).most > creditLine(rich(0), 3000, []).most);
  assert.equal(creditLine(rich(0, 850), 1e9, []).most, 10000);
  assert.equal(creditLine(rich(0, 500), 1e9, []).most, 0);
  assert.equal(creditLine(rich(0), NaN, []).most, 500);
});

test('CC2 one marker a house, no more than the line, and none anywhere while a check of his is bad', () => {
  const b = rich(0), all = [];
  assert.equal(sign(b, all, 'Bellagio', 0, 5000), 0);
  assert.equal(sign(b, all, 'Bellagio', 0, 500), 500);
  assert.equal(sign(b, all, 'Bellagio', 0, 500), 0);
  assert.equal(sign(b, all, '', 0, 500), 0);
  play(b, all, HELD_S);
  assert.equal(all[0].state, 'bounced');
  assert.equal(sign(b, all, 'Wynn', 90000, 500), 0);
  assert.ok(barred(all, 'Bellagio') && !barred(all, 'Wynn'));
});

test('CC3 paid in time it costs nothing, out of his cash first and then checking', () => {
  const b = rich(400), all = [];
  sign(b, all, 'Bellagio', 0, 500);
  assert.equal(payMarker(b, all, 'Bellagio', 50), null);
  assert.equal(payMarker(b, all, 'Bellagio', 300), 0);
  assert.equal(b.checking, 200);
  assert.ok(all.length === 0 && b.score > 640);
});

test('CC4 the cage calls five minutes before, then cashes the check when it is good', () => {
  const b = rich(900), all = [];
  sign(b, all, 'Bellagio', 0, 500);
  assert.deepEqual(play(b, all, HELD_S - CALL_S - 2).length, 0);
  assert.deepEqual(play(b, all, CALL_S + 4).map((e) => e.kind), ['call', 'cashed']);
  assert.ok(b.checking === 400 && all.length === 0);
});

test('CC5 a bad check costs him his name, then a warrant, and an officer knows him only where one can see him', () => {
  const b = rich(100), all = [];
  sign(b, all, 'Bellagio', 0, 500);
  assert.deepEqual(play(b, all, HELD_S).map((e) => e.kind), ['call', 'bounced']);
  assert.ok(b.checking === 100 && b.score === 590 && all[0].owed === 500 + BOUNCE_FEE);
  assert.deepEqual(play(b, all, NOTICE_S).map((e) => e.kind), ['warrant']);
  assert.equal(play(b, all, 3 * KNOWN_S, false).length, 0);
  assert.deepEqual(play(b, all, KNOWN_S).map((e) => e.kind), ['known']); // (the moment he steps out, and then not for a while)
  const owed = all[0].owed;
  assert.equal(payMarker(b, all, 'Bellagio', owed), 0);
  assert.ok(!barred(all, 'Bellagio') && b.score === 590);
});

test('CC6 a save keeps them, and nothing odd gets in with it', () => {
  const b = rich(0), all = [];
  sign(b, all, 'Bellagio', 0, 500);
  play(b, all, 60);
  assert.deepEqual(readMarkers(JSON.parse(JSON.stringify(all))), all);
  assert.deepEqual(readMarkers(undefined), []);
  assert.deepEqual(readMarkers([null, {}, { house: 'X', owed: -4 }, { house: 'X', owed: 'a lot' }, { house: 'X', owed: 1e9 }]), []);
  assert.deepEqual(readMarkers([{ house: 'X', owed: 9.7, left: 1e9, state: 'odd' }, { house: 'X', owed: 3 }]), [{ house: 'X', owed: 9, left: HELD_S, state: 'held' }]);
});
