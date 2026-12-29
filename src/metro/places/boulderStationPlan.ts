// Boulder Station in numbers, world metres. The outlines are the map's (way/88930441 casino and hotel in one, way/744194783 the cinema, way/319325693 the roof over the drive,
// way/88952511 the car park); the towers, the drum, the hotel's walls, the pool and the sign are read off the aerial. No height is published: the hotel has fifteen floors
// (the encyclopedia and the city's visitor bureau), the rest is measured in the photographs against its doors and cars.
import type { P2 } from '../../districts/heroFaces.ts';

/** The entrance on the west side looks southwest. What stands there is in its own numbers: u to the right of who looks at it, v out of it. */
const west = { x: 7848.41, z: -2006.3, out: [-0.76, 0.65] as readonly [number, number] };
const at = (u: number, v: number): P2 => [west.x + u * west.out[1] + v * west.out[0], west.z - u * west.out[0] + v * west.out[1]];
/** The drum: half its width, how far its corners are cut, where its middle stands; and the opening in its front, `deep` to the wall with the doors. */
const drum = { v: -10.8, half: 11.8, cut: 4.4, open: 6.4, deep: 3.8 } as const;
const front = drum.v + drum.half;

const map: readonly P2[] = [
  [7880.2, -1981.2], [7861.6, -2001.7], [7852.6, -2001.4], [7841.5, -2014.4], [7842.2, -2023], [7800.7, -2068.4], [7796.1, -2069.6], [7772.6, -2096.5], [7803.3, -2121.3], [7800.9, -2124.2], [7844.5, -2163.2],
  [7857.6, -2146.8], [7865.8, -2146.1], [7871.1, -2151.4], [7878.6, -2143.7], [7906.1, -2170.4], [7919.1, -2183.7], [7918.9, -2189.7], [7923, -2194.7], [7928, -2194], [7930.4, -2222.1], [7967.1, -2219.5],
  [7966.4, -2202.8], [7951.6, -2203.4], [7951, -2189.7], [7947.6, -2189.9], [7946.5, -2164.7], [7950.4, -2164.5], [7949.8, -2150.2], [7952.7, -2150.1], [7952.2, -2138.5], [7955, -2138.4], [7954.6, -2126.8],
  [7961.4, -2118.8], [7954.2, -2111.3], [7962.9, -2101.3], [7960.2, -1977.5], [7927.9, -1978.2],
];
/** Where the roofs step down: the hall with the floor stands higher than the rooms round the hotel. */
const step: readonly P2[] = [[7850, -2105], [7885, -2138], [7928, -2138]];
/** The drum's front with its opening, in place of the map's three straight pieces there. */
const round: readonly P2[] = [
  at(drum.half, front - drum.cut), at(drum.half - drum.cut, front), at(drum.open, front), at(drum.open, front - drum.deep), at(-drum.open, front - drum.deep), at(-drum.open, front), at(drum.cut - drum.half, front), at(-drum.half, front - drum.cut), at(-drum.half, -7.2),
];

export const BOULDER = {
  id: 'valley-boulder-station',
  zone: 'Boulder Station',
  origin: { x: 7900, z: -2100 },
  site: { x0: 7768, x1: 8022, z0: -2404, z1: -1926 },
  /** The map's outline of the casino and the hotel. */
  whole: map,
  /** The same as its walls stand: the drum with its opening on the west side. */
  casino: [map[0], map[1], ...round, ...map.slice(4)] as readonly P2[],
  high: [map[0], map[1], ...round, map[4], map[5], ...step, ...map.slice(19)] as readonly P2[],
  low: [...map.slice(5, 20), step[2], step[1], step[0]] as readonly P2[],
  /** The casino's parapet, and the lower one round the hotel. */
  top: 10.2,
  lower: 7.4,
  cinema: [
    [7967.1, -2219.5], [7982.6, -2218.9], [7983.3, -2234.1], [8001.2, -2233.4], [8000.3, -2210.7], [8002.8, -2210.6], [8000.5, -2153.5], [7996.9, -2153.6], [7996.3, -2138.8], [7992.9, -2138.9], [7992.4, -2125.3],
    [7954.6, -2126.8], [7955, -2138.4], [7952.2, -2138.5], [7952.7, -2150.1], [7949.8, -2150.2], [7950.4, -2164.5], [7946.5, -2164.7], [7947.6, -2189.9], [7951, -2189.7], [7951.6, -2203.4], [7966.4, -2202.8],
  ] as readonly P2[],
  cover: [[7927.9, -1978.2], [7926.7, -1951.1], [7880.7, -1953.7], [7881.8, -1981.1]] as readonly P2[],
  garage: [[7983.7, -2301.5], [7918.8, -2242.8], [7931.9, -2228.9], [7930.4, -2222.1], [7928, -2194], [7923, -2194.7], [7924.6, -2226.7], [7912.5, -2237.7], [7824.3, -2335.3], [7893.6, -2399.3]] as readonly P2[],
  /** The front looks south: the middle of the roof over the drive, where that meets the wall. In its own numbers the roof goes from -23 to 23 and 27.3 out. */
  front: { x: 7904.85, z: -1979.65, out: [-0.0508, 0.9987] as readonly [number, number] },
  roof: { half: 23, deep: 27.3, eave: 5, ridge: 10.6, back: 13 },
  /** The gable with the name across the middle of it, the arch of ironwork in the gable. */
  gable: { half: 13.2, apex: 11.3, arch: 11, rise: 4.1 },
  clock: { u: 0.45, v: 13.7, half: 2.35 },
  corners: [[7884, -1955], [7924.5, -1953.6]] as readonly P2[],
  west,
  drum,
  green: { u: 15, v: -6.4, half: 2.05 },
  /** The two towers of the east side. */
  east: [[7964.4, -2002], [7965.5, -2030]] as readonly P2[],
  /** The hotel: fifteen floors, the long sides look northwest and southeast; the bay with the glass stair is at its northeast end. */
  hotel: { x: 7834, z: -2137.3, out: [-0.6667, -0.7454] as readonly [number, number], long: 24.9, deep: 8.4, foot: 5, eave: 41, top: 44.2, floors: 15 },
  /** The brick pavilion at the corner by the car park. */
  pavilion: { x: 7924.6, z: -2189.2, out: [-0.77, -0.638] as readonly [number, number], half: 4.7, top: 9.6 },
  /** The sign between the two west lots, seen from both sides. */
  sign: { x: 7806.5, z: -1977.3, along: [0.741, -0.672] as readonly [number, number] },
  pool: [[7883.5, -2167.6], [7889.1, -2161.4], [7878.2, -2151.6], [7872.6, -2157.8]] as readonly P2[],
} as const;
