// shopIcon (src/shopIcons.ts): every shop card gets a picture. The rules pick a drawing by the item's name, then its shelf, then its blurb;
// a colour the name asks for wins over the id's own pick; nothing is ever blank.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ICON_CLASSES, iconByClass, shopIcon, shopIconClass } from '../../src/shopIcons.ts';

const pick = (name, cat = '', desc = '') => shopIconClass({ id: name, name, cat, desc });

test('every drawing is a non-empty svg', () => {
  assert.ok(ICON_CLASSES.length >= 60);
  for (const c of ICON_CLASSES) {
    const svg = iconByClass(c);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 64 64"/, c);
    assert.ok(svg.length > 200, `${c} is nearly empty`);
    assert.ok(!svg.includes('undefined') && !svg.includes('NaN'), `${c} has a broken number in it`);
  }
});

test('the name decides what a thing is', () => {
  assert.equal(pick('Double-Double'), 'burger');
  assert.equal(pick('Double-Double Keychain'), 'keychain'); // the last word is the thing
  assert.equal(pick('Moose Trucker Cap'), 'hat');
  assert.equal(pick('Rhinestone Cowboy Hat'), 'cowboy');
  assert.equal(pick('Showman Top Hat'), 'fedora');
  assert.equal(pick('Ice Cream Cone'), 'icecream'); // not the ice bucket
  assert.equal(pick('Bucket of Ice'), 'icebucket');
  assert.equal(pick('Cold Bottled Water'), 'water');
  assert.equal(pick('Rib Tips'), 'steak'); // not a tip
  assert.equal(pick('Tip the Valet ($20)'), 'cash');
  assert.equal(pick('Neon Sub-Ohm Mod'), 'vape');
  assert.equal(pick('Blue Razz Pod'), 'vape');
  assert.equal(pick('Pack of Cigarettes'), 'smokes');
  assert.equal(pick('Datejust Watch'), 'watch');
  assert.equal(pick('Hot Fudge Sundae'), 'shake');
});

test('a figurine of a cat is a cat, one of a swan is not', () => {
  for (const name of ['Waving Cat Figurine', 'Crystal Cat Figurine']) assert.equal(shopIconClass({ id: 'x', name }), 'luckycat', name);
  assert.equal(shopIconClass({ id: 'x', name: 'Crystal Swan Figurine' }), 'plush');
});

test('a drinks shelf only ever shows a drink', () => {
  assert.equal(pick('Watermelon Sugar (giant)', 'Drinks'), 'glassStraw'); // not the fruit
  assert.equal(pick('Thee Gummy Bear (giant)', 'Drinks'), 'glassStraw'); // not the candy
  assert.equal(pick('Craft IPA', 'Drinks'), 'beer');
});

test('the shelf and the blurb are the fallback, never a blank', () => {
  assert.equal(pick('Mystery Item', 'Food'), 'plate');
  assert.equal(pick('Mystery Item', 'Apparel'), 'tee');
  assert.equal(pick('Mystery Item', '', 'A cold bottled water.'), 'water');
  assert.equal(pick('Mystery Item'), 'gift');
  for (const name of ['', ' ', '???', '日本語']) assert.match(shopIcon({ id: 'x' + name, name }), /<svg /);
});

test('a colour in the name wins over the id, and the same id is always the same picture', () => {
  const red = shopIcon({ id: 'a', name: 'Red Logo Hoodie' });
  const blue = shopIcon({ id: 'a', name: 'Blue Logo Hoodie' });
  assert.notEqual(red, blue);
  assert.ok(red.includes('#e5484d'));
  assert.ok(blue.includes('#3e8bff'));
  assert.equal(shopIcon({ id: 'same', name: 'Crab Logo T-Shirt' }), shopIcon({ id: 'same', name: 'Crab Logo T-Shirt' }));
  assert.notEqual(shopIcon({ id: 'one', name: 'Crab Logo T-Shirt' }), shopIcon({ id: 'two', name: 'Crab Logo T-Shirt' }));
});
