// The Westgate Las Vegas, as plain numbers (no three.js: checks/unit/westgate.test.mjs reads it in Node). The outlines and the tower's 375 feet are
// OpenStreetMap's; the sign's 279 feet are what is left of it since a storm took its top in 1994. World metres, x east, z south.

export type P = readonly [number, number];

export const WESTGATE_IDS = ['way/134691921', 'way/85402000', 'way/1183910831', 'way/134687304', 'way/134687305'] as const;
export const ORIGIN = { x: 1850, z: -2320 } as const;

/** The mapped outline of the whole resort, the tower's foot inside it. */
export const PODIUM: readonly P[] = [[1840.36, -2497.38], [1887.3, -2416.7], [1922.61, -2393.37], [1931.11, -2407.94], [1924.11, -2412.02], [1930.87, -2424.53], [1935.7, -2421.64], [1939.32, -2428.14], [1979.65, -2405.07], [1970.95, -2389.92], [1967.81, -2391.6], [1962.51, -2383.44], [1977.96, -2373.1], [1996.83, -2372.74], [1996.79, -2364.21], [2026.69, -2364.26], [2026.79, -2338.28], [2002.78, -2338.44], [2002.36, -2298.35], [2029.6, -2298.33], [2029.74, -2237.47], [2001.65, -2237.3], [2009.38, -2223.84], [1992.48, -2214.21], [1998.04, -2204.61], [1998.28, -2195.82], [1993.39, -2195.85], [1993.24, -2172.88], [1912.83, -2126.47], [1912.35, -2106.28], [1786.81, -2105.77], [1786.81, -2111.54], [1776.42, -2111.54], [1775.7, -2149.28], [1762.9, -2149.27], [1763.03, -2187.97], [1776.16, -2187.74], [1776.16, -2226.2], [1786.06, -2226.2], [1786.06, -2237.97], [1843.51, -2272.11], [1826.85, -2282.93], [1835.54, -2295.67], [1842.05, -2308.17], [1845.43, -2317.79], [1847.12, -2325.95], [1848.08, -2335.1], [1847.66, -2345.76], [1844.21, -2367.3], [1847.35, -2368.51], [1844.69, -2379.8], [1840.1, -2381.97], [1835.03, -2384.85], [1831.17, -2389.89], [1789.92, -2467.95]];
export const PODIUM_Y = 10;

/** The tower's three long hollow faces, each walked with its outside on the right, and its three ends. */
export const WEST_FACE: readonly P[] = [[1822.59, -2478.48], [1888.02, -2367.43], [1891.83, -2360.36], [1893.16, -2354.36], [1892.85, -2347.83], [1891.39, -2341.46], [1889.72, -2336.84], [1874.47, -2310.74]];
export const SOUTH_FACE: readonly P[] = [[1895.64, -2298.41], [1911.17, -2324.36], [1914.57, -2328.64], [1919.16, -2332.54], [1924.73, -2335.91], [1929.56, -2337.96], [1936.65, -2339.02], [2026.59, -2338.45]];
export const NORTH_FACE: readonly P[] = [[2026.46, -2363.92], [1937.46, -2363.47], [1931.82, -2363.63], [1926.08, -2365.26], [1920.64, -2368.19], [1915.62, -2372.02], [1911.57, -2376.16], [1907.5, -2381.86], [1843.93, -2491.24]];

/** Heights: where the rooms start and end, the parapet of the lower parts, the crown's two floors, and the head of the south end (375 ft). */
export const TOWER = { foot: 10, rooms: 97, parapet: 101.4, crown: 108, head: 114.3 } as const;
/** Where along the west face the crown starts: two thirds down the north-west wing, at a pier with a box on it. The same place on the far side. */
export const STEP_W: P = [1866.1, -2404.6];
export const STEP_E: P = [1887.2, -2416.9];
/** Where the east wing's crown ends. */
export const STEP_X = 1984;

/** One bay of rooms, metres. */
export const BAY = 4.6;

/** The name on the crown, over the hollow of the west face: its middle, its length and height. */
export const NAME = { at: [1888.6, -2349.4] as P, long: 30, y0: 101.8, y1: 110.4 } as const;

/** The roof over the drive in front of the doors, and the white piers that carry it, on the island and along the wall, clear of the lanes. */
export const PORTE: readonly P[] = [[1848.08, -2335.1], [1847.12, -2325.95], [1845.43, -2317.79], [1842.05, -2308.17], [1835.54, -2295.67], [1826.85, -2282.93], [1816.61, -2289.94], [1801.72, -2300.91], [1807.69, -2310.91], [1811.26, -2318.73], [1813.67, -2326.11], [1815.27, -2334.89], [1815.98, -2346.09], [1847.66, -2345.76]];
export const PORTE_UNDER = 6;
export const PORTE_Y = 9;
export const PIERS: readonly P[] = [[1819.4, -2342.6], [1818.2, -2331.6], [1815.2, -2320.4], [1810.4, -2310.4], [1804.8, -2301.6], [1844.6, -2344.7], [1844.4, -2327], [1841, -2313], [1834.4, -2299.4]];

/** The two that sell something: the gift shop beside the front doors and the sportsbook's walk-up window, both on the walk under the roof. */
export const GIFTS: P = [1847.3, -2341];
export const BOOK: P = [1833.4, -2292.6];

