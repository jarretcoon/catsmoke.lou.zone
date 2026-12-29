// Tacos El Gordo's two houses on the Boulevard, south of Convention Center Drive: the white one on the corner with the gift shop beside it, and the plaza with the
// red gables. Outlines from the map (© OpenStreetMap contributors, ODbL), the rest after photographs. World metres, x east, z south. Pure numbers.
export type P = readonly [number, number];

export const CORNER = {
  way: 'way/276427198',
  ring: [[720.6, -1893.5], [718.6, -1897.5], [736, -1929.2], [755.8, -1923.2], [755.8, -1899.2], [733.7, -1897.8], [734, -1892.8]] as readonly P[],
  /** Its two fronts, each from the viewer's left to the viewer's right: the Boulevard's and Convention Center Drive's. */
  west: [[736, -1929.2], [718.6, -1897.5]] as readonly [P, P], north: [[755.8, -1923.2], [736, -1929.2]] as readonly [P, P],
  h: 8.4,
} as const;
export const PLAZA = {
  way: 'way/331347691',
  ring: [[792.6, -1857.1], [796.2, -1857], [799.1, -1856.9], [800.1, -1884.8], [815.5, -1884.6], [814.6, -1829.5], [803.2, -1829.8], [803.1, -1823.4], [802.7, -1808.4], [788, -1808.7], [788.4, -1823.8], [795.3, -1823.6], [795.6, -1835.9], [799.3, -1835.8], [799.5, -1844], [796, -1844.1], [792.6, -1844.2], [788.8, -1844.3], [788.8, -1841.7], [786.5, -1841.8], [786.4, -1836.5], [784, -1836.5], [783.8, -1829.8], [777.8, -1829.9], [777.7, -1827.6], [765.8, -1827.9], [765.7, -1822.8], [716.2, -1824], [716.3, -1827.4], [697.7, -1827.8], [706.3, -1843.1], [703.9, -1844.5], [710.8, -1859.1]] as readonly P[],
  /** The Boulevard's side in two lengths, with a step between them, and the side along the lot. */
  first: [[710.8, -1859.1], [703.9, -1844.5]] as readonly [P, P], second: [[706.3, -1843.1], [697.7, -1827.8]] as readonly [P, P], lot: [[792.6, -1857.1], [710.8, -1859.1]] as readonly [P, P],
  h: 5.2,
} as const;
export const TACOS = { id: 'hero-taco-corner', zone: 'Tacos El Gordo', origin: { x: 740, z: -1870 }, site: { x0: 694, x1: 818, z0: -1934, z1: -1804 } } as const;
