// The blocks of stalls in the valley's shopping centers and casino lots (scripts/metro-stalls.mjs), and that the map's files have them where cars can stand.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { schoolGrounds, stallBlocks } from '../../scripts/metro-stalls.mjs';
import { areasOf, TILE_M } from '../../src/metro/cells.ts';
import { keptGround } from '../../src/metro/valleyIds.ts';
import { centroid, polyArea, ringsAt } from '../../src/world/buildingGen.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const rect = (x, z, w, d, a = 0) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + p * Math.cos(a) - q * Math.sin(a), z + p * Math.sin(a) + q * Math.cos(a)]);
const sides = (r) => [Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1])];
const within = (p, r) => { let v = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) v = !v; return v; };
/** Points a metre in from a block's rim, all the way round, and its middle. */
const probes = (r) => { const m = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2]; const l = [m]; r.forEach((p, i) => { const q = r[(i + 1) % 4]; for (let k = 0; k < 8; k++) { const x = p[0] + ((q[0] - p[0]) * k) / 8; const z = p[1] + ((q[1] - p[1]) * k) / 8; const d = Math.hypot(m[0] - x, m[1] - z); l.push([x + (m[0] - x) / d, z + (m[1] - z) / d]); } }); return l; };

test('blocks fill the land beside a building, squared up with it, and keep off its walls and the drive', () => {
  for (const a of [0, 0.3, 1.1]) {
    const [land, shop] = [rect(100, 100, 100, 70, a), rect(100, 100, 40, 15, a)];
    const drive = [[100 - 100 * Math.cos(a) - 40 * -Math.sin(a), 100 - 100 * Math.sin(a) - 40 * Math.cos(a)], [100 + 100 * Math.cos(a) - 40 * -Math.sin(a), 100 + 100 * Math.sin(a) - 40 * Math.cos(a)]];
    const blocks = stallBlocks(land, [Math.cos(a), Math.sin(a)], [[shop, 5]], [[drive, 4]]);
    assert.ok(blocks.length >= 2 && blocks.length < 20, `${blocks.length} at ${a}`);
    const m2 = blocks.reduce((s, b) => s + sides(b)[0] * sides(b)[1], 0);
    assert.ok(m2 > 0.35 * 200 * 140, `${Math.round(m2)} m2 at ${a}`);
    for (const b of blocks) {
      const [w, d] = sides(b);
      assert.ok(Math.min(w, d) > 15.9 && Math.max(w, d) > 23.9 && Math.max(w, d) < 104.1, `${w} x ${d}`);
      for (const p of probes(b)) assert.ok(within(p, land) && !within(p, shop), `${p} at ${a}`);
    }
  }
  assert.equal(stallBlocks(rect(0, 0, 7, 60), [1, 0], [], []).length, 0, 'too narrow for a car and its aisle');
});

