// UNLV's library and its Flashlight between the two halls (heroUnlv.district.ts): on their mapped outlines, spots he can walk up to, nothing in the drives,
// the roof's arch where the two houses meet it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CHATEAU, ELARA, POLO } from '../../src/districts/harmonTowersPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { ARTS, FIN, LIED, vaultAt } from '../../src/districts/unlvPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
const lanes = new Map();
for (const d of ['strip', 'south']) {
  for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
  for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') lanes.set(w.id, w);
}
const toLine = (x, z, r, shut = true) => { let best = Infinity; for (let i = 0; i < r.length - (shut ? 0 : 1); i++) { const [ax, az] = r[i]; const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
const inside = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };


test('UN1 the library and the halls stand where the map has them, and only this district draws them', () => {
  for (const w of [LIED.way, LIED.part, ARTS.ham.way, ARTS.bayley.way]) assert.ok(HERO_IDS.has(w), w);
  const lied = areas.get(LIED.way).polys[0].o;
  const hall = areas.get(LIED.part).polys[0].o;
  for (const [name, ring] of [['north', LIED.north], ['south', LIED.south]]) for (const [x, z] of ring) assert.ok(Math.min(toLine(x, z, lied), toLine(x, z, hall)) < 0.7 || (inside(x, z, lied) && x < 2683), `Lied Library, ${name}: ${x}, ${z} is off its outline`);
  for (const [t, name] of [[ARTS.ham, 'Ham Hall'], [ARTS.bayley, 'Bayley Theatre']]) {
    const map = areas.get(t.way).polys[0].o;
    for (const [x, z] of t.ring) assert.ok(toLine(x, z, map) < 0.7, `${name}: ${x}, ${z} is ${toLine(x, z, map).toFixed(2)} m off`);
    const s = t.stage;
    for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x1, s.z1], [s.x0, s.z1]]) assert.ok(inside(x, z, map), `${name}: the stage's box at ${x}, ${z} hangs over the edge`);
  }
});

test('UN2 the roof climbs from the low house to the tall one, and the Flashlight is 38 feet tall', () => {
  const { z0, z1 } = LIED.hall;
  assert.ok(vaultAt(z1) > LIED.southTop && vaultAt(z1) < LIED.northTop, `at the low house ${vaultAt(z1).toFixed(1)}`);
  assert.ok(vaultAt(z0) > LIED.northTop && vaultAt(z0) < 31, `at the tall one ${vaultAt(z0).toFixed(1)}`);
  for (let z = z0; z < z1; z += 1) assert.ok(vaultAt(z) >= vaultAt(z + 1), `it never dips on the way, z ${z}`);
  assert.ok(Math.abs(FIN.at(-1)[0] - 38.5 * 0.3048) < 0.1);
});

const out = await solidsOf(['heroUnlv'], '?map=real', []);
test('UN3 he can walk up to the desk, the coffee and the plaque', () => {
  const spots = [LIED, ARTS].flatMap((t) => out.builders.get(t.id).shopSpots.map((s) => [t, s]));
  assert.deepEqual(spots.map(([, s]) => s.label), ["Book 'n Bean at Lied Library", 'Librarian', 'The Flashlight']);
  for (const [t, s] of spots) {
    const { x, z } = s.position;
    for (const c of out.get(t.id)) assert.ok(c.minY > 0.8 || c.topY < 0.4 || x < c.minX - 0.28 || x > c.maxX + 0.28 || z < c.minZ - 0.28 || z > c.maxZ + 0.28, `${s.label}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
test('UN4 nothing stands in the drives round them', () => {
  for (const t of [LIED, ARTS]) {
    const s = t.site;
    const near = [...lanes.values()].filter((w) => w.tags.tunnel !== 'yes' && w.pts.some(([x, z]) => x > s.x0 - 40 && x < s.x1 + 40 && z > s.z0 - 40 && z < s.z1 + 40));
    assert.ok(near.length > 0, `${t.zone}: ${near.length} drives on the map`);
    const hit = [];
    for (const w of near) for (const c of out.get(t.id)) {
      if (c.minY > 3 || c.topY < 0.4) continue;
      for (let i = 1; i < w.pts.length; i++) { const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5)); for (let k = 0; k <= n; k++) { const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]; if (Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ)) < 1.5) { hit.push(`${w.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`); i = 1e9; break; } } }
    }
    assert.deepEqual([...new Set(hit)].slice(0, 12), [], `${t.zone}: ${hit.length} solids in the drives`);
  }
});
