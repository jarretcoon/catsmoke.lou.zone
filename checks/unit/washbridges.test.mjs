// A bridge over a dry wash is a low slab at the height of the street; the map lifted the longer ones like an overpass, with a ramp of a hundred yards on both sides (Topaz Street, 01-01).
// Asked of every way there is: what stays up has a road or a rail under it, or is a freeway's.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { streetsOf } from '../../src/metro/cells.ts';
import { WASH_BRIDGES } from '../../src/world/roadgen/consts.ts';
import { bridgesOverNothing, isBridge, layerOf } from '../../src/world/roadgen/network.ts';

const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ways = new Map();
for (const d of fs.readdirSync('data/osm/chunks')) for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) if (/^e.*\.json$/.test(f)) for (const w of json(`data/osm/chunks/${d}/${f}`).ways) if (!ways.has(w.id)) ways.set(w.id, w);
for (const f of fs.readdirSync('data/metro')) if (/^c-?\d+_-?\d+\.json$/.test(f)) for (const w of streetsOf(json(`data/metro/${f}`)).ways) if (!ways.has(w.id)) ways.set(w.id, w);
const all = [...ways.values()].filter((w) => w.k === 'road' || w.k === 'rail');
const bridges = all.filter(isBridge);
const near = (w) => { const xs = w.pts.map((p) => p[0]), zs = w.pts.map((p) => p[1]), [a, b, c, d] = [Math.min(...xs) - 1, Math.min(...zs) - 1, Math.max(...xs) + 1, Math.max(...zs) + 1]; return all.filter((v) => { let [e, f, g, h] = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of v.pts) { if (x < e) e = x; if (x > g) g = x; if (z < f) f = z; if (z > h) h = z; } return g >= a && e <= c && h >= b && f <= d; }); };
const level = (w) => (isBridge(w) ? Math.max(1, layerOf(w)) : layerOf(w));
const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const over = (w, list) => list.some((o) => o !== w && level(o) < level(w) && !o.nodes.some((n) => w.nodes.includes(n)) && w.pts.some((b, i) => i && o.pts.some((d, j) => { if (!j) return false; const [a, c] = [w.pts[i - 1], o.pts[j - 1]]; return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; })));

test('WB1 nothing passes under a bridge that is named as one over a wash, and the generator lays it at grade', () => {
  assert.ok(WASH_BRIDGES.size > 20);
  for (const id of WASH_BRIDGES) {
    const w = ways.get(id);
    assert.ok(w && isBridge(w), `${id} is no bridge of the map`);
    const list = near(w);
    assert.equal(over(w, list), false, `something passes under ${id} ${w.tags.name}`);
    assert.ok(bridgesOverNothing(list).has(id), `${id} ${w.tags.name} stays up`);
  }
});
test('WB2 a street bridge that stays up has something under it, or under a bridge it is joined to', () => {
  const flat = bridgesOverNothing(all), up = bridges.filter((w) => w.k === 'road' && !flat.has(w.id) && !/^motorway/.test(w.cls));
  const byNode = new Map();
  for (const w of bridges) for (const n of w.nodes) (byNode.get(n) ?? byNode.set(n, []).get(n)).push(w);
  const fine = new Map();
  const bad = [];
  for (const w of up) {
    if (fine.has(w.id)) continue;
    const group = [w], seen = new Set([w.id]);
    for (const v of group) for (const n of v.nodes) for (const u of byNode.get(n)) if (!seen.has(u.id)) seen.add(u.id), group.push(u);
    const ok = group.some((v) => over(v, near(v)) || /^motorway/.test(v.cls));
    for (const v of group) fine.set(v.id, ok);
    if (!ok) bad.push(`${w.id} ${w.tags.name ?? w.cls} at ${w.pts[0].map(Math.round)}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(up.length > 300);
});
