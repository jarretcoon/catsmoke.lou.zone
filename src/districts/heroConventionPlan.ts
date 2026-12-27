// The Las Vegas Convention Center's North, Central and South Halls, as plain numbers (no three.js: checks/unit/convention.test.mjs reads it in Node). The
// outline is OpenStreetMap's; the ribbon of roof along the front is measured off an aerial photograph of September 2025, three months before the new
// lobby opened, and its heights off photographs of the finished front. World metres, x east, z south.
import { Ribbon } from './ribbonRoof.ts';
import type { Station, V } from './ribbonRoof.ts';

export type P = readonly [number, number];

export const CONVENTION_ID = 'way/27925846';
/** The covered walk in front of the old Central Hall, gone since the new front was built; the roof of the Loop's Central Station. */
export const CONVENTION_ROOF_IDS = ['way/565876959', 'way/948550322'] as const;

export const ORIGIN = { x: 1830, z: -1890 } as const;
export const SOUTH_ORIGIN = { x: 2040, z: -1550 } as const;

/** How high the halls' roofs are, and the foot of the glass storey along the North Hall over the walk. */
export const NORTH_Y = 15;
export const CENTRAL_Y = 13.5;
export const EAST_Y = 9.5;
export const STOREY_Y = 5.6;

/** The ribbon: from the bridge over Paradise Road along the North Hall, up in a wave over the grand lobby, down and along the Central Hall. */
const FRONT: readonly Station[] = [
  { f: [1640, 7.7, -1951.2], g: [1640, 7.5, -1957] },
  { f: [1655, 11.4, -1937.8], g: [1659, 11, -1941.6] },
  { f: [1672, 15, -1924.8], g: [1676.5, 14.4, -1929.2] },
  { f: [1689, 16.8, -1912], g: [1692, 16.2, -1917.6] },
  { f: [1725, 17.2, -1911], g: [1725, 16.6, -1917.8] },
  { f: [1752, 17.8, -1910.8], g: [1754, 17, -1917.8] },
  { f: [1764, 20.4, -1908.6], g: [1775, 18.4, -1917.8] },
  { f: [1772, 27, -1893.5], g: [1784, 23, -1902] },
  { f: [1781, 33, -1876.5], g: [1793, 27.4, -1884] },
  { f: [1790.5, 32.4, -1861], g: [1802, 27, -1866] },
  { f: [1800.5, 23.6, -1851], g: [1811, 20.4, -1849] },
  { f: [1808, 14.4, -1843], g: [1817, 13.2, -1837] },
  { f: [1811.5, 10.8, -1832], g: [1819.8, 10.2, -1827] },
  { f: [1811.6, 9.9, -1812], g: [1821.2, 9.4, -1810] },
  { f: [1811, 9.6, -1789], g: [1821, 9.2, -1788] },
  { f: [1793, 9.6, -1739], g: [1804.6, 9.2, -1741] },
  { f: [1789.5, 9.6, -1700], g: [1794.6, 9.2, -1700.6] },
  { f: [1789.5, 9.6, -1657.4], g: [1794.6, 9.2, -1660.2] },
];
export const RIBBON = new Ribbon(FRONT);
export const [LOBBY_0, LOBBY_1] = [RIBBON.mark(6), RIBBON.mark(12)];
export const NORTH_1 = RIBBON.mark(5);
export const lipAt = (s: number): number => (s < RIBBON.mark(3) ? 1.2 + (1.4 * s) / RIBBON.mark(3) : 2.6 - (s > LOBBY_1 ? 0.9 * Math.min(1, (s - LOBBY_1) / 30) : 0));

