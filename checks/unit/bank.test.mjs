// Lou's bank (src/bank.ts): money is never made or lost, cards stop at their limit, loans end, and three missed payments cost him the car.
import assert from 'node:assert/strict';
import test from 'node:test';
import { behind, catchUp, surrender, borrow, cardOffer, deposit, MONTH, newBank, offer, openAccount, owedOn, pay, payCard, payOff, purse, readBank, room, settle, takeCard, tick, withdraw } from '../../src/bank.ts';

const opened = (checking = 0) => {
  const b = newBank();
  openAccount(b);
  b.checking = checking;
  return b;
};

test('in and out: nothing is made or lost but the fee', () => {
  const b = opened();
  let cash = deposit(b, 500, 200);
  assert.deepEqual([cash, b.checking], [300, 200]);
  cash = deposit(b, cash, 9999);
  assert.deepEqual([cash, b.checking], [0, 500], 'no more than he has');
  cash = withdraw(b, cash, 100, 3);
  assert.deepEqual([cash, b.checking], [100, 397]);
  cash = withdraw(b, cash, 9999, 3);
  assert.deepEqual([cash, b.checking], [494, 0]);
  assert.equal(withdraw(b, cash, 5), 494);
  assert.equal(deposit(b, 50, -20), 50);
  assert.equal(deposit(b, 50, NaN), 50);
  assert.equal(deposit(newBank(), 50, 20), 50, 'no account, no deposit');
});

test('a shop takes the card he pays with first, then his cash, and never more than there is', () => {
  const b = opened(100);
  assert.equal(purse(b, 40), 140);
  assert.equal(pay(b, 40, 120), 20);
  assert.equal(b.checking, 0);
  assert.equal(pay(b, 20, 21), null);
  b.checking = 100;
  b.payWith = 'cash';
  assert.equal(pay(b, 40, 41), null, 'cash only when he says so');
  const n = newBank();
  assert.equal(pay(n, 40, 30), 10, 'without a bank it is his cash');
});

test('a credit card: a limit by his score, spent up to it, with interest on what stays', () => {
  const b = opened(1000);
  assert.equal(cardOffer(newBank()), 0);
  assert.ok(takeCard(b) && b.limit >= 500, `${b.limit}`);
  assert.ok(!takeCard(b), 'not twice');
  b.payWith = 'credit';
  assert.equal(pay(b, 0, b.limit + 1), null);
  assert.equal(pay(b, 0, 1000), 0);
  assert.equal(b.owed, 1000);
  assert.equal(b.checking, 1000, 'checking is untouched');
  assert.equal(room(b), b.limit - 1000);
  const [e] = tick(b, MONTH);
  assert.equal(e.kind, 'card');
  assert.deepEqual([b.checking, b.owed], [950, 950 + 19]);
  payCard(b);
  assert.deepEqual([b.checking, b.owed], [0, 19]);
});

test('a car loan is paid off in its months, a little more than the price in all, and his score rises', () => {
  const b = opened(100000), was = b.score, o = offer(b, 'auto', 20000, 2000, 36);
  assert.ok(o.ok, o.why);
  assert.ok(o.rate > 0.05 && o.rate < 0.19);
  assert.ok(borrow(b, o, 'auto', 'car1', 'Pickup'));
  let paid = 0, months = 0, last;
  while (b.loans.length && months < 100) {
    const before = b.checking;
    [last] = tick(b, MONTH);
    paid += before - b.checking;
    months++;
  }
  assert.equal(last.kind, 'cleared');
  assert.ok(months >= 35 && months <= 36, `${months} months`);
  assert.ok(paid > 18000 && paid < 18000 * 1.35, `$${paid}`);
  assert.ok(b.score > was);
});

test('the bank says no, and why: no account, too little down, a bad score, payments behind', () => {
  assert.match(offer(newBank(), 'auto', 9000, 9000, 12).why, /account/);
  assert.match(offer(opened(), 'auto', 9000, 100, 12).why, /at least \$900/);
  assert.match(offer(opened(), 'home', 300000, 30000, 240).why, /at least \$60,000/);
  const low = opened();
  low.score = 500;
  assert.match(offer(low, 'auto', 9000, 900, 12).why, /score/);
  const behind = opened();
  borrow(behind, offer(behind, 'auto', 9000, 900, 24), 'auto', 'a', 'Sedan');
  tick(behind, MONTH);
  assert.match(offer(behind, 'auto', 9000, 900, 24).why, /missed/);
});

