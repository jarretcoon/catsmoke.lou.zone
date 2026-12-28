// The Veer Towers and the Waldorf Astoria's tower at CityCenter: outlines from the map (© OpenStreetMap contributors, ODbL), the rest after photographs.
// World metres, x east, z south. Pure numbers.
export type P = readonly [number, number];

/** 37 floors that lean 4.6 degrees each, the east tower west and the west tower east: at their tops they nearly touch. `lean`: metres to the east per metre up. */
const LEAN = Math.tan((4.6 * Math.PI) / 180);
export const VEER = {
  id: 'hero-veer', zone: 'Veer Towers', origin: { x: -180, z: 831 }, site: { x0: -226, x1: -134, z0: 803, z1: 862 },
  east: { way: 'way/52134834', ring: [[-164.47, 806.77], [-138.15, 815.95], [-135.96, 856.27], [-166, 844.77], [-164.91, 817.91]] as readonly P[], lean: -LEAN },
  west: { way: 'way/52134835', ring: [[-223.18, 805.4], [-193.5, 816.84], [-193.31, 857.14], [-223.83, 845.92]] as readonly P[], lean: LEAN },
  /** Clear glass to here, then floors of yellow and clear panes, then a screen with the sky behind it. */
  lobby: 20, floor: 3.3, floors: 32, top: 133.4,
} as const;
export const ROOF = VEER.lobby + VEER.floor * VEER.floors;

export const WALDORF = {
  id: 'hero-waldorf-tower', zone: 'Waldorf Astoria', way: 'way/52194829', origin: { x: -140, z: 962 }, site: { x0: -186, x1: -100, z0: 922, z1: 1002 },
  /** From the corner that looks up the Boulevard, clockwise: the end wall, the south side, the west wing, the north wing, the front of the east wing. */
  ring: [[-106.21, 974.77], [-101.94, 1000.43], [-108.05, 998.23], [-125.57, 991.93], [-141.49, 986.42], [-143.79, 992.56], [-170.04, 983.05], [-177.64, 962.2], [-170.31, 962.19], [-184.27, 924.11], [-158.02, 933.99], [-147.59, 958.82], [-114.74, 966.83], [-114, 971.86]] as readonly P[],
  top: 164.3, floor: 3.42,
  /** The sky bar's dark glass on the 23rd floor, and the bronze recess on the north wing. */
  bar: [74, 81] as const, recess: [69, 74.5] as const,
} as const;
