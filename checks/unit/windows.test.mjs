// What stands in a boutique's window (world/walkinKit.ts): a jeweler shows jewelry, a shoe shop shoes, and nothing goes through the glass.
import assert from 'node:assert/strict';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['world/walkinKit.ts', 'world/interiorKit.ts', 'world/storefrontCatalogs.ts']);

test('SW1 each shop shows what it sells', () => {
  for (const [label, kind] of [['Rolex', 'watches'], ['Cartier', 'jewels'], ['Tuscany Jewelers', 'jewels'], ['Crocs', 'shoes'], ['Louis Vuitton', 'bags'], ['Drybar', 'bottles'], ['Hollister', null], ['Ann Taylor', null]]) assert.equal(game.waresOf({ label, hint: '' }), kind, label);
  // the name says more than the line under it
  assert.equal(game.waresOf({ label: 'Dior', hint: 'grey walls, bows and tall perfume bottles' }), 'bags');
});

test('SW2 all of it stands between the wall and the glass', () => {
  for (const label of ['Rolex', 'Cartier', 'Crocs', 'Dr. Martens', 'Louis Vuitton', 'Drybar', 'Anthropologie', 'Hollister']) {
    const things = [];
    const kit = {
      at: (_x, _y, _z, _r, fn) => fn(),
      world: (x, y, z) => new THREE.Vector3(x, y, z),
      box: (_m, _c, x, y, z, w, h, d) => things.push([x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2]),
      cyl: (_m, _c, x, y, z, r0, r1, h) => { const r = Math.max(r0, r1); things.push([x - r, x + r, y - h / 2, y + h / 2, z - r, z + r]); },
      add: (g, _m, _c, x = 0, y = 0, z = 0) => { g.computeBoundingBox(); const { min, max } = g.boundingBox; things.push([x + min.x, x + max.x, y + min.y, y + max.y, z + min.z, z + max.z]); },
    };
    const b = { shopSpots: [], res: { geometry: (g) => g, material: (m) => m }, add() {} };
    game.storefront(kit, { quad() {} }, [0, 0, 1, 1], 0, 0, 0, 6.6, 5, 0x222222, 0xfff0d8, undefined, { b, catalog: 'x', label, hint: '' });
    const glass = things.find(([x0, x1, , , z0, z1]) => z1 - z0 < 0.03 && Math.abs((z0 + z1) / 2 - 0.3) < 1e-6 && x1 - x0 > 1.5);
    assert.ok(glass, `${label}: the glass`);
    const shown = things.filter(([x0, x1, y0, y1, z0, z1]) => x0 > glass[0] - 0.01 && x1 < glass[1] + 0.01 && y0 > 0.3 && y1 < 2.9 && z0 > 0.1 && (z0 + z1) / 2 < 0.29);
    assert.ok(shown.length > 12, `${label}: ${shown.length} things`);
    for (const t of shown) assert.ok(t[5] < 0.3, `${label}: something reaches ${t[5].toFixed(3)}`);
  }
});
