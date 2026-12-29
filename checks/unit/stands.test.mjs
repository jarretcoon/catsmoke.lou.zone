// The small things that stand on their own (src/districts/heroStandsPlan.ts): each is on open ground, off the road, with F and a menu at its front.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { HALF, STANDS } from '../../src/districts/heroStandsPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };

/** Its own box and the 1.6 m Lou stands in, in front of it. */
function room(s) {
  const [ox, oz] = OUT[s.face];
  const [along, deep] = HALF[s.kind];
  const [hx, hz] = ox ? [deep, along] : [along, deep];
  return [s.x - hx + Math.min(0, ox * 1.6), s.x + hx + Math.max(0, ox * 1.6), s.z - hz + Math.min(0, oz * 1.6), s.z + hz + Math.max(0, oz * 1.6)];
}

const inRing = (x, z, r) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};

test('SD1 no stand is in a building or in the water', () => {
  const areas = new Map();
  for (const set of fs.readdirSync(path.join(ROOT, 'data/osm/areas'))) {
    for (const f of fs.readdirSync(path.join(ROOT, 'data/osm/areas', set))) for (const a of JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm/areas', set, f), 'utf8')).areas ?? []) if ((a.k === 'building' && a.cls !== 'roof') || a.k === 'water') areas.set(a.id, a); // (a roof on posts is open ground)
  }
  const bad = [];
  for (const s of STANDS) {
    const [x0, x1, z0, z1] = room(s);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [s.x, s.z]]) for (const a of areas.values()) if (a.polys.some((p) => inRing(x, z, p.o))) bad.push(`${s.id} in ${a.id}`);
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('SD2 each stands clear of every solid and lane, somebody can reach its front, and F has a menu there', { timeout: 300000 }, async () => {
  const out = await solidsOf(['heroStands', 'strip', 'stripRoads', 's1Boulevard', 'streetLife', 'streetPools', 'planting', 'rail', 'heroBellagio', 'heroLinq', 'heroWynn', 'heroMgm', 'heroCircus', 'insideMandalay', 'insideSharkReef'], '?district=strip&map=real', ['districts/laneClear.ts', 'shopCatalogs.ts']);
  const lanes = await out.game.lanes();
  const others = [...out].filter(([id]) => !id.startsWith('hero-stand-')).flatMap(([id, cs]) => cs.map((c) => ({ ...c, id })));
  const bad = [];
  for (const s of STANDS) {
    const [x0, x1, z0, z1] = room(s);
    const y = out.builders.get(s.id).shopSpots[0]?.position.y ?? 0;
    for (const c of others) if (c.maxX > x0 && c.minX < x1 && c.maxZ > z0 && c.minZ < z1 && c.topY > y + 0.3 && c.minY < y + 2.6) bad.push(`${s.id} meets ${c.id} at ${c.minX.toFixed(1)}, ${c.minZ.toFixed(1)}`);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [s.x, s.z]]) if (lanes.blocks(x, z, 0.2)) bad.push(`${s.id} is in a lane`);
    const spots = out.builders.get(s.id).shopSpots;
    if (spots.length !== 1) bad.push(`${s.id} has ${spots.length} spots`);
    for (const q of spots) if (q.kind !== 'bar' && !out.game.CATALOGS[q.catalog]) bad.push(`${s.id} has no menu ${q.catalog}`);
  }
  assert.deepEqual([...new Set(bad)], []);
});
