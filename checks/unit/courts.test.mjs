// The sports courts on the map: every tennis, pickleball and basketball outline becomes a painted court that lies on its own outline.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { LINES, courtOf, isCourt } from '../../src/districts/courtPlan.ts';

const seen = new Map();
for (const d of fs.readdirSync('data/osm/areas')) for (const f of fs.readdirSync(path.join('data/osm/areas', d))) {
  for (const a of JSON.parse(fs.readFileSync(path.join('data/osm/areas', d, f), 'utf8')).areas ?? []) if (a.k === 'pitch') seen.set(a.id, a);
}
const all = [...seen.values()];

test('every mapped tennis, pickleball and basketball outline gets a court', () => {
  const hard = all.filter((a) => (a.tags.sport ?? '') in LINES);
  assert.ok(hard.length >= 60, `${hard.length}`);
  for (const a of hard) assert.ok(courtOf(a), `${a.id} has ${a.polys[0].o.length} corners`);
});

test('a court lies in the middle of its outline, along it, and never much bigger', () => {
  for (const a of all.filter(isCourt)) {
    const c = courtOf(a);
    const o = a.polys[0].o;
    const mid = o.reduce(([x, z], p) => [x + p[0] / o.length, z + p[1] / o.length], [0, 0]);
    assert.ok(Math.hypot(c.x - mid[0], c.z - mid[1]) < c.long * 0.12, `${a.id} is ${Math.hypot(c.x - mid[0], c.z - mid[1]).toFixed(1)} m off`);
    assert.ok(Math.abs(Math.hypot(c.dx, c.dz) - 1) < 1e-6 && c.long >= c.wide * 0.98, `${a.id}`);
    const [l, w] = LINES[c.kind];
    assert.ok(l * c.scaleLong <= c.long * 1.12 && w * c.scaleWide <= c.wide * 1.12, `${a.id}: ${c.long.toFixed(1)} x ${c.wide.toFixed(1)}`);
  }
});

test('grass fields get lines, and the oddly shaped ones are left alone', () => {
  assert.ok(all.filter((a) => courtOf(a)?.kind === 'field').length >= 4);
  for (const a of all.filter((q) => q.tags.sport === 'baseball' || q.tags.sport === 'softball')) assert.equal(courtOf(a), null);
});
