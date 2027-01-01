// node --max-old-space-size=4000 scripts/deliveries.mjs : where Lou picks orders up and takes them to (src/deliveries.ts), into data/street/deliveries.json.
// Pick-ups are the real restaurants of the map, by the names they have there; each with the spot at the curb of the street it is on. Drop-offs are houses, one in every third
// of a mile or so, at the curb before them, with the name of the street and nothing nearer than that: no numbers, no names. Run it again when the valley's data changes. Half a minute.
import fs from 'node:fs';
import { handHomes } from '../src/districts/handHomes.ts';
import { areasOf, homesOf, streetsOf } from '../src/metro/cells.ts';

const OUT = 'data/street/deliveries.json';
/** Lanes a street has when the map does not say, both ways together. */
const LANES = { primary: 6, secondary: 5, tertiary: 3, unclassified: 2, residential: 2 };
const LANE_M = 3.5;
const HOUSE_EVERY = 600;
const FOOD = /^(restaurant|fast_food|cafe|ice_cream|food_court)$/;

const segs = new Map(); // 60 m squares of street pieces
const key = (x, z) => `${Math.floor(x / 60)},${Math.floor(z / 60)}`;
const taken = new Set();
function street(w) {
  const t = w.tags ?? {};
  if (w.k !== 'road' || !LANES[w.cls] || !t.name || t.bridge || t.tunnel || t.layer || taken.has(w.id)) return;
  taken.add(w.id);
  const half = ((Number.parseInt(t.lanes, 10) || LANES[w.cls]) * LANE_M) / 2;
  for (let i = 1; i < w.pts.length; i++) {
    const [a, b] = [w.pts[i - 1], w.pts[i]];
    const s = { a, b, half, name: t.name, cls: w.cls };
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40));
    for (const k of new Set(Array.from({ length: n + 1 }, (_, q) => key(a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n)))) (segs.get(k) ?? segs.set(k, []).get(k)).push(s);
  }
}
/** The spot at the curb of the nearest street, on the side of (x, z). */
function curb(x, z, reach, ok = () => true) {
  let best = null;
  const n = Math.ceil(reach / 60);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of segs.get(key(x + i * 60, z + j * 60)) ?? []) {
    if (!ok(s)) continue;
    const [dx, dz] = [s.b[0] - s.a[0], s.b[1] - s.a[1]];
    const f = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const [px, pz] = [s.a[0] + dx * f, s.a[1] + dz * f];
    const d = Math.hypot(x - px, z - pz);
    if (d < reach && (!best || d < best.d)) best = { d, s, px, pz };
  }
  if (!best || best.d < 4) return null;
  const out = Math.min(best.s.half - 1.6, best.d - 2) / best.d;
  return { x: best.px + (x - best.px) * out, z: best.pz + (z - best.pz) * out, name: best.s.name };
}
const middle = (o) => [o.reduce((s, p) => s + p[0], 0) / o.length, o.reduce((s, p) => s + p[1], 0) / o.length];
const clean = (s) => s.replace(/\s+/g, ' ').trim();

const cells = fs.readdirSync('data/metro').filter((f) => /^c.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`data/metro/${f}`, 'utf8')));
for (const c of cells) for (const w of streetsOf(c).ways) street(w);
const parts = (root) => ['downtown', 'south', 'strat', 'strip'].flatMap((a) => fs.readdirSync(`${root}/${a}`).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(`${root}/${a}/${f}`, 'utf8'))));
for (const c of parts('data/osm/chunks')) for (const w of c.ways ?? []) street(w);

const picks = [];
const seen = new Set();
for (const a of [...parts('data/osm/areas').flatMap((c) => c.areas ?? []), ...cells.flatMap((c) => areasOf(c))]) {
  const t = a.tags ?? {};
  if ((a.k !== 'building' && a.k !== 'part') || !FOOD.test(t.amenity ?? '') || !t.name || seen.has(a.id)) continue;
  seen.add(a.id);
  const [x, z] = middle(a.polys[0].o);
  const at = curb(x, z, 130);
  if (at) picks.push([clean(t.name).slice(0, 40), Math.round(at.x), Math.round(at.z), Math.round(x - at.x), Math.round(z - at.z), t.cuisine?.split(';')[0] ?? '']);
}
const streets = [];
const drops = [];
const squares = new Set();
for (const h of [...cells.flatMap(homesOf), ...handHomes()]) { // (the valley's, and those round the Strip and downtown)
  const k = `${Math.floor(h.x / HOUSE_EVERY)},${Math.floor(h.z / HOUSE_EVERY)}`;
  if (squares.has(k)) continue;
  const at = curb(h.x, h.z, 38, (s) => /residential|unclassified|tertiary/.test(s.cls));
  if (!at) continue;
  squares.add(k);
  if (!streets.includes(at.name)) streets.push(at.name);
  drops.push([streets.indexOf(at.name), Math.round(at.x), Math.round(at.z), Math.round(h.x - at.x), Math.round(h.z - at.z)]);
}
fs.writeFileSync(OUT, `${JSON.stringify({ _source: 'scripts/deliveries.mjs: do not edit by hand. (c) OpenStreetMap contributors, ODbL', picks, streets, drops })}\n`);
console.log(`${picks.length} restaurants (${new Set(picks.map((p) => p[0])).size} names), ${drops.length} houses on ${streets.length} streets, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
