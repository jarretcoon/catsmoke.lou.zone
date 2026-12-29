// The old neon signs the city and the Neon Museum put back up on the median of Las Vegas Boulevard, from Sahara to Washington: which, where, and what each has
// to tell. World metres, x east, z south; each stands in the middle of the median as the map draws it (© OpenStreetMap contributors, ODbL). Pure numbers.
// The signs themselves: neonTrailSigns.ts.
export interface TrailSign {
  readonly id: string;
  readonly name: string;
  readonly says: string;
  readonly x: number;
  readonly z: number;
  /** Its front looks down the Boulevard, at whoever comes up from the Strip; its back is the same sign for whoever comes down. */
  readonly yaw: number;
  /** The median between its curbs, there (m). */
  readonly wide: number;
}

export const TRAIL: readonly TrailSign[] = [
  { id: 'rummel', name: 'Rummel Motel', says: '1952 to 2017. A heated pool was worth a sign on top of the sign.', x: 1759.46, z: -3916, yaw: -0.4922, wide: 3.3 },
  { id: 'par-a-dice', name: 'Par-A-Dice Motel', says: '1953 to about 2010. Say it out loud.', x: 1925.4, z: -4236.08, yaw: -0.3819, wide: 4.35 },
  { id: 'fun-city', name: 'Fun City Motel', says: '1952 to 2020. It stood by Sahara Avenue, under this same little wheel.', x: 2211.31, z: -4770, yaw: -0.4826, wide: 3.8 },
  { id: 'domino', name: 'Motel Domino', says: '1953 to 1995. “Deluxe Accomodations.” When they restored it they left the spelling alone.', x: 2366.92, z: -5062.01, yaw: -0.4866, wide: 3.05 },
  { id: 'lone-palm', name: 'Lone Palm Motel', says: '1954 to the nineties. It stood on the Strip, where New York-New York is now.', x: 2599.86, z: -5501.7, yaw: -0.4837, wide: 1.35 },
  { id: 'clark-inn', name: 'Clark Inn Motel', says: '1947 to 1970. Air conditioned, back when that was worth an arrow.', x: 2663.64, z: -5622.01, yaw: -0.4897, wide: 2.45 },
  { id: 'golden-inn', name: 'Golden Inn Motel', says: '1961 to 2004. It promised 98 steps to downtown. On four feet it is more.', x: 2713.29, z: -5716, yaw: -0.4845, wide: 2.7 },
  { id: 'apache', name: 'Apache Motel', says: '1961 to 2010. TV, tubs and ice, and an arrow so you would not drive past them.', x: 2754.45, z: -5793.99, yaw: -0.4885, wide: 2.35 },
  { id: 'hacienda', name: 'Hacienda Horse and Rider', says: 'He rode over the Hacienda, at the south end of the Strip, from 1967. In 1996 he was the first sign the Neon Museum brought back.', x: 2875.37, z: -6021.99, yaw: -0.4837, wide: 1.05 },
  { id: 'lucky-cuss', name: 'Lucky Cuss Motel', says: '1955 to 2002. A cuss is a stubborn fellow. This one got lucky.', x: 3004, z: -6264, yaw: -0.4769, wide: 1.1 },
  { id: 'normandie', name: 'Normandie Motel', says: 'Betty Willis drew it, and the Welcome sign. “Elvis slept here,” it says. He is not here to ask.', x: 3037.82, z: -6326.06, yaw: -0.4678, wide: 6.25 },
  { id: 'society', name: 'Society Cleaners', says: '1946 to 2014. A top hat and a cane, to pick up your shirts.', x: 3103.27, z: -6468.57, yaw: -0.4166, wide: 5.95 },
  { id: 'bow-arrow', name: 'Bow & Arrow Motel', says: 'About 1954 to 1986. The arrow still points at the motel. The motel is gone.', x: 3299.36, z: -6848, yaw: -0.4651, wide: 5.1 },
  { id: 'slipper', name: 'Silver Slipper', says: '1950 to 1988. It turned on a pole across from the Desert Inn. They say Howard Hughes bought the place because the slipper lit his bedroom.', x: 3340.23, z: -6939.14, yaw: -0.3973, wide: 2.9 },
  { id: 'horseshoe', name: 'Binion’s Horseshoe', says: '1951 to 2004, on Fremont Street. Benny Binion would take your first bet, however big it was.', x: 3360.59, z: -6989.7, yaw: -0.3381, wide: 3.5 },
];

/** Signs that stand near each other are one district, so that the four miles do not load as one. */
export const PARTS: readonly { readonly id: string; readonly signs: readonly string[] }[] = [
  { id: 'hero-neon-oakey', signs: ['rummel', 'par-a-dice'] },
  { id: 'hero-neon-charleston', signs: ['fun-city', 'domino'] },
  { id: 'hero-neon-bridger', signs: ['lone-palm', 'clark-inn', 'golden-inn', 'apache', 'hacienda'] },
  { id: 'hero-neon-stewart', signs: ['lucky-cuss', 'normandie', 'society'] },
  { id: 'hero-neon-washington', signs: ['bow-arrow', 'slipper', 'horseshoe'] },
];
/** Lowest a sign may hang where it is wider than its median: a truck and what it carries go under. */
export const OVER_LANES = 5.6;
/** No tree of the median this near a sign, up or down the road from it and as far to the side: from a car it would stand before it (m). */
export const IN_SIGHT = { along: 21, beside: 4.2 } as const;
export function hidesSign(x: number, z: number): boolean {
  return TRAIL.some((t) => {
    const [dx, dz, c, s] = [x - t.x, z - t.z, Math.cos(t.yaw), Math.sin(t.yaw)];
    return Math.abs(dx * s + dz * c) < IN_SIGHT.along && Math.abs(dx * c - dz * s) < IN_SIGHT.beside;
  });
}
/** How near Lou reads one from (m): from the curb, or from the lane beside it. */
export const READ = 5;
