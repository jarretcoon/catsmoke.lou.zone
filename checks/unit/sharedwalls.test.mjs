// No wall or roof of the city is drawn twice in one plane: two faces in one place flicker into speckles from every distance.
// (The map has some buildings twice, towers that share their podium's wall, and buildings two of our own builders both think are theirs.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { elongation, hash32, lookOf, polyArea, rng } from '../../src/world/buildingGen.ts';
import { heightOf, plan } from '../../src/world/realBuildings.ts';

const seen = new Map();
for (const d of fs.readdirSync('data/osm/areas')) for (const f of fs.readdirSync(path.join('data/osm/areas', d))) {
  for (const a of JSON.parse(fs.readFileSync(path.join('data/osm/areas', d, f), 'utf8')).areas ?? []) if (!seen.has(a.id)) seen.set(a.id, a);
}
const drawn = plan([...seen.values()], () => true, HERO_IDS);
const all = drawn.groups.map((g) => ({ a: g.area, top: g.height }));
for (const a of drawn.generic) {
  const look = lookOf(a, a.polys.reduce((s, p) => s + polyArea(p), 0), elongation(a.polys[0].o), rng(hash32(a.id)));
  all.push({ a, top: heightOf(a.tags) ?? look.height, gable: look.gable });
}
const label = ({ a }) => `${a.id} ${a.tags.name ?? a.tags.building ?? ''}`;
const signed = (r) => r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0);
const inRing = (x, z, r) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};
const within = (x, z, a) => a.polys.some((p) => inRing(x, z, p.o) && !p.h.some((h) => inRing(x, z, h)));

test('no two buildings have a wall in one plane, facing the same way', () => {
  const C = 24;
  const cells = new Map();
  for (const b of all) for (const p of b.a.polys) {
    const flip = signed(p.o) < 0;
    p.o.forEach((q, i) => {
      const r = p.o[(i + 1) % p.o.length];
      const [u, v] = flip ? [r, q] : [q, r];
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]);
      if (l < 2) return;
      const e = { b, u, v, l, dx: (v[0] - u[0]) / l, dz: (v[1] - u[1]) / l };
      for (let x = Math.floor((Math.min(u[0], v[0]) - 0.1) / C); x <= Math.floor((Math.max(u[0], v[0]) + 0.1) / C); x++)
        for (let z = Math.floor((Math.min(u[1], v[1]) - 0.1) / C); z <= Math.floor((Math.max(u[1], v[1]) + 0.1) / C); z++) cells.set(`${x},${z}`, [...(cells.get(`${x},${z}`) ?? []), e]);
    });
  }
  const bad = new Set();
  for (const list of cells.values()) list.forEach((e, i) => {
    for (const f of list.slice(i + 1)) {
      if (e.b === f.b || e.dx * f.dx + e.dz * f.dz < 0.9998) continue;
      const off = (q) => Math.abs((q[0] - e.u[0]) * -e.dz + (q[1] - e.u[1]) * e.dx);
      const along = (q) => (q[0] - e.u[0]) * e.dx + (q[1] - e.u[1]) * e.dz;
      if (off(f.u) < 0.04 && off(f.v) < 0.04 && Math.min(e.l, along(f.v)) - Math.max(0, along(f.u)) > 1.5) bad.add([label(e.b), label(f.b)].sort().join(' and '));
    }
  });
  assert.deepEqual([...bad], []);
});

test('what is tucked in is smaller than the map has it, by a hand and not by a room', () => {
  for (const b of all) {
    const map = seen.get(b.a.id).polys.reduce((s, p) => s + polyArea(p), 0);
    const now = b.a.polys.reduce((s, p) => s + polyArea(p), 0);
    assert.ok(now <= map + 1e-6 && now > map * 0.93 - 1, `${label(b)}: ${Math.round(now)} of ${Math.round(map)} m2`);
  }
});

test('no two roofs lie in one plane over the same ground', () => {
  const C = 40;
  const cells = new Map();
  for (const b of all) for (const p of b.a.polys) {
    const [xs, zs] = [p.o.map((q) => q[0]), p.o.map((q) => q[1])];
    for (let x = Math.floor(Math.min(...xs) / C); x <= Math.floor(Math.max(...xs) / C); x++) for (let z = Math.floor(Math.min(...zs) / C); z <= Math.floor(Math.max(...zs) / C); z++) cells.set(`${x},${z}`, (cells.get(`${x},${z}`) ?? new Set()).add(b));
  }
  const over = new Map();
  for (const [key, set] of cells) {
    const [cx, cz] = key.split(',').map((v) => Number(v) * C);
    const list = [...set];
    list.forEach((p, i) => {
      for (const q of list.slice(i + 1)) {
        if (Math.abs(p.top - q.top) > 0.04 || p.gable || q.gable) continue;
        let n = 0;
        for (let x = cx + 0.5; x < cx + C; x++) for (let z = cz + 0.5; z < cz + C; z++) if (within(x, z, p.a) && within(x, z, q.a)) n++;
        if (n) over.set(`${label(p)} and ${label(q)}`, (over.get(`${label(p)} and ${label(q)}`) ?? 0) + n);
      }
    });
  }
  assert.deepEqual([...over].filter(([, n]) => n > 4).map(([k, n]) => `${k}: ${n} m2`), []);
});
