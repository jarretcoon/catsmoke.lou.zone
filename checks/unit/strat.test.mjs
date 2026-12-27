// The Strat (src/districts/heroStrat.district.ts): its outlines are the map's, it stands as tall as the map says, and it keeps out of the road.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { GLASS, HOTEL_ID, LEG, LEG_ANGLES, PODIUM_ID, RIDES_ID, TOWER, TOWER_ID, TOWER_M } from '../../src/districts/heroStratFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as S from '../../src/districts/heroStratPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';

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
  const feet = [...LEG_ANGLES.map((a) => [TOWER.x + Math.cos(a) * LEG[0].out, TOWER.z + Math.sin(a) * LEG[0].out]), [TOWER.x + S.RING_R, TOWER.z]];
  // a carriageway is up to four lanes of 3.4 m about its line
  for (const [x, z] of feet) assert.ok(toRoad(x, z) > 8, `${x.toFixed(0)}, ${z.toFixed(0)} is ${toRoad(x, z).toFixed(1)} m from the road line`);
});

const asphalt = pavement();
const round = ([x, z], r) => [[x, z], ...Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 0.5236) * r, z + Math.sin(i * 0.5236) * r])];
const podium = areas.get(PODIUM_ID).polys[0].o;

test('T5 the new street front stands on the outline of the building in the map', () => {
  for (const [name, line] of Object.entries({ NORTH: S.NORTH, BEND: S.BEND, STRAIGHT: S.STRAIGHT, CURVE: S.CURVE, EAST: S.EAST_WING, WEST: S.WEST_WING, END: S.WEST_END, HALL: S.HALL_FRONT })) {
    for (const p of line) assert.ok(S.off([...podium, podium[0]], p) < 0.6, `${name} ${p}: ${S.off([...podium, podium[0]], p).toFixed(2)} m off`);
  }
});

test('T6 everything on the plaza stands inside the lot, on the ground and not on the asphalt', () => {
  const things = [
    ...S.PLANTERS.map(({ at, r }) => ['planter', round(at, r)]),
    ['LOOK!', round(S.LOOK.at, S.LOOK.r)],
    ['valet', round(S.VALET.at, 1.2)],
    ...[...S.BEDS, ...S.LAWNS].map((ring, i) => [`bed ${i}`, ring.flatMap((p, k) => [0, 0.25, 0.5, 0.75].map((f) => { const q = ring[(k + 1) % ring.length]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }))]),
    ...[...S.STREET_PALMS, ...S.BED_PALMS].map(({ at }) => ['palm', round(at, 0.35)]),
    ...S.SAGOS.map((p) => ['sago', round(p, 0.8)]),
    ...[...S.POSTS, ...S.STEEL_POSTS].map((p) => ['post', round(p, 0.15)]),
    ...S.COLUMNS.map((p) => ['column', round(p, 0.5)]),
  ];
  for (const [name, points] of things) for (const [x, z] of points) {
    assert.ok(x > S.SITE.x0 && x < S.SITE.x1 && z > S.SITE.z0 && z < S.SITE.z1, `${name} in the lot`);
    assert.equal(asphalt(x, z).length, 0, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} stands on the road`);
  }
  for (const [i, a] of S.PLANTERS.entries()) for (const c of [...S.PLANTERS.slice(i + 1), S.LOOK]) assert.ok(Math.hypot(a.at[0] - c.at[0], a.at[1] - c.at[1]) > a.r + c.r + 1.2, 'room to walk between the planters');
});

test('T7 Lou can walk from the sidewalk to the casino door, and no car runs into the front', async () => {
  const solids = (await solidsOf(['heroStrat'])).builders.get('hero-strat').colliders;
  // the way to the door: 3 m wide, from the curb to the doorway
  const from = [S.curb(-3599) - 1, -3599];
  const door = [S.DOOR.x + 0.4, S.DOOR.z];
  for (let f = 0; f <= 1; f += 0.05) for (const w of [-1.5, 0, 1.5]) {
    const [x, z] = [from[0] + (door[0] - from[0]) * f, from[1] + (door[1] - from[1]) * f + w];
    const hit = solids.find((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.topY > 0.3 && c.minY < 2);
    assert.ok(!hit, `${x.toFixed(1)}, ${z.toFixed(1)} is shut: ${JSON.stringify(hit)}`);
  }
  // nothing a car could hit lies on the asphalt (the way under the building is higher than a van)
  for (const c of solids) {
    if (c.topY < 0.25 || c.minY >= 4.5 || c.maxX < 1440) continue; // (west of there is the back of the hotel, as the map has it)
    for (const x of [c.minX, (c.minX + c.maxX) / 2, c.maxX]) for (const z of [c.minZ, (c.minZ + c.maxZ) / 2, c.maxZ]) assert.equal(asphalt(x, z).length, 0, `${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(c)}`);
  }
  assert.ok(S.PORTE.clear > 4.5);
});
