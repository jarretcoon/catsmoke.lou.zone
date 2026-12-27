// The Mandalay Bay Convention Center (src/districts/bayCenterPlan.ts, heroBayCenter.district.ts): on its mapped outline, off the roads, its doors within reach, the
// stair one Lou can climb to the trucks' deck, and the solar fields on the roofs and not over their edges. And lawns, which were one flat green along the Boulevard
// south of Mandalay Bay, are grass everywhere.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as C from '../../src/districts/bayCenterPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { addGround, groundLook } from '../../src/world/buildingGen.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';

const off = ([x, z], [ax, az], [bx, bz]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const inside = (ring, x, z) => ring.reduce((h, [ax, az], i) => {
  const [bx, bz] = ring[(i + ring.length - 1) % ring.length];
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !h : h;
}, false);
const out = await solidsOf(['heroBayCenter', 'heroStands'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(C.CENTER.id);
const solids = out.get(C.CENTER.id);
const booth = out.get('hero-stand-shark-reef') ?? [];
const hit = (x, z, r, feet = 0) => [...solids, ...booth].some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < feet + 0.9 && c.topY > feet + 0.3);

test('BC1 the three blocks follow the map’s outline, turn the same way, and nobody draws them twice', () => {
  for (const id of C.CENTER_IDS) assert.ok(HERO_IDS.has(id), id);
  const mapped = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []).find((a) => a.id === C.CENTER_IDS[0]).polys[0].o;
  const rings = [C.SOUTH, C.NORTH, C.REEF];
  for (const p of mapped) assert.ok(rings.some((r) => r.some((q, i) => off(p, q, r[(i + 1) % r.length]) < 0.6)), `the map's corner ${p} is off every wall`);
  for (const r of rings) assert.ok(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0) > 0);
});

test('BC2 the deck, its columns, the stair, the trailers and the stone stand off the asphalt of every road', () => {
  const at = pavement();
  const { x0, x1, z0, z1 } = C.DECK;
  const S = C.STAIR;
  const things = [
    ...C.COLUMNS.map((p) => ['column', ...p]), ...[x0, (x0 + x1) / 2, x1].flatMap((x) => [z0 + 1, z1].map((z) => ['deck', x, z])),
    ['stair', S.x - (S.n - 1) * S.run - 0.6, S.z1], ['stair', S.x + 1.8, S.z1], ...C.TRAILERS.map((x) => ['trailer', x, z0 + 14.5]),
    ...[-4.4, 0, 4.4].map((u) => ['stone', C.MONUMENT.x + u * Math.cos(C.MONUMENT.yaw), C.MONUMENT.z - u * Math.sin(C.MONUMENT.yaw)]),
  ];
  assert.deepEqual(things.filter(([, x, z]) => at(x, z).length).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`), []);
});

test('BC3 the registration desk and Shark Reef’s door are reached on foot from the drop-off', () => {
  const desk = b.shopSpots.find((s) => s.catalog === 'bay-center').position;
  assert.ok(out.game.CATALOGS['bay-center'].items.length > 3);
  const seen = new Set();
  const line = [[-312, 2886]];
  while (line.length) {
    const [x, z] = line.pop();
    const k = `${x},${z}`;
    if (seen.has(k) || x < -345 || x > -290 || z < 2862 || z > 2935 || hit(x, z, 0.22)) continue;
    seen.add(k);
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) line.push([x + dx, z + dz]);
  }
  for (const [n, x, z] of [['the desk', desk.x, desk.z], ['Shark Reef’s door', -331, 2903]]) assert.ok([...seen].some((k) => { const [u, v] = k.split(',').map(Number); return Math.hypot(u - x, v - z) < 0.8; }), `${n} is out of reach`);
});

test('BC4 he climbs the stair to the deck, step by step, and can walk about up there', () => {
  const S = C.STAIR;
  const z = (S.z0 + S.z1) / 2;
  const top = (x, zz, under) => Math.max(0, ...solids.filter((c) => x > c.minX && x < c.maxX && zz > c.minZ && zz < c.maxZ && c.topY <= under + 0.35).map((c) => c.topY));
  let feet = 0;
  for (let x = S.x - (S.n + 1) * S.run; x < S.x + 0.8; x += 0.1) {
    const y = top(x, z, feet);
    assert.ok(y - feet < 0.3 && y >= feet - 0.01, `at ${x.toFixed(1)} he goes from ${feet.toFixed(2)} to ${y.toFixed(2)}`);
    feet = y;
  }
  assert.ok(Math.abs(feet - C.DECK.y) < 0.01, `he ends at ${feet}`);
  for (let zz = z; zz > C.DECK.z0 + 1; zz -= 0.25) assert.ok(!hit(S.x + 0.8, zz, 0.2, C.DECK.y), `something is in his way at ${zz}`);
});

test('BC5 every field of panels lies on its own roof', () => {
  const roofs = { south: C.SOUTH, north: C.NORTH };
  for (const [x0, x1, z0, z1, on] of C.SOLAR) for (let i = 0; i <= 12; i++) for (const [x, z] of [[x0 + ((x1 - x0) * i) / 12, z0], [x0 + ((x1 - x0) * i) / 12, z1], [x0, z0 + ((z1 - z0) * i) / 12], [x1, z0 + ((z1 - z0) * i) / 12]]) {
    assert.ok(inside(roofs[on], x, z), `${on} roof ends before ${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
});

test('BC6 a lawn has the picture of grass on it, wherever it is laid', () => {
  const lawn = { id: 'x', k: 'grass', cls: 'garden', tags: {}, polys: [{ o: [[0, 0], [16, 0], [16, 16], [0, 16]], h: [] }] };
  const look = groundLook(lawn);
  assert.equal(look.textured, 'grass');
  const parts = new Map();
  addGround(parts, lawn, [0, 0], look, 0);
  const p = parts.get('ground/1/grass');
  assert.ok(Math.max(...p.uv) >= 1.9, 'the picture repeats over it');
  assert.ok(p.col.every((v) => v > 0.99), 'and keeps its own green');
  // and it is drawn over the paving of its layer and under the stones and the next layer
  const kit = fs.readFileSync('src/world/buildingKit.ts', 'utf8');
  const [grass, stones] = [/endsWith\('\/grass'\) \? ([\d.]+)/, /endsWith\('\/gravel'\) \? ([\d.]+)/].map((r) => Number(kit.match(r)?.[1]));
  const brick = Number(fs.readFileSync('src/districts/s2Frontage.ts', 'utf8').match(/BRICK_KEY = 'ground\/([\d.]+)/)[1]) - 1;
  assert.ok(brick < grass && grass < stones && stones < 1, `bricks ${brick}, grass ${grass}, stones ${stones}`);
});
