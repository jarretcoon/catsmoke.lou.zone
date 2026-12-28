// Silver City Plaza, across the Boulevard from Resorts World: Ross, a gift shop, 7-Eleven, a tour desk, Denny's and Walgreens in one row, and their tall sign.
// Outlines from the map (© OpenStreetMap contributors, ODbL), the rest after photographs. World metres, x east, z south. Pure numbers.
export type P = readonly [number, number];
type Front = readonly [P, P];

export const SILVER = {
  id: 'hero-silver-city', zone: 'Silver City Plaza', origin: { x: 805, z: -2010 }, site: { x0: 756, x1: 886, z0: -2066, z1: -1960 },
  ross: {
    way: 'way/160585816', h: 7.6,
    ring: [[815.1, -2061.2], [871.6, -2060], [871.6, -2057.3], [878.8, -2056.8], [882.9, -2039.8], [875.5, -2037.7], [875.7, -2015.9], [815.3, -2017], [815.3, -2029.7], [798.7, -2030.5], [795.9, -2033.1], [809.3, -2057.4], [812, -2055.4]] as readonly P[],
    /** Fronts run from the viewer's left to the viewer's right. */
    west: [[809.3, -2057.4], [795.9, -2033.1]] as Front,
  },
  shops: { way: 'way/160585820', h: 5.4, ring: [[787, -2008.6], [798.7, -2030.5], [815.3, -2029.7], [815.3, -2017], [811.3, -2016.8], [811.5, -2008.3]] as readonly P[], west: [[798.7, -2030.5], [787, -2008.6]] as Front },
  dennys: { way: 'way/1381561598', h: 6, ring: [[813.8, -2008.3], [813.1, -1992], [780.4, -1992.7], [778.6, -1994.6], [787, -2008.6], [811.5, -2008.3]] as readonly P[], west: [[787, -2008.6], [778.6, -1994.6]] as Front },
  walgreens: { way: 'way/160585814', h: 5.9, ring: [[836.4, -1991.5], [835.9, -1964.3], [780.3, -1965.2], [780.4, -1992.7], [813.1, -1992]] as readonly P[], west: [[780.4, -1992.7], [780.3, -1965.2]] as Front, south: [[780.3, -1965.2], [835.9, -1964.3]] as Front },
  /** The tall sign by the sidewalk, and the way its south face looks: down the Boulevard. */
  pole: { x: 783.2, z: -2031.4, yaw: Math.atan2(-0.466, 0.885) },
  /** The green posts where the drive comes in. */
  posts: [[765, -1998.4], [776.4, -1995.6]] as Front,
} as const;