test('the valley has them, none in a building, on another car park or on ground a casino keeps for its pool, and South Point has its own', () => {
  let n = 0;
  let south = 0;
  for (const f of fs.readdirSync('data/metro').filter((q) => /^c-?\d+_-?\d+\.json$/.test(q))) {
    const areas = areasOf(JSON.parse(fs.readFileSync(`data/metro/${f}`, 'utf8')));
    const stalls = areas.filter((a) => a.id.startsWith('stalls/'));
    if (!stalls.length) continue;
    const shut = ringsAt(areas.filter((a) => ['building', 'part', 'parking', 'water', 'pitch'].includes(a.k) && !a.id.startsWith('stalls/')).flatMap((a) => a.polys.map((p) => p.o)));
    for (const a of stalls) {
      n++;
      const o = a.polys[0].o;
      assert.equal(o.length, 4);
      for (const [x, z] of probes(o)) assert.ok(!shut(x, z) && !keptGround(x, z), `${a.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      if (Math.hypot(o[0][0] + 364, o[0][1] - 11474) < 420) south++;
    }
  }
  assert.ok(n > 700 && n < 1400, `${n}`);
  assert.ok(south >= 10, `${south} by South Point`);
});

test('a car park that reaches over a square’s border has its cars and lamps too', async () => {
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const file = JSON.parse(fs.readFileSync('data/metro/c-1_3.json', 'utf8'));
  const tile = ([x, z]) => `${Math.floor(x / TILE_M)} ${Math.floor(z / TILE_M)}`;
  // the biggest of those whose first corner is not where its middle is
  const [lot] = areasOf(file).filter((a) => a.k === 'parking' && a.cls === 'surface' && a.polys.length === 1 && !a.polys[0].h.length && tile(a.polys[0].o[0]) !== tile(centroid(a.polys[0].o))).sort((p, q) => polyArea(q.polys[0]) - polyArea(p.polys[0]));
  const { o } = lot.polys[0];
  const [mx, mz] = centroid(o);
  const d = game.townRows(file, index, game.lanesOf([game.streetsOf(file)])).find((r) => mx >= r.bounds.minX && mx < r.bounds.maxX && mz >= r.bounds.minZ && mz < r.bounds.maxZ && Math.floor(r.origin.x / TILE_M) === Math.floor(mx / TILE_M) && Math.floor(r.origin.z / TILE_M) === Math.floor(mz / TILE_M));
  const b = new game.DistrictBuilder(new THREE.Scene(), { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: 0 }, true);
  for (const _ of d.build(b)) void _;
  const cars = b.colliders.filter((c) => c.topY > 1 && c.topY < 3 && within([(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2], o)).length;
  assert.ok(cars > polyArea(lot.polys[0]) / 400, `${cars} cars on ${Math.round(polyArea(lot.polys[0]))} m2 of ${lot.id}`);
});

test('a school without them gets a ball field, a car park, courts and lawns, apart from each other and within their blocks; one that has them on the map does not', () => {
  const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const blocks = [box(0, 110, 0, 70), box(0, 40, 80, 140), box(50, 110, 80, 114), box(0, 30, 150, 190)];
  const laid = schoolGrounds(blocks, { field: false, lot: false, court: false });
  assert.deepEqual(laid.map(([k, , t]) => t.sport ?? k), ['grass', 'soccer', 'parking', 'basketball', 'basketball', 'basketball', 'grass']);
  for (const [, , , o] of laid) assert.ok(blocks.some((b) => o.every(([x, z]) => x >= b[0][0] - 0.01 && x <= b[2][0] + 0.01 && z >= b[0][1] - 0.01 && z <= b[2][1] + 0.01)));
  const courts = laid.filter(([, , t]) => t.sport === 'basketball').map(([, , , o]) => o[0][0]);
  assert.ok(courts[1] - courts[0] > 17 && courts[2] - courts[1] > 17, 'the courts lie side by side');
  assert.deepEqual(schoolGrounds(blocks, { field: true, lot: true, court: true }).map(([k]) => k), ['grass', 'grass', 'grass', 'grass']);
});

test('a lot’s planted border does not grow through the stalls of the lot over the line', async () => {
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const file = JSON.parse(fs.readFileSync('data/metro/c-1_3.json', 'utf8'));
  const rings = (want) => ringsAt(areasOf(file).filter((a) => want(a.k)).flatMap((a) => a.polys.map((p) => p.o)));
  const [stalls, other] = [rings((k) => k === 'parking'), rings((k) => k !== 'parking' && k !== 'yard')];
  const [all, bad] = [new Set(), new Set()];
  for (const d of game.townRows(file, index, game.lanesOf([game.streetsOf(file)]))) {
    const b = new game.DistrictBuilder(new THREE.Scene(), { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: 0 }, true);
    for (const _ of d.build(b)) void _;
    b.root.traverse((o) => {
      if (o.name !== 'paint') return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0.9 || p.getY(i) < 0.02) continue;
        const [x, z] = [p.getX(i) + d.origin.x, p.getZ(i) + d.origin.z];
        const at = `${Math.round(x)},${Math.round(z)}`;
        all.add(at);
        if (stalls(x, z) && !other(x, z)) bad.add(at);
      }
    });
  }
  assert.ok(all.size > 8000, `${all.size}`);
  assert.ok(bad.size < 40, `${bad.size} square metres of stalls with a plant in them: ${[...bad].slice(0, 5).join(' ')}`);
});
