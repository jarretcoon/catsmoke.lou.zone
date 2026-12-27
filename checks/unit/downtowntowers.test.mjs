// The three towers of flats downtown (heroDowntownTowers.district.ts): each on its mapped outline and nowhere else, walls that look outward, a counter at each door he can stand at.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { TOWERS, DOORS } from '../../src/districts/downtownTowersPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const areas = fs.readdirSync('data/osm/areas/downtown').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/downtown/${f}`, 'utf8')).areas ?? []);
const toLine = (x, z, r) => Math.min(...r.map(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));
const inside = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };

test('DT1 each tower stands on its mapped outline, and nobody else draws it', () => {
  for (const t of TOWERS) {
    assert.ok(HERO_IDS.has(t.way), t.way);
    const map = areas.find((a) => a.id === t.way).polys[0].o;
    for (const [x, z] of t.ring) assert.ok(toLine(x, z, map) < 0.6, `${t.zone}: ${x.toFixed(1)}, ${z.toFixed(1)} is ${toLine(x, z, map).toFixed(2)} m off`);
    for (const [x, z] of t.ring) assert.ok(x > t.site.x0 && x < t.site.x1 && z > t.site.z0 && z < t.site.z1, `${t.zone} in its site`);
    for (const [[x, z]] of t.flats.walls) assert.ok(inside(x, z, t.ring) || toLine(x, z, t.ring) < 0.05, `${t.zone}: the flats stand on their foot`);
  }
});

test('DT2 every wall looks outward, at the ground and above', () => {
  for (const t of TOWERS) for (const ring of [t.ring, t.flats.walls.map(([p]) => p)]) ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nx, nz] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    const [mx, mz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    assert.ok(!inside(mx + nx * 0.3, mz + nz * 0.3, ring) && inside(mx - nx * 0.3, mz - nz * 0.3, ring), `${t.zone} wall ${i}`);
  });
});

const out = await solidsOf(['heroDowntownTowers'], '?map=real', []);
test('DT3 he can stand at each counter, and it sells', () => {
  for (const d of DOORS) {
    const b = out.builders.get(d.tower.id);
    const spot = b.shopSpots.find((s) => s.label === d.name);
    assert.ok(spot, d.name);
    const { x, z } = spot.position;
    assert.ok(!inside(x, z, d.tower.ring) && toLine(x, z, d.tower.ring) > 1.5, `${d.name} is before the wall`);
    for (const c of out.get(d.tower.id)) assert.ok(c.minY > 0.8 || c.topY < 0.4 || x < c.minX - 0.28 || x > c.maxX + 0.28 || z < c.minZ - 0.28 || z > c.maxZ + 0.28, `${d.name}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
