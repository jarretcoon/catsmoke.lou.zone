import type { moveCat as MoveCat } from '../../catPhysics';
import type { PlatformBox } from '../builder';
import { walkCheck, type WalkPocket } from '../walkCheck';
import { REAL_CENTRE } from './spec';

/**
 * The Sphere's reachability test (sphere-rebuild-plan.md section 6): nothing Lou can stand on may be a place he cannot leave.
 *
 * Each slice of the rebuild registers the modules it builds (a floor, a concourse ring, a tier, the plaza) here, in the same PR, and a PR
 * cannot merge while any module has a pocket: a pocket is a spot he can stand on with no chain of walks and jumps back to open street
 * (src/world/walkCheck.ts floods the world's real colliders with the cat's own `moveCat`). A module is a disc of the map, so each is
 * checked on its own and quickly; the whole venue is checked together at a coarser grid.
 *
 * The planned checks that are not wired yet are listed in `PLANNED`; the report prints them so none is forgotten.
 */

/** The loader's stages (section 5): a module belongs to the first stage it needs. */
export type Stage = 'outline' | 'street' | 'interiorA' | 'interiorB';

export interface ReachModule {
  id: string;
  stage: Stage;
  /** The disc to flood: centre (game metres), radius, and how far from the centre open street starts. */
  cx: number;
  cz: number;
  rmax: number;
  rexit: number;
  /** Cell size in metres (0.5 by default; 0.25 around rails, steps and portals). */
  grid?: number;
}

/** What each slice adds: S1 the base ring, S2 the plaza, S3 the atrium, S4 the concourses, S5 the bowl. */
export const MODULES: ReachModule[] = [
  // S1: the base wall's ring and the plaza round it (the lab's empty ground): the wall must be sealed, so nothing inside it can be entered
  { id: 'base-ring', stage: 'street', cx: REAL_CENTRE.x, cz: REAL_CENTRE.z, rmax: 100, rexit: 90, grid: 1 },
];

/** Checks the plan lists that need geometry that does not exist yet: the slice that builds it turns the line into a real check. */
export const PLANNED: readonly string[] = [
  'S2: entry coverage: every entry (Plaza Entry, bridge landing, VIP gate, rideshare spawn, the unstick spot) reaches every door',
  'S3/S4: every escalator, lift and stair exit point is clear and standing-reachable',
  'S5: falls and jump-ins from every rail top, tier edge and suite roof have a way back (zero enterable pockets)',
  'S5: from each of the 6 row types the "get up" spot is a walkable aisle cell',
  'S8: the whole check per loader state: outline only, + street, + interior A, + A + B, B unloaded while the cat is outside',
];

export interface ReachResult {
  modules: Array<{ id: string; stage: Stage; spots: number; pockets: number; sealed: number; ms: number }>;
  pockets: Array<{ module: string; pocket: WalkPocket }>;
  planned: readonly string[];
  failures: string[];
}

/** Flood each module's disc on the world's real colliders. */
export function runReach(boxes: readonly PlatformBox[], moveCat: typeof MoveCat, mods: readonly ReachModule[] = MODULES): ReachResult {
  const res: ReachResult = { modules: [], pockets: [], planned: PLANNED, failures: [] };
  for (const mod of mods) {
    const rep = walkCheck(boxes, moveCat, { cx: mod.cx, cz: mod.cz, rmax: mod.rmax, rexit: mod.rexit, grid: mod.grid });
    // a pocket that can be jumped or fallen into is a trap; a sealed void (a closed room nobody can get into) is not
    const bad = rep.pockets.filter((p) => p.enterable > 0);
    res.modules.push({ id: mod.id, stage: mod.stage, spots: rep.nodes, pockets: bad.length, sealed: rep.pockets.length - bad.length, ms: Math.round(rep.seconds * 1000) });
    for (const p of bad) {
      res.pockets.push({ module: mod.id, pocket: p });
      res.failures.push(`${mod.id}: a pocket of ${p.cells} cells at (${p.sample.map((n) => n.toFixed(1)).join(', ')}), ${p.enterable} enterable`);
    }
  }
  return res;
}
