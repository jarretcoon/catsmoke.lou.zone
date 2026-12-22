// Luxor Las Vegas at true size: the numbers. Positions and outlines are OpenStreetMap's (© OpenStreetMap contributors, ODbL), in world metres
// (FRAMES.md: x = -8 + E mi, z = 3,644 - N mi); heights OSM does not give consistently are the published ones. No three.js here: plain data.

/** The district's origin: the middle of the pyramid's footprint. */
export const ORIGIN = { x: -280.5, z: 2156 } as const;

/** way/27858544: a cardinal-aligned square, 185 m by 182 m. Published height 350 ft (107 m); OSM tags 111 with the lamp housing. */
export const PYRAMID = { x0: -373, x1: -188, z0: 2065, z1: 2247, height: 107 } as const;

/** way/118344867 (the body and paws, facing east) and way/118344869 (the 19 x 17 m dome: the head). Published height 110 ft (33.5 m). */
export const SPHINX = { x0: -182, x1: -103, z0: 2142, z1: 2170, headX: -139.5, height: 33.5 } as const;

/** way/399368723. Published height 140 ft (43 m); OSM's height 62 with roof:height 70 contradicts itself. */
export const OBELISK = { x: -57, z: 2154.5, base: 11, height: 43 } as const;

/** way/136520122: the low white base of the two stepped towers, 20 m. */
export const PODIUM_HEIGHT = 20;
export const PODIUM: ReadonlyArray<readonly [number, number]> = [
  [-408, 2000], [-362, 1999], [-362, 1963], [-341, 1963], [-341, 1999], [-307, 1999], [-307, 1966], [-259, 1965], [-259, 1999], [-223, 1998],
  [-224, 1963], [-203, 1962], [-202, 1998], [-148, 1998], [-148, 2018], [-202, 2018], [-202, 2057], [-223, 2057], [-223, 2065], [-340, 2065],
  [-340, 2058], [-361, 2058], [-361, 2039], [-417, 2039], [-417, 2000],
];

/** The podium as boxes [x0, x1, z0, z1], for the colliders. */
export const PODIUM_BOXES: ReadonlyArray<readonly [number, number, number, number]> = [
  [-417, -361, 1999, 2039], [-361, -202, 1999, 2057], [-340, -223, 2057, 2065], [-362, -341, 1963, 1999], [-224, -202, 1962, 1999],
  [-307, -259, 1965, 1999], [-202, -148, 1998, 2018],
];

export interface TowerPart {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** Roof height; the part starts on the 20 m base. */
  h: number;
}

/**
 * The building:part rows of the two towers (way/136516669, way/136520124 and their neighbours): a long middle bar 80 m tall and five steps of 10 m
 * down to each side, 9 m wide each.
 */
export function towerParts(): TowerPart[] {
  const out: TowerPart[] = [
    { x0: -224, x1: -202, z0: 1962, z1: 2057, h: 80 }, // east tower, middle
    { x0: -362, x1: -340, z0: 1963, z1: 2058, h: 80 }, // west tower, middle
  ];
  // [x0, x1] of each step, from the middle outwards, as mapped
  const east: ReadonlyArray<readonly [number, number]> = [[-202, -193], [-194, -184], [-185, -175], [-175, -166], [-166, -157]];
  const eastW: ReadonlyArray<readonly [number, number]> = [[-233, -223], [-242, -232], [-251, -242], [-260, -251], [-269, -260]];
  const west: ReadonlyArray<readonly [number, number]> = [[-341, -331], [-332, -322], [-323, -313], [-314, -304], [-305, -295]];
  const westW: ReadonlyArray<readonly [number, number]> = [[-371, -361], [-380, -371], [-389, -380], [-398, -389], [-408, -398]];
  for (const set of [east, eastW, west, westW]) set.forEach(([x0, x1], i) => out.push({ x0, x1, z0: 1998, z1: 2019, h: 70 - i * 10 }));
  return out;
}

/** The OSM ids the generic buildings must leave out (src/districts/heroIds.ts). */
export const LUXOR_OSM_IDS: readonly string[] = [
  // the pyramid, the towers' base, the sphinx (body, head, its link to the pyramid) and the obelisk
  'way/27858544', 'way/136520122', 'way/118344867', 'way/118344869', 'way/118344870', 'way/399368723',
  // the 22 building:part rows of the two towers
  'way/136516661', 'way/136516662', 'way/136516663', 'way/136516665', 'way/136516667', 'way/136516668', 'way/136516669', 'way/136516670', 'way/136516672', 'way/136516673', 'way/136516674',
  'way/136520109', 'way/136520110', 'way/136520112', 'way/136520113', 'way/136520114', 'way/136520116', 'way/136520117', 'way/136520118', 'way/136520119', 'way/136520121', 'way/136520124',
];
