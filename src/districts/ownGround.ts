// Ground that the road builder made a median and a landmark lays and plants itself: no palms, stones or shrubs of the medians' own there
// (stripRoads.district.ts). World metres.
import { PARK, block } from './heroSmithPlan.ts';
import type { P } from './hallKit.ts';

/** Symphony Park lies between the two sides of its avenue (heroSmith.district.ts). */
export const OWN_GROUND: readonly (readonly P[])[] = [block(PARK.s0 - 3, PARK.s1 + 4, PARK.d0 - 3, PARK.d1 + 3)];

export function onOwnGround(x: number, z: number): boolean {
  for (const r of OWN_GROUND) {
    let hit = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
    if (hit) return true;
  }
  return false;
}
