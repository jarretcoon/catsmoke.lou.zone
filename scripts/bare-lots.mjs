// Works out the bare lots along the Boulevard from the map (vacant land and building sites, data/osm/areas) and writes data/street/lots.json: each lot's
// outline, and what is mapped on it or against it (buildings, car parks, water), so that nothing src/districts/bareLots.district.ts puts there stands in them.
//   node scripts/bare-lots.mjs [--list]
import fs from 'node:fs';
import path from 'node:path';
import { centroid, inRing, polyArea } from '../src/world/buildingGen.ts';
import { nearestBoulevard } from '../src/world/boulevardLine.ts';

const AREAS = 'data/osm/areas';
/** Lots that have a district of their own. */
const BY_HAND = new Set(['way/698245953']); // the Athletics' ballpark
const KINDS = { construction: 'works', brownfield: 'vacant', greenfield: 'vacant' };
const ACRE = 4046.86;

const all = new Map();
for (const dir of fs.readdirSync(AREAS)) for (const f of fs.readdirSync(path.join(AREAS, dir))) for (const a of JSON.parse(fs.readFileSync(path.join(AREAS, dir, f), 'utf8')).areas ?? []) all.set(a.id, a);
const round = (ring) => ring.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
const box = (ring) => [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))];

const lots = [];
for (const a of [...all.values()].sort((p, q) => (p.id < q.id ? -1 : 1))) {
  const kind = a.k === 'dirt' ? KINDS[a.cls] : undefined;
  if (!kind || BY_HAND.has(a.id)) continue;
  const out = a.polys[0].o;
  const acres = polyArea(a.polys[0]) / ACRE;
  if (acres < 0.4 || Math.min(...out.map(([x, z]) => nearestBoulevard(x, z).d)) > 260) continue;
  const [x0, x1, z0, z1] = box(out);
  const no = [];
  for (const o of all.values()) {
    if (!['building', 'part', 'parking', 'water', 'pitch'].includes(o.k) || o.k === 'part') continue;
    for (const p of o.polys) {
      const [u0, u1, v0, v1] = box(p.o);
      if (u1 < x0 - 6 || u0 > x1 + 6 || v1 < z0 - 6 || v0 > z1 + 6) continue;
      if (p.o.some((q) => inRing(q, out)) || out.some((q) => inRing(q, p.o)) || Math.min(...p.o.map(([x, z]) => Math.max(x0 - x, x - x1, z0 - z, z - z1))) < 6) no.push(round(p.o));
    }
  }
  lots.push({ id: a.id, kind, acres: Math.round(acres * 10) / 10, name: a.tags.name ?? '', out: round(out), no });
}
if (process.argv.includes('--list')) for (const l of lots) console.log(l.id, l.kind, l.acres, l.name, centroid(l.out).map(Math.round).join(','), 'outline', l.out.length, 'kept clear', l.no.length);
else {
  fs.writeFileSync('data/street/lots.json', `[\n${lots.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
  console.log(`${lots.length} lots`);
}
