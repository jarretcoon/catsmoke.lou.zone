// Where something built stands in a walking path: a wall, a planter, a sign's post. The people of the road tiles go round it (world/resortFronts.ts steerSteps).
// Worked out for the whole map by scripts/osm-landmark-solids.mjs. No three.js, no DOM.
import file from '../../data/street/walk-solids.json' with { type: 'json' };
import type { Solid } from '../world/resortFronts.ts';

/** Half a cell of the grid, corner to corner. */
const R = 0.55;
/** Somebody steps this far aside to get past something, and is this wide. */
const REACH_M = 9;

function unpack(rows: readonly string[]): Solid[] {
  const all: Solid[] = [];
  let z = 0;
  for (const row of rows) {
    const steps = row.split(' ').map((v) => Number.parseInt(v, 36));
    z += steps[0];
    let x = 0;
    for (let i = 1; i < steps.length; i++) {
      x += steps[i];
      all.push({ x: x * file.cell, z: z * file.cell, r: R });
    }
  }
  return all;
}

/** What the districts laid out by hand stand there. */
export const byHand = (): Solid[] => unpack(file.hand);
let all: Solid[] | null = null;
/** Every one of them (world metres). */
export const standing = (): readonly Solid[] => (all ??= [...byHand(), ...unpack(file.rows)]);

/** Those the walks of one tile can meet. */
export const standingIn = (x0: number, z0: number, x1: number, z1: number): Solid[] =>
  standing().filter((s) => s.x > x0 - REACH_M && s.x < x1 + REACH_M && s.z > z0 - REACH_M && s.z < z1 + REACH_M);