/** The great sign: 279 feet high, 150 wide across the top, its faces to the south and the north. */
export const SIGN = { x: 1661, z: -2260, tall: 85 } as const;
/**
 * One half of its fan of tapering leaves, from the middle outward: how far out each leaf's inner and outer edge stands at the top and at the foot, and how
 * high its inner and outer corner is, all as a share of the whole height; and how thick it is, metres.
 */
export const LEAVES: readonly { top: readonly [number, number]; foot: readonly [number, number]; y: readonly [number, number]; thick: number }[] = [
  { top: [0.012, 0.098], foot: [0, 0.034], y: [0.8, 1], thick: 13 },
  { top: [0.098, 0.15], foot: [0.034, 0.06], y: [0.965, 0.945], thick: 11.6 },
  { top: [0.15, 0.198], foot: [0.06, 0.084], y: [0.91, 0.89], thick: 10.2 },
  { top: [0.198, 0.242], foot: [0.084, 0.106], y: [0.858, 0.84], thick: 8.8 },
  { top: [0.242, 0.284], foot: [0.106, 0.135], y: [0.81, 0.775], thick: 7.4 },
];
/** The older small sign by the way in from Paradise Road, and the black stone below it. */
export const PYLON: P = [1634, -2331];
export const STONE: P = [1629, -2327];

/** The Paradise Event Center on the corner, and the lower rooms along its north side. */
export const HALL: readonly P[] = [[1763.03, -2187.97], [1762.9, -2149.27], [1762.79, -2111.66], [1684.57, -2111.91], [1684.92, -2217.58], [1763.13, -2217.33]];
export const HALL_Y = 14;
export const ROOMS: readonly P[] = [[1757.81, -2217.34], [1702.29, -2217.52], [1702.55, -2229.11], [1713.9, -2229.11], [1723.07, -2229.59], [1732.01, -2230.79], [1740.93, -2232.72], [1751.55, -2236.33]];
export const ROOMS_Y = 9.5;
/** What stands on the podium: the ballrooms in the south-west, the hall in the east, the old showroom. Ring and roof height. */
export const BLOCKS: readonly { ring: readonly P[]; y: number }[] = [
  { ring: [[1776.16, -2226.2], [1822, -2226.2], [1830, -2212], [1830, -2105.9], [1786.81, -2105.77], [1786.81, -2111.54], [1776.42, -2111.54], [1775.7, -2149.28], [1776.16, -2187.74]], y: 13.6 },
  { ring: [[1785, -2187], [1830, -2187], [1830, -2150], [1785, -2150]], y: 17 },
  { ring: [[1967, -2298.33], [2029.6, -2298.33], [2029.74, -2237.47], [1980, -2237.4], [1967, -2262]], y: 15.5 },
  { ring: [[1902, -2232], [1922, -2260], [1953, -2244], [1938, -2204], [1928, -2200]], y: 15 },
];

/** The part of the podium's roof that people use, the pool and the courts: no machines stand on it. The rest of the roof goes round it. */
export const DECK: readonly P[] = [[1786.06, -2237.97], [1843.51, -2272.11], [1850, -2290], [1900, -2300], [1918, -2296], [1918, -2262], [1902, -2232], [1900, -2200], [1912.83, -2190], [1912.83, -2126.47], [1912.35, -2106.28], [1830, -2106], [1830, -2212], [1822, -2226.2], [1786.06, -2226.2]];
export const REST: readonly P[] = [...PODIUM.slice(41), ...PODIUM.slice(0, 29), [1912.83, -2190], [1900, -2200], [1902, -2232], [1918, -2262], [1918, -2296], [1900, -2300], [1850, -2290], [1843.51, -2272.11]];
/** The low link between the event center and the ballrooms. */
export const LINK: readonly P[] = PODIUM.slice(33, 37);

/** On the pool deck over the casino: the pool, the big blue umbrellas, the white cabanas, and the four tennis courts at the south edge. */
export const POOL: readonly P[] = [[1856, -2230], [1860, -2238], [1872, -2240], [1882, -2239], [1885, -2231], [1880, -2222], [1870, -2219], [1859, -2221]];
export const UMBRELLAS: readonly (readonly [number, number, number])[] = [[1858, -2254, 6], [1845, -2230, 8], [1890, -2231, 6], [1862, -2208, 6], [1912, -2292, 8], [1906, -2280, 8]];
export const COURTS: readonly P[] = [[1844.4, -2142], [1863, -2142], [1881.4, -2142], [1900, -2142]];

/** What stands on the ground, by kind. */
export const SPOTS = {
  palms: [[1640, -2250], [1646, -2238], [1634, -2276], [1642, -2290], [1652, -2302], [1660, -2286], [1676, -2276], [1688, -2256], [1700, -2246], [1716, -2238.6], [1738, -2242], [1756, -2243.6], [1770, -2246], [1784, -2251], [1796, -2257], [1806, -2264], [1816, -2272], [1721, -2266.6], [1754, -2264], [1760, -2262.6], [1777, -2250.4], [1806.8, -2340.6], [1818, -2402], [1826, -2394.6]],
  shrubs: [[1648, -2246], [1655, -2243], [1663, -2242], [1671, -2243.6], [1639, -2262], [1636, -2268], [1681, -2262], [1684, -2268], [1637, -2284], [1647, -2297], [1626, -2322], [1628.2, -2322.8], [1638, -2326], [1641, -2329], [1624, -2300], [1624, -2290], [1624, -2280], [1624, -2270], [1624, -2260], [1624, -2250], [1624, -2240]],
  lamps: [[1690, -2250], [1728, -2243], [1762, -2244.6], [1800, -2260.4]],
} satisfies Record<string, readonly P[]>;
