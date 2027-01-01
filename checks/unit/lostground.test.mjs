// What the hand-built side of the map lacked (src/districts/lostGround.ts): real buildings that fell between two downloads, houses along real streets, car parks and desert where the
// aerial photographs show them. On free ground, each of them built by one district and no more.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ADDED_LOTS } from '../../src/districts/addedLots.ts';
import { ownsGround } from '../../src/districts/heroIds.ts';
import { onHandGround } from '../../src/districts/handGround.ts';
import { isHandHome } from '../../src/districts/handHomes.ts';
import { DEPOTS, HOME_BOXES, LOST_BUILDINGS, LOST_GROUND, LOST_HOMES, LOST_LOTS, LOST_PLAINS, LOST_WORKS, TANKS } from '../../src/districts/lostGround.ts';
import { forecourtArea } from '../../src/districts/forecourts.ts';
import { oneOwner } from '../../src/districts/stripTiles.ts';
import { centroid, inRing, polyArea } from '../../src/world/buildingGen.ts';
import { streetLines } from '../../src/world/roadgen/build.ts';
import { CRESCENTS } from '../../src/districts/turnberryTowersPlan.ts';
import { AREAS } from '../../scripts/edge-map.mjs';
import { overTheEdge } from '../../scripts/freeway-land.mjs';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, solidsOnPavement } from './lib/paved.mjs';

const areas = [...new Map(['south', 'strip', 'strat', 'downtown'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? [])).map((a) => [a.id, a])).values()];
const crosses = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const overlap = (p, q) => inRing(p[0], q) || inRing(q[0], p) || p.some((a, i) => q.some((c, j) => crosses(a, p[(i + 1) % p.length], c, q[(j + 1) % q.length])));
const boxed = (id, o) => ({ id, o, x0: Math.min(...o.map((p) => p[0])), x1: Math.max(...o.map((p) => p[0])), z0: Math.min(...o.map((p) => p[1])), z1: Math.max(...o.map((p) => p[1])) });
const near = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const rings = (list) => list.flatMap((a) => a.polys.map((p) => boxed(a.id, p.o)));
const clash = (mine, theirs) => mine.flatMap((m) => theirs.filter((t) => t.id !== m.id && near(m, t) && overlap(m.o, t.o)).map((t) => `${m.id} on ${t.id}`));

test('every one of them stands on ground nobody has: no wall in another, no car park under a building or over another', () => {
  assert.ok(LOST_BUILDINGS.length > 420 && LOST_LOTS.length > 200, `${LOST_BUILDINGS.length} buildings, ${LOST_LOTS.length} car parks`);
  assert.equal(new Set(LOST_GROUND.map((a) => a.id)).size, LOST_GROUND.length, 'a name each');
  const walls = rings(areas.filter((a) => a.k === 'building'));
  // (a relation's yard holds a building of its own)
  assert.deepEqual(clash(rings(LOST_BUILDINGS), walls), []);
  assert.deepEqual(clash(rings([...LOST_WORKS, ...LOST_HOMES]), rings(LOST_BUILDINGS)), []);
  const lots = ['forecourts', 'forecourts-downtown', 'forecourts-south', 'forecourts-airport'].flatMap((f) => JSON.parse(fs.readFileSync(`data/street/${f}.json`, 'utf8'))).map(forecourtArea);
  assert.deepEqual(clash(rings(LOST_LOTS), [...walls, ...rings([...areas.filter((a) => ['parking', 'water', 'pitch'].includes(a.k)), ...lots, ...ADDED_LOTS, ...LOST_GROUND])]), []);
  assert.deepEqual(clash(rings(LOST_BUILDINGS), rings(lots)), []);
  // the university's playing fields lie across the border of the two maps
  assert.deepEqual(clash(rings([...lots, ...LOST_LOTS]), rings(overTheEdge().filter((a) => a.k === 'pitch' || a.k === 'building'))), []);
  for (const a of LOST_GROUND) { const [x, z] = centroid(a.polys[0].o); assert.ok(onHandGround(x, z), `${a.id} is the valley's`); assert.ok(!ownsGround(a.id) || CRESCENTS.some((c) => c.way === a.id), `${a.id} is a landmark's`); }
  for (const a of LOST_LOTS) assert.ok(polyArea(a.polys[0]) >= 16 * 24 - 1, `${a.id}: ${polyArea(a.polys[0])} m2`);
});

