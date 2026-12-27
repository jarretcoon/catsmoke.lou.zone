// The stores of Town Square open: every name on a wall has a door he can stand before, and what it sells works.
import assert from 'node:assert/strict';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const out = await solidsOf(['s2TownSquare'], '?map=real', ['districts/s2Stores.ts', 'districts/s2Tenants.ts', 'districts/s2TenantSigns.ts', 'districts/s2Places.ts', 'world/mallCatalogs.ts', 'world/sideShopCatalogs.ts', 'shopCatalogs.ts']);
const { game } = out;
const tiles = [...out.builders].filter(([id]) => id.startsWith('s2'));
const spots = tiles.flatMap(([, b]) => b.shopSpots);
const solids = [...out.values()].flat().filter((c) => c.topY > 0.6 && c.minY < 1);
const free = (x, z, r = 0.3) => !solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);

test('TS1 everybody with a sign at Town Square has a door, and one door only', () => {
  const names = spots.map((s) => s.label);
  const signed = [...game.PLACES.map((p) => game.placeSort(p.id).name), ...game.TENANTS.filter(game.signable).map((t) => t.name)];
  assert.ok(signed.length > 45, `${signed.length} names`);
  assert.deepEqual(signed.filter((n) => names.filter((q) => q === n).length !== 1), []);
  assert.ok(spots.length > 200, `${spots.length} doors: the stores between them open too`);
});

test('TS2 he can stand before every door, and no two doors are one', () => {
  const shut = spots.filter(({ position: p, radius }) => ![0, 1, 2, 3, 4, 5, 6, 7, 8].some((k) => free(p.x + (k ? Math.cos(k * Math.PI / 4) * radius * 0.5 : 0), p.z + (k ? Math.sin(k * Math.PI / 4) * radius * 0.5 : 0))));
  assert.deepEqual(shut.map((s) => `${s.label} ${s.position.x.toFixed(1)},${s.position.z.toFixed(1)}`), []);
  const close = spots.flatMap((a, i) => spots.slice(i + 1).filter((b) => a.position.distanceTo(b.position) < 1.5).map((b) => `${a.label} and ${b.label} at ${a.position.x.toFixed(1)},${a.position.z.toFixed(1)}`));
  assert.deepEqual(close, []);
});

test('TS3 every door has a menu of its own name, and everything on the menus does what it says', () => {
  for (const s of spots) {
    if (s.kind === 'bar') continue;
    const menu = game.CATALOGS[s.catalog];
    assert.ok(menu && menu.title === s.label && menu.items.length >= 3, `${s.label}: ${s.catalog}`);
    assert.ok(s.hint.length > 5 && s.hint.length < 60, s.hint);
  }
  const KNOWN = new Set(['tip', 'speed', 'secs', 'icon', 'buzz', 'smokes', 'collect', 'wear']);
  const sold = new Map();
  for (const [what, menu] of [...Object.entries(game.MALL_MENUS), ...Object.entries(game.SIDE_MENUS)]) for (const item of menu.items) {
    assert.ok(item.fx && Object.keys(item.fx).every((k) => KNOWN.has(k)), `${what}: ${item.name}`);
    assert.ok(!/tips|sprint/i.test(item.desc) || (item.fx.secs && (item.fx.tip > 1 || item.fx.speed > 1)), `${what}: ${item.name} says “${item.desc}”`);
    assert.ok((sold.get(item.id) ?? item.name) === item.name, `${item.id} is two things: ${sold.get(item.id)} and ${item.name}`);
    assert.ok(!/\u2014/.test(item.name + item.desc + menu.sub + menu.greeting + menu.bye), item.name);
    sold.set(item.id, item.name);
  }
});
