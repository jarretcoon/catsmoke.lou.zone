// The fifteen old neon signs on the Boulevard's median (src/districts/neonTrailPlan.ts): each stands between the curbs, clear of what grows there, can be read, and
// reading them all finishes the trail.
import assert from 'node:assert/strict';
import test from 'node:test';
import { NEON_SIGNS, readSign } from '../../src/neonTrail.ts';
import { OVER_LANES, PARTS, READ, TRAIL, hidesSign } from '../../src/districts/neonTrailPlan.ts';
import { roadGrid } from '../../src/districts/stripClip.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { roadsIn } from './lib/paved.mjs';

const got = solidsOf(['heroNeonTrail', 'planting', 'downtownRoads'], '?map=real', []);

test('N1 fifteen signs, each in one stretch, with a name and a short story', () => {
  assert.equal(TRAIL.length, NEON_SIGNS);
  assert.equal(new Set(TRAIL.map((s) => s.id)).size, NEON_SIGNS);
  assert.deepEqual(PARTS.flatMap((p) => p.signs).sort(), TRAIL.map((s) => s.id).sort());
  for (const s of TRAIL) assert.ok(s.says.length > 20 && s.says.length < 170, `${s.id}: ${s.says.length} letters`);
});

test('N2 every foot is on the median, inside its curbs', { timeout: 120_000 }, () => {
  for (const s of TRAIL) {
    const up = roadsIn(s.x - 12, s.x + 12, s.z - 12, s.z + 12).map((d) => roadGrid(d, (m) => m === 'median' || m === 'curb'));
    const on = (u) => up.some((g) => g(s.x + Math.cos(s.yaw) * u, s.z - Math.sin(s.yaw) * u));
    const half = s.wide / 2;
    for (const u of [-half + 0.1, 0, half - 0.1]) assert.ok(on(u), `${s.id}: ${u.toFixed(2)} m from its middle is no median`);
    for (const u of [-half - 0.45, half + 0.45]) assert.ok(!on(u), `${s.id}: the median is wider than the plan says (${u.toFixed(2)} m)`);
  }
});

test('N3 each can be read from the curb, none is in reach of another, and its feet stay on the median', { timeout: 300_000 }, async () => {
  const all = await got;
  const read = new Map();
  for (const p of PARTS) {
    const b = all.builders.get(p.id);
    for (const spot of b.shopSpots) read.set(spot.sign, spot);
    for (const q of all.get(p.id)) {
      const s = TRAIL.find((t) => Math.hypot(t.x - (q.minX + q.maxX) / 2, t.z - (q.minZ + q.maxZ) / 2) < 4);
      assert.ok(s, `${p.id}: a solid at ${q.minX.toFixed(1)}, ${q.minZ.toFixed(1)} belongs to no sign`);
      // (the boxes lie along the axes, so they are measured by their middles)
      const u = ((q.minX + q.maxX) / 2 - s.x) * Math.cos(s.yaw) - ((q.minZ + q.maxZ) / 2 - s.z) * Math.sin(s.yaw);
      assert.ok(Math.abs(u) < s.wide / 2, `${s.id}: a foot ${u.toFixed(2)} m out on a median ${s.wide} m wide`);
    }
  }
  for (const s of TRAIL) {
    const spot = read.get(s.id);
    assert.ok(spot && spot.kind === 'talk' && spot.say().includes(s.says), `${s.id} has nothing to read`);
    assert.ok(Math.hypot(spot.position.x - s.x, spot.position.z - s.z) < 0.1, `${s.id} is read somewhere else`);
    assert.ok(READ > s.wide / 2 + 1, `${s.id} cannot be read from the road beside it`);
    for (const o of TRAIL) assert.ok(o === s || Math.hypot(o.x - s.x, o.z - s.z) > READ * 2, `${s.id} and ${o.id}`);
  }
  assert.ok(OVER_LANES > 5.5);
});

test('N4 no palm or lamp stands in a sign, and no palm of the median before one', { timeout: 300_000 }, async () => {
  const all = await got;
  let trees = 0;
  for (const [id, list] of all) {
    if (id.startsWith('hero-neon-')) continue;
    for (const q of list) {
      const s = TRAIL.find((t) => Math.hypot(t.x - (q.minX + q.maxX) / 2, t.z - (q.minZ + q.maxZ) / 2) < 60);
      if (!s) continue;
      trees++;
      const d = Math.hypot(Math.max(q.minX - s.x, 0, s.x - q.maxX), Math.max(q.minZ - s.z, 0, s.z - q.maxZ));
      assert.ok(d > 3.2, `${s.id}: ${id} has something ${d.toFixed(1)} m from it`);
      // (a palm's trunk is a box 0.6 m wide)
      const [x, z] = [(q.minX + q.maxX) / 2, (q.minZ + q.maxZ) / 2];
      if (Math.abs(q.maxX - q.minX - 0.6) < 0.02 && q.topY > 7) assert.ok(!hidesSign(x, z), `${s.id}: ${id} has a palm before it at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(trees > 20, `${trees} things near the signs were looked at`);
});

test('N5 a sign counts once, and the last one says so', () => {
  const stats = { signsFound: [] };
  for (const [i, s] of TRAIL.entries()) {
    const first = readSign(stats, s.id);
    assert.equal(first.fresh, true);
    assert.ok(first.line.includes(i === NEON_SIGNS - 1 ? 'all 15' : `${i + 1} of 15`), first.line);
    assert.deepEqual(readSign(stats, s.id), { fresh: false, line: '' });
  }
  assert.equal(stats.signsFound.length, NEON_SIGNS);
});