test('three missed in a row and it is taken back; one paid in between and it is not', () => {
  const b = opened();
  borrow(b, offer(b, 'auto', 9000, 900, 24), 'auto', 'a', 'Sedan');
  assert.deepEqual([tick(b, MONTH)[0].kind, tick(b, MONTH)[0].kind, tick(b, MONTH)[0].kind], ['missed', 'missed', 'taken']);
  assert.equal(b.loans.length, 1, 'his until somebody has come for it');
  assert.equal(tick(b, MONTH)[0].kind, 'taken', 'and they come again');
  surrender(b, 'a');
  assert.equal(b.loans.length, 0);
  assert.ok(b.score < 560);
  const c = opened();
  borrow(c, offer(c, 'auto', 9000, 900, 24), 'auto', 'a', 'Sedan');
  tick(c, MONTH);
  tick(c, MONTH);
  c.checking = 5000;
  const [e] = tick(c, MONTH);
  assert.equal(e.kind, 'paid');
  assert.ok(e.n >= c.loans[0].pay * 3 - 1, 'what he missed is in it');
  assert.equal(c.loans[0].missed, 0);
});

test('he catches up: out of checking, or with cash to the one who came for it', () => {
  for (const from of ['checking', 'cash']) {
    const b = opened();
    borrow(b, offer(b, 'auto', 9000, 900, 24), 'auto', 'a', 'Sedan');
    assert.equal(behind(b, 'a'), 0);
    b.checking = 0;
    tick(b, MONTH);
    tick(b, MONTH);
    const n = behind(b, 'a'), owed = b.loans[0].owed;
    assert.equal(n, b.loans[0].pay * 2);
    assert.equal(catchUp(b, 'a'), 0, 'not without the money');
    b.checking = 5000;
    assert.equal(catchUp(b, 'a', from), n);
    assert.equal(b.checking, from === 'cash' ? 5000 : 5000 - n);
    assert.ok(Math.abs(owed - n - b.loans[0].owed) < 1e-6);
    assert.equal(behind(b, 'a'), 0);
    assert.equal(catchUp(b, 'a'), 0);
  }
});

test('a home is gone at once', () => {
  const b = opened(90000);
  assert.ok(borrow(b, offer(b, 'home', 300000, 60000, 240), 'home', 'h', 'Condo'));
  b.checking = 0;
  for (let i = 0; i < 3; i++) tick(b, MONTH);
  assert.equal(b.loans.length, 0);
});

test('nothing happens within a month, and months do not pass without an account', () => {
  const b = opened(10);
  for (let i = 0; i < 100; i++) assert.deepEqual(tick(b, 11), []);
  const n = newBank();
  tick(n, MONTH * 5);
  assert.equal(n.months, 0);
});

test('paying a loan off early, and selling what it bought', () => {
  const b = opened(20000);
  borrow(b, offer(b, 'auto', 9000, 900, 24), 'auto', 'a', 'Sedan');
  assert.equal(owedOn(b, 'a'), 8100);
  assert.ok(payOff(b, 'a'));
  assert.deepEqual([b.checking, b.loans.length], [11900, 0]);
  borrow(b, offer(b, 'auto', 9000, 900, 24), 'auto', 'b', 'Sedan');
  settle(b, 'b');
  assert.equal(owedOn(b, 'b'), 0);
});

test('whatever is in a save, the bank that comes out of it is one the game can trust', () => {
  for (const v of [null, 5, 'x', [], {}, { open: 'yes', checking: 'a', loans: 7 }, { open: true, checking: -5, limit: 1e99, owed: NaN, score: -2, loans: [null, {}, { id: 'a', owed: 5, pay: 0 }], history: [3, ['a'], ['b', Infinity]] }]) {
    const b = readBank(v);
    assert.ok(b.checking >= 0 && b.limit <= 25000 && b.score >= 300 && b.score <= 850 && b.loans.length === 0 && b.history.length === 0, JSON.stringify(v));
  }
  const b = opened(777);
  takeCard(b);
  borrow(b, offer(b, 'auto', 9000, 900, 24), 'auto', 'a', 'Sedan');
  tick(b, 300);
  assert.deepEqual(readBank(JSON.parse(JSON.stringify(b))), b, 'and a good one comes back as it was');
});
