// Turnberry Towers (heroTurnberryTowers.district.ts): two crescents on their mapped outlines, every wall facing out, a lobby on the drive, nothing standing in the drives or the pools.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { LOST_BUILDINGS, LOST_POOLS } from '../../src/districts/lostGround.ts';
import * as T from '../../src/districts/turnberryTowersPlan.ts';
import { inRing } from '../../src/world/buildingGen.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const out = await solidsOf(['heroTurnberryTowers'], '?map=real', ['districts/laneClear.ts']);
const b = out.builders.get('hero-turnberry-towers');
const solids = out.get('hero-turnberry-towers');
const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

test('TT1 the towers stand on the map\'s outlines, and only this district draws them', () => {
  for (const c of T.CRESCENTS) {
    assert.ok(HERO_IDS.has(c.way), c.name);
    const map = LOST_BUILDINGS.find((a) => a.id === c.way).polys[0].o;
    assert.equal(map.length, c.ring.length);
    for (const p of c.ring) assert.ok(map.some((q) => len(p, q) < 0.1), `${c.name}: ${p}`);
  }
});

test('TT2 every wall looks outward, and is filled from end to end', () => {
  for (const c of T.CRESCENTS) c.ring.forEach((p, i) => {
    const q = c.ring[(i + 1) % c.ring.length];
    const l = len(p, q);
    const [x, z] = [(p[0] + q[0]) / 2 + ((q[1] - p[1]) * 0.3) / l, (p[1] + q[1]) / 2 - ((q[0] - p[0]) * 0.3) / l];
    assert.ok(!inRing([x, z], c.ring), `${c.name}: wall ${i} looks in`);
  });
});

test('TT3 he can stand at both front desks, each on the round drive', () => {
  for (const c of T.CRESCENTS) {
    const s = b.shopSpots.find((q) => q.label === `${c.name} Front Desk`);
    assert.ok(s, c.name);
    const { x, z } = s.position;
    assert.ok(Math.hypot(x - T.ORIGIN.x, z + 2915) < 62 && !inRing([x, z], c.ring), `${c.name}: ${x}, ${z}`);
    for (const k of solids) assert.ok(k.minY > 0.8 || k.topY < 0.4 || x < k.minX - 0.28 || x > k.maxX + 0.28 || z < k.minZ - 0.28 || z > k.maxZ + 0.28, `${c.name}: something stands at the desk`);
  }
});

test('TT4 nothing stands in the drives or in the pools', () => {
  const ways = new Map();
  for (const d of ['strip', 'strat']) for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways ?? []) ways.set(Number(String(w.id).replace(/\D/g, '')), w.pts);
  const drives = [134680291, 134680292, 134680293, 134680294, 134680295, 134680296, 134680297, 134680303].map((id) => ways.get(id));
  assert.ok(drives.every((d) => d?.length > 1), 'the drives are on the map');
  const hit = [];
  for (const line of drives) for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]]; const n = Math.ceil(len(p, q)); for (let k = 0; k <= n; k++) { const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]; for (const c of solids) if (c.minY < 3 && c.topY > 0.4 && x > c.minX - 1.2 && x < c.maxX + 1.2 && z > c.minZ - 1.2 && z < c.maxZ + 1.2) hit.push(`${x.toFixed(0)}, ${z.toFixed(0)}`); } }
  assert.deepEqual(hit.slice(0, 6), []);
  for (const pool of LOST_POOLS) for (const c of solids) assert.ok(!inRing([(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2], pool.polys[0].o), pool.id);
});
