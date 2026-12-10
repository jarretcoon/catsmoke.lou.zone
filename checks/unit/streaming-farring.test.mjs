// The far ring's pure half (src/streaming/farRing.ts and farRingFlag.ts; streaming PR 10): which cells a player at (x, z) needs, and the ghost skyline of one cell.
// Plain node --test, no browser. What it proves: the same place asks for the same cells every time; the cells cover every point of the ring and
// nothing of the inside; no cell overlaps another; the count stays under the plan's 100 draw calls at the spawn, at the origin and 30 miles out on
// every side; the cells nearest the player are the finest; a step of a few metres changes nothing; the ghost skyline is the same bytes for the
// same cell, stays within its cap, and has no building outside its cell; and `?farring=` is read exactly one way (off unless it says ghost).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as F from '../../src/streaming/farRing.ts';
import { parseFarRingFlag } from '../../src/streaming/farRingFlag.ts';
import { BUILDING_STRIDE } from '../../src/streaming/pack.ts';

const SPAWN = [1.5, 919.6]; // the real-map spawn (the Welcome sign's lot)
const PLACES = [SPAWN, [0, 0], [20000, -15000], [-30000, 40000], [7000, 0], [-6000, 0], [0, 7000], [43000, 43000]];

test('the flag: off unless it says ghost', () => {
  assert.equal(parseFarRingFlag(''), null);
  assert.equal(parseFarRingFlag('?farring=ghost'), 'ghost');
  assert.equal(parseFarRingFlag('?a=1&farring=ghost&b=2'), 'ghost');
  assert.equal(parseFarRingFlag('?farring=1'), null);
  assert.equal(parseFarRingFlag('?farring='), null);
  assert.equal(parseFarRingFlag('?farring=Ghost'), null);
  assert.equal(parseFarRingFlag('?far=ghost'), null);
});

test('the constants: the ring is 1.5 to 25 miles, cells are 2, 4 and 8 miles, and the planes hold a 24-bit depth buffer', () => {
  assert.equal(F.FAR_INNER_M, 1.5 * F.MILE_M);
  assert.equal(F.FAR_OUTER_M, 25 * F.MILE_M);
  assert.deepEqual(F.FAR_CELL_M.map((m) => m / F.MILE_M), [2, 4, 8]);
  assert.ok(F.FAR_FAR_PLANE_M > F.FAR_OUTER_M, 'the far plane is past the ring edge (a cell reaching past it is clipped there)');
  assert.ok(Math.exp(-((F.FAR_FAR_PLANE_M * F.FAR_FOG_DENSITY) ** 2)) < 0.01, 'the ring has faded to under 1% where the far plane cuts it');
  assert.ok(F.FAR_FAR_PLANE_M / F.FAR_NEAR_PLANE_M <= 200, 'the near:far ratio stays one a 24-bit buffer resolves');
  assert.ok(F.FAR_NEAR_PLANE_M >= 300, 'the far pass starts where the street pass is long done');
});

test('the haze at the inner edge: the street fog is opaque there, so the ring starts hazed and has cleared by 3 miles', () => {
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const haze = (d) => 1 - smooth(0, F.FAR_HAZE_M, d - F.FAR_INNER_M); // the shader's term, d = the distance on the ground
  const street = (d) => 1 - Math.exp(-((0.0018 * d) ** 2)); // the scene's fog (src/vegasWorld.ts, FogExp2 0.0018), exp2
  assert.ok(street(1600) > 0.999, 'the street fog is opaque at the street pass far plane (1.6 km)');
  assert.ok(street(F.FAR_INNER_M) > 0.999, 'and still at the ring edge, where the ring begins');
  assert.equal(haze(F.FAR_INNER_M), 1, 'the ring is fully hazed at its inner edge, the same as the street there: no second fog band');
  assert.equal(haze(F.FAR_INNER_M + F.FAR_HAZE_M), 0, 'and the haze is gone a haze length further');
  assert.ok(F.FAR_INNER_M + F.FAR_HAZE_M <= 3 * F.MILE_M, 'at or before 3 miles');
  let last = 2;
  for (let d = F.FAR_INNER_M; d <= F.FAR_INNER_M + F.FAR_HAZE_M; d += 100) { const h = haze(d); assert.ok(h <= last + 1e-12, 'the haze only ever clears with distance'); last = h; }
});

