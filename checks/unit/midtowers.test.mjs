// The Jockey Club, Hilton's club at the Flamingo, Park Towers and the Wells Fargo Tower (heroMidTowers.district.ts): on their mapped outlines, walls that look
// outward, desks he can walk up to, nothing standing in the drives.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CHATEAU, ELARA, POLO } from '../../src/districts/harmonTowersPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { HGV, JOCKEY, PARK, WELLS, stepped } from '../../src/districts/midTowersPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = new Map();
const lanes = new Map();
for (const d of ['strip', 'south']) {
  for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) areas.set(a.id, a);
  for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') lanes.set(w.id, w);
}
const toLine = (x, z, r, shut = true) => { let best = Infinity; for (let i = 0; i < r.length - (shut ? 0 : 1); i++) { const [ax, az] = r[i]; const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
const inside = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };


const RINGS = [['Jockey Club west', JOCKEY.houses[0], JOCKEY.ways[0]], ['Jockey Club east', JOCKEY.houses[1], JOCKEY.ways[1]], ['Hilton', HGV.flats.walls.map(([p]) => p), HGV.way], ['Park Tower north', PARK.towers[0].flats.walls.map(([p]) => p), PARK.ways[0]], ['Park Tower south', PARK.towers[1].flats.walls.map(([p]) => p), PARK.ways[1]], ['Wells Fargo', WELLS.ring, WELLS.way]];
test('MT1 the towers stand where the map has them, and only this district draws them', () => {
  for (const w of [...JOCKEY.ways, JOCKEY.lobbyWay, HGV.way, HGV.porchWay, ...PARK.ways, PARK.lobbyWay, WELLS.way]) assert.ok(HERO_IDS.has(w), w);
  for (const [name, ring, way] of RINGS) {
    const map = areas.get(way)?.polys[0].o;
    assert.ok(map, `${name} is on the map`);
    for (const [x, z] of ring) assert.ok(toLine(x, z, map) < 1.4, `${name}: ${x}, ${z} is ${toLine(x, z, map).toFixed(2)} m off`);
  }
});
test('MT2 every outline runs so that its walls look outward, the Wells Fargo Tower only ever steps in', () => {
  for (const [name, ring] of RINGS) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1.2) return; const [nx, nz] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; assert.ok(!inside((p[0] + q[0]) / 2 + nx * 0.2, (p[1] + q[1]) / 2 + nz * 0.2, ring), `${name}: wall ${i} looks into the house`); });
  for (const { d } of WELLS.stages) for (const [x, z] of stepped(d)) assert.ok(inside(x, z, WELLS.ring) || toLine(x, z, WELLS.ring) < 0.05, `back ${d}: ${x}, ${z}`);
});

const out = await solidsOf(['heroMidTowers'], '?map=real', []);
test('MT3 he can walk up to every desk', () => {
  const want = [[JOCKEY, 'Jockey Club Front Desk'], [HGV, 'Hilton Club Flamingo Front Desk'], [PARK, 'Park Towers Concierge'], [WELLS, 'Tower Security']];
  for (const [t, name] of want) {
    const s = out.builders.get(t.id).shopSpots.find((q) => q.label === name);
    assert.ok(s, name);
    const { x, z } = s.position;
    for (const c of out.get(t.id)) assert.ok(c.minY > 0.8 || c.topY < 0.4 || x < c.minX - 0.28 || x > c.maxX + 0.28 || z < c.minZ - 0.28 || z > c.maxZ + 0.28, `${name}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
const ends = (w, x, z) => [w.pts[0], w.pts.at(-1)].some(([ex, ez]) => Math.hypot(x - ex, z - ez) < 4.5 && RINGS.some(([, r]) => toLine(ex, ez, r) < 0.3));
test('MT4 nothing stands in the drives round them, but for the wall a drive ends at (the garage door of the south Park Tower)', () => {
  for (const t of [JOCKEY, HGV, PARK, WELLS]) {
    const s = t.site;
    const near = [...lanes.values()].filter((w) => w.tags.tunnel !== 'yes' && w.pts.some(([x, z]) => x > s.x0 - 40 && x < s.x1 + 40 && z > s.z0 - 40 && z < s.z1 + 40));
    assert.ok(near.length > 1, `${t.zone}: ${near.length} drives on the map`);
    const hit = [];
    for (const w of near) for (const c of out.get(t.id)) {
      if (c.minY > 3 || c.topY < 0.4) continue;
      for (let i = 1; i < w.pts.length; i++) { const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5)); for (let k = 0; k <= n; k++) { const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]; if (ends(w, x, z)) continue; if (Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ)) < 1.5) { hit.push(`${w.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`); i = 1e9; break; } } }
    }
    assert.deepEqual([...new Set(hit)].slice(0, 12), [], `${t.zone}: ${hit.length} solids in the drives`);
  }
});
