// A main street has sidewalks (12-27: Flamingo Road, Tropicana, Sahara, Paradise and about 110 miles more had none, since the map draws theirs as ways of
// their own, which the chunks leave out).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { oneOwner } from '../../src/districts/stripTiles.ts';

const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const chunks = oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown'));
const paths = pathsOf({ sets: [{ id: 'south', chunks }], ground: { y: () => 0 } });
const walked = new Set(paths.walkways.filter((w) => /\/walk-(left|right)/.test(w.id)).map((w) => w.id.split(/[#@/]/).slice(0, 2).join('/')));
/** How many of the pieces of road with this name have somebody walking beside them, of those the map says have a sidewalk drawn apart. */
function share(name) {
  const ways = chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road' && w.tags.name === name && Object.entries(w.tags).some(([k, v]) => k.startsWith('sidewalk') && v === 'separate'));
  const ids = [...new Set(ways.map((w) => String(w.id).split('#')[0]))];
  return { of: ids.length, have: ids.filter((id) => walked.has(id.startsWith('way/') ? id : `way/${id}`)).length };
}

test('a street whose sidewalks the map draws apart has them', () => {
  for (const name of ['East Flamingo Road', 'West Flamingo Road', 'East Tropicana Avenue', 'East Sahara Avenue', 'Paradise Road', 'Koval Lane', 'Sands Avenue']) {
    const { of, have } = share(name);
    assert.ok(of > 0, `${name}: the map draws no sidewalk of its apart any more`);
    assert.ok(have >= of * 0.6, `${name}: ${have} of ${of} pieces have a sidewalk`);
  }
});

test('the Boulevard keeps its own wide walks: none is laid over them', () => {
  assert.equal(share('South Las Vegas Boulevard').have, 0);
});
