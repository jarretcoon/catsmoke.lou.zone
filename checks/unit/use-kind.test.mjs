// The key bar says what [F] does there: a shop sells, a bar pours, a table is played.
import assert from 'node:assert/strict';
import test from 'node:test';
import { USE_LABELS, useOfShop } from '../../src/useKind.ts';

const say = (shop, items) => USE_LABELS[useOfShop(shop, items)][0];
const wear = { fx: { wear: 'cowboy-hat' } };
const keep = { fx: { collect: true } };
const meal = { fx: { tip: 1.2, secs: 60 } };
const beer = { fx: { buzz: 40, tip: 1.1 } };

test('every kind of counter has its own word, and none of them says Gamble', () => {
  assert.equal(say({ kind: 'abc' }), 'Shop');
  assert.equal(say({ kind: 'boutique' }), 'Shop');
  assert.equal(say({ kind: 'bar' }), 'Drink');
  assert.equal(say({ kind: 'bowling' }), 'Bowl');
  assert.equal(say({ kind: 'talk' }), 'Talk');
  assert.equal(say({ kind: 'vip-host' }), 'VIP');
  assert.equal(say({ kind: 'store', gaming: true }, [keep]), 'Play');
});

test('a store takes orders when most of what it sells is food or drink', () => {
  assert.equal(say({ kind: 'store' }, [wear, keep, keep]), 'Shop');
  assert.equal(say({ kind: 'store' }, [wear, keep, meal]), 'Shop');
  assert.equal(say({ kind: 'store' }, [meal, meal, beer]), 'Order');
  assert.equal(say({ kind: 'store' }, [beer, beer, keep]), 'Drink');
  assert.equal(say({ kind: 'store' }), 'Shop');
});
