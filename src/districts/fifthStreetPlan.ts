// The Historic Fifth Street School, 401 South Fourth Street: the grammar school of 1936, after photographs and the map. Its frame looks south over the parking
// lot: u to the east (Las Vegas Boulevard, once Fifth Street), v to the south. Pure numbers: the test reads them too.
export type P = readonly [number, number];
/** u0, u1, v0, v1. */
export type Box = readonly [number, number, number, number];

export const SCHOOL = {
  id: 'hero-fifth-street-school',
  zone: 'Historic Fifth Street School',
  origin: { x: 2600, y: 0, z: -5600 },
  frame: { x: 2600, z: -5600, yaw: -0.4945 },
  site: { x0: 2538, x1: 2664, z0: -5672, z1: -5536 },
  /** The school, and the roof over the gymnasium's porch. */
  ways: ['relation/19562016', 'way/1561244774'],
} as const;
export const world = (u: number, v: number): P => {
  const { x, z, yaw } = SCHOOL.frame;
  return [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)];
};

export const GYM: Box = [-51.6, -29.9, -18, 13.5];
export const PORCH: Box = [-55.9, -51.6, -6.1, 7.7];
/** How high the porch's floor lies. */
export const STEP = 0.45;
export const SIDE_DOOR: Box = [-45, -36.9, -23.1, -18];
export const COURT: Box = [-20, 9.8, -6.1, 6.2];
/** The long house by the Boulevard, the two between it and the gymnasium, the one at the north end and its short neighbour, each with its walks inside it. */
export const EAST: Box = [9.4, 21.2, -59, 53.7];
export const NORTH: Box = [-29.9, 15.3, -18.3, -6.1];
export const SOUTH: Box = [-29.9, 15.3, 6.2, 17.6];
export const BAR: Box = [-12, 27.9, -65, -53.2];
export const STUB: Box = [-1.7, 13, -42, -29.8];
/** The tall front with the old main door in its corner. */
export const HALL: Box = [15, 28.8, -4.8, 7];
/** The walks under the roofs are this deep. */
export const WALK = 2.6;
/** The ways through: from the Boulevard's porch to the courtyard, and from the plaza under the north house. */
export const PASS = { v: 4.5, w: 2.4 } as const;
export const GAP = { u: -14.4, w: 2.4 } as const;
export const OLD_DOOR: Box = [21.3, 27, 3.2, 7];

/** From the Boulevard into the courtyard, out again to the plaza and Fourth Street. */
export const WAY: readonly P[] = [[32.5, 10.5], [25.2, 9], [25.2, 5.6], [22.4, 4.5], [14, 4.5], [10.8, 4.5], [5, 0.2], [-8, 0.2], [-14.4, -4.5], [-14.4, -7.4], [-14.4, -12], [-14.4, -17], [-14.4, -26.9], [-36, -28.6], [-58, -31]];
export const PLAZA: readonly P[] = [[-62, -28.6], [-36.2, -28.6], [-36.2, -18], [9.6, -18], [9.6, -30], [-1.4, -30], [-1.4, -36.6], [-36.2, -36.6], [-36.2, -33.6], [-62, -33.6]];
/** Trees in the courtyard's beds and the plaza's planters. */
export const TREES: readonly P[] = [[-14.6, 2.9], [-14.6, -2.4], [-6.4, 2.9], [-6.4, -2.4], [2.2, 2.9], [2.2, -2.4]];
export const PLANTERS: readonly P[] = [[-30.6, -24.2], [-23.6, -24.2], [-7.4, -24.2], [2.6, -24.2], [-27.2, -33], [-19.6, -33], [-10, -33]];
export const CART: P = [-1.8, -4.9];
export const BENCHES: readonly (readonly [P, number])[] = [[[-2.2, 5.3], Math.PI], [[-17.6, -4.2], Math.PI / 2], [[-15.4, -28.9], 0]];
