// Ground made ready for the lamps' light (groundGlow.ts) must also be handed to the night: the valley's, downtown's and the airport's lots were black without it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

/** What of a built district is ready for the lamps, and what of that the night never lights. */
function ground(b) {
  const lit = new Set(b.nightMaterials.map((n) => n.mat));
  const ready = new Map();
  b.root.traverse((o) => {
    for (const m of [o.material ?? []].flat()) if (m.userData.lampLit) ready.set(m, o.name);
  });
  return { ready: ready.size, dark: [...ready].filter(([m]) => !lit.has(m)).map(([, name]) => name) };
}

test('a square of the valley lights its lots and the asphalt round its casino', async () => {
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const file = JSON.parse(fs.readFileSync('data/metro/c-1_3.json', 'utf8')); // (South Point is in it)
  let ready = 0;
  const names = new Set();
  for (const d of game.townRows(file, index, game.lanesOf([game.streetsOf(file)])).slice(0, 12)) {
    const b = new game.DistrictBuilder(new THREE.Scene(), { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: 0 }, true);
    for (const _ of d.build(b)) void _;
    const g = ground(b);
    assert.deepEqual(g.dark, [], `${d.id} is black at night`);
    ready += g.ready;
    b.root.traverse((o) => names.add(o.name));
  }
  assert.ok(ready > 20, `${ready}`);
  assert.ok(names.has('strip/yard'), 'no asphalt round the shops');
});

test('downtown, the airport and the Strip light theirs', async () => {
  const { builders } = await solidsOf(['downtown', 'airport', 'strip', 's1Boulevard']);
  let ready = 0;
  for (const [id, b] of builders) {
    const g = ground(b);
    assert.deepEqual(g.dark, [], `${id} is black at night`);
    ready += g.ready;
  }
  assert.ok(ready > 60, `${ready}`);
});
