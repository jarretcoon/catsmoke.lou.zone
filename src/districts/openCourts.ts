// Paved courts whose own floor lies over the drives the map runs through them. No curb is drawn there (stripRoads.district.ts): it would cross the pavers as
// a pale line. World metres, plain data, checked by checks/unit/motelblock.test.mjs.
import { rect } from './heroBlvdInnPlan.ts';
import { inRing } from '../world/buildingGen.ts';

const COURTS: readonly (readonly [number, number])[][] = [
  // the BLVD apartments, from the sidewalk to the back of their courts
  rect(-0.9, 79.1, -47.5, 26.6).map(([x, z]) => [x, z] as const),
];
const boxes = COURTS.map((r) => [Math.min(...r.map((p) => p[0])), Math.max(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[1]))]);

/** Whether a point lies in one of them. */
export const inCourt = (x: number, z: number): boolean => boxes.some((q, i) => x > q[0] && x < q[1] && z > q[2] && z < q[3] && inRing([x, z], COURTS[i] as [number, number][]));
/** Whether one may lie within `r` of a point (by its box). */
export const nearCourt = (x: number, z: number, r: number): boolean => boxes.some((q) => x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r);
