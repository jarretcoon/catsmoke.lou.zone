// The green signs over the valley's freeways, from the exits as the map has them (© OpenStreetMap contributors, ODbL: data/metro, data/osm): data/street/freeway-signs.json, read by
// src/districts/exitSignPlan.ts. For every exit one board half a mile before it, one a mile before where there is room, one where its lane begins and a small one at the fork; after every
// way on, the road's number on a post and how fast one may go. No board under a bridge, none closer than 400 feet to the next.
//   node --max-old-space-size=8000 scripts/freeway-signs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { streetsOf } from '../src/metro/cells.ts';
import { CHUNKS } from './edge-map.mjs';

const files = fs.readdirSync('data/metro').filter((f) => /^c-?\d/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join('data/metro', f), 'utf8')));
const chunks = [...files.map(streetsOf), ...CHUNKS];
const ways = new Map(chunks.flatMap((c) => c.ways).map((w) => [w.id, w]));
const nodes = new Map(chunks.flatMap((c) => c.nodes).map((n) => [n.id, n]));
const isMain = (w) => /^(motorway|trunk)$/.test(w.cls) && w.tags.oneway === 'yes';
const isLink = (w) => /^(motorway|trunk)_link$/.test(w.cls);
const [starts, ends] = [new Map(), new Map()];
const put = (m, k, w) => m.set(k, [...(m.get(k) ?? []), w]);
for (const w of ways.values()) if (isMain(w) || isLink(w)) { put(starts, w.nodes[0], w); put(ends, w.nodes.at(-1), w); }
const sharing = (a, b) => { const q = (w) => (w.tags.ref ?? w.tags.name ?? '').split(';'); return q(a).filter((r) => q(b).includes(r)).length; };
const len = (w) => { let s = 0; for (let i = 1; i < w.pts.length; i++) s += Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]); return s; };
/** `d` metres along a way from its start: [x, z, way]. */
const along = (w, d) => {
  for (let i = 1; i < w.pts.length; i++) {
    const [a, b] = [w.pts[i - 1], w.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === w.pts.length - 1) { const t = l ? Math.min(1, d / l) : 0; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, way: w, dx: (b[0] - a[0]) / (l || 1), dz: (b[1] - a[1]) / (l || 1) }; }
    d -= l;
  }
  return null;
};
/** `d` metres from there along the freeway: before it (d < 0) or after it. */
function walk(w, s, d) {
  let at = s + d;
  for (let hop = 0; hop < 60; hop++) {
    if (at < 0) {
      const from = (ends.get(w.nodes[0]) ?? []).filter(isMain).sort((a, b) => sharing(b, w) - sharing(a, w))[0];
      if (!from) return null;
      w = from;
      at += len(w);
    } else if (at > len(w)) {
      const next = (starts.get(w.nodes.at(-1)) ?? []).filter(isMain).sort((a, b) => sharing(b, w) - sharing(a, w))[0];
      if (!next) return null;
      at -= len(w);
      w = next;
    } else return along(w, at);
  }
  return null;
}
const reach = (w, node) => { let s = 0; for (let i = 1; i < w.pts.length && w.nodes[i - 1] !== node; i++) s += Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]); return s; };

// what passes over: every road and rail on a bridge, by squares of 100 m
const level = (w) => Number(w.tags.layer ?? (w.tags.bridge && w.tags.bridge !== 'no' ? 1 : 0));
const over = new Map();
for (const w of ways.values()) if (level(w) > 0) for (let i = 1; i < w.pts.length; i++) {
  const [a, b] = [w.pts[i - 1], w.pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
  for (let k = 0; k <= n; k++) { const [x, z] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; put(over, `${Math.floor(x / 100)} ${Math.floor(z / 100)}`, [x, z, level(w), w.id]); }
}
const under = (p) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [x, z, l, id] of over.get(`${Math.floor(p.x / 100) + i} ${Math.floor(p.z / 100) + j}`) ?? []) if (id !== p.way.id && l > level(p.way) && Math.hypot(x - p.x, z - p.z) < 30) return true;
  return false;
};

const SHORT = { Road: 'Rd', Boulevard: 'Blvd', Avenue: 'Ave', Drive: 'Dr', Lane: 'Ln', Parkway: 'Pkwy', Street: 'St', Highway: 'Hwy', Freeway: 'Fwy', Saint: 'St', North: 'N', South: 'S', East: 'E', West: 'W' };
const short = (s) => s.trim().split(/\s+/).map((q, i, all) => (all.length > 1 && (i || /^(Saint|North|South|East|West)$/.test(q)) && !(i === 0 && /^(North|South|East|West)$/.test(q) && all[1] === 'Las') ? (SHORT[q] ?? q) : q)).join(' ');
const roads = (ref) => (ref ?? '').split(';').map((r) => r.trim()).filter(Boolean);
/** The road's own number first said: what stands on its shields. */
const own = (w) => { const r = roads(w.tags.ref).filter((q) => /^(I|US|CC|SR) ?\d/.test(q)); return r.sort((a, b) => 'IUCS'.indexOf(a[0]) - 'IUCS'.indexOf(b[0]))[0] ?? ''; };

