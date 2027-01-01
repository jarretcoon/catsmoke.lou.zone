// The real Strip blocks (src/world/realBuildings.ts over data/osm/areas/south and strip): pure data in, vertex arrays out, no canvas and no GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { LOST_BUILDINGS } from '../../src/districts/lostGround.ts';
import { RESORTS, TALL_M, build, heightOf, metres, plan } from '../../src/world/realBuildings.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AREAS = path.join(ROOT, 'data', 'osm', 'areas', 'south');
const byId = new Map();
for (const f of fs.readdirSync(AREAS).filter((f) => f.startsWith('e')).sort()) for (const a of JSON.parse(fs.readFileSync(path.join(AREAS, f), 'utf8')).areas) byId.set(a.id, a);
const all = [...byId.values()].sort((p, q) => (p.id < q.id ? -1 : 1));
const mine = (x, z) => x >= -1200 && x < 1300 && z >= 660 && z < 3150;
const groupOf = (p, id) => p.groups.find((g) => g.area.id === id);

test('R1 heights come from the map tags: metres with or without the unit, else 3.3 m a floor', () => {
  assert.equal(metres('122'), 122);
  assert.equal(metres('110 m'), 110);
  assert.equal(heightOf({ height: '62' }), 62);
  assert.equal(heightOf({ 'building:levels': '10' }), 33);
  assert.equal(heightOf({ building: 'yes' }), null);
});

test('R2 the named resorts stand at their real heights', () => {
  const p = plan(all, mine, new Set());
  for (const [id, lo, hi] of [
    ['way/27858550', 140, 150], // Mandalay Bay, 480 ft
    ['way/27858544', 105, 115], // Luxor, 357 ft
    ['relation/8086330', 75, 82], // Excalibur, 261 ft
    ['way/691478555', 65, 72], // Allegiant Stadium
    ['way/52194829', 160, 172], // Waldorf Astoria, 560 ft
    ['way/134930092', 178, 186], // Aria, 600 ft
    ['way/115661793', 155, 182], // New York-New York, 529 ft
    ['way/116770006', 85, 92], // MGM Grand, 292 ft
    ['way/27831695', 105, 115], // Park MGM, 361 ft
    ['way/364489406', 40, 46], // T-Mobile Arena, 145 ft
  ]) {
    const g = groupOf(p, id);
    assert.ok(g, `${id} is planned`);
    assert.ok(g.top >= lo && g.top <= hi, `${id} top ${g.top}`);
    assert.ok(g.top >= TALL_M);
  }
});

test('R3 a hero id takes its outline out of the generic builder, and nothing is planned twice', () => {
  const full = plan(all, mine, new Set());
  const without = plan(all, mine, new Set(['way/27858544']));
  assert.equal(groupOf(without, 'way/27858544'), undefined);
  assert.ok(!without.generic.some((a) => a.id === 'way/27858544'));
  assert.equal(without.groups.length, full.groups.length - 1);
  const ids = [...full.groups.map((g) => g.area.id), ...full.groups.flatMap((g) => g.parts.map((a) => a.id)), ...full.generic.map((a) => a.id)];
  assert.equal(new Set(ids).size, ids.length);
});

test('R4 the geometry is finite, indexed inside its own arrays, and the same every run', () => {
  const p = plan(all, mine, new Set());
  const a = build(p.groups, [0, 2300]);
  const b = build(plan(all, mine, new Set()).groups, [0, 2300]);
  assert.equal(JSON.stringify([...a.parts.entries()]), JSON.stringify([...b.parts.entries()]));
  assert.ok(a.signs.some((s) => s.spec.text === 'MANDALAY BAY'));
  assert.ok(a.signs.some((s) => s.spec.text === 'LUXOR'));
  for (const [key, m] of a.parts) {
    const n = m.pos.length / 3;
    assert.ok(n > 0, `${key} has vertices`);
    assert.ok(m.pos.every(Number.isFinite) && m.nrm.every(Number.isFinite) && m.uv.every(Number.isFinite) && m.col.every(Number.isFinite), `${key} is finite`);
    assert.ok(m.idx.every((i) => i >= 0 && i < n), `${key} indices`);
    assert.equal(m.nrm.length, m.pos.length);
    assert.equal(m.col.length, m.pos.length);
    assert.equal(m.uv.length / 2, n);
  }
});

// north of Harmon (only drawn with ?map=real): the two southern cells that reach there and the middle of the Strip
const north = new Map();
for (const [area, pick] of [['south', /n\+02/], ['strip', /^e[+-]/], ['strat', /^e[+-]/]]) {
  const dir = path.join(ROOT, 'data', 'osm', 'areas', area);
  for (const f of fs.readdirSync(dir).filter((f) => pick.test(f)).sort()) for (const a of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).areas) north.set(a.id, a);
}
const northPlan = () => plan([...north.values()], (x, z) => x >= -1500 && x < 1300 && z >= -3300 && z < 660, new Set());

