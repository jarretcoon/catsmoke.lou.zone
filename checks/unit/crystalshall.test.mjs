// The Shops at Crystals on the true-size map: both halls and every shop are inside the real building, both ways in are in its real front and cut free, and on foot
// from either door Lou reaches every shop door and counter, both bars, every bench and Level 2 by the stair and the moving stairs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CRYSTALS } from '../../src/gameplay/insides.ts';
import { CRYSTALS_AT, CRYSTALS_ROOMS, ESCALATOR, ESCALATORS, FRONTS, HALL, LEVEL_2, PLACE_DOOR, STAIR, STRIP_DOOR, TREEHOUSE, UPPER, VOID, frame, placeFront, shopFloor, stripFront, within } from '../../src/realMap/crystalsHallFacts.ts';
import { ARBOURS, BENCHES, CAFE, CENTRO, CONCIERGE, HOST, MASTROS, counterAt, crystalsBoxes, crystalsWalls } from '../../src/realMap/crystalsWalls.ts';
import { DOORS } from '../../src/realMap/doors.ts';

const [AX, AZ] = CRYSTALS_AT;
const REAL = JSON.parse(readFileSync(new URL('../../data/osm/areas/south/e-01_n+01.json', import.meta.url), 'utf8')).areas.find((a) => a.id === 'way/52134608').polys[0].o;
/** Whether (x, z), in the hall's own metres, is in the real building. */
const real = (x, z) => within(REAL, x + AX, z + AZ);
const cut = (x, y, z) => CRYSTALS_ROOMS.some(([x0, x1, z0, z1, y0, y1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= y0 && y <= y1);
const spread = function* (o, step = 0.5) {
  const [xs, zs] = [o.map((p) => p[0]), o.map((p) => p[1])];
  for (let x = Math.min(...xs) + 0.05; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + 0.05; z < Math.max(...zs); z += step) if (within(o, x, z)) yield [x, z];
};

test('both levels and every shop stand inside the building, and nothing of it is left in them', () => {
  for (const [o, y] of [[HALL, 1], [UPPER, LEVEL_2 + 1], ...FRONTS.map((f) => [shopFloor(f, 0.1), f.level === 1 ? 1 : LEVEL_2 + 1])]) for (const [x, z] of spread(o)) {
    assert.ok(real(x, z), `(${x}, ${z}) is out of the building`);
    assert.ok(cut(x, y, z), `the building is still there at (${x}, ${y}, ${z})`);
  }
  for (const [x, z] of VOID) assert.ok(within(HALL, x, z) || within(UPPER, x, z), `the edge of Level 2 at (${x}, ${z}) hangs in a wall`);
});

test('no shop stands in a hall or in the next shop', () => {
  const floors = FRONTS.map((f) => [f, shopFloor(f, -0.05)]);
  for (const [f, o] of floors) for (const [x, z] of spread(o, 0.4)) {
    const m = frame(f);
    if ((x - m.x) * m.nx + (z - m.z) * m.nz > -0.3) continue; // (its own front)
    assert.ok(!within(f.level === 1 ? HALL : UPPER, x, z), `${f.id} stands in the hall at (${x}, ${z})`);
    for (const [g, q] of floors) if (g !== f && g.level === f.level) assert.ok(!within(q, x, z), `${f.id} and ${g.id} share (${x}, ${z})`);
  }
  assert.equal(new Set(FRONTS.map((f) => f.id)).size, FRONTS.length);
});

test('both ways in are in the real front, and cut free from there to the glass', () => {
  for (let z = STRIP_DOOR.z0 + 0.1; z < STRIP_DOOR.z1; z += 0.2) {
    const x = stripFront(z);
    assert.ok(real(x - 0.15, z) && !real(x + 0.15, z), `the Boulevard front is somewhere else at z ${z}`);
    for (let u = STRIP_DOOR.glass; u < x + 0.1; u += 0.2) assert.ok(cut(u, 1, z), `something is left in the Boulevard door at (${u}, ${z})`);
  }
  for (let x = PLACE_DOOR.x0 + 0.1; x < PLACE_DOOR.x1; x += 0.2) {
    const z = placeFront(x);
    assert.ok(real(x, z - 0.15) && !real(x, z + 0.15), `the front on CityCenter Place is somewhere else at x ${x}`);
    for (let u = PLACE_DOOR.glass; u < z + 0.1; u += 0.2) assert.ok(cut(x, 1, u), `something is left in the door on CityCenter Place at (${x}, ${u})`);
  }
});

test('the Boulevard door is the one on the maps, where he walks in', () => {
  const doors = DOORS.filter((d) => d.inside === CRYSTALS.id).map((d) => [d.x - AX, d.z - AZ]);
  assert.equal(doors.length, 1);
  assert.ok(doors.some(([x, z]) => z > STRIP_DOOR.z0 && z < STRIP_DOOR.z1 && Math.abs(x - stripFront(z)) < 1.5));
});

// ---- on foot: the same rules main.ts walks by (0.28 m round, a step of 0.56 m at most), on a grid of 0.2 m
const [STEP, ROUND] = [0.2, 0.28];
function walk() {
  const near = (l, ends) => {
    const m = new Map();
    for (const e of l) {
      const [x0, x1, z0, z1] = ends(e);
      for (let i = Math.floor((x0 - 0.4) / 2); i <= Math.floor((x1 + 0.4) / 2); i++) for (let j = Math.floor((z0 - 0.4) / 2); j <= Math.floor((z1 + 0.4) / 2); j++) {
        const k = `${i},${j}`;
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(e);
      }
    }
    return (x, z) => m.get(`${Math.floor(x / 2)},${Math.floor(z / 2)}`) ?? [];
  };
  const walls = near(crystalsWalls(), ([ax, az, bx, bz, h]) => [Math.min(ax, bx) - h, Math.max(ax, bx) + h, Math.min(az, bz) - h, Math.max(az, bz) + h]);
  const boxes = near(crystalsBoxes(), (b) => b);
  /** How high he stands at (x, z) coming from the height y; null: there is something. */
  const stand = (x, z, y) => {
    let top = 0;
    for (const b of boxes(x, z)) {
      if (x + ROUND <= b[0] || x - ROUND >= b[1] || z + ROUND <= b[2] || z - ROUND >= b[3]) continue;
      if (b[5] <= y + 0.56) top = b[6] ? top : Math.max(top, b[5]);
      else if (b[4] < y + 0.65) return null;
    }
    for (const [ax, az, bx, bz, h, lo0, hi0, lo1, hi1] of walls(x, z)) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
      if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < h + ROUND && lo0 + (lo1 - lo0) * t < y + 0.65 && hi0 + (hi1 - hi0) * t > y + 0.56) return null;
    }
    return top;
  };
  const key = (i, j, y) => `${i},${j},${y > LEVEL_2 - 0.2 ? 2 : y > 0.2 ? Math.round(y * 2) + 10 : 1}`;
  const seen = new Set();
  const start = [Math.round((stripFront(6.8) + 1) / STEP), Math.round(4.6 / STEP), 0];
  const list = [start];
  let drop = 0;
  seen.add(key(...start));
  for (let q = list.pop(); q; q = list.pop()) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const [i, j] = [q[0] + a, q[1] + c];
    const [x, z] = [i * STEP, j * STEP];
    if (x > 82 || z > 92 || x < -100 || z < -40) continue;
    // (the street outside has walls of its own)
    if (x > STRIP_DOOR.glass + 0.2 && (z < STRIP_DOOR.z0 || z > STRIP_DOOR.z1)) continue;
    if (z > PLACE_DOOR.glass + 0.2 && (x < PLACE_DOOR.x0 || x > PLACE_DOOR.x1)) continue;
    const y = stand(x, z, q[2]);
    if (y === null) continue;
    drop = Math.max(drop, q[2] - y);
    const k = key(i, j, y);
    if (seen.has(k)) continue;
    seen.add(k);
    list.push([i, j, y]);
  }
  const at = (x, z, level, r = 0.3) => {
    for (let a = -r; a <= r; a += STEP / 2) for (let c = -r; c <= r; c += STEP / 2) if (seen.has(`${Math.round((x + a) / STEP)},${Math.round((z + c) / STEP)},${level}`)) return true;
    return false;
  };
  return { seen, at, drop };
}

