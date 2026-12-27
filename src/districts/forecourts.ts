// The car parks before the ordinary buildings of the side streets, which the map leaves blank (scripts/forecourts.mjs finds the room: data/street/forecourts.json).
// Each joins the map's own areas as a rectangle whose rows are in step with its edges: stalls against the building's walk, an aisle, and stalls again.
import type { Area } from '../world/buildingGen.ts';

/** How deep a lot can be: a row and its aisle, two rows, two and a second aisle, four (PARKING_TILE's 18 m: 5.5 of stalls, 7 of aisle, 5.5 of stalls). */
export const DEPTHS = [12.5, 18, 30.5, 36] as const;
export const MIN_LENGTH_M = 16;

/** [middle x, middle z, which way the rows run in degrees, length, depth]; the building is on the side (sin, -cos) of that heading. */
export type Forecourt = readonly [number, number, number, number, number];

/** A forecourt as an area of the map. `tags.row` is a point on the line its rows are counted from: the edge by the building. */
export function forecourtArea([x, z, deg, long, deep]: Forecourt): Area {
  const a = (deg * Math.PI) / 180;
  const [ux, uz] = [(Math.cos(a) * long) / 2, (Math.sin(a) * long) / 2];
  const [nx, nz] = [(-Math.sin(a) * deep) / 2, (Math.cos(a) * deep) / 2]; // away from the building
  const o: [number, number][] = [[x - ux - nx, z - uz - nz], [x + ux - nx, z + uz - nz], [x + ux + nx, z + uz + nz], [x - ux + nx, z - uz + nz]];
  return { id: `forecourt/${Math.round(x)},${Math.round(z)}`, k: 'parking', cls: 'surface', tags: { row: `${o[0][0]},${o[0][1]}` }, polys: [{ o, h: [] }] };
}
