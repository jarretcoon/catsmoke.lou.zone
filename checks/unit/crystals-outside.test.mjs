// The Shops at Crystals from outside: both of its doors are open, it stands on its own ground, no blade of it hangs low over a lane or a sidewalk, and
// none of it reaches into the mall inside it. The building is built for real, so a sheet of windows that grew too tall shows here too.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { COURT, CRYSTALS_ID, DECK, DOOR, FACES, LV, PLACE, PLACE_FRONT, PRADA, SOLID, TIFFANY, WEST, atX, ceilingAt, planeOf } from '../../src/districts/heroCrystalsPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { eachDrawnPoint } from './lib/drawn.mjs';

const out = await solidsOf(['heroCrystals', 'insideCrystals']);
const own = { ...out, THREE: out.THREE, builders: new Map([['hero-crystals', out.builders.get('hero-crystals')]]) };
const mall = { ...out, THREE: out.THREE, builders: new Map([...out.builders].filter(([id]) => id !== 'hero-crystals')) };
const ALL = { x0: -290, x1: -40, y0: -1, y1: 60, z0: 680, z1: 910 };

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const offLine = (pts, x, z) => {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i], pts[i + 1]];
    const l = (bx - ax) ** 2 + (bz - az) ** 2;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return best;
};
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const at = (p) => `${p.what} at ${[p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', ')}`;
/** The first few of a list, one of each mesh and metre. */
const some = (list) => [...new Set(list.map(at))].slice(0, 6);

const areas = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(path.join('data/osm/areas/south', f), 'utf8')).areas);
const outline = areas.find((a) => a.id === CRYSTALS_ID).polys[0].o;

test('it is the mapped building, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(CRYSTALS_ID));
  assert.ok(out.builders.has('hero-crystals'), 'it builds');
  // the west side is the mapped outline itself; the leaning fronts on the Boulevard stand at most this far from it
  for (const [x, z] of WEST) assert.ok(offLine([...outline, outline[0]], x, z) < 0.6, `${x}, ${z}`);
  for (const f of FACES) for (const [x, y, z] of f.ring) if (y === 0) assert.ok(inside(outline, x, z) || offLine([...outline, outline[0]], x, z) < 3.2, `${f.id}: ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('both doorways are open, from the street to the glass', () => {
  const wrong = [];
  // the shut leaves are drawn for people far away: they go with the mall's opening (openings.ts), which leaves what is marked `over` alone
  const over = new Set();
  own.builders.get('hero-crystals').mount.traverse((o) => o.isMesh && o.material.userData.over && over.add(o.material.name));
  assert.deepEqual([...over].sort(), ['crystals low windows', 'crystals north windows', 'crystals quilt', 'crystals signs', 'crystals south windows', 'crystals steel', 'crystals studs']);
  eachDrawnPoint(own, { x0: DOOR.x + 0.1, x1: -56, y0: 0.05, y1: DOOR.h - 0.05, z0: DOOR.z0 + 0.05, z1: DOOR.z1 - 0.05 }, (p) => {
    // Louis Vuitton's corner stands beside the way in, not in it
    if (over.has(p.what) && inside([[DOOR.x, DOOR.z0], [-56, DOOR.z0], [-56, DOOR.z0 + 4], [-75.4, 777.7], [-72.7, DOOR.z1], [DOOR.x, DOOR.z1]], p.x, p.z)) wrong.push(p);
  });
  const front = planeOf(...PLACE_FRONT);
  eachDrawnPoint(own, { x0: PLACE.x0 + 0.05, x1: PLACE.x1 - 0.05, y0: 0.05, y1: PLACE.h - 0.05, z0: PLACE.z + 0.1, z1: 872 }, (p) => {
    if (over.has(p.what)) wrong.push(p);
  });
  assert.deepEqual(some(wrong), []);
  assert.ok(atX(front, -129.5, 0)[2] > PLACE.z, 'the front stands before the glass');
  // and nothing solid on the way: 4 m wide from the sidewalk to the Boulevard doors, 3 m on CityCenter Place
  const solids = out.get('hero-crystals');
  assert.ok(solids.length > 50);
  for (const [x0, x1, z0, z1] of [[-75.6, -56, 773, 777], [-131, -128, 857, 872]]) {
    const hit = solids.filter((c) => c.maxX > x0 && c.minX < x1 && c.maxZ > z0 && c.minZ < z1 && c.minY < 2 && c.topY > 0.3);
    // the shut leaves again: solids inside the mall's rooms are cut out of the building when it opens
    assert.deepEqual(hit.filter((c) => c.minX > DOOR.x + 0.6 && c.maxZ < 850).map((c) => [c.minX, c.maxX, c.minZ, c.maxZ]), []);
  }
});

test('it stands on its own ground, and what leans over a sidewalk or a lane is higher than 4 m', () => {
  const dir = 'data/osm/chunks/south';
  const chunks = fs.readdirSync(dir).filter((f) => /^e/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const { walkways, lanes } = pathsOf({ sets: [{ id: 'south', chunks }], cut: [-300, 600, 100, 1000], ground: { y: () => 0 } });
  const near = [...walkways.filter((w) => w.y < 2 && w.kind === 'sidewalk').map((w) => ({ id: w.id, half: w.width / 2, pts: pairs(w.points) })), ...lanes.filter((l) => l.y < 2).map((l) => ({ id: l.id, half: l.width / 2, pts: pairs(l.points) }))].filter((w) => w.pts.some(([x, z]) => x > -290 && x < -30 && z > 680 && z < 920));
  assert.ok(near.length > 10, `${near.length} lanes and sidewalks`);
  const wrong = [];
  const loose = [];
  const ring = [...outline, outline[0]];
  eachDrawnPoint(own, { ...ALL, y0: 0.1, y1: 4 }, (p) => {
    for (const w of near) if (offLine(w.pts, p.x, p.z) < w.half) wrong.push({ ...p, what: `${p.what} over ${w.id}` });
    // low down it is over the outline, or at most a leaning wall's foot before it, or over the court
    if (!inside(outline, p.x, p.z) && !inside(COURT, p.x, p.z) && offLine(ring, p.x, p.z) > 3.4) loose.push(p);
  }, 0.5);
  assert.deepEqual(some(wrong), []);
  assert.deepEqual(some(loose), []);
  let lowest = Infinity;
  eachDrawnPoint(own, { x0: -56, x1: -40, y0: 0.1, y1: 60, z0: 690, z1: 900 }, (p) => (lowest = Math.min(lowest, p.y)), 0.5);
  assert.ok(lowest > 4, `the lowest point past the sidewalk's edge: ${lowest.toFixed(1)} m`);
});