test('a cell: the id, the bounds and the middle agree, and the parent of a child is the cell that holds it', () => {
  const c = F.farCell(1, -3, 2);
  assert.equal(c.id, '1/-3/2');
  assert.equal(c.size, 4 * F.MILE_M);
  assert.equal(c.maxX - c.minX, c.size);
  assert.equal(c.cx, (c.minX + c.maxX) / 2);
  assert.equal(c.cz, (c.minZ + c.maxZ) / 2);
  const kid = F.farCell(0, -5, 4); // x -5 and z 4 at 2 miles are inside 1/-3/2 (at 4 miles: -3*2 = -6..-4 , 2*2 = 4..6)
  assert.ok(kid.minX >= c.minX && kid.maxX <= c.maxX && kid.minZ >= c.minZ && kid.maxZ <= c.maxZ);
});

test('nearestEdge and farthestCorner: 0 inside, and the corner is never nearer than the edge', () => {
  const c = F.farCell(0, 0, 0);
  assert.equal(F.nearestEdge(c, c.cx, c.cz), 0);
  assert.equal(F.nearestEdge(c, c.maxX + 100, c.cz), 100);
  assert.ok(Math.abs(F.nearestEdge(c, c.maxX + 30, c.maxZ + 40) - 50) < 1e-9);
  for (const [x, z] of PLACES) assert.ok(F.farthestCorner(c, x, z) >= F.nearestEdge(c, x, z));
});

test('the same place asks for the same cells, in the same order, every time', () => {
  for (const [x, z] of PLACES) {
    const a = F.selectFarCells(x, z).map((c) => c.id);
    const b = F.selectFarCells(x, z).map((c) => c.id);
    assert.deepEqual(a, b);
    assert.equal(new Set(a).size, a.length, 'no cell twice');
  }
});

test('the count stays under the draw-call ceiling at the spawn, the origin and far out on every side', () => {
  for (const [x, z] of PLACES) {
    const n = F.selectFarCells(x, z).length;
    assert.ok(n > 8 && n <= F.FAR_MAX_CELLS, `${n} cells at (${x}, ${z})`);
  }
  // and over a coarse sweep of the whole valley
  let most = 0;
  for (let x = -40000; x <= 40000; x += 6500) for (let z = -40000; z <= 40000; z += 6500) most = Math.max(most, F.selectFarCells(x, z).length);
  assert.ok(most <= F.FAR_MAX_CELLS, `the sweep's most is ${most}`);
});

test('no cell overlaps another, and none lies wholly inside the inner radius or past the outer one', () => {
  for (const [x, z] of PLACES) {
    const cells = F.selectFarCells(x, z);
    for (let i = 0; i < cells.length; i++) {
      const a = cells[i];
      assert.ok(F.farthestCorner(a, x, z) >= F.FAR_INNER_M, `${a.id} is wholly inside the street bands`);
      assert.ok(F.nearestEdge(a, x, z) <= F.FAR_OUTER_M, `${a.id} is past the outer edge`);
      for (let j = i + 1; j < cells.length; j++) {
        const b = cells[j];
        const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(!(overlapX > 1e-6 && overlapZ > 1e-6), `${a.id} and ${b.id} overlap`);
      }
    }
  }
});

test('the ring has no hole: every point between 1.5 and 25 miles lies in a selected cell', () => {
  for (const [x, z] of [SPAWN, [0, 0], [20000, -15000]]) {
    const cells = F.selectFarCells(x, z);
    for (let a = 0; a < 360; a += 7) {
      for (let r = F.FAR_INNER_M + 10; r < F.FAR_OUTER_M - 10; r += 1700) {
        const px = x + r * Math.cos((a * Math.PI) / 180);
        const pz = z + r * Math.sin((a * Math.PI) / 180);
        assert.ok(cells.some((c) => px >= c.minX && px < c.maxX && pz >= c.minZ && pz < c.maxZ), `(${px | 0}, ${pz | 0}) at ${((r / F.MILE_M) * 10 | 0) / 10} mi is in no cell`);
      }
    }
  }
});

