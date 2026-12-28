// The planted ground of the big apartment towers (scripts/grounds.mjs): the file is what the map gives today, and nothing of it lies on a road or in a house.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';

test('GR1 the lawns are up to date', () => {
  const said = execFileSync(process.execPath, ['--max-old-space-size=6000', 'scripts/grounds.mjs', '--check'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.match(said, /up to date/);
});

test('GR2 no lawn has a road or a house on it', () => {
  const { lawns } = JSON.parse(fs.readFileSync('data/street/grounds.json', 'utf8'));
  assert.ok(lawns.length > 20, `${lawns.length} lawns`);
  const inRing = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
  const boxes = lawns.map(([, o]) => [Math.min(...o.map((p) => p[0])), Math.max(...o.map((p) => p[0])), Math.min(...o.map((p) => p[1])), Math.max(...o.map((p) => p[1]))]);
  const on = (x, z) => lawns.find(([, o, h], i) => x >= boxes[i][0] && x <= boxes[i][1] && z >= boxes[i][2] && z <= boxes[i][3] && inRing(x, z, o) && !h.some((q) => inRing(x, z, q)))?.[0];
  const bad = [];
  for (const d of ['downtown', 'south', 'strip', 'strat']) {
    for (const f of fs.readdirSync(`data/osm/chunks/${d}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') for (let i = 1; i < w.pts.length; i++) for (let t = 0; t <= 1; t += 0.25) { const g = on(w.pts[i - 1][0] + (w.pts[i][0] - w.pts[i - 1][0]) * t, w.pts[i - 1][1] + (w.pts[i][1] - w.pts[i - 1][1]) * t); if (g) bad.push(`${g}: road ${w.id}`); }
    for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []) if (a.k === 'building' || a.k === 'water') for (const [x, z] of a.polys[0].o) { const g = on(x, z); if (g) bad.push(`${g}: ${a.id}`); }
  }
  assert.deepEqual([...new Set(bad)].slice(0, 8), []);
});
