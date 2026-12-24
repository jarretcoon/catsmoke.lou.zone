// The bare lots along the Boulevard (src/districts/bareLots.district.ts): the committed lots are what the map gives, nothing on them stands on a road or in a
// building, every fence leaves two ways in, and a lot is planned the same way twice.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { planLot, STORE_HALF } from '../../src/districts/bareLotsPlan.ts';
import { DEUCE_STOPS_REAL } from '../../src/realMap/deuceStops.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';
import { inRing } from '../../src/world/buildingGen.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, solidsOnPavement } from './lib/paved.mjs';

const LOTS = JSON.parse(readFileSync('data/street/lots.json', 'utf8'));
/** Open country: no road anywhere. */
const EMPTY = { blocks: () => false, paved: () => false };
/** A road 24 m wide straight through every lot's middle, north to south. */
const through = (x) => ({ blocks: (a, _, r = 0.3) => Math.abs(a - x) < 10 + r, paved: (a, _, r = 0) => Math.abs(a - x) < 12 + r });
const plan = (lot, road = EMPTY) => {
  const steps = planLot(lot, road);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
};
const middle = (lot) => (Math.min(...lot.out.map((p) => p[0])) + Math.max(...lot.out.map((p) => p[0]))) / 2;

test('L1 the lots: the big ones by name of their place, building sites and vacant land, each with an outline', () => {
  assert.ok(LOTS.length >= 15, `${LOTS.length} lots`);
  assert.equal(new Set(LOTS.map((l) => l.id)).size, LOTS.length);
  assert.ok(!LOTS.some((l) => l.id === 'way/698245953'), "the ballpark has a district of its own");
  for (const l of LOTS) assert.ok(l.out.length >= 4 && ['works', 'vacant'].includes(l.kind) && l.acres >= 0.4, l.id);
});

test('L2 a lot is planned the same way twice, and everything on it is inside its outline and out of its buildings', () => {
  for (const lot of LOTS) {
    const p = plan(lot);
    assert.deepEqual(p, plan(lot), lot.id);
    const at = [...p.piles.map(([x, z]) => [x, z]), ...p.stores.map((s) => [s.x, s.z]), ...(p.board ? [[p.board.x, p.board.z]] : [])];
    for (const q of at) {
      assert.ok(inRing(q, lot.out), `${lot.id} something at ${q} is off the lot`);
      assert.ok(!lot.no.some((n) => inRing(q, n)), `${lot.id} something at ${q} is in a building`);
    }
    for (const [x, z, r, h] of p.piles) assert.ok([x, z, r, h].every(Number.isFinite) && h < 4, lot.id);
    for (const s of p.stores) assert.ok(STORE_HALF[s.kind], s.kind);
  }
});

test('L3 the fence of a lot has two ways in, wide enough for a car', () => {
  let fenced = 0;
  for (const lot of LOTS) {
    const p = plan(lot);
    if (!p.fence.length) continue;
    fenced++;
    assert.equal(p.gates.length, 2, lot.id);
    for (const g of p.gates) for (const q of p.fence.flat()) assert.ok(Math.hypot(q[0] - g[0], q[1] - g[1]) >= 4.4, `${lot.id} a post stands in the way in at ${g}`);
    assert.ok(Math.hypot(p.gates[0][0] - p.gates[1][0], p.gates[0][1] - p.gates[1][1]) > 12, `${lot.id} both ways in are one`);
  }
  assert.ok(fenced >= LOTS.length - 2, `${fenced} of ${LOTS.length} are fenced`);
});

test('L4 a road through a lot stays open: no post, pile, store or bush on it', () => {
  for (const lot of LOTS) {
    const x = middle(lot);
    const p = plan(lot, through(x));
    for (const q of p.fence.flat()) assert.ok(Math.abs(q[0] - x) >= 16, `${lot.id} a post at ${q}`);
    for (const f of p.fence) for (let i = 1; i < f.length; i++) assert.ok(Math.sign(f[i][0] - x) === Math.sign(f[i - 1][0] - x), `${lot.id} the wire crosses the road at ${f[i]}`);
    for (const [px, , r] of [...p.piles, ...p.plants]) assert.ok(Math.abs(px - x) >= 12 + r * 0.8, `${lot.id} something on the road at ${px}`);
  }
});

test('L6 where the game sets him down stays open, and so do the bus stops', () => {
  for (const lot of LOTS) {
    const p = plan(lot);
    const solid = [...p.fence.flat(), ...p.piles, ...p.stores.map((s) => [s.x, s.z])];
    for (const s of REAL_PLACES) for (const q of solid) for (const at of [s.lou, s.car, [s.car[0], s.car[1] - 10], [s.car[0], s.car[1] - 18]]) assert.ok(Math.hypot(q[0] - at[0], q[1] - at[1]) > 6.5, `${lot.id} something at ${q} by the start ${s.id}`);
    for (const s of DEUCE_STOPS_REAL) for (const q of solid) assert.ok(Math.hypot(q[0] - s.x, q[1] - s.z) > 5.5, `${lot.id} something at ${q} by the stop ${s.name}`);
  }
});

test('L5 built with the real roads, nothing solid stands on their pavement', { timeout: 300_000 }, async (t) => {
  const districts = await solidsOf(['bareLots']);
  const solids = [...districts.values()].flat().length;
  t.diagnostic(`${solids} solids on ${districts.size} lots`);
  assert.ok(solids > 800, `${solids} solids`);
  assert.deepEqual(solidsOnPavement(districts, pavement()).slice(0, 5), []);
});
