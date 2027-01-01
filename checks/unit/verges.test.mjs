// The strips between the sidewalks and what is behind them (scripts/verges.mjs): beds of stones or paving where there was bare asphalt, and the landmarks' own ground that stops at the Boulevard.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { verges } from '../../src/districts/verges.ts';
import { nearestBoulevard, thisSideOfTheStrip } from '../../src/world/boulevardLine.ts';
import { centroid, inRing, polyArea } from '../../src/world/buildingGen.ts';
import { streetLines } from '../../src/world/roadgen/build.ts';
import { AREA, CHUNKS } from '../../scripts/edge-map.mjs';

const strips = verges();

test('V1 the file is as the map has it now (run scripts/verges.mjs again)', () => {
  const r = spawnSync(process.execPath, ['--max-old-space-size=5000', 'scripts/verges.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr.split('\n').slice(-4).join('\n'));
});

test('V2 every strip is a whole shape beside a street: none folds over itself, none reaches far from its line', () => {
  const wrong = strips.filter((a) => {
    const o = a.polys[0].o;
    const long = a.line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - a.line[i][0], p[1] - a.line[i][1]), 0);
    const wide = polyArea(a.polys[0]) / Math.max(1, long);
    return o.some((p) => !Number.isFinite(p[0] + p[1])) || !(wide > 0.4 && wide < 9) || o.some((p) => Math.min(...a.line.map((q, i) => { const e = a.line[i + 1] ?? q; const [dx, dz] = [e[0] - q[0], e[1] - q[1]]; const t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - q[0] - dx * t, p[1] - q[1] - dz * t); })) > 9);
  });
  assert.deepEqual(wrong.slice(0, 5).map((a) => [a.id, a.polys[0].o]), []);
  assert.ok(strips.length > 5000);
});

test('V3 a strip begins behind the sidewalk: its middle line is on no street and no walk', () => {
  const squares = new Map();
  for (const l of streetLines([{ id: 'south', chunks: CHUNKS }], AREA)) for (let i = Math.floor(Math.min(l[0], l[2]) / 60) - 1; i <= Math.max(l[0], l[2]) / 60 + 1; i++) for (let j = Math.floor(Math.min(l[1], l[3]) / 60) - 1; j <= Math.max(l[1], l[3]) / 60 + 1; j++) { const k = `${i} ${j}`; (squares.get(k) ?? squares.set(k, []).get(k)).push(l); }
  let [on, all] = [0, 0];
  for (const a of strips) {
    const [p, q] = [a.line[0], a.line[1]];
    const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    all++;
    if ((squares.get(`${Math.floor(x / 60)} ${Math.floor(z / 60)}`) ?? []).some((l) => { const [dx, dz] = [l[2] - l[0], l[3] - l[1]]; const t = Math.max(0, Math.min(1, ((x - l[0]) * dx + (z - l[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - l[0] - dx * t, z - l[1] - dz * t) < l[4] + 0.6; })) on++;
  }
  assert.ok(on < all * 0.02, `${on} of ${all} lie in a street`);
});

test('V4 there are fronts with paving before them downtown, and stones along the side streets; the Boulevard keeps its slabs', () => {
  const near = (x, z, r) => strips.filter((a) => a.line.some((p) => Math.hypot(p[0] - x, p[1] - z) < r));
  assert.ok(near(2924, -6000, 60).filter((a) => a.cls === 'walk').length >= 3, 'the shops of Fremont East');
  assert.ok(near(1428, 47, 90).some((a) => a.cls === 'bed'), 'East Flamingo Road');
  assert.deepEqual(strips.filter((a) => nearestBoulevard(...centroid(a.polys[0].o)).d < 45).map((a) => a.id).slice(0, 5), []);
});

test('V5 a landmark has its ground on its own side of the Boulevard, all of it', () => {
  const box = { x0: 987, x1: 1379, z0: -2662, z1: -2372 }; // the Fontainebleau's: its plain box lay under Sky Las Vegas across the street
  const ring = thisSideOfTheStrip(box, { x: 1200, z: -2500 });
  assert.ok(!inRing([1025, -2640], ring) && !inRing([1000, -2560], ring));
  assert.ok(inRing([1100, -2600], ring) && inRing([1300, -2640], ring) && inRing([1000, -2380], ring));
  assert.equal(thisSideOfTheStrip({ x0: -4, x1: 360, z0: -60, z1: 18 }, { x: 100, z: -20 }).length, 4, 'a place beside it keeps its box');
});