test('R5 Harmon to Wynn and Encore: the landmarks stand, at their real heights', () => {
  const p = northPlan();
  for (const [id, lo, hi] of [
    ['way/27831699', 165, 165], // Paris's Eiffel Tower, 540 ft
    ['way/976405284', 110, 114], // Sphere, 366 ft
    ['way/25723909', 150, 158], // Bellagio
    ['way/205501268', 180, 195], // Wynn, 614 ft
    ['way/27910891', 188, 196], // Encore, 631 ft
    ['way/30424125', 190, 200], // Palazzo, 642 ft
    ['way/134068318', 220, 228], // Fontainebleau, 735 ft
    ['way/972129019', 200, 210], // Resorts World, 673 ft
  ]) {
    const g = groupOf(p, id);
    assert.ok(g, `${id} is planned`);
    assert.ok(g.top >= lo && g.top <= hi, `${id} top ${g.top}`);
  }
});

test('R6 every resort in the table is an outline in the map data', () => {
  const known = new Set([...all.map((a) => a.id), ...north.keys()]);
  assert.deepEqual(Object.keys(RESORTS).filter((id) => !known.has(id)), []);
});

test('R7 one thin turret does not flatten the outline it stands on (Bellagio)', () => {
  const g = groupOf(northPlan(), 'way/25723909');
  // the hotel's own outline (about 9,100 m2) is what stands 120 m high, not only the turret on it
  const area = (r) => Math.abs(r.reduce((sum, [x, z], i) => sum + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;
  const roofs = build([g], [-460, -100]).footprints.filter((f) => f.top >= 119 && f.top <= 121).map((f) => area(f.poly.o));
  assert.ok(Math.max(0, ...roofs) > 8000, `roof areas at 120 m: ${roofs.map(Math.round)}`);
});

test('R8 every outline a landmark claims is in the map data', () => {
  const known = new Set([...all.map((a) => a.id), ...north.keys()]);
  const town = 'data/osm/areas/downtown';
  for (const c of fs.readdirSync(town)) for (const a of JSON.parse(fs.readFileSync(`${town}/${c}`, 'utf8')).areas ?? []) known.add(a.id);
  for (const a of LOST_BUILDINGS) known.add(a.id); // (what fell between two downloads)
  assert.ok(HERO_IDS.size > 0);
  assert.deepEqual([...HERO_IDS].filter((id) => !known.has(id)), []);
});

test('a wall two solids share is drawn once', async () => {
  const { ownStretches } = await import('../../src/world/realBuildings.ts');
  const tower = [[10, 0], [20, 0], [20, 10], [10, 10]];
  const round = (l) => l.map((s) => s.map((v) => Math.round(v * 100) / 100));
  // the podium's wall runs along the tower's: only its two ends are its own
  assert.deepEqual(round(ownStretches([0, 0], [30, 0], [tower])), [[0, 10], [20, 30]]);
  // the other way round it is the wall of whoever stands against it, and stays
  assert.deepEqual(round(ownStretches([30, 0], [0, 0], [tower])), [[0, 30]]);
  // a wall a hand away is another wall
  assert.deepEqual(round(ownStretches([0, -0.1], [30, -0.1], [tower])), [[0, 30]]);
  // the same outline twice: nothing left of the second
  assert.deepEqual(ownStretches(tower[0], tower[1], [tower]), []);
});

test('nor one that two buildings share, and a building inside another is not built', () => {
  const square = (x0, x1, z0, z1) => [{ o: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h: [] }];
  const mall = { id: 'way/1', k: 'building', tags: { name: 'Mall', building: 'retail', height: '30' }, polys: square(0, 60, 0, 40) };
  const tower = { id: 'way/2', k: 'building', tags: { name: 'Tower', building: 'apartments', height: '100' }, polys: square(20, 40, 0, 20) };
  const theatre = { id: 'way/3', k: 'building', tags: { building: 'theatre' }, polys: square(45, 60, 25, 40) };
  const kiosk = { id: 'way/4', k: 'building', tags: { building: 'yes' }, polys: square(55, 70, 30, 38) };
  const p = plan([mall, tower, theatre, kiosk], () => true, new Set());
  assert.deepEqual(p.generic.map((a) => a.id), ['way/4'], 'the theatre is swallowed, what sticks out is not');
  // the wall on the line z = 0: 40 m of the mall 30 high and 20 m of the tower 100 high, without their parapets
  const area = (groups) => {
    let sum = 0;
    for (const [key, q] of build(groups, [0, 0]).parts) {
      if (key !== 'facade' && key !== 'glass') continue;
      for (let i = 0; i < q.idx.length; i += 3) {
        const v = [0, 1, 2].map((k) => q.idx[i + k] * 3).map((k) => [q.pos[k], q.pos[k + 1], q.pos[k + 2]]);
        if (v.some((c) => Math.abs(c[2]) > 0.01)) continue;
        sum += Math.abs((v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1])) / 2;
      }
    }
    return Math.round(sum);
  };
  assert.equal(area(p.groups), 40 * 30 + 20 * 100);
});
