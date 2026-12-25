// The Downtown Las Vegas Events Center (src/districts/eventsCenterPlan.ts, heroEventsCenter.district.ts): inside its curbs, no piece inside another, a menu
// and room to stand at every counter, both gates open, and the ways up to the stage and the VIP deck real ones.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';
import * as P from '../../src/districts/eventsCenterPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { localChunks } from '../../src/districts/stripTiles.ts';
import { pavedLines } from '../../src/world/roadgen/build.ts';

const DIR = 'data/osm/chunks/downtown';
const sets = fs.readdirSync(DIR).filter((f) => /^e.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8')));
const lines = pavedLines([{ id: 'downtown', chunks: localChunks({ id: 'q', x0: 2400, x1: 2650, z0: -6100, z1: -5850 }, sets) }], [2420, -6080, 2630, -5870]);
/** Metres from the nearest pavement; under nought is on it. */
const off = (x, z) => Math.min(...lines.map(([ax, az, bx, bz, half]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) - half;
}));

const boxes = [
  ...P.STANDS.map((s) => [s.name, s.u0, s.u1, s.v0, s.v1]),
  ...P.SHEDS.map(([a, b, c, d], i) => [`shed ${i}`, a, b, c, d]),
  ['stage', P.STAGE_STEPS[0].u0, P.STAGE_STEPS[1].u1, P.STAGE.v0 - 1.5, P.STAGE.v1],
  ['deck', P.VIP_STAIRS[0].u0, P.VIP_STAIRS[1].u1, P.VIP.v0, P.VIP.v1],
  ['desk', P.DESK.u - P.DESK.half, P.DESK.u + P.DESK.half, P.DESK.v - P.DESK.half, P.DESK.v + P.DESK.half],
  ['toilets', P.TOILETS.u - 0.7, P.TOILETS.u + 0.7, P.TOILETS.v0 - 0.6, P.TOILETS.v0 + (P.TOILETS.n - 0.5) * P.TOILETS.step],
  ...P.MASTS.map(([u, v], i) => [`mast ${i}`, u - 0.7, u + 0.7, v - 0.7, v + 0.7]),
  ...P.TABLES.map(([u, v], i) => [`table ${i}`, u - 0.4, u + 0.4, v - 0.4, v + 0.4]),
];

test('EC1 the fence and everything in it keep off the streets', () => {
  assert.ok(lines.length > 8, 'the streets round it are there');
  const bad = [];
  for (const [p, q] of P.FENCES) for (let i = 0; i <= 20; i++) {
    const at = P.world(p[0] + ((q[0] - p[0]) * i) / 20, p[1] + ((q[1] - p[1]) * i) / 20);
    if (off(...at) < 0.6) bad.push(`fence at ${at.map((v) => v.toFixed(1))}: ${off(...at).toFixed(2)} m`);
  }
  for (const [name, u0, u1, v0, v1] of boxes) for (const u of [u0, u1]) for (const v of [v0, v1]) if (u < 2 || u > 97.4 || v < 2 || v > 122) bad.push(`${name} stands in the fence`);
  assert.deepEqual(bad, []);
});

test('EC2 no piece stands inside another, and the outlines built by hand are left out of the plain ones', () => {
  const bad = [];
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (a[1] < b[2] && b[1] < a[2] && a[3] < b[4] && b[3] < a[4]) bad.push(`${a[0]} in ${b[0]}`); }));
  assert.deepEqual(bad, []);
  assert.deepEqual(P.IDS.filter((id) => !HERO_IDS.has(id)), []);
});

test('EC3 menus at every counter, both gates open, and up to the stage and the deck a step at a time', async () => {
  const out = await solidsOf(['heroEventsCenter'], '?district=downtown&map=real', ['shopCatalogs.ts']);
  const b = out.builders.get('hero-events-center');
  const solids = out.get('hero-events-center');
  const hit = (x, y, z, r) => solids.find((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && c.minY < y + 0.5 && c.topY > y + 0.35);
  const names = b.shopSpots.map((s) => s.label);
  for (const s of P.STANDS) assert.ok(names.includes(s.name), `${s.name} has nobody at the counter`);
  const bad = [];
  for (const s of b.shopSpots) {
    assert.ok(s.catalog, `${s.label} sells something`);
    for (const p of [s.position, s.end]) if (hit(p.x, p.y, p.z, 0.2)) bad.push(`${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
  for (const [name, [p, q], du] of [['east', P.GATE_AT.east, 4], ['west', P.GATE_AT.west, -4]]) {
    const v = (p[1] + q[1]) / 2;
    for (let i = -8; i <= 8; i++) { const [x, z] = P.world(p[0] + (du * i) / 8, v); if (hit(x, 0, z, 0.3)) bad.push(`the ${name} gate is shut at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  }
  // but the fence between them holds
  const walls = b.raised.flatMap((r) => Array.from({ length: r.walls.length / 9 }, (_, i) => [...r.walls].slice(i * 9, i * 9 + 9)));
  for (const [p, q] of P.FENCES) {
    const ends = [...P.world(...p), ...P.world(...q)];
    assert.ok(walls.some((w) => ends.every((v, i) => Math.abs(v - w[i]) < 0.01) && w[5] === 0 && w[6] > 2), `the fence from ${p} is solid`);
  }
  assert.deepEqual(bad, []);
  const climb = (what, from, to, top) => {
    let y = 0;
    for (let i = 0; i <= 60; i++) {
      const [x, z] = P.world(from[0] + ((to[0] - from[0]) * i) / 60, from[1] + ((to[1] - from[1]) * i) / 60);
      const under = solids.filter((c) => x > c.minX - 0.03 && x < c.maxX + 0.03 && z > c.minZ - 0.03 && z < c.maxZ + 0.03);
      const floor = Math.max(0, ...under.filter((c) => c.topY <= y + 0.5).map((c) => c.topY));
      const wall = under.find((c) => c.minY < floor + 1 && c.topY > floor + 0.5);
      assert.ok(!wall, `${what} runs into something at step ${i}: ${wall && [wall.minY, wall.topY]}`);
      y = floor;
    }
    assert.ok(Math.abs(y - top) < 0.02, `${what} ends at ${y}`);
  };
  for (const s of P.STAGE_STEPS) climb('the way onto the stage', [(s.u0 + s.u1) / 2, P.STAGE.v1 - 7.4], [(s.u0 + s.u1) / 2, P.STAGE.v1 - 2], P.STAGE.top);
  for (const s of P.VIP_STAIRS) climb('the way up to the deck', [s.up === 1 ? s.u0 - 0.8 : s.u1 + 0.8, P.VIP.v0 + 1.7], [s.up === 1 ? s.u1 + 1 : s.u0 - 1, P.VIP.v0 + 1.7], P.VIP.floor);
});
