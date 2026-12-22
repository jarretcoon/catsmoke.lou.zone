// The Strat's ids and measures (heroStrat.district.ts), apart from the drawing so that the tests can read them. World metres (FRAMES.md). Heights
// are read off photographs against the tower's 350 m; plan outlines are OpenStreetMap's.

export const TOWER_ID = 'way/135457469';
export const PODIUM_ID = 'way/135456188';
export const HOTEL_ID = 'way/543641711';
export const RIDES_ID = 'way/503324066';

export const TOWER = { x: 1544.7, z: -3607.4 } as const;
export const TOWER_M = 350;
/** 24 levels (the map's tag). */
export const HOTEL_M = 80;
export const PODIUM_M = 14;

/** The three legs, as angles in the (x, z) plane: one towards the Boulevard (east), the others north-west and south-west. */
export const LEG_ANGLES = [0, (2 * Math.PI) / 3, (-2 * Math.PI) / 3] as const;
/** A leg by height: how far from the axis its outer and inner edges stand, and how thick it is. An inner edge past the shaft leaves an opening. */
export const LEG: readonly { y: number; out: number; in: number; thick: number }[] = [
  { y: 0, out: 30, in: 20, thick: 9 },
  { y: 30, out: 26, in: 16, thick: 8 },
  { y: 62, out: 22, in: 5, thick: 7 },
  { y: 120, out: 16, in: 5, thick: 6 },
  { y: 185, out: 11, in: 5, thick: 5 },
  { y: 205, out: 10.5, in: 8, thick: 4.5 },
  { y: 236, out: 14.5, in: 11.5, thick: 4.5 },
];
/** The middle shaft's radius at the ground and under the pod. */
export const SHAFT = { base: 7.5, top: 6 } as const;

/** The pod, ring by ring, as [radius, height]: the collar, the lattice bowl, the dark glass bowl above it and the tiers on the roof. */
export const COLLAR: readonly [number, number][] = [[6, 233], [15, 235], [15, 240], [12.5, 241]];
export const LATTICE: readonly [number, number][] = [[12.5, 241], [15.5, 244], [19.5, 255]];
export const GLASS: readonly [number, number][] = [[20.5, 255.5], [26, 268], [26, 270.5], [24.5, 271]];
export const ROOF: readonly [number, number][] = [[24.5, 271], [17, 271.5], [16, 277], [12, 277.5], [8, 283], [2.5, 284]];
export const MAST = { from: 283, to: TOWER_M, base: 2.6, top: 0.7 } as const;

/** The round glass entrance at the tower's foot, and the red ring over it. */
export const DRUM = { r: 21, high: 24, ring: 25, ringTop: 29 } as const;
