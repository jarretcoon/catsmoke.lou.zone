// What In-N-Out sells on the real-size map (src/world/innoutMenu.ts): one list for the board and the counter.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOARD, COMBOS, DRINKS, INNOUT_MENU, withTax } from '../../src/world/innoutMenu.ts';

test('everything on the board can be ordered, at the board price plus tax', () => {
  for (const it of [...COMBOS, ...BOARD]) assert.ok(INNOUT_MENU.includes(it), it.name);
  for (const it of INNOUT_MENU) assert.equal(it.price, withTax(it.cents), it.name);
  assert.equal(new Set(INNOUT_MENU.map((it) => it.name)).size, INNOUT_MENU.length);
});

test('a combo is its burger, the fries and a medium drink', () => {
  const cents = (name) => BOARD.find((it) => it.name === name).cents;
  ['Double-Double', 'Cheeseburger', 'Hamburger'].forEach((burger, i) => assert.equal(COMBOS[i].cents, cents(burger) + cents('French Fries') + DRINKS[1][1]));
});

test('a cat without money can have the water, and only that', () => {
  const free = INNOUT_MENU.filter((it) => !it.price);
  assert.equal(free.length, 1);
  assert.equal(free[0].meal.cup, 'water');
});

test('everything has something on the tray and words without long dashes', () => {
  for (const it of INNOUT_MENU) {
    assert.ok(it.meal && Object.keys(it.meal).length, it.name);
    assert.ok(!/[\u2013\u2014]/.test(it.name + it.blurb), it.name);
  }
});
