// The second halls of eight casinos (src/districts/moreFloor.ts): Lou can walk in through the opening and up to every game there.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as PLAN from '../../src/districts/moreFloorPlan.ts';
import { COSMO, HARRAHS, LINQ_CASINO, NYNY, PARK_MGM, PLANET, TREASURE_ISLAND, VENETIAN } from '../../src/gameplay/insides.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const HALLS = [
  ['insideLinq', LINQ_CASINO, PLAN.LINQ_HALL], ['insideHarrahs', HARRAHS, PLAN.HARRAHS_HALL], ['insideParkMgm', PARK_MGM, PLAN.PARK_MGM_HALL], ['insidePlanet', PLANET, PLAN.PLANET_HALL],
  ['insideTi', TREASURE_ISLAND, PLAN.TI_HALL], ['insideCosmo', COSMO, PLAN.COSMO_HALL], ['insideNyny', NYNY, PLAN.NYNY_HALL], ['insideVenetian', VENETIAN, PLAN.VENETIAN_HALL],
];
const all = await solidsOf(HALLS.map(([f]) => f), '?map=real', []);
const STEP = 0.25;
const LOU = 0.22; // half as wide as he is

for (const [file, row, hall] of HALLS) {
  test(`${file}: from the first room he can walk to every game of the second hall, and there are plenty`, () => {
    const [x0, x1, z0, z1] = hall.rect;
    const { side, at } = hall.way;
    const before = { west: [x1 + 3.5, at], east: [x0 - 3.5, at], north: [at, z1 + 3.5], south: [at, z0 - 3.5] }[side];
    const [ox, oz] = row.turn.at(0, 0); // (these insides are moved, never turned)
    const solids = all.get(row.id).filter((c) => c.topY > 0.35 && c.minY < 0.9).map((c) => [c.minX - ox - LOU, c.maxX - ox + LOU, c.minZ - oz - LOU, c.maxZ - oz + LOU]);
    const spots = all.builders.get(row.id).gamblingSpots.map((s) => [s.position.x - ox, s.position.z - oz, s.label]).filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
    assert.ok(spots.length >= 15, `only ${spots.length} games`);
    assert.ok(solids.length > 40, `only ${solids.length} solid things`);
    // flood the floor from in front of the opening
    const [ax, bx, az, bz] = [Math.min(x0, before[0]) - 1, Math.max(x1, before[0]) + 1, Math.min(z0, before[1]) - 1, Math.max(z1, before[1]) + 1];
    const [nx, nz] = [Math.ceil((bx - ax) / STEP), Math.ceil((bz - az) / STEP)];
    const wall = new Uint8Array(nx * nz);
    for (const [cx0, cx1, cz0, cz1] of solids) {
      for (let i = Math.max(0, Math.ceil((cx0 - ax) / STEP)); i < nx && ax + i * STEP < cx1; i++) for (let j = Math.max(0, Math.ceil((cz0 - az) / STEP)); j < nz && az + j * STEP < cz1; j++) wall[j * nx + i] = 1;
    }
    const start = Math.round((before[1] - az) / STEP) * nx + Math.round((before[0] - ax) / STEP);
    assert.equal(wall[start], 0, 'something stands in front of the opening');
    const queue = [start];
    wall[start] = 2;
    while (queue.length) {
      const q = queue.pop();
      const i = q % nx;
      for (const n of [i > 0 ? q - 1 : -1, i < nx - 1 ? q + 1 : -1, q - nx, q + nx]) if (n >= 0 && n < nx * nz && !wall[n]) { wall[n] = 2; queue.push(n); }
    }
    const near = ([x, z]) => {
      for (let i = Math.floor((x - 2 - ax) / STEP); i <= (x + 2 - ax) / STEP; i++) for (let j = Math.floor((z - 2 - az) / STEP); j <= (z + 2 - az) / STEP; j++) if (i >= 0 && i < nx && j >= 0 && j < nz && wall[j * nx + i] === 2) return true;
      return false;
    };
    assert.deepEqual(spots.filter((s) => !near(s)), []);
  });
}
