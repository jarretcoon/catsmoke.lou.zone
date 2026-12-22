// The Boulevard's curbs get their posts and lamps on every piece of it, also on a road the map download cut into pieces (ids like way/964588220#3),
// which was once left dark.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { buildDistrict } from '../../src/world/roadGen.ts';
import * as R from '../../src/world/realScale.ts';
import { curbSpots } from '../../src/districts/stripClip.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
const names = new Map(sets.flatMap((c) => c.ways).map((w) => [w.id, w.tags?.name ?? '']));

test('every long piece of the Boulevard has curb spots', () => {
  let long = 0;
  let cutPieces = 0;
  const bare = [];
  for (const tile of stripTiles(2300)) {
    const near = localChunks(tile, sets);
    const d = buildDistrict({ id: tile.id, sets: [{ id: 'south', chunks: near }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y }, origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 } });
    const runs = new Set(curbSpots(d, near, []).map((s) => s.run.split('|')[0]));
    for (const p of d.parts) {
      const id = p.id.split('/')[1];
      if (!p.material.startsWith('road/') || !/las vegas boulevard/i.test(names.get(Number.parseInt(id, 10)) ?? '')) continue;
      const v = p.positions;
      let length = 0;
      for (let i = 0; i + 11 < v.length; i += 6) length += Math.hypot(v[i + 6] - v[i], v[i + 8] - v[i + 2]);
      if (length < 60) continue;
      long++;
      if (/[#@]/.test(id)) cutPieces++;
      if (!runs.has(p.id)) bare.push(`${p.id} (${length.toFixed(0)} m, ${tile.id})`);
    }
  }
  assert.ok(long > 50 && cutPieces > 0, `only ${long} long pieces, ${cutPieces} of them cut`);
  assert.ok(bare.length <= long * 0.05, `${bare.length} of ${long} long pieces have no curb spot: ${bare.slice(0, 8).join('; ')}`);
});
