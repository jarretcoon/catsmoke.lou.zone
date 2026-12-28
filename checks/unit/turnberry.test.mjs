// Turnberry Place (heroTurnberry.district.ts): four towers and a club on their mapped outlines, a door on the drive's side of each, nothing standing in the drives.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as T from '../../src/districts/turnberryPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
const lanes = new Map();
for (const d of ['strip', 'strat']) {
  for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
  for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways ?? []) lanes.set(w.id, w.pts ?? w.p ?? w.points ?? w.line ?? []);
}
const toLine = (x, z, r, shut = true) => { let best = Infinity; for (let i = 0; i < r.length - (shut ? 0 : 1); i++) { const [ax, az] = r[i]; const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return best; };
const inside = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };

test('TU1 towers and club stand where the map has them, and only this district draws them', () => {
  for (const t of T.TOWERS) {
    assert.ok(HERO_IDS.has(t.way), t.name);
    const map = areas.get(t.way).polys[0].o;
    for (const [x, z] of T.ringOf(t)) assert.ok(toLine(x, z, map) < 0.6, `${t.name}: ${toLine(x, z, map).toFixed(2)} m off`);
    for (const [[x, z]] of T.flatsOf(t).walls) assert.ok(inside(x, z, T.ringOf(t)) || toLine(x, z, T.ringOf(t)) < 0.05, `${t.name}: its walls stand on its foot`);
    assert.equal(Number(areas.get(t.way).tags.height), T.CROWN);
  }
  for (const w of [T.CLUB, T.POOL_HOUSE, T.DECK]) assert.ok(HERO_IDS.has(w.way), w.way);
  for (const w of [T.CLUB, T.POOL_HOUSE]) for (const [x, z] of [[w.x0, w.z0], [w.x1, w.z0], [w.x1, w.z1], [w.x0, w.z1]]) assert.ok(toLine(x, z, areas.get(w.way).polys[0].o) < 0.8, w.way);
});

test('TU2 every wall of the flats looks outward', () => {
  for (const t of T.TOWERS) { const ring = T.flatsOf(t).walls.map(([p]) => p); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const [nx, nz] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; const [mx, mz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; assert.ok(!inside(mx + nx * 0.3, mz + nz * 0.3, ring) && inside(mx - nx * 0.3, mz - nz * 0.3, ring), `${t.name} wall ${i}`); }); }
});

const out = await solidsOf(['heroTurnberry'], '?map=real', []);
const b = out.builders.get('hero-turnberry');
const solids = out.get('hero-turnberry');
test('TU3 each door is on its fountain\'s side, and he can stand at every counter', () => {
  for (const name of [...T.TOWERS.map((t) => `${t.name} Front Desk`), 'The Stirling Club Front Desk', 'Stirling Club Pool Bar']) {
    const s = b.shopSpots.find((q) => q.label === name);
    assert.ok(s, name);
    const { x, z } = s.position;
    const t = T.TOWERS.find((q) => name.startsWith(`${q.name} `));
    if (t) assert.ok(Math.hypot(x - t.pond[0], z - t.pond[1]) < 20 && !inside(x, z, T.ringOf(t)), name);
    for (const c of solids) assert.ok(c.minY > 0.8 || c.topY < 0.4 || x < c.minX - 0.28 || x > c.maxX + 0.28 || z < c.minZ - 0.28 || z > c.maxZ + 0.28, `${name}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
test('TU4 a car gets in from Paradise Road, round the club and to every tower', () => {
  const drives = ['way/134677419', 'way/134677424', 'way/134677430', 'way/134677431', 'way/134677432', 'way/134677723', 'way/134677724', 'way/134677844', 'way/601651341', 'way/1159370923', 'way/1159370924', 'way/1378156799', 'way/1378156800'];
  const found = drives.map((d) => lanes.get(d) ?? lanes.get(d.slice(4)) ?? lanes.get(Number(d.slice(4))));
  assert.ok(found.every((l) => l?.length > 1), 'the drives are on the map');
  const hit = [];
  for (const [n, line] of found.entries()) for (const c of solids) { if (c.minY > 3 || c.topY < 0.4) continue; const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2]; for (const [px, pz] of [[c.minX, c.minZ], [c.maxX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ], [x, z]]) if (toLine(px, pz, line, false) < 1.15) { hit.push(`${drives[n]} ${px.toFixed(1)},${pz.toFixed(1)}`); break; } }
  assert.deepEqual(hit.slice(0, 8), [], `${hit.length} solids in the drives`);
});
