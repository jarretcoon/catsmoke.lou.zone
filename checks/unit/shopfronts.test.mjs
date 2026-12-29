// The shops in the Boulevard's walls (src/districts/shopfrontsPlan.ts): each has a menu that exists, fits on its wall with its neighbours, and lies inside
// its district's box. Pure data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { STREETS, placed } from '../../src/districts/shopfrontsPlan.ts';

const menus = fs.readdirSync('src/world').filter((f) => f.endsWith('.ts')).map((f) => `src/world/${f}`).concat('src/northCatalogs.ts').map((f) => fs.readFileSync(f, 'utf8')).join('\n').replaceAll('\r', '');

test('every shop opens a menu that is written, and no two are the same shop', () => {
  const fronts = STREETS.flatMap((s) => s.walls.flatMap((w) => w.fronts));
  assert.ok(fronts.length > 25);
  for (const f of fronts) assert.match(menus, new RegExp(`(^|\\s|\\{|,)['"]?${f.catalog}['"]?: ?(cat\\(|\\{|MON_AMI_GABI)|^ *id: '${f.catalog}',$`, 'm'), f.label);
  assert.equal(new Set(fronts.map((f) => f.catalog)).size, fronts.length);
});

test('the shops fit on their walls, in the order they are listed, inside their district', () => {
  for (const s of STREETS) for (const w of s.walls) {
    const len = Math.hypot(w.right[0] - w.left[0], w.right[1] - w.left[1]);
    assert.ok(w.fronts.reduce((n, f) => n + f.w, 0) < len, `${s.id}: ${w.fronts[0].label}'s wall is ${len.toFixed(1)} m`);
    for (const { front, at, out } of placed(w)) {
      const [x, z] = [at[0] + out[0] * 2, at[1] + out[1] * 2];
      assert.ok(x > s.site.x0 && x < s.site.x1 && z > s.site.z0 && z < s.site.z1, front.label);
    }
  }
});

test('every shop opens onto the street, not into another building', () => {
  const rings = [];
  for (const area of fs.readdirSync('data/osm/areas')) for (const f of fs.readdirSync(`data/osm/areas/${area}`)) {
    for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${area}/${f}`, 'utf8')).areas ?? []) if (a.k === 'building') for (const p of a.polys) rings.push([a, p]);
  }
  assert.ok(rings.length > 500, `${rings.length} buildings`);
  const inside = (ring, x, z) => ring.reduce((odd, [ax, az], i) => { const [bx, bz] = ring.at(i - 1); return (az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !odd : odd; }, false);
  const shut = [];
  for (const s of STREETS) for (const w of s.walls) for (const { front, at, out } of placed(w)) {
    const [x, z] = [at[0] + out[0] * 3, at[1] + out[1] * 3];
    const hit = rings.find(([, p]) => inside(p.o, x, z) && !p.h.some((h) => inside(h, x, z)));
    if (hit) shut.push(`${front.label} opens into ${hit[0].tags?.name ?? hit[0].id} (${hit[0].cls})`);
  }
  assert.deepEqual(shut, []);
});
