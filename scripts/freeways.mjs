// The valley's freeways as lines for the map of the whole valley (src/realMap/valleySheet.ts): data/street/freeways.json, from the streets the game is built from (data/metro, data/osm).
// Ways that follow one another become one line, and a line keeps only the points it bends at (15 m).
//   node --max-old-space-size=8000 scripts/freeways.mjs
import fs from 'node:fs';
import path from 'node:path';
import { streetsOf } from '../src/metro/cells.ts';
import { CHUNKS } from './edge-map.mjs';

const files = fs.readdirSync('data/metro').filter((f) => /^c-?\d/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join('data/metro', f), 'utf8')));
const all = new Map([...files.flatMap((f) => streetsOf(f).ways), ...CHUNKS.flatMap((c) => c.ways)].map((w) => [w.id, w]));
/** 1: an interstate; 0: another freeway, or a highway with crossings on it. */
const rank = (w) => (/\b(I 15|I 11|I 215)\b/.test(w.tags.ref ?? '') || /\bCC 215\b/.test(w.tags.ref ?? '') ? 1 : 0);
const ways = [...all.values()].filter((w) => /^(motorway|trunk)$/.test(w.cls)).map((w) => ({ rank: rank(w), pts: w.pts.map((p) => [p[0], p[1]]) })).filter((w) => w.pts.length > 1);
const key = (p) => `${Math.round(p[0])} ${Math.round(p[1])}`;
const from = new Map();
for (const w of ways) from.set(key(w.pts[0]), [...(from.get(key(w.pts[0])) ?? []), w]);
const into = new Set(ways.map((w) => key(w.pts.at(-1))));
const used = new Set();
const lines = [];
const run = (w) => {
  const pts = [...w.pts];
  used.add(w);
  for (let next = w; (next = (from.get(key(pts.at(-1))) ?? []).find((q) => !used.has(q) && q.rank === w.rank)); ) {
    used.add(next);
    pts.push(...next.pts.slice(1));
  }
  lines.push([w.rank, pts]);
};
for (const w of ways) if (!used.has(w) && !into.has(key(w.pts[0]))) run(w);
for (const w of ways) if (!used.has(w)) run(w);
/** Douglas and Peucker's: the points without which the line would be more than `off` metres away from itself. */
function bends(p, off) {
  const keep = new Set([0, p.length - 1]);
  const todo = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const [dx, dz] = [p[b][0] - p[a][0], p[b][1] - p[a][1]];
    const l = Math.hypot(dx, dz);
    let [far, at] = [off, -1];
    for (let i = a + 1; i < b; i++) {
      const d = l ? Math.abs((p[i][0] - p[a][0]) * dz - (p[i][1] - p[a][1]) * dx) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]);
      if (d > far) [far, at] = [d, i];
    }
    if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  return [...keep].sort((a, b) => a - b).map((i) => p[i]);
}
const out = lines.map(([r, p]) => [r, bends(p, 15).flatMap(([x, z]) => [Math.round(x), Math.round(z)])]);
fs.writeFileSync('data/street/freeways.json', `${JSON.stringify({ _source: 'scripts/freeways.mjs, from data/metro and data/osm (© OpenStreetMap contributors, ODbL)', lines: out }).replace(/\],\[(?=[01],)/g, '],\n[')}\n`);
console.log(`${ways.length} ways, ${out.length} lines, ${out.reduce((s, l) => s + l[1].length / 2, 0)} points, ${(fs.statSync('data/street/freeways.json').size / 1024).toFixed(0)} KB`);
// where the shields go: a point of each road every four miles or so
if (process.argv.includes('--shields')) {
  const seen = {};
  for (const w of all.values()) if (/^(motorway|trunk)$/.test(w.cls)) {
    const n = (w.tags.ref ?? w.tags.name ?? '').split(';')[0], p = w.pts[w.pts.length >> 1];
    if ((seen[n] ??= []).every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 6000)) seen[n].push([Math.round(p[0]), Math.round(p[1])]);
  }
  console.log(JSON.stringify(seen));
}