test('the quadtree rule: a cell above the finest level is never nearer than its own size, and the cell under the player is the finest', () => {
  for (const [x, z] of PLACES) {
    const cells = F.selectFarCells(x, z); // nearest first
    for (const c of cells) if (c.level > 0) assert.ok(F.nearestEdge(c, x, z) >= c.size * F.FAR_SPLIT, `${c.id} is nearer than its own size`);
    assert.equal(cells[0].level, 0, 'the nearest cell is the finest');
    assert.ok(cells.some((c) => c.level === 2), 'the far side of the ring is the coarsest');
  }
});

test('a step of a few metres changes nothing, and a long walk changes the nearest cells only gradually', () => {
  const base = F.selectFarCells(SPAWN[0], SPAWN[1]).map((c) => c.id);
  assert.deepEqual(F.selectFarCells(SPAWN[0] + 3, SPAWN[1] - 3).map((c) => c.id), base);
  const moved = F.selectFarCells(SPAWN[0] + 400, SPAWN[1]).map((c) => c.id);
  const same = moved.filter((id) => base.includes(id)).length;
  assert.ok(same >= base.length * 0.8, `400 m on keeps ${same} of ${base.length} cells`);
});

test('the ghost skyline: the same cell is the same bytes, and the cell id alone decides it', () => {
  const c = F.farCell(0, 3, -2);
  const a = F.ghostBuildings(c);
  const b = F.ghostBuildings(F.farCell(0, 3, -2));
  assert.deepEqual(Array.from(a), Array.from(b));
  assert.notDeepEqual(Array.from(a), Array.from(F.ghostBuildings(F.farCell(0, 3, -1))));
});

test('the ghost skyline: whole records, within the cap, inside the cell, heights and sizes sane, denser at the middle', () => {
  let nearCore = 0;
  let farOut = 0;
  for (const c of [F.farCell(0, 0, 0), F.farCell(0, -1, -1), F.farCell(1, 2, 2), F.farCell(2, 3, -3), F.farCell(2, -4, 1)]) {
    const g = F.ghostBuildings(c);
    assert.equal(g.length % BUILDING_STRIDE, 0);
    assert.ok(g.length / BUILDING_STRIDE <= F.GHOST_MAX_BUILDINGS, `${c.id} is over the cap`);
    for (let i = 0; i < g.length; i += BUILDING_STRIDE) {
      const [x, z, w, d, h] = [g[i], g[i + 1], g[i + 2], g[i + 3], g[i + 4]];
      assert.ok(Math.abs(x) <= c.size / 2 && Math.abs(z) <= c.size / 2, `${c.id}: a building outside its cell`);
      assert.ok(w > 0 && d > 0 && h >= 10 && h <= 400, `${c.id}: w ${w} d ${d} h ${h}`);
      assert.ok(w <= c.size / 12 && d <= c.size / 12, `${c.id}: a footprint wider than its block`);
    }
    if (c.id === '0/0/0') nearCore = g.length;
  }
  farOut = F.ghostBuildings(F.farCell(2, 4, 4)).length;
  assert.ok(nearCore > farOut, 'the middle of the city is denser than its far edge');
  assert.ok(F.ghostDensity(0) > F.ghostDensity(30000));
});

test('the ghost skyline at the spawn: the total over the ring is a few thousand buildings, built in well under a frame', () => {
  const t0 = Number(process.hrtime.bigint()) / 1e6;
  let total = 0;
  for (const c of F.selectFarCells(SPAWN[0], SPAWN[1])) total += F.ghostBuildings(c).length / BUILDING_STRIDE;
  const ms = Number(process.hrtime.bigint()) / 1e6 - t0;
  assert.ok(total > 500 && total <= F.FAR_MAX_CELLS * F.GHOST_MAX_BUILDINGS, `${total} buildings`);
  assert.ok(ms < 200, `${ms.toFixed(1)} ms for the whole ring (no frame has this to do at once: the ring builds 4 cells a frame)`);
});