/** Where the ribbon's top ends at the back, along it: on the North Hall's roof, on the Central Hall's, against its wall. */
const BACKS: readonly (readonly [number, V])[] = [
  [0, [1644, 8.4, -1961.8]], [1, [1663, 12, -1945.8]], [2, [1681, 15.2, -1934]], [3, [1694, 15.2, -1926]], [4, [1726, 15.2, -1926]], [5, [1758, 15.2, -1932]],
  [6, [1790, 15.2, -1950]], [7, [1816, 15.2, -1942]], [8, [1846, 15.2, -1926.4]], [9, [1858, 13.7, -1892]], [10, [1850, 13.7, -1866]], [11, [1836, 13.7, -1846]],
  [12, [1828.4, 11.2, -1828]], [13, [1828.4, 10.5, -1811]], [14, [1828.4, 10.3, -1789]], [15, [1814.4, 10.3, -1743]], [16, [1814, 10.3, -1700.6]], [17, [1814, 10.3, -1660.2]],
];
export function backAt(s: number): V {
  let i = 1;
  while (i < BACKS.length - 1 && s > RIBBON.mark(BACKS[i][0])) i++;
  const [[k0, a], [k1, c]] = [BACKS[i - 1], BACKS[i]];
  const t = Math.max(0, Math.min(1, (s - RIBBON.mark(k0)) / (RIBBON.mark(k1) - RIBBON.mark(k0))));
  return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
}

/** The North Hall's walls on the ground, set back under its glass storey along the drive. */
export const NORTH: readonly P[] = [[1640, -1961.8], [1692.6, -1922], [1776, -1922], [1834.5, -1922], [1834.5, -1925.23], [1947.15, -1925.23], [1947.27, -2075.35], [1877.79, -2075.23], [1877.55, -2089.8], [1868.29, -2089.68], [1868.41, -2075.36], [1804.01, -2075.99], [1804.16, -2087.62], [1795.39, -2087.64], [1795.38, -2076.3], [1724.75, -2076.17], [1724.73, -2084.92], [1715.56, -2084.9], [1715.59, -2076.31], [1640.92, -2075.61], [1639.32, -1970.25]];
/** The Central Hall and what is built on to it in the east, and the lower halls behind the two. */
export const CENTRAL: readonly P[] = [[1834.5, -1922], [1834.5, -1925.23], [2038.5, -1925.7], [2038.5, -1887.4], [2223.71, -1887.01], [2223.58, -1722.08], [1928.42, -1722.31], [1928.38, -1672.36], [1960.28, -1672.34], [1960.26, -1649.84], [1812.9, -1649.9], [1813.23, -1659.79], [1793.79, -1660.09], [1793.82, -1700.08], [1813.3, -1700], [1814.03, -1750.25], [1827.67, -1750.37], [1827.72, -1869.91], [1834.49, -1869.9]];
export const EAST: readonly P[] = [[2038.5, -1966.98], [2127.19, -1966.99], [2126.76, -1887.2], [2038.5, -1887.2]];

/** The white box with the name over the lobby's doors: the middle of the glass behind it, the way to the right for who looks at it, half its width. */
const L = Math.hypot(18, 36);
export const PORTAL = { at: [1793.4, -1883.4] as P, ux: 18 / L, uz: 36 / L, half: 20, deep: 4.8, y: 5.8 } as const;
/** The smaller ways in along the Central Hall. */
export const SIDE_DOORS: readonly { s: number; half: number }[] = [{ s: RIBBON.mark(13) + 6, half: 5 }, { s: RIBBON.mark(14) + 26, half: 5 }, { s: RIBBON.mark(15) + 20, half: 5 }, { s: RIBBON.mark(16) + 20, half: 6 }];

/** The columns of the covered walk along the North Hall, under the front of its glass storey. */
export const columnsAt = (): P[] => {
  const out: P[] = [];
  for (let s = 8; s < RIBBON.mark(6) - 6; s += 10) {
    const { g } = RIBBON.at(s);
    out.push([g[0] + 0.35, g[2] - 0.75]);
  }
  return out;
};

