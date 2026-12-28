// Every shop's menu: what it sells must do what it says. The shop reads an item's `fx` (src/shopFx.ts); a food written in some other shape is sold, eaten and does nothing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const files = fs.readdirSync('src', { recursive: true }).map((f) => String(f).replaceAll('\\', '/'))
  .filter((f) => /(Menus?|Catalogs?\w*)\.ts$/.test(path.basename(f)) && fs.readFileSync(`src/${f}`, 'utf8').includes('CATALOGS'));
const { game } = await solidsOf([], '?map=real', [...files, 'shopFx.ts']);

test('MN1 everything on a menu does something, and nothing on it is unknown to the shop', () => {
  assert.ok(files.length > 70, `${files.length} files`);
  const KNOWN = new Set(['tip', 'speed', 'secs', 'icon', 'buzz', 'smokes', 'collect', 'wear', 'degen', 'heat', 'juice', 'gamble', 'pawn']);
  const wrong = [];
  let items = 0;
  for (const [id, menu] of Object.entries(game.CATALOGS)) for (const item of menu.items) {
    items++;
    if (!item.fx) continue;
    const odd = Object.keys(item.fx).filter((k) => !KNOWN.has(k));
    if (odd.length) wrong.push(`${id}: ${item.name} has ${odd}`);
    else if (/(tips|speed|sprint) *[×x+]/i.test(item.desc) && !(item.fx.secs && (item.fx.tip || item.fx.speed)) && !item.fx.buzz) wrong.push(`${id}: ${item.name} says “${item.desc}” and does not`);
  }
  assert.ok(items > 900, `${items} items`);
  assert.deepEqual(wrong, []);
});

test('MN2 a sandwich gives him what the menu says', () => {
  const buff = { tip: 1, speed: 1, t: 0, label: '' };
  const nothing = () => 0;
  const item = game.CATALOGS['forum-desk'].items.find((i) => i.id === 'fd-lunch');
  const said = game.applyShopFx(item, { buff, buzz: nothing, addCigs: nothing, degen: nothing, collect: nothing, wear: () => null, loseHeat: nothing, refillJuice: () => false, addCash: nothing, pawn: () => false });
  assert.deepEqual([buff.tip, buff.t], [1.3, 180]);
  assert.match(said.msg, /tips ×1.3/);
});
