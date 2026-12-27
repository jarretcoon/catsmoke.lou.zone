// The Metro station south of Mandalay Bay, after photographs and the map: a one-storey house of red-brown block and cream stucco along its car park. Its
// frame stands at the north corner of the south wing and looks east at the car park: u to the north, v to the east. Pure numbers: the test reads them too.
import { PAVEMENT, STATION_AT, STATION_DOOR } from '../realMap/metroStationFacts.ts';

export type P = readonly [number, number];
/** u0, u1, v0, v1. */
export type Box = readonly [number, number, number, number];

export const STATION = {
  id: 'hero-metro-station',
  zone: 'Metro • South Central Area Command',
  origin: { x: -92.74, y: 0, z: 3377 },
  frame: { x: -92.74, z: 3377, yaw: Math.PI / 2 + 0.0202 },
  site: { x0: -132, x1: -74, z0: 3334, z1: 3412 },
  ways: ['way/364846560'],
} as const;
export const world = (u: number, v: number): P => {
  const { x, z, yaw } = STATION.frame;
  return [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)];
};

/** The wing with the name on its gable (north), the wing at the other end, the middle with the doors, and the block behind. */
export const GABLE: Box = [16.02, 36.25, -25.1, 3.52];
export const SOUTH: Box = [-27.72, 0, -13.6, 0];
export const MIDDLE: Box = [0, 16.02, -25.1, -3.25];
export const REAR: Box = [-17.65, 1, -34.6, -13.6];
export const LINK: Box = [1, 5.09, -29.7, -25.1];
/** The tower by the entrance: brick, open below and at the top. */
export const TOWER: Box = [-3.5, -0.7, 0, 2.8];
/** The doors: the middle and the width, as the room has them. */
export const ENTRY = { u: 2.6, w: STATION_DOOR.half * 2, h: STATION_DOOR.h } as const;
export const CANOPY: Box = [-0.7, 5.6, -3.25, 2.4];
/** The brick that stands out beside the doors, and the pier at its end. */
export const BUMP: Box = [5.7, 11, -3.25, -2.4];
export const PIER: Box = [11, 12.3, -3.25, -1.7];

/** The pavement along the car park, and the court before the doors. */
export const WALK: Box = [-27.7, 36.2, 6.4, 8.9];
export const COURT: Box = [-0.6, 16, -3.3, 6.4];
/** The gravel under the walls. */
export const BEDS: readonly Box[] = [[16, 36.2, 3.5, 6.4], [-27.7, -0.6, 0, 6.4]];
export const FLAG: P = [9.6, 3.4];
export const BOLLARDS: readonly P[] = [-0.2, 1.7, 3.6, 5.5, 7.4, 9.3, 11.2, 13.1].map((u) => [u, 6] as const);
/** Small trees with bare branches, the mesquite in the island, and shrubs along the foot of the walls. */
export const TREES: readonly P[] = [[18.2, 5], [35, 5], [-6.6, 4.6], [-15.4, 4.8], [-24, 4.7]];
export const MESQUITE: P = [31.2, 11.9];
export const SHRUBS: readonly P[] = [17.1, 19.9, 21.3, 22.8, 24.2, 26.9, 28.6, 30.2, 31.7, 35.1, -4.8, -8.9, -10.6, -12.9, -17.6, -19.8, -21.7, -26.2].map((u, i) => [u, 4.35 + ((i * 7) % 5) * 0.16] as const);

/** The bays kept for Metro, nose to the pavement at the south end of the row: where each begins, a bay's width, how deep they are painted. */
export const BAYS = { u: -20.6, w: 2.75, n: 6, v0: 9.7, v1: 15.2 } as const;
/** Which of them have a cruiser in them. */
export const CRUISERS = [0, 1, 3, 4] as const;
export const cruiser = (bay: number): P => world(BAYS.u + (bay + 0.5) * BAYS.w, BAYS.v0 + 2.75);

/** From the car park to the front door and in. */
export const WAY: readonly P[] = [[2.4, 12], [2.6, 7.6], [2.6, 2], [2.6, -2.4]];
/** (the pavement he is let out on, in the frame's numbers) */
export const OUT: P = ((): P => {
  const [dx, dz] = [STATION_AT[0] + PAVEMENT.x - STATION.frame.x, STATION_AT[1] + PAVEMENT.z - STATION.frame.z];
  const { yaw } = STATION.frame;
  return [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];
})();
