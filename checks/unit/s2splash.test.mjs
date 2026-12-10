// S2-V: the tile roofs and the splash pad's surroundings (S2-R): the inner slope of a tile skirt, the all-round tile of a free-standing building, the white-globe lamps and the slatted benches.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { lookOf, rng } from '../../src/world/buildingGen.ts';
import { addMediterranean, dropJogs, mediterraneanLook } from '../../src/world/mediterranean.ts';
import { PLACE_LOOKS, TILE_ALL_ROUND } from '../../src/districts/s2Places.ts';
import { boxesTouch, plazaPlan } from '../../src/districts/s2Plaza.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, ...f), 'utf8');
const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const base = lookOf({ id: 'x', k: 'building', cls: 'retail', tags: {}, polys: [] }, 600, 2, () => 0.5);
const look = mediterraneanLook({ ...base, heightFrom: 'estimate' }, rng(7), 600);
const build = (ring, streets, opts) => {
  const m = new Map();
  addMediterranean(m, ring, look, 600, streets, rng(3), opts);
  return m;
};
const extent = (p) => {
  const e = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (let i = 0; i < p.pos.length; i += 3) {
    e.x0 = Math.min(e.x0, p.pos[i]);
    e.x1 = Math.max(e.x1, p.pos[i]);
    e.z0 = Math.min(e.z0, p.pos[i + 2]);
    e.z1 = Math.max(e.z1, p.pos[i + 2]);
  }
  return e;
};

test('S2-V1 behind its ridge a tile skirt falls to the flat roof on a slope, not a bare vertical wall', () => {
  const m = build(sq(0, 0, 30, 20), [{ pts: [[-50, 10], [90, 10]] }]);
  const roof = m.get('roof');
  let vertical = 0;
  for (let i = 0; i < roof.nrm.length; i += 3) if (Math.abs(roof.nrm[i + 1]) < 0.05) vertical++;
  assert.equal(vertical, 0, 'no roof face stands upright (the old drop was a dark maroon slab)');
  assert.ok(roof.pos.every(Number.isFinite));
});

test('S2-V2 a building no street faces has its tile all round; one a street faces keeps it on its fronts', () => {
  const free = build(sq(0, 0, 30, 20), []);
  const e = extent(free.get('roof'));
  assert.ok(e.x0 < 1 && e.x1 > 29 && e.z0 < 1 && e.z1 > 19, `tile reaches all four walls: x ${e.x0.toFixed(1)}..${e.x1.toFixed(1)}, z ${e.z0.toFixed(1)}..${e.z1.toFixed(1)}`);
  const south = build(sq(0, 0, 30, 20), [{ pts: [[-50, 28], [90, 28]] }]);
  const s = extent(south.get('roof'));
  assert.ok(s.z1 > 19 && s.z0 > 2, `only the street (south) wall has tile: z ${s.z0.toFixed(1)}..${s.z1.toFixed(1)}`);
  const all = build(sq(0, 0, 30, 20), [{ pts: [[-50, 28], [90, 28]] }], { hipAll: true });
  const a = extent(all.get('roof'));
  assert.ok(a.z0 < 1 && a.z1 > 19, 'hipAll puts it on the far walls too');
});

test('S2-V2b a free-standing building with a tiny jog in a wall gets one clean hip roof, not wedges at the jog', () => {
  // the kiosk by the pad: a slightly turned 10 x 4 m box with a 0.8 m notch in its north wall
  const kiosk = [[-374.17, 5194.5], [-368.57, 5193.54], [-368.43, 5194.33], [-364.29, 5193.62], [-363.71, 5196.95], [-373.45, 5198.63]];
  const m = build(kiosk, [], { hipAll: true });
  const e = extent(m.get('roof'));
  assert.ok(e.x0 > -376 && e.x1 < -362 && e.z0 > 5191.8 && e.z1 < 5200.2, `the tile stays within an eave of the walls: x ${e.x0.toFixed(1)}..${e.x1.toFixed(1)}, z ${e.z0.toFixed(1)}..${e.z1.toFixed(1)}`);
  assert.ok(dropJogs(kiosk).length === 5, 'the notch is dropped');
  assert.equal(dropJogs(sq(0, 0, 10, 5)).length, 4, 'a plain box is left alone');
});

test('S2-V3 the restroom by the splash pad is warm cream under tile all round', () => {
  assert.ok(TILE_ALL_ROUND.has('way/1254246716') && TILE_ALL_ROUND.has('way/1254246719'), 'the restroom and the kiosk are free-standing buildings');
  const pl = PLACE_LOOKS['way/1254246716'];
  assert.ok(pl && pl.modern === false && pl.height < 6, 'a Spanish single-storey look');
  assert.ok(((pl.wall >> 16) & 255) > 220 && ((pl.wall >> 8) & 255) > 200 && (pl.wall & 255) < ((pl.wall >> 16) & 255), 'warm cream stucco (red over blue), not cold grey');
  const src = read(['src', 'districts', 's2Frontage.ts']);
  assert.ok(/hipAll:\s*TILE_ALL_ROUND\.has\(/.test(src), 'the dressing passes it on');
});

test('S2-V4 white-globe lamps stand at the corners of the splash pad, off the pad and the park edge, the same every time', () => {
  const read2 = (dir) => ['e-01_n-01', 'e-01_n-02', 'e+00_n-01', 'e+00_n-02'].map((c) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'osm', dir, 'south', `${c}.json`), 'utf8')));
  const all = read2('areas').flatMap((c) => c.areas);
  const plan = plazaPlan(all);
  assert.ok(plan, 'the plaza plan exists');
  assert.ok(plan.lamps.length >= 3 && plan.lamps.length <= 4, `${plan.lamps.length} lamps at the pad`);
  for (const l of plan.lamps) {
    assert.ok(!boxesTouch({ x0: l.x - 0.3, x1: l.x + 0.3, z0: l.z - 0.3, z1: l.z + 0.3 }, plan.pad), 'a lamp is off the pad');
    assert.ok(l.x > plan.park.x0 && l.x < plan.park.x1 && l.z > plan.park.z0 && l.z < plan.park.z1, 'a lamp is inside the park');
    assert.ok(Math.hypot(l.x - plan.gazebo.x, l.z - plan.gazebo.z) > plan.gazebo.r + 1, 'a lamp is clear of the gazebo');
  }
  assert.deepEqual(plan.lamps, plazaPlan(all).lamps);
  const src = read(['src', 'districts', 's2PlazaBuild.ts']);
  assert.ok(/for \(const lp of plan\.lamps\)/.test(src) && /SphereGeometry\(0\.3/.test(src), 'the builder draws a globe on every post');
  assert.ok(/for \(let s = 0; s < 4; s\+\+\)/.test(src), 'a bench seat is four slats');
});