test('from the Boulevard he reaches every shop, both bars, every bench, the other door and Level 2, and gets nowhere else', () => {
  const { seen, at, drop } = walk();
  const ok = (what, x, z, level, r) => assert.ok(at(x, z, level, r), `he does not get to ${what}`);
  for (const f of FRONTS) {
    const m = frame(f);
    ok(`the door of ${f.id}`, m.x + m.nx, m.z + m.nz, f.level);
    ok(`the counter of ${f.id}`, m.x + m.nx * (counterAt(f) + 0.1), m.z + m.nz * (counterAt(f) + 0.1), f.level);
  }
  for (const b of [...BENCHES, CONCIERGE, HOST]) ok(`the front of what stands at (${b.x}, ${b.z})`, b.x + Math.sin(b.ry) * 1.15, b.z + Math.cos(b.ry) * 1.15, b.level);
  ok('Bar Centro', CENTRO.x, CENTRO.z + CENTRO.d / 2 + 1.2, 2);
  ok("Mastro's", MASTROS.x, MASTROS.z + MASTROS.w / 2 + 1.2, 2);
  assert.ok(Math.hypot(MASTROS.x - TREEHOUSE.x, MASTROS.z + MASTROS.w / 2 + 1.2 - TREEHOUSE.z) < TREEHOUSE.bowl, "Mastro's is in the Treehouse");
  for (const [x, z] of [...ARBOURS, ...CAFE]) ok(`the seats at (${x}, ${z})`, x + 0.8, z + 0.8, 2, 0.5);
  ok('the door on CityCenter Place', (PLACE_DOOR.x0 + PLACE_DOOR.x1) / 2, PLACE_DOOR.glass + 2, 1);
  ok('the head of the stair', STAIR.x1 - 1.5, (STAIR.z0 + STAIR.z1) / 2, 2);
  for (const e of ESCALATORS) ok('the head of a moving stair', ESCALATOR.x1 - 1.5, e.z, 2);
  assert.ok(drop < 1, `he falls ${drop.toFixed(1)} m somewhere`);
  // not one step in a wall, in a shop's wall or over the edge
  for (const k of seen) {
    const [i, j, level] = k.split(',').map(Number);
    if (level > 2) continue;
    const [x, z] = [i * STEP, j * STEP];
    if (x > STRIP_DOOR.glass - 0.3 || z > PLACE_DOOR.glass - 0.3) continue;
    const shop = FRONTS.some((f) => f.level === level && within(shopFloor(f, 0.4), x, z));
    assert.ok(shop || within(level === 1 ? HALL : UPPER, x, z), `he gets into the wall at (${x.toFixed(1)}, ${z.toFixed(1)}), Level ${level}`);
  }
});