/** The far kerb of the drive that comes in from Paradise Road, round the lobby; the bollards stand along it. */
export const KERB: readonly P[] = [[1758, -1915], [1767, -1909.6], [1776.6, -1896], [1787, -1877.4], [1797, -1859.6], [1803, -1848], [1802.6, -1838], [1797, -1829.4], [1789, -1824.8]];
export const PLAZA_LINE: readonly P[] = [[1788.4, -1800], [1788.4, -1742], [1786.6, -1738], [1786.6, -1664]];
export const MASTS: readonly P[] = [[1776.4, -1905.6], [1797.6, -1860.6], [1805, -1836], [1792, -1786], [1788.6, -1752], [1788, -1722], [1788, -1690]];
export const TREES: readonly P[] = [[1803, -1796], [1798, -1784], [1804, -1776], [1794, -1770], [1799, -1762], [1792, -1756]];
export const BEDS: readonly (readonly [number, number, number, number])[] = [[1800, -1792, 5, 3], [1797, -1778, 6, 4], [1794.6, -1763, 4, 5], [1700, -1903.6, 0, 0]];

/** The Loop's Central Station in front of the lobby: a roof on posts, stairs down behind shutters (it runs for shows). */
export const LOOP: readonly P[] = [[1811.11, -1816.2], [1798.6, -1822.6], [1792.7, -1810.8], [1793.4, -1807.6], [1803.6, -1802.4]];

/** What the front stands on: pale concrete under the roads. */
export const PAVED: readonly P[] = [[1640, -1962], [1640, -1941], [1658, -1928], [1686, -1909], [1760, -1909], [1796, -1846], [1780, -1828], [1778.6, -1800], [1778.6, -1655], [1813, -1655], [1794, -1661], [1795, -1700], [1822, -1789], [1820, -1836], [1834, -1866], [1834, -1921], [1693, -1921.6], [1641, -1961.8]];

// ---------------------------------------------------------------- the South Hall, two floors, over the road from the others

export const SOUTH_Y = 25;
/** The bridge of halls over Desert Inn Road: its underside, high over a truck, and its roof. */
export const BRIDGE_UNDER = 6.8;
export const BRIDGE_Y = 19;
export const BRIDGE: readonly P[] = [[1813.1, -1649.9], [1904.81, -1649.88], [1905.7, -1617], [1906, -1579.95], [1812.87, -1579.95], [1812.7, -1617.9]];
export const SOUTH: readonly P[] = [[1803.6, -1580], [2327.35, -1578.93], [2327.31, -1515.29], [2329.85, -1515.29], [2329.84, -1502.59], [2303.57, -1496.86], [2290.6, -1496.87], [2290.58, -1478.04], [2281.9, -1478.05], [2281.89, -1470.02], [2244.03, -1470.05], [2244.03, -1478.26], [2199.09, -1478.29], [2199.09, -1469.2], [2161.87, -1469.24], [2161.87, -1478.15], [1943.34, -1478.32], [1943.33, -1470.04], [1825.21, -1469.52], [1825.16, -1477.55], [1794, -1478.4], [1794, -1514.6], [1789.04, -1514.5], [1785.62, -1571.53], [1803.61, -1571.52]];
/** The round lobby at its west end: middle, radius, the height of its glass and of its roof. */
export const DRUM = { x: 1782, z: -1497.6, r: 18, glass: 17, y: 20.5 } as const;
/** The bridge's legs, between the roads under it. */
export const legsAt = (): P[] => [-1646.5, -1611.2, -1594.6].flatMap((z) => [1818, 1840, 1859, 1878, 1900].map((x): P => [x, z]));
/** The place in front of the round lobby. */
export const SOUTH_PLAZA: readonly P[] = [[1782, -1519], [1788, -1516], [1794, -1478], [1780, -1466], [1745, -1466], [1719, -1476], [1756, -1514], [1770, -1530], [1778, -1552], [1786, -1572]];
export const SOUTH_TREES: readonly P[] = [[1731, -1478], [1738, -1484], [1745, -1490.4], [1752, -1497], [1757, -1503]];
export const FLAGS: readonly P[] = [[1750.5, -1478], [1750.5, -1482.5], [1750.5, -1487]];
export const SOUTH_BOLLARDS: readonly P[] = [[1722, -1474.6], [1760, -1509.4], [1774, -1524]];
export const SOUTH_MASTS: readonly P[] = [[1741, -1475], [1760, -1512.6], [1781, -1534]];
