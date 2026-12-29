// The planting at the resort fronts (src/districts/planting.district.ts): every plant stands clear of the mapped buildings, water and roads,
// and mandalay's palm row keeps its ground. Pure data.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ARIA_BASE, HALL, MAIN, SPA, THEATER } from '../../src/districts/ariaBasePlan.ts';
import { PLANTING } from '../../src/districts/plantingPlan.ts';
import { createHeroLoader } from '../../src/streaming/heroLoader.ts';

const all = PLANTING.flatMap(([name, plan]) => {
  const out = [];
  for (let i = 0; i < plan.length; i += 4) out.push({ name, kind: plan[i], x: plan[i + 1], z: plan[i + 2], size: plan[i + 3] });
  return out;
});

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};

const files = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((f) => /e[+-]\d+_n[+-]\d+\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));

test('the plan is whole quadruples of known kinds, with sensible heights', () => {
  assert.ok(all.length > 1500 && all.length < 6500, `${all.length} plants`);
  for (const [, plan] of PLANTING) assert.equal(plan.length % 4, 0);
  assert.equal(new Set(PLANTING.map(([n]) => n)).size, PLANTING.length);
  for (const p of all) {
    assert.ok(Number.isInteger(p.kind) && p.kind >= 0 && p.kind <= 7);
    if (p.kind <= 4) assert.ok(p.size >= 4 && p.size <= 17, `${p.name} ${p.x},${p.z} is ${p.size} m tall`);
  }
});

test('nothing is planted in a mapped building or in water', () => {
  // the map has one outline round all of ARIA, its pool garden too: there the walls that the game builds count instead
  const rings = files('data/osm/areas').flatMap((d) => d.areas.filter((a) => (a.k === 'building' || a.k === 'water') && !ARIA_BASE.ways.includes(a.id)).flatMap((a) => a.polys.map((p) => p.o)));
  rings.push(MAIN, SPA, HALL, THEATER);
  const boxed = rings.map((r) => ({ r, x0: Math.min(...r.map((q) => q[0])), x1: Math.max(...r.map((q) => q[0])), z0: Math.min(...r.map((q) => q[1])), z1: Math.max(...r.map((q) => q[1])) }));
  const hit = all.filter((p) => boxed.some((b) => p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1 && inside(b.r, p.x, p.z)));
  assert.deepEqual(hit.slice(0, 5), []);
});

test('nothing stands on a carriageway', () => {
  // (a tunnel below the ground, like the delivery road under ARIA's garden, is nobody's way up here)
  const segs = files('data/osm/chunks').flatMap((d) => d.ways.filter((w) => w.k === 'road' && !(w.tags?.tunnel === 'yes' && Number(w.tags?.layer) < 0)).flatMap((w) => w.pts.slice(1).map((b, i) => [w.pts[i], b])));
  const near = all.filter((p) =>
    segs.some(([[ax, az], [bx, bz]]) => {
      if (Math.min(ax, bx) > p.x + 3 || Math.max(ax, bx) < p.x - 3 || Math.min(az, bz) > p.z + 3 || Math.max(az, bz) < p.z - 3) return false;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
      return Math.hypot(p.x - ax - t * (bx - ax), p.z - az - t * (bz - az)) < 3;
    }),
  );
  assert.deepEqual(near.slice(0, 5), []);
});

test("the Boulevard's palm row keeps its ground", () => {
  assert.deepEqual(all.filter((p) => p.z > 650 && p.z < 3160 && Math.abs(p.x + 55) < 4.5), []);
});

test('every lab flag still names one district file', () => {
  // a view file is <flag>.json or <flag>-<anything>.json, and the flag must mean one file: `strip` is a whole name, so stripRoads may start with it (heroLoader.ts)
  const files = readdirSync('src/districts').filter((n) => n.endsWith('.district.ts'));
  const loader = createHeroLoader(Object.fromEntries(files.map((n) => [`src/districts/${n}`, async () => ({ register: () => [] })])), {});
  const flags = readdirSync('checks/rebuild-lab').map((n) => n.replace(/\.json$/, '').split('-')[0]);
  assert.deepEqual(flags.filter((flag) => loader.find(flag) === null), []);
});
