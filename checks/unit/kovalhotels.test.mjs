// The Platinum and the Carriage House (heroKovalHotels.district.ts), the Westin (heroWestin.district.ts) and the Wynn's convention center (heroWynnConvention.district.ts): on their mapped outlines, walls that look outward, desks he can walk up to, nothing
// standing in the drives.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CHATEAU, ELARA, POLO } from '../../src/districts/harmonTowersPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { CARRIAGE_HOUSE, PLATINUM } from '../../src/districts/kovalHotelsPlan.ts';
import { WESTIN } from '../../src/districts/westinPlan.ts';
import { WYNN_CONVENTION } from '../../src/districts/wynnConventionPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
const lanes = new Map();
for (const d of ['strip', 'south']) {
  for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
  for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') lanes.set(w.id, w);
}
const toLine = (x, z, r, shut = true) => { let best = Infinity; for (let i = 0; i < r.length - (shut ? 0 : 1); i++) { const [ax, az] = r[i]; const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
const inside = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };


/** Parts of one house: where they meet lies inside its outline. */
const JOINTS = new Set(['Westin podium', 'Westin deck', 'Westin canopy', 'Wynn halls', 'Wynn wing']);
const RINGS = [['Platinum tower', PLATINUM.flats.walls.map(([p]) => p), PLATINUM.ways[1]], ['Platinum car park', PLATINUM.garage, PLATINUM.ways[0]], ['Carriage House', CARRIAGE_HOUSE.flats.walls.map(([p]) => p), CARRIAGE_HOUSE.way],
  ['Westin tower', WESTIN.rooms.map(([p]) => p), WESTIN.ways[1]], ['Westin podium', WESTIN.podium, WESTIN.ways[0]], ['Westin deck', WESTIN.deck, WESTIN.ways[0]], ['Westin canopy', WESTIN.canopy, WESTIN.ways[0]],
  ['Wynn veranda', WYNN_CONVENTION.face, WYNN_CONVENTION.ways[0]], ['Wynn halls', WYNN_CONVENTION.body, WYNN_CONVENTION.ways[0]], ['Wynn wing', WYNN_CONVENTION.link, WYNN_CONVENTION.ways[0]], ['Wynn old halls', WYNN_CONVENTION.old, WYNN_CONVENTION.ways[3]]];
test('KH1 the hotels stand where the map has them, and only this district draws them', () => {
  for (const w of [...PLATINUM.ways, CARRIAGE_HOUSE.way, ...WESTIN.ways, ...WYNN_CONVENTION.ways]) assert.ok(HERO_IDS.has(w), w);
  const tower = areas.get(PLATINUM.ways[1]).polys[0].o;
  for (const [name, ring, way] of RINGS) for (const [x, z] of ring) { const off = Math.min(toLine(x, z, areas.get(way).polys[0].o), name === 'Platinum car park' ? toLine(x, z, tower) : Infinity, JOINTS.has(name) && inside(x, z, areas.get(way).polys[0].o) ? 0 : Infinity); assert.ok(off < 1.4, `${name}: ${x}, ${z} is ${off.toFixed(2)} m off`); }
});
test('KH2 every wall looks outward', () => {
  for (const [name, ring] of RINGS) if (ring.length > 2) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1.2) return; const [nx, nz] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; assert.ok(!inside((p[0] + q[0]) / 2 + nx * 0.2, (p[1] + q[1]) / 2 + nz * 0.2, ring), `${name}: wall ${i} looks into the house`); });
});

const out = await solidsOf(['heroKovalHotels', 'heroWestin', 'heroWynnConvention'], '?map=real', []);
test('KH3 he can walk up to every desk', () => {
  for (const [t, name] of [[PLATINUM, 'The Platinum Front Desk'], [CARRIAGE_HOUSE, 'Carriage House Front Desk'], [WESTIN, 'The Westin Front Desk'], [WESTIN, 'Starbucks at the Westin'], [WYNN_CONVENTION, 'Wynn Convention Center'], [WYNN_CONVENTION, 'The Pavilion Bar']]) {
    const s = out.builders.get(t.id).shopSpots.find((q) => q.label === name);
    assert.ok(s, name);
    const { x, z } = s.position;
    for (const c of out.get(t.id)) assert.ok(c.minY > 0.8 || c.topY < 0.4 || x < c.minX - 0.28 || x > c.maxX + 0.28 || z < c.minZ - 0.28 || z > c.maxZ + 0.28, `${name}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
test('KH4 nothing stands in the drives round them', () => {
  for (const t of [PLATINUM, CARRIAGE_HOUSE, WESTIN, WYNN_CONVENTION]) {
    const s = t.site;
    const near = [...lanes.values()].filter((w) => w.tags.tunnel !== 'yes' && w.pts.some(([x, z]) => x > s.x0 - 40 && x < s.x1 + 40 && z > s.z0 - 40 && z < s.z1 + 40));
    assert.ok(near.length > 1, `${t.zone}: ${near.length} drives on the map`);
    const hit = [];
    for (const w of near) for (const c of out.get(t.id)) {
      if (c.minY > 3 || c.topY < 0.4) continue;
      for (let i = 1; i < w.pts.length; i++) { const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5)); for (let k = 0; k <= n; k++) { const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]; if (Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ)) < 1.5) { hit.push(`${w.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`); i = 1e9; break; } } }
    }
    assert.deepEqual([...new Set(hit)].slice(0, 12), [], `${t.zone}: ${hit.length} solids in the drives`);
  }
});
