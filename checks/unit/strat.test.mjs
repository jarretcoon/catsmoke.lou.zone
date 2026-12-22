// The Strat (src/districts/heroStrat.district.ts): its outlines are the map's, it stands as tall as the map says, and it keeps out of the road.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { DRUM, GLASS, HOTEL_ID, LEG, LEG_ANGLES, PODIUM_ID, RIDES_ID, TOWER, TOWER_ID, TOWER_M } from '../../src/districts/heroStratFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (kind) => {
  const dir = path.join(ROOT, 'data', 'osm', kind, 'strat');
  return fs.readdirSync(dir).filter((f) => /^e.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
};
const areas = new Map(read('areas').flatMap((c) => c.areas).map((a) => [a.id, a]));

test('T1 the outlines the Strat takes are in the map and claimed', () => {
  for (const id of [TOWER_ID, PODIUM_ID, HOTEL_ID, RIDES_ID]) {
    assert.ok(areas.has(id), id);
    assert.ok(HERO_IDS.has(id), `${id} is claimed`);
  }
  assert.equal(Number(areas.get(TOWER_ID).tags.height), TOWER_M);
});

test('T4 the district loads the cells that hold its outlines', () => {
  const source = fs.readFileSync(path.join(ROOT, 'src', 'districts', 'heroStrat.district.ts'), 'utf8');
  const [, cells, row] = source.match(/areas\/strat\/e\{([^}]+)\}_n(\+\d\d)\.json/);
  const loaded = cells.split(',').flatMap((e) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'osm', 'areas', 'strat', `e${e}_n${row}.json`), 'utf8')).areas.map((a) => a.id));
  for (const id of [PODIUM_ID, HOTEL_ID]) assert.ok(loaded.includes(id), id);
});

test('T2 the tower stands on its outline, the pod no wider than it', () => {
  const ring = areas.get(TOWER_ID).polys[0].o;
  const radii = ring.map(([x, z]) => Math.hypot(x - TOWER.x, z - TOWER.z));
  assert.ok(Math.max(...radii) - Math.min(...radii) < 1, 'the outline is a circle about the tower centre');
  assert.ok(Math.abs(Math.max(...GLASS.map(([r]) => r)) - Math.max(...radii)) < 1, 'and the pod fills it');
  assert.ok(LEG.every((l, i) => i === 0 || l.y > LEG[i - 1].y), 'the legs rise');
  assert.ok(LEG.every((l) => l.in < l.out), 'and have a thickness');
});

test('T3 nothing at the tower foot stands in the Boulevard', () => {
  const lines = read('chunks').flatMap((c) => c.ways ?? []).filter((w) => w.cls === 'primary' && /Las Vegas Boulevard/.test(w.tags?.name ?? '')).map((w) => w.pts);
  assert.ok(lines.length > 0);
  const toRoad = (x, z) => Math.min(...lines.flatMap((pts) => pts.slice(1).map(([bx, bz], i) => {
    const [ax, az] = pts[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
  })));
  const feet = [...LEG_ANGLES.map((a) => [TOWER.x + Math.cos(a) * LEG[0].out, TOWER.z + Math.sin(a) * LEG[0].out]), [TOWER.x + DRUM.ring, TOWER.z]];
  // a carriageway is up to four lanes of 3.4 m about its line
  for (const [x, z] of feet) assert.ok(toRoad(x, z) > 8, `${x.toFixed(0)}, ${z.toFixed(0)} is ${toRoad(x, z).toFixed(1)} m from the road line`);
});
