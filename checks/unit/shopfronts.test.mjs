// The shops in the Boulevard's walls (src/districts/shopfrontsPlan.ts): each has a menu that exists, fits on its wall with its neighbours, and lies inside
// its district's box. Pure data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { STREETS, placed } from '../../src/districts/shopfrontsPlan.ts';

const menus = fs.readdirSync('src/world').filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(`src/world/${f}`, 'utf8')).join('\n');

test('every shop opens a menu that is written, and no two are the same shop', () => {
  const fronts = STREETS.flatMap((s) => s.walls.flatMap((w) => w.fronts));
  assert.ok(fronts.length > 25);
  for (const f of fronts) assert.match(menus, new RegExp(`(^|\\s|\\{|,)['"]?${f.catalog}['"]?: ?(cat\\(|\\{|MON_AMI_GABI)`, 'm'), f.label);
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
