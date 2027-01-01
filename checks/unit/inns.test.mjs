// The hotels, inns and old houses of heroInns.district.ts (src/districts/innPlan.ts, townHousesPlan.ts): each stands where the map has it, its door sells, and what
// is written on it hangs on its walls. (That none stands in a lane and that the way to every door is open: lanesolids.test.mjs.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS, ownsGround } from '../../src/districts/heroIds.ts';
import { forecourtArea } from '../../src/districts/forecourts.ts';
import { ALL_INNS, innId } from '../../src/districts/innIds.ts';
import { machines, postsOf, shown } from '../../src/districts/innPlan.ts';
import { ALL_MOTELS } from '../../src/districts/motelRowIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const got = solidsOf(['heroInns'], '?map=real', ['shopCatalogs.ts']);
/** What a round body of his size (catPhysics.ts) runs into on the ground, or on a landing `up` over it. */
const hits = (solids, x, z, r = 0.27, up = 0) => solids.filter((s) => Math.hypot(x - Math.max(s.minX, Math.min(s.maxX, x)), z - Math.max(s.minZ, Math.min(s.maxZ, z))) < r && s.topY > up + 0.56 && s.minY < up + 0.9);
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

test('IN4 every roof over a drive stands on its posts: none was cut out of a traffic lane', { timeout: 120_000 }, async () => {
  const built = await got;
  for (const m of ALL_INNS) if (m.porch) {
    const [x0, z0, yaw] = m.door;
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    for (const [n, v] of postsOf(m.porch)) {
      const u = n + (m.porch.u ?? 0);
      const [x, z] = [x0 + u * cos + v * sin, z0 - u * sin + v * cos];
      const post = built.get(innId(m)).filter((s) => x > s.minX - 0.1 && x < s.maxX + 0.1 && z > s.minZ - 0.1 && z < s.maxZ + 0.1 && s.minY < 0.5 && s.topY > 4);
      assert.ok(post.length > 0, `${m.key}: no post at ${x.toFixed(1)}, ${z.toFixed(1)} (${u.toFixed(1)} along, ${v.toFixed(1)} out)`);
    }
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
    assert.deepEqual(hits(solids, spot.position.x, spot.position.z, 0.27, m.up), [], `${id}: something stands at its door`);
    assert.ok(hits(solids, m.door[0], m.door[1], 1, m.up).length > 0, `${id}: its door is on no wall`);
    for (const [x, z] of [...(m.palms ?? []), ...(m.dates ?? []), ...(m.leafy ?? []), ...(m.folk ?? [])]) assert.ok(!m.blocks.some((q) => !(q.from >= 4) && inside(q.ring, x, z)), `${id}: ${x.toFixed(1)}, ${z.toFixed(1)} is in the house`);
  }
});

/** How far the wall comes out behind a stretch of a side: its piers stand 0.3 m proud of the glass. */
function wallOut(m, [n, i], u0, u1, y0, y1) {
  const b = m.blocks[n];
  if (y1 <= b.foot || y0 >= b.top) return 0;
  const [a, c] = [b.ring[i], b.ring[(i + 1) % b.ring.length]];
  const parts = shown(b, i).split(' ').map((s) => [s[0], Number(s.slice(1).split('/')[0])]);
  const k = Math.hypot(c[0] - a[0], c[1] - a[1]) / parts.reduce((sum, p) => sum + p[1], 0);
  let [d, out] = [0, 0];
  for (const [kind, w] of parts) {
    if (kind === 'P' && u0 < d + w * k - 0.02 && u1 > d + 0.02) out = 0.3;
    d += w * k;
  }
  return out;
}

test('IN5 no sign and no bay is sunk in the wall it hangs on', () => {
  const over = (a0, a1, b0, b1) => a0 < b1 - 0.02 && a1 > b0 + 0.02;
  for (const m of ALL_INNS) {
    for (const q of m.bays ?? []) assert.ok(q.out > wallOut(m, q.on, q.on[2], q.on[3], ...q.y), `${m.key}: the bay at ${q.on.join()} is ${q.out} m out, behind its wall`);
    for (const q of m.letters ?? []) {
      const [n, i, u, y] = q.on;
      const [u0, u1, y0, y1] = [u - q.w / 2, u + q.w / 2, y - q.h / 2, y + q.h / 2];
      const outs = [wallOut(m, q.on, u0, u1, y0, y1), ...(m.bays ?? []).filter((b) => b.on[0] === n && b.on[1] === i && over(u0, u1, b.on[2], b.on[3]) && over(y0, y1, ...b.y)).map((b) => b.out)];
      assert.ok((q.out ?? 0) >= Math.max(...outs), `${m.key}: "${q.text}" is ${q.out} m out, its wall ${Math.max(...outs)}`);
    }
  }
});

test('IN6 the machines on a flat roof have roof under all four corners, never a courtyard', () => {
  const inside = (r, x, z) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
  let n = 0;
  for (const m of ALL_INNS) for (const q of m.blocks) if (!q.hip && !q.clean) for (const [x, z] of machines(q)) {
    n++;
    for (const s of [-2.2, 2.2]) for (const t of [-2.2, 2.2]) assert.ok(inside(q.ring, x + s, z + t) || inside(q.ring, x + s * 0.7, z + t * 0.7), `${m.key}: a machine at ${x.toFixed(1)}, ${z.toFixed(1)} hangs over the edge`);
  }
  assert.ok(n >= ALL_INNS.length, `only ${n} machines in all`);
});

test('IN7 no car park of ours (scripts/forecourts.mjs) lies over the garden of a hotel or a motel', () => {
  const lots = ['forecourts', 'forecourts-downtown', 'forecourts-south', 'forecourts-airport'].flatMap((d) => JSON.parse(fs.readFileSync(`data/street/${d}.json`, 'utf8'))).map((l) => forecourtArea(l).polys[0].o);
  assert.ok(lots.length > 1000, `${lots.length} car parks`);
  let gardens = 0;
  for (const m of [...ALL_INNS, ...ALL_MOTELS]) for (const lawn of m.lawns ?? []) {
    gardens++;
    const [xs, zs] = [lawn.map((p) => p[0]), lawn.map((p) => p[1])];
    const near = lots.filter((o) => Math.hypot(o[0][0] - xs[0], o[0][1] - zs[0]) < 250);
    let on = 0;
    for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x++) for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z++) if (inside(lawn, x, z) && near.some((o) => inside(o, x, z))) on++;
    assert.equal(on, 0, `${m.key}: ${on} square metres of its garden are a car park`);
  }
  assert.ok(gardens >= 10, `${gardens} gardens`);
});
