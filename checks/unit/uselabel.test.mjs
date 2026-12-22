// The word on the F button (src/useLabel.ts) follows the kind of spot, whatever its prompt says.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useOf, useOfPrompt } from '../../src/useLabel.ts';

const of = (shop, game = null) => useOf(shop, game)?.label ?? null;

test('U1 a shop is never called Gamble', () => {
  assert.equal(of({ kind: 'store', label: "M&M'S World", hint: 'cups from the Wall of Chocolate, tees, plush, mugs' }), 'Shop');
  assert.equal(of({ kind: 'abc', label: 'ABC Stores #104 (Showcase)' }), 'Shop');
  assert.equal(of({ kind: 'boutique', label: 'Swag' }), 'Shop');
  for (const kind of ['abc', 'boutique', 'store', 'bar', 'bowling', 'vip-host']) assert.notEqual(of({ kind, label: 'Slots and tables', hint: 'grab a table' }), 'Gamble');
});

test('U2 food, drinks, bowling and the VIP host have their own words', () => {
  assert.equal(of({ kind: 'store', label: 'Peppermill', hint: 'pancakes, omelettes, a big slice' }), 'Eat');
  assert.equal(of({ kind: 'bar', label: 'The bar' }), 'Drink');
  assert.equal(of({ kind: 'bowling', label: 'Lanes' }), 'Bowl');
  assert.equal(of({ kind: 'vip-host', label: 'Host' }), 'VIP');
});

test('U3 a game, and a private poker table that is a shop spot, are Gamble', () => {
  assert.equal(of(null, { label: 'Neon Slots' }), 'Gamble');
  assert.equal(of({ kind: 'store', label: 'Aria Poker Table 1', hint: 'a private game', gaming: true }), 'Gamble');
  assert.equal(of(null, null), null);
});

test('U4 a prompt without a spot keeps its word', () => {
  assert.equal(useOfPrompt('Press [F] — start mission: Smoke Break').label, 'Mission');
  assert.equal(useOfPrompt('Press [F] to order at In-N-Out (the line is real)').label, 'Eat');
  assert.equal(useOfPrompt('Press [F] to CLAIM this table!').label, 'Eat');
});
