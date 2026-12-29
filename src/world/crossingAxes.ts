// Which way each crosswalk runs over its road, from the real footways (data/street/crossings.json, scripts/crossing-axes.mjs), how far it stands from its
// point of the map to be clear of the street beside it, and which of the map's
// crossings are painted at all. Shared by the paint (districts/stripCrossings.ts) and the cars that stop at it (streaming/laneGraph.ts). Pure, no state.
import AXES from '../../data/street/crossings.json' with { type: 'json' };

const DEG: Readonly<Record<string, number>> = AXES.deg;
const MOVE: Readonly<Record<string, readonly number[]>> = AXES.move;
const GONE = new Set<number>(AXES.gone);

/** Whether a point of the map with these tags is a crosswalk with paint: signalled, marked, zebra or uncontrolled. */
export const paintedCrossing = (tags: Readonly<Record<string, string>> | undefined): boolean => tags?.highway === 'crossing' && /traffic_signals|marked$|zebra|uncontrolled/.test(tags.crossing ?? '') && !/unmarked/.test(tags.crossing ?? '');

/** Whether the crosswalk at this point of the map was taken away (its people go over a footbridge). */
export const goneCrossing = (id: number): boolean => GONE.has(id);

/** How far (x, z) the paint stands from the crosswalk's point of the map: clear of the lanes of the street beside it. */
export const crossingMove = (id: number): readonly [number, number] => {
  const by = MOVE[id];
  return by ? [by[0] / 10, by[1] / 10] : [0, 0];
};

/** The unit direction (x, z) the crosswalk at this point of the map runs in, one way or the other; null when it runs square over its road. */
export function crossingAxis(id: number): [number, number] | null {
  const deg = DEG[id];
  return deg === undefined ? null : [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
}
