// ARIA's base, spa, convention center, theater and pool garden (heroAriaBase.district.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ARIA_BASE, CANOPY, COLUMNS, FAN, GARDEN, HALL, HARMON, MAIN, POOLS, SPA, THEATER, TRELLIS, gardenPlan } from '../../src/districts/ariaBasePlan.ts';
import { GANTRY, SCRIPT, TOWER } from '../../src/districts/ariaSignsPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const out = await solidsOf(['heroAriaBase', 'heroAriaSigns', 'heroCrystals', 'heroSixtyThree', 'planting'], '?map=real', ['districts/laneClear.ts', 'shopCatalogs.ts']);
const lanes = await out.game.lanes();
const [solids, b] = [out.get(ARIA_BASE.id), out.builders.get(ARIA_BASE.id)];
const areas = new Map(['south', 'strip'].flatMap((a) => fs.readdirSync(`data/osm/areas/${a}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${a}/${f}`, 'utf8')).areas ?? [])).map((a) => [a.id, a]));
const inside = (ring, x, z) => ring.reduce((on, [ax, az], i) => { const [cx, cz] = ring[(i + 1) % ring.length]; return az > z !== cz > z && x < ((cx - ax) * (z - az)) / (cz - az) + ax ? !on : on; }, false);
const size = (ring) => ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0) / 2;

test('AB1 the four houses and the garden fill the block the map draws as one, and only this district draws it', () => {
  for (const w of ARIA_BASE.ways) assert.ok(HERO_IDS.has(w), w);
  const block = areas.get('way/52175576').polys[0].o;
  const parts = [MAIN, SPA, HALL, THEATER, GARDEN];
  for (const p of parts) assert.ok(size(p) > 0, 'an outline runs the wrong way round');
  assert.ok(Math.abs(parts.reduce((s, p) => s + size(p), 0) / Math.abs(size(block)) - 1) < 0.02, 'the parts do not fill the block');
  let [bare, twice, n] = [0, 0, 0];
  for (let x = -640; x < -254; x += 3.1) for (let z = 666; z < 1084; z += 3.1) if (inside(block, x, z)) {
    const on = parts.filter((p) => inside(p, x, z)).length;
    n++;
    if (!on) bare++;
    if (on > 1) twice++;
  }
  assert.ok(bare / n < 0.012 && twice / n < 0.012, `${bare} bare and ${twice} covered twice of ${n}`);
});
test('AB2 the four mapped pools lie open in the garden: no wall on them, no tree in them', () => {
  const plan = gardenPlan();
  for (const { way, o } of POOLS) {
    const map = areas.get(way).polys[0].o;
    assert.ok(Math.abs(Math.abs(size(o)) / Math.abs(size(map)) - 1) < 0.05, `${way} is not the map's`);
    for (const [x, z] of map) {
      assert.ok(inside(GARDEN, x, z), `${way} is not in the garden`);
      assert.ok(!solids.some((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), `something solid stands in ${way} at ${x}, ${z}`);
    }
    for (let i = 0; i < plan.length; i += 4) assert.ok(!inside(map, plan[i + 1], plan[i + 2]), 'a tree in the water');
  }
  assert.ok(plan.length / 4 > 120, 'the garden is bare');
});
test('AB3 Lou walks in from Frank Sinatra Drive to the pools, the cabanas and the cafe, and from the drop-off to the casino', () => {
  const way = reach(solids, -644, 931, [-662, -440, 800, 985]);
  assert.deepEqual(b.shopSpots.map((s) => s.label), ['Breeze Cafe']);
  for (const s of b.shopSpots) {
    assert.ok(out.game.CATALOGS[s.catalog]?.items.length >= 2, s.catalog);
    assert.ok(way.from(s.position.x, s.position.z) < 0.6, 'no way to the cafe');
  }
  assert.ok(b.seats.length >= 10);
  for (const s of b.seats) assert.ok(way.from(s.x, s.z) < 2, `no way to a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  for (const [x, z] of [[-548, 893], [-606, 880], [-503, 905], [-575, 936]]) assert.ok(way.from(x, z) < 0.6, `no way to the pool at ${x}, ${z}`);
  const door = DOORS.find((d) => d.inside === 'inside-aria');
  assert.ok(reach(solids, -309, 842, [-362, -250, 780, 912]).from(door.x + 0.9, door.z) < 0.6, 'no way to the casino');
});
test('AB4 nothing solid stands in a lane, and the canopies hang clear over the drives', () => {
  for (const c of solids) if (c.minY < 4.5 && c.topY > 0.3) for (const [x, z] of [[c.minX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ], [c.maxX, c.minZ]]) assert.ok(!lanes.blocks(x, z, 0.1), `at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  // (they lean: where they are at a truck's height counts, not where they meet the glass)
  for (const c of COLUMNS) for (const t of [0, 4.5 / c.y]) assert.ok(!lanes.blocks(c.at[0] + (c.to[0] - c.at[0]) * t, c.at[1] + (c.to[1] - c.at[1]) * t, 0.5), `a column in a lane at ${c.at}`);
  for (const ribs of [CANOPY, FAN, HARMON]) for (const [w, e] of ribs) assert.ok(Math.hypot(w[0] - e[0], w[1] - e[1]) > 9);
  for (let i = 1; i < TRELLIS.length; i++) assert.ok(TRELLIS[i][0][0] > TRELLIS[i - 1][0][0], 'the trellis turns back on itself');
});
test('AB5 the screen tower stands beside the Boulevard, clear of its walk and of the kiosk behind it, the gantry over Frank Sinatra Drive with a column on each side', () => {
  const [tower, gantry] = [out.get(TOWER.id), out.get(GANTRY.id)];
  const kiosk = areas.get('way/1421481096').polys[0].o;
  for (const c of tower) assert.ok(kiosk.every(([x, z]) => x < c.minX - 1 || x > c.maxX + 1 || z < c.minZ - 1 || z > c.maxZ + 1), 'it stands in the kiosk');
  assert.ok(Math.max(...tower.map((c) => c.topY)) > 78);
  for (const c of [...tower, ...gantry]) if (c.minY < 4.6) for (const [x, z] of [[c.minX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ], [c.maxX, c.minZ]]) assert.ok(!lanes.blocks(x, z, 0.1), `in a lane at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  // he walks through between the tower's legs, and past it to Crystals
  const all = [...tower, ...out.get('hero-crystals') ?? [], ...[...out].filter(([id]) => /sixty/.test(id)).flatMap(([, s]) => s)];
  const way = reach(all, -56, 700, [-96, -50, 690, 740]);
  for (const [x, z] of [[-64, 714], [-76, 716], [-62, 728]]) assert.ok(way.from(x, z) < 0.6, `no way to ${x}, ${z}`);
  const mid = (GANTRY.columns[0][0] + GANTRY.columns[1][0]) / 2;
  assert.ok(lanes.blocks(mid, GANTRY.columns[0][1], 0.5), 'the gantry does not stand over the drive');
  assert.ok(GANTRY.board.y0 > 6 && gantry.filter((c) => c.minY < 6).length === 2);
  for (const s of SCRIPT) for (const [x, y] of s) assert.ok(x >= 0 && x <= 101 && y >= 0 && y <= 50);
});
