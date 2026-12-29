// Las Vegas Boulevard had a hole of 80 yards north of the Strat until 12-27: the map data the Strip's road tiles read ended there, and downtown's tiles begin
// further on. Every road of any of the downloads is known to the tile it runs through.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { seam } from '../../scripts/osm-seam.mjs';
import { stripTiles } from '../../src/districts/stripTiles.ts';

const cells = (d) => fs.readdirSync(`data/osm/chunks/${d}`).filter((f) => /^e.*\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways);

test('the streets between the two downloads are the ones scripts/osm-seam.mjs finds', () => {
  assert.equal(fs.readFileSync('data/osm/chunks/strat/e_seam.json', 'utf8').replace(/\r\n/g, '\n'), seam(), 'node scripts/osm-seam.mjs');
});

test('no street of the map is missing from a road tile of the Strip', () => {
  const had = new Set([...['south', 'strip', 'strat'].flatMap(cells).map((w) => w.id), ...JSON.parse(fs.readFileSync('data/street/seam.json', 'utf8')).ways.map((w) => w.id)]);
  const tiles = stripTiles(2300);
  const missing = new Map();
  let boulevard = 0;
  for (const w of new Map(['south', 'strip', 'strat', 'downtown'].flatMap(cells).map((q) => [q.id, q])).values()) {
    if (w.k !== 'road' || w.tags.tunnel) continue;
    let m = 0;
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, az] = w.pts[i - 1];
      const [bx, bz] = w.pts[i];
      const part = Math.hypot(bx - ax, bz - az) / 10;
      for (let k = 0; k < 10; k++) {
        const [x, z] = [ax + ((bx - ax) * (k + 0.5)) / 10, az + ((bz - az) * (k + 0.5)) / 10];
        if (tiles.some((t) => x > t.x0 && x < t.x1 && z > t.z0 && z < t.z1)) m += part;
      }
    }
    if (w.tags.name === 'South Las Vegas Boulevard') boulevard += m;
    if (m > 2 && !had.has(w.id)) missing.set(w.tags.name ?? w.cls, Math.round((missing.get(w.tags.name ?? w.cls) ?? 0) + m));
  }
  assert.ok(boulevard > 12000, `${Math.round(boulevard)} m of the Boulevard's two sides looked at`);
  assert.deepEqual(Object.fromEntries(missing), {});
});