test('no wall or roof of it hangs into the mall', () => {
  // the mall's ceilings are as high as the plan says they are
  const tall = new Map();
  eachDrawnPoint(mall, { ...ALL, y0: 5 }, (p) => {
    const k = `${Math.floor((p.x + 248) / 4)},${Math.floor((p.z - 736) / 4)}`;
    if (p.y > (tall.get(k)?.y ?? 0)) tall.set(k, p);
  }, 1);
  assert.ok(tall.size > 200, `${tall.size} squares`);
  const low = [...tall.values()].filter((p) => p.x < -80 && p.y > DOOR.h + 0.5 && p.y > ceilingAt(p.x, p.z) + 0.15);
  assert.deepEqual(low.slice(0, 6).map((p) => `${at(p)}, the plan says ${ceilingAt(p.x, p.z)}`), []);
  // and every roof, and the canopy over it, is higher: well inside the hall, away from the outer walls
  const names = new Set(['crystals steel', 'crystals low windows']);
  const wrong = [];
  eachDrawnPoint(own, { ...ALL, y0: 2 }, (p) => {
    if (!names.has(p.what) || p.x > -90 || p.y > 24) return;
    const c = Math.min(...[[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([a, b]) => ceilingAt(p.x + a, p.z + b)));
    if (c > DECK && p.y < c - 1.05) wrong.push(p);
  }, 0.6);
  assert.deepEqual(some(wrong), []);
});

test('Lou can stand under the canopy, and cannot walk through the walls', () => {
  // the open space under the blade is not solid, the volumes are
  for (const [x, z] of [[-66, 766], [-72, 764], [-70, 774], [-60, 770]]) assert.ok(!inside(SOLID, x, z), `${x}, ${z} is open`);
  for (const [x, z] of [[-75, 740], [-72, 800], [-80, 822], [-72, 842], [-80, 868], [-150, 770]]) assert.ok(inside(SOLID, x, z), `${x}, ${z} is solid`);
  const solids = out.get('hero-crystals');
  const blocked = (x, z) => solids.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3 && c.minY < 0.6 && c.topY > 0.6);
  // just behind every front on the street
  for (const ring of [PRADA.windowE, LV.window, TIFFANY.east]) {
    const foot = ring.filter((p) => p[1] < 0.2);
    const [x, z] = [(foot[0][0] + foot[1][0]) / 2, (foot[0][2] + foot[1][2]) / 2];
    assert.ok(blocked(x - 1.2, z), `${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
