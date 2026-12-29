// "63", the building on the corner of Harmon Avenue in front of the Shops at Crystals: Arte Museum, Ocean Prime, Jason Aldean's Kitchen + Bar. Its outline as
// mapped, what stands on it, its terrace level with the footbridges (stripBridges.ts opens their parapet to it). World metres. Three-free: the tests read it too.
export type P = readonly [number, number];
export const ORIGIN = { x: -110, z: 690 } as const;
export const SIXTY_THREE_ID = 'way/1421481100';
export const SITE = { x0: -156, x1: -66, z0: 648, z1: 734 } as const;

/** Round it as mapped, from the west along Harmon Avenue, down the Boulevard side and back. */
export const NORTH: readonly P[] = [[-139.86, 671.26], [-136.87, 664.1], [-134.65, 663.1], [-130.17, 660.31], [-123.77, 657.57], [-117.39, 655.26], [-109.27, 654.22], [-101.2, 654.62], [-95.31, 655.6], [-89.15, 657.47], [-84.31, 659.94], [-77.61, 663.84]];
export const EAST: readonly P[] = [[-77.61, 663.84], [-82.63, 670.57], [-84.74, 679.28], [-88.31, 682.69], [-87.87, 688.06], [-92.04, 692.18], [-91.54, 698], [-96.5, 701.95], [-97.9, 708.92], [-100.55, 711.94]];
export const SOUTH: readonly P[] = [[-100.55, 711.94], [-100.35, 729.54], [-112.11, 724.93], [-113.22, 728.47], [-121.64, 725.3], [-121.06, 723.88], [-137.64, 717.7], [-138.01, 719.12], [-145.82, 716.17], [-144.61, 713.16], [-146.57, 710.75], [-145.46, 707.84], [-152.06, 705.44], [-149.65, 698.84], [-139.86, 671.26]];
/** Over the footbridge along Harmon Avenue the wall stands back behind it. */
export const NORTH_UP: readonly P[] = [[-139.86, 671.26], [-138, 667.3], [-130, 664.3], [-123.8, 662.1], [-117.4, 660.1], [-109.3, 657.5], [-104, 656], [-101.2, 656.4], [-95.3, 657.7], [-89.2, 659], [-84.3, 660.5], [-77.61, 663.84]];

/** The ground floor's ceiling, the level of the footbridges, where the glass begins to lean, the metal over it, the roof terrace, the top of its wall. */
export const [LOW, DECK, LEAN0, LEAN1, ROOF, RIM] = [5.15, 6.3, 9.7, 13.9, 15.4, 16.6] as const;
/** How far the glass has come out at its top. */
export const LEAN: P = [1.4, 0.56];

/** The terrace: its outer edge, from the landing of the bridges to the lobby. */
export const EDGE: readonly [P, P] = [[-73.2, 662.5], [-90.9, 713.2]];
export const TERRACE: readonly P[] = [[-77.9, 660.4], EDGE[0], EDGE[1], [-94, 714.2], [-99.6, 712.2], ...[...EAST].reverse()];

/** The round lobby at its south end, and the wall at the back of it. */
export const LOBBY = { x: -95.5, z: 720.5, r: 9.2, back: -100.3, door: [-94.6, 711.35] as P, half: 1.8, h: 4.6, top: 12.9 } as const;

/** The museum's hall behind the terrace, and the way in through the second bay. */
export const HALL = { x0: -116, x1: -86.6, z0: 667.2, z1: 683, h: 5.2 } as const;
export const HALL_DOOR = { bay: 1, half: 2, h: 3.1 } as const;

/** The drum on the roof with the screen round it: from the north-west round by the Boulevard to the south (degrees from north, clockwise). */
export const DRUM = { x: -113, z: 684, r: 18, y0: 22.4, y1: 34.6, top: 35.4, from: -75, to: 158 } as const;

/** What of a ring lies past x = v (`axis` 0) or z = v (1), on the side `side` points to. */
export function clip(ring: readonly P[], axis: 0 | 1, side: 1 | -1, v: number): P[] {
  const out: P[] = [];
  for (const [i, p] of ring.entries()) {
    const q = ring[(i + 1) % ring.length];
    const [a, c] = [(p[axis] - v) * side, (q[axis] - v) * side];
    if (a >= 0) out.push(p);
    if (a * c < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
  }
  return out;
}
