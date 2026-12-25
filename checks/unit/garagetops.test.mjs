// The open top decks of the car parks (src/districts/garageTops.ts): every one gets its stalls and some cars, and everything stands on the deck.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { garageTops } from '../../src/districts/garageTops.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { KIND_LEN_M, KIND_WID_M, carCorners } from '../../src/districts/s2LotCarSelect.ts';
import { inRing, polyArea } from '../../src/world/buildingGen.ts';
import { TALL_M, isOpenDeck, plan } from '../../src/world/realBuildings.ts';

const all = new Map();
for (const d of ['downtown', 'strip', 'strat']) for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) all.set(a.id, a);
const decks = plan([...all.values()], () => true, HERO_IDS).groups.filter((g) => isOpenDeck(g) && g.top < TALL_M);

test('GT1 the cars stand on the deck, inside its walls, and the big decks are not empty', () => {
  assert.ok(decks.length > 50, `${decks.length} decks`);
  const empty = [];
  for (const g of decks) {
    const parts = new Map();
    const cars = garageTops(parts, [g], [0, 0]);
    const size = g.area.polys.reduce((s, p) => s + polyArea(p), 0);
    if (size > 3000 && cars.length < 8) empty.push(`${g.area.id} ${size.toFixed(0)} m2: ${cars.length} cars`);
    for (const c of cars) {
      assert.ok(c.y > g.height && c.y < g.height + 0.5, 'on the deck');
      for (const [x, z] of carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind])) assert.ok(g.area.polys.some((p) => inRing([x, z], p.o) && !p.h.some((h) => inRing([x, z], h))), `a car over the edge of ${g.area.id}`);
    }
    for (const [key, p] of parts) for (let i = 1; i < p.pos.length; i += 3) assert.ok(p.pos[i] >= g.height - 0.01, `${key} under the deck of ${g.area.id}`);
    if (cars.length) assert.ok(parts.has('top/asphalt') && !parts.has('ground/2/asphalt'));
  }
  assert.deepEqual(empty, []);
});
