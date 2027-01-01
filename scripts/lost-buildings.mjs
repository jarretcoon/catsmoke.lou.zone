// The real buildings that fell between the hand-built map's own downloads and the valley's: they stand on the hand-built ground, so the valley leaves them out, and the downloads end a
// few yards short of them or were made before anybody had drawn them. Writes data/street/lost-buildings.json; src/districts/lostGround.ts gives them to the districts.
//
//   node --max-old-space-size=9000 scripts/lost-buildings.mjs <folder with the valley's extracts: buildings_00.json and on (metro-extract.mjs)>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ownsGround } from '../src/districts/heroIds.ts';
import { byHand } from '../src/districts/landmarkSolids.ts';
import { areasOf, homesOf } from '../src/metro/cells.ts';
import { centroid, inRing, polyArea } from '../src/world/buildingGen.ts';
import { AREAS, onGround } from './edge-map.mjs';
import { loadFrame, toWorld } from './osm-frame.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LEAST_M2 = 60;
/** What a building's look goes by (buildingGen.ts); addresses stay out. */
const TAGS = ['name', 'building:levels', 'height', 'amenity', 'shop', 'tourism', 'office', 'leisure', 'religion', 'parking', 'sport'];
/** The map says no more than 'yes' of them: two of forty-five floors by Karen Avenue, and a church that is a city block. */
const KINDS = { 'way/134679980': 'apartments', 'way/134918082': 'apartments' };
// (the whole block round the Shrine of the Most Holy Redeemer, not a building; and the Monorail's Sahara station, which stands over Paradise Road on its own legs: railLines.ts)
const SKIP = new Set(['way/722990701', 'way/134684475']);

const frame = await loadFrame();
const at = (p) => { const q = toWorld(frame, p.lon, p.lat); return (Array.isArray(q) ? q : [q.x, q.z]).map((v) => Math.round(v * 100) / 100); };
const shut = (g) => { const o = g.map(at); if (o.length > 1 && Math.hypot(o[0][0] - o.at(-1)[0], o[0][1] - o.at(-1)[1]) < 0.02) o.pop(); return o; };
const crosses = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const overlap = (p, q) => inRing(p[0], q) || inRing(q[0], p) || p.some((a, i) => q.some((c, j) => crosses(a, p[(i + 1) % p.length], c, q[(j + 1) % q.length])));

const stands = AREAS.filter((a) => a.k === 'building' && !a.id.startsWith('lost/') && !a.tags.lost);
const homes = [];
for (const f of fs.readdirSync(path.join(ROOT, 'data/metro')).filter((n) => /^c-?\d+_-?\d+\.json$/.test(n))) {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/metro', f), 'utf8'));
  for (const a of areasOf(c)) if (a.k === 'building') stands.push(a);
  for (const h of homesOf(c)) homes.push(h);
}
const have = new Set(stands.map((a) => a.id));
const hand = [...byHand()];
const out = [];
for (const f of fs.readdirSync(process.argv[2]).filter((n) => n.startsWith('buildings_')).sort()) for (const e of JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')).elements) {
  const id = `${e.type}/${e.id}`;
  const g = e.geometry ?? e.members?.find((m) => m.role === 'outer' && m.geometry)?.geometry;
  if (!g?.length || !e.tags || have.has(id) || SKIP.has(id) || ownsGround(id)) continue;
  const o = shut(g);
  const [x, z] = centroid(o);
  if (o.length < 3 || !onGround(x, z)) continue;
  const h = (e.members ?? []).filter((m) => m.role === 'inner' && m.geometry).map((m) => shut(m.geometry)).filter((r) => r.length > 2);
  if (polyArea({ o, h }) < LEAST_M2 || homes.some((q) => Math.hypot(q.x - x, q.z - z) < 4) || hand.some((s) => inRing([s.x, s.z], o))) continue;
  if (stands.some((a) => a.polys.some((p) => Math.abs(p.o[0][0] - x) < 500 && Math.abs(p.o[0][1] - z) < 500 && overlap(p.o, o)))) continue;
  const tags = Object.fromEntries(TAGS.filter((k) => e.tags[k] !== undefined).map((k) => [k, e.tags[k]]));
  out.push({ id, k: 'building', cls: KINDS[id] ?? e.tags.building ?? 'yes', tags: { ...tags, lost: '1' }, polys: [{ o, h }] });
}
out.sort((a, b) => (a.id < b.id ? -1 : 1));
// (one in another's courtyard is outside its walls; one in its walls is a part of it)
const kept = out.filter((a) => !out.some((b) => b !== a && polyArea(b.polys[0]) > polyArea(a.polys[0]) && overlap(a.polys[0].o, b.polys[0].o) && !b.polys[0].h.some((r) => inRing(centroid(a.polys[0].o), r))));
fs.writeFileSync(path.join(ROOT, 'data/street/lost-buildings.json'), `[\n${kept.map((a) => JSON.stringify(a)).join(',\n')}\n]\n`);
console.log(`${kept.length} buildings, ${Math.round(kept.reduce((s, a) => s + polyArea(a.polys[0]), 0))} m2`);