test('no street runs through any of them', () => {
  const read = (d) => fs.readdirSync(`data/osm/chunks/${d}`).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')));
  const lines = streetLines([{ id: 'south', chunks: oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown')) }], [-2100, -7100, 5000, 7800]);
  const cells = new Map();
  for (const l of lines) for (let i = Math.floor((Math.min(l[0], l[2]) - 20) / 60); i <= Math.floor((Math.max(l[0], l[2]) + 20) / 60); i++) for (let j = Math.floor((Math.min(l[1], l[3]) - 20) / 60); j <= Math.floor((Math.max(l[1], l[3]) + 20) / 60); j++) (cells.get(`${i},${j}`) ?? cells.set(`${i},${j}`, []).get(`${i},${j}`)).push(l);
  const bad = new Set();
  for (const a of LOST_GROUND) for (const { o } of a.polys) for (let i = 0; i < o.length; i++) {
    const [p, q] = [o[i], o[(i + 1) % o.length]];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3));
    for (let k = 0; k < n; k++) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      if (cells.get(`${Math.floor(x / 60)},${Math.floor(z / 60)}`)?.some(([ax, az, bx, bz, half, , high]) => { if (high > 3) return false; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < half; })) bad.add(a.id);
    }
  }
  assert.deepEqual([...bad], []);
});

test('the houses line their streets: nearly all look at one from a front garden away, and the file is what the script makes', async () => {
  const { lostHomes } = await import('../../scripts/lost-homes.mjs');
  assert.deepEqual(JSON.parse(fs.readFileSync('data/street/lost-homes.json', 'utf8')), JSON.parse(JSON.stringify(lostHomes())));
  for (const [x0, z0, x1, z1] of HOME_BOXES) assert.ok(LOST_HOMES.filter((a) => { const [x, z] = centroid(a.polys[0].o); return x > x0 && x < x1 && z > z0 && z < z1; }).length > 50);
});

test('the plains are open ground still, and the tanks stand inside their banks', () => {
  assert.ok(LOST_PLAINS.length > 300);
  const walls = rings([...areas.filter((a) => a.k === 'building'), ...LOST_BUILDINGS]);
  for (const [x, z] of LOST_PLAINS) assert.ok(onHandGround(x, z) && !walls.some((w) => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && inRing([x, z], w.o)), `${x}, ${z}`);
  for (const [x, z, r] of TANKS) assert.equal(DEPOTS.filter((d) => x - r > d.x0 + 1 && x + r < d.x1 - 1 && z - r > d.z0 + 1 && z + r < d.z1 - 1).length, 1, `${x}, ${z}`);
  for (const [i, a] of TANKS.entries()) for (const b of TANKS.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > a[2] + b[2] + 1);
});

test('the fuel depots build: every tank is solid from its foot to its roof, and nothing of them stands on a road', async () => {
  const depots = await solidsOf(['fuelDepots'], '?map=real', ['districts/laneClear.ts']);
  assert.deepEqual([...depots.keys()].sort(), DEPOTS.map((d) => d.id).sort());
  const solids = [...depots.values()].flat();
  for (const [x, z, r, h] of TANKS) for (const [dx, dz] of [[0, 0], [r * 0.9, 0], [0, -r * 0.9], [r * 0.62, r * 0.62]]) assert.ok(solids.some((s) => x + dx > s.minX && x + dx < s.maxX && z + dz > s.minZ && z + dz < s.maxZ && s.topY > h - 1), `${x + dx}, ${z + dz}`);
  assert.deepEqual(solidsOnPavement(depots, pavement()).slice(0, 5), []);
});

test('each of the buildings is put up once, by one of the districts that share the ground', { timeout: 300_000 }, async () => {
  const built = await solidsOf(['strip', 's1Boulevard', 'airport', 'downtown'], '?map=real', ['districts/laneClear.ts']);
  const inside = (o) => { // a point well in: the middle, or beside a wall where the middle is outside
    const c = centroid(o);
    if (inRing(c, o)) return c;
    for (let i = 0; i < o.length; i++) for (const s of [1, -1]) { const [p, q] = [o[i], o[(i + 1) % o.length]]; const m = Math.hypot(q[0] - p[0], q[1] - p[1]); const at = [(p[0] + q[0]) / 2 - (s * (q[1] - p[1]) * 2) / m, (p[1] + q[1]) / 2 + (s * (q[0] - p[0]) * 2) / m]; if (m > 6 && inRing(at, o)) return at; }
    return c;
  };
  const wrong = [];
  const makers = (x, z) => new Set([...built].filter(([, s]) => s.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.topY > 2)).map(([id]) => id));
  // (the houses have a district of their own, handHomes.district.ts: none of these may put one up as well)
  const twice = AREAS.filter((a) => isHandHome(a.id) && makers(...inside(a.polys[0].o)).size);
  assert.deepEqual(twice.map((a) => a.id), []);
  for (const a of LOST_BUILDINGS) {
    if (a.cls === 'roof' || ownsGround(a.id) || isHandHome(a.id)) continue; // (a carport has no walls, a landmark its own district)
    const [x, z] = inside(a.polys[0].o);
    const by = makers(x, z);
    if (by.size !== 1) wrong.push(`${a.id} at ${Math.round(x)}, ${Math.round(z)}: ${[...by].join(' and ') || 'nobody'}`);
  }
  assert.deepEqual(wrong, []);
});
