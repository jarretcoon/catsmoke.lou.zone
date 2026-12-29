// The hotels, inns and old houses of heroInns.district.ts (src/districts/innPlan.ts, townHousesPlan.ts): each stands where the map has it, its door sells, and what
// is written on it hangs on its walls. (That none stands in a lane and that the way to every door is open: lanesolids.test.mjs.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS, ownsGround } from '../../src/districts/heroIds.ts';
import { ALL_INNS, innId } from '../../src/districts/innIds.ts';
import { shown } from '../../src/districts/innPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const got = solidsOf(['heroInns'], '?map=real', ['shopCatalogs.ts']);
/** What a round body of his size (catPhysics.ts) on the ground runs into. */
const hits = (solids, x, z, r = 0.27) => solids.filter((s) => Math.hypot(x - Math.max(s.minX, Math.min(s.maxX, x)), z - Math.max(s.minZ, Math.min(s.maxZ, z))) < r && s.topY > 0.56 && s.minY < 0.9);
const length = (ring, i) => { const [a, c] = [ring[i], ring[(i + 1) % ring.length]]; return Math.hypot(c[0] - a[0], c[1] - a[1]); };
const inside = (r, x, z) => r.reduce((s, [ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; return (az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !s : s; }, false);

test('IN1 every outline has its outside on the right and a wall for each side; the map no longer draws them', () => {
  const rows = fs.readFileSync('src/world/realShops.ts', 'utf8');
  assert.equal(new Set(ALL_INNS.map((m) => m.key)).size, ALL_INNS.length);
  for (const m of ALL_INNS) {
    for (const [n, q] of m.blocks.entries()) {
      const area = q.ring.reduce((s, [x, z], i) => { const [a, c] = q.ring[(i + 1) % q.ring.length]; return s + x * c - a * z; }, 0);
      assert.ok(area < 0, `${m.key} house ${n} is inside out`);
      if (typeof q.walls !== 'string') assert.equal(q.walls.length, q.ring.length, `${m.key} house ${n}: walls`);
      if (q.low) assert.equal(q.low.length, q.ring.length, `${m.key} house ${n}: ground floor`);
      assert.ok(Math.abs((q.top - q.foot) / q.floor - Math.round((q.top - q.foot) / q.floor)) < 0.02, `${m.key} house ${n}: ${((q.top - q.foot) / q.floor).toFixed(2)} floors`);
      for (let i = 0; i < q.ring.length; i++) assert.match(shown(q, i), /^([PGWB][\d.]+(\/[0-9a-f]{6})?)( [PGWB][\d.]+(\/[0-9a-f]{6})?)*$/, `${m.key} house ${n} side ${i}`);
    }
    for (const id of m.ids) assert.ok(HERO_IDS.has(id) && !ownsGround(id) && !rows.includes(`'${id}'`), id);
  }
});

test('IN2 its letters, bays and gables are on the walls they are written down for', () => {
  for (const m of ALL_INNS) {
    const on = (what, [n, i, u], half) => {
      const l = length(m.blocks[n].ring, i);
      assert.ok(u - half > -1 && u + half < l + 1, `${m.key}: ${what} reaches from ${(u - half).toFixed(1)} to ${(u + half).toFixed(1)} on a side of ${l.toFixed(1)} m`);
    };
    for (const q of m.letters ?? []) on(q.text, q.on, q.w / 2);
    for (const q of m.crests ?? []) on('a gable', q.on, q.w / 2);
    for (const q of m.bays ?? []) on('a bay', [q.on[0], q.on[1], (q.on[2] + q.on[3]) / 2], (q.on[3] - q.on[2]) / 2);
  }
});

test('IN3 every door sells, before its wall and not inside it; no sign or tree stands in a house', { timeout: 120_000 }, async () => {
  const built = await got;
  for (const m of ALL_INNS) {
    const id = innId(m);
    const [solids, b] = [built.get(id), built.builders.get(id)];
    assert.ok(solids?.length > 5, `${id} is not built`);
    const [spot] = b.shopSpots;
    assert.ok(built.game.CATALOGS[spot.catalog]?.items.length >= 4, `${id} has no menu: ${spot.catalog}`);
    assert.deepEqual(hits(solids, spot.position.x, spot.position.z), [], `${id}: something stands at its door`);
    assert.ok(hits(solids, m.door[0], m.door[1], 1).length > 0, `${id}: its door is on no wall`);
    for (const [x, z] of [...(m.palms ?? []), ...(m.dates ?? []), ...(m.leafy ?? []), ...(m.folk ?? [])]) assert.ok(!m.blocks.some((q) => inside(q.ring, x, z)), `${id}: ${x.toFixed(1)}, ${z.toFixed(1)} is in the house`);
  }
});
