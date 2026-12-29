// The Gold Coast in numbers, world metres. The outlines are the map's (way/27523549 hotel and casino in one, way/27523551 the low car park by Flamingo, way/135296659 the pool); what
// stands where along the front is read off the aerial. No height is published: photographs show nineteen stacks of two rooms on each long side, 711 rooms in all, so ten floors, and the
// tiled edge of the roof eleven floors over the ground, 32 m; the stair tower stands four more metres over that.
import type { P2 } from '../../districts/heroFaces.ts';

export const GOLD_COAST = {
  id: 'valley-gold-coast',
  zone: 'Gold Coast',
  origin: { x: -1822, z: -180 },
  site: { x0: -1980, x1: -1590, z0: -266, z1: -87 },
  /** The map's outline of all of it: the hotel, the casino, the roof over the drive, the bridge to the garage. */
  whole: [
    [-1881.1, -252.5], [-1705.3, -252.9], [-1705.2, -227.5], [-1721.4, -227.5], [-1721.3, -208.7], [-1680.2, -208.8], [-1680.2, -198.3], [-1695.4, -198.2], [-1695.3, -170.3], [-1722.7, -170.3],
    [-1722.7, -148], [-1907.7, -147.4], [-1907.8, -162.4], [-1963.9, -162.3], [-1964.1, -227.7], [-1881, -228],
  ] as readonly P2[],
  /** Its walls behind the porches: the front one four and a half metres back from the outline. */
  casino: [[-1959.6, -228], [-1721.4, -228], [-1721.4, -170.3], [-1727.2, -170.3], [-1727.2, -152], [-1907.7, -152], [-1907.7, -166.6], [-1959.6, -166.6]] as readonly P2[],
  /** The front wall, the line of its porches; the same two of the western stretch, which stands back. */
  wall: -152,
  porch: -147.5,
  westWall: -166.6,
  westPorch: -162.2,
  /** The top of the front, of the east half, and of the hall in the west half. */
  top: 12.6,
  topEast: 13.6,
  topWest: 14.6,
  /** The hotel: ten floors of rooms over a base, the eave, the stair tower's own eave. */
  tower: { x0: -1881, x1: -1705.3, z0: -252.7, z1: -227.8 },
  stair: { x0: -1779.4, x1: -1768.8 },
  floors: 10,
  floor: 2.92,
  foot: 2.1,
  eave: 32,
  stairEave: 37,
  /** The stacks of windows: the middle of the first on either side of the stair, and from one to the next. */
  stacks: { west: -1789, east: -1759.4, step: 8.1, stepWest: 8.3, nWest: 11, nEast: 7 },
  /** The roof over the drive on the east side, its lantern, the bridge. */
  cover: { x0: -1722.7, x1: -1695.3, z0: -198.2, z1: -170.3, y0: 5.4, y1: 10.4 },
  lantern: { x0: -1716.4, x1: -1701.6, z0: -192.6, z1: -175.6 },
  bridge: { x0: -1721.4, x1: -1680.2, z0: -208.7, z1: -198.3 },
  garage: [[-1807.9, -93], [-1963.6, -91.5], [-1964, -129.5], [-1808.3, -131.1]] as readonly P2[],
  deck: 3.4,
  pool: [
    [-1913.4, -241.8], [-1911.9, -241.2], [-1909.5, -241.2], [-1907.5, -240.7], [-1906.3, -238.6], [-1906, -234.7], [-1908.8, -234.6], [-1909.6, -233.6], [-1911.8, -233.3], [-1913.2, -233.5],
    [-1914.2, -234.7], [-1921.1, -234.8], [-1921, -238.9], [-1919.5, -239.5], [-1918.5, -240.7], [-1918.5, -243.2], [-1913.8, -243.3],
  ] as readonly P2[],
  garden: { x0: -1956, x1: -1883, z0: -251, z1: -229 },
  /** The lot east of the drive to the door, inside its kerb; and the one beyond the sign. */
  lot: { x0: -1783, x1: -1697.6, z0: -131.4, z1: -89 },
  lotEast: { x0: -1684, x1: -1593, z0: -131.4, z1: -89 },
  /** The big sign by Flamingo, a broad side to each way of the road. */
  sign: { x: -1668.4, z: -101 },
  drive: -1789,
} as const;
