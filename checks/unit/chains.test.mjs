// The chain restaurants, drugstores and corner stores of the side streets: scripts/chain-places.mjs finds them, src/districts/chains.district.ts builds them in
// the looks of src/districts/chainLooks.ts, and every door sells what src/world/chainCatalogs.ts says. (That none stands in a lane and that the way to every
// door is open: lanesolids.test.mjs.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CHAINS, CHAIN_IDS, chainPlaces, idsText, setBack } from '../../scripts/chain-places.mjs';
import { inRing } from '../../scripts/gas-stations.mjs';
import { HERO_IDS, ownsGround } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const text = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const list = JSON.parse(text(CHAINS));
const got = solidsOf(['chains'], '?map=real', ['districts/chainLooks.ts', 'shopCatalogs.ts']);

test('CH1 the files are what the map gives: run node scripts/chain-places.mjs', { timeout: 120_000 }, () => {
  assert.deepEqual(chainPlaces(), list);
  assert.equal(text(CHAIN_IDS), idsText(list));
  assert.ok(list.length > 75 && new Set(list.map((p) => p.chain)).size > 25, `${list.length} places`);
});

test('CH2 nobody else draws them or sells at their door, and they stand on the paving any shop stands on', () => {
  const rows = text('src/world/realShops.ts');
  for (const p of list) {
    assert.ok(HERO_IDS.has(p.id) && !ownsGround(p.id), p.id);
    assert.ok(!rows.includes(`'${p.id}'`), `${p.id} (${p.chain}) has a generic front too (realShops.ts)`);
  }
});

test('CH3 a wall gives way to a lane that runs tight beside it, and only there', () => {
  const box = [[0, 0], [0, 10], [20, 10], [20, 0]];
  const beside = Array.from({ length: 80 }, (_, i) => [i * 0.4 - 6, 11, 2.5]);
  const o = setBack(box, beside);
  assert.ok(Math.abs(Math.max(...o.map((q) => q[1])) - 8.5) < 0.1, JSON.stringify(o));
  assert.equal(Math.min(...o.map((q) => q[1])), 0);
  assert.equal(setBack(box, [[10, 5, 2.5]]), null, 'a lane through it');
  assert.equal(setBack(box, [[10, 20, 2.5]]), box);
});

test('CH4 every place has its walls, a door that sells, and a sign one can read from the street', { timeout: 120_000 }, async () => {
  const built = await got;
  const { LOOKS, CATALOGS } = built.game;
  for (const p of list) {
    const id = `chain-${p.id.replace('/', '-')}`;
    const L = LOOKS[p.chain];
    assert.ok(L, `${p.chain} has no look`);
    const [solids, b] = [built.get(id), built.builders.get(id)];
    assert.ok(solids?.length > 2, `${id} is not built`);
    const main = b.shopSpots.find((s) => s.label === L.name);
    assert.ok(main && main.catalog === L.catalog && main.hint.length > 5, `${id} sells nothing`);
    for (const s of b.shopSpots) assert.ok(CATALOGS[s.catalog]?.items.length > 1, `${id}: ${s.label} has no menu`);
    // its door is before the wall that looks at the street, not inside it
    const { x, z } = main.position;
    assert.ok(!inRing(x, z, p.ring), `${id}: F works inside the wall`);
    const [a, c] = [p.ring[p.front], p.ring[(p.front + 1) % p.ring.length]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const off = ((x - a[0]) * -(c[1] - a[1]) + (z - a[1]) * (c[0] - a[0])) / l;
    assert.ok(off > 0.5 && off < 2.6, `${id}: its door is ${off.toFixed(1)} m before its front`);
    if (p.sign) assert.ok(solids.some((s) => s.topY > 4 && Math.hypot((s.minX + s.maxX) / 2 - p.sign[0], (s.minZ + s.maxZ) / 2 - p.sign[1]) < 2), `${id}: no post under its sign`);
  }
  assert.ok(list.filter((p) => p.sign).length > list.length * 0.9);
});

test('CH5 no look is left over', async () => {
  const { LOOKS } = (await got).game;
  const used = new Set(list.map((p) => p.chain));
  assert.deepEqual(Object.keys(LOOKS).filter((c) => !used.has(c)), []);
});