const rows = [];
const boards = [];
const KINDS = { board: 0, at: 1, gore: 2, shield: 3, speed: 4 };
const near = (p, far) => boards.some((q) => q.way && Math.hypot(q.x - p.x, q.z - p.z) < far && q.dx * p.dx + q.dz * p.dz > 0.7);
function board(kind, w, s, d, room, data) {
  for (const off of kind === 'at' ? [0, -25, -50, 25, -80] : [0, 60, -60, 120, -120, 180]) {
    const p = walk(w, s, d + off);
    if (!p || under(p) || near(p, room) || (p.way.tags.tunnel && p.way.tags.tunnel !== 'no')) continue;
    boards.push(p);
    rows.push([Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, p.way.id, KINDS[kind], ...data]);
    return true;
  }
  return false;
}
const exits = [];
for (const n of nodes.values()) if (n.tags?.highway === 'motorway_junction') {
  const link = (starts.get(n.id) ?? []).find((w) => isLink(w));
  const main = (ends.get(n.id) ?? []).find(isMain) ?? (starts.get(n.id) ?? []).find(isMain);
  if (!link || !main || !(link.tags.destination || link.tags['destination:ref'])) continue;
  const lines = [...new Set((link.tags.destination ?? '').split(';').filter(Boolean).map(short))].slice(0, 3);
  exits.push({ n, main, link, s: main.nodes.at(-1) === n.id ? len(main) : reach(main, n.id), no: (n.tags.ref ?? '').split(';')[0], lines, refs: roads(link.tags['destination:ref']).slice(0, 2), z: n.id });
}
exits.sort((a, b) => a.n.id - b.n.id);
for (const e of exits) board('at', e.main, e.s, -55, 60, [e.no, e.lines, e.refs]);
for (const e of exits) rows.push([Math.round(e.n.x * 10) / 10, Math.round(e.n.z * 10) / 10, e.link.id, KINDS.gore, e.no, [], []]);
for (const e of exits) board('board', e.main, e.s, -800, 120, [e.no, e.lines, e.refs, '1/2 MILE']);
for (const e of exits) board('board', e.main, e.s, -1600, 250, [e.no, e.lines, e.refs, '1 MILE']);
// after a way on: the number on a post, every mile and a half at the most, and the speed
const posts = [];
for (const w of [...ways.values()].filter(isLink).sort((a, b) => a.id - b.id)) {
  const main = (starts.get(w.nodes.at(-1)) ?? []).find(isMain);
  if (!main || !own(main)) continue;
  for (const [kind, d] of [['shield', 260], ['speed', 420]]) {
    const p = walk(main, 0, d);
    if (!p || under(p) || posts.some((q) => q.kind === kind && Math.hypot(q.x - p.x, q.z - p.z) < 2400 && q.dx * p.dx + q.dz * p.dz > 0.7)) continue;
    const ref = own(p.way);
    const deg = (Math.atan2(p.dx, -p.dz) * 180) / Math.PI; // 0 north, 90 east
    const ns = Math.abs(deg) < 90 ? 'NORTH' : 'SOUTH', ew = deg > 0 ? 'EAST' : 'WEST';
    const heads = /^(I 15|I 11|US 95|US 93)$/.test(ref) ? ns : /^SR/.test(ref) ? ew : Math.abs(p.dx) > Math.abs(p.dz) ? ew : ns;
    posts.push({ ...p, kind });
    rows.push([Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, p.way.id, KINDS[kind], '', kind === 'shield' ? [heads] : [String(Math.min(65, parseInt(p.way.tags.maxspeed ?? '65', 10) || 65))], kind === 'shield' ? [ref] : []]);
  }
}
rows.sort((a, b) => a[2] - b[2] || a[3] - b[3] || a[0] - b[0]);
fs.writeFileSync('data/street/freeway-signs.json', `{"_source":"scripts/freeway-signs.mjs, from data/metro and data/osm (© OpenStreetMap contributors, ODbL)","signs":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
const count = Object.keys(KINDS).map((k, i) => `${rows.filter((r) => r[3] === i).length} ${k}`).join(', ');
console.log(`${exits.length} exits (${exits.filter((e) => e.no).length} with a number): ${count}; ${(fs.statSync('data/street/freeway-signs.json').size / 1024).toFixed(0)} KB`);
console.log(rows.filter((r) => r[3] < 2).filter((_, i) => i % 37 === 0).map((r) => JSON.stringify(r)).join('\n'));
console.log(rows.filter((r) => r[3] === 3).filter((_, i) => i % 9 === 0).map((r) => JSON.stringify(r)).join('\n'));
