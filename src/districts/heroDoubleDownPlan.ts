// The numbers of the Double Down Saloon (heroDoubleDown.district.ts): the outline is the map's own, the heights from photographs of 2018 to 2026. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 2015, z: 1041 } as const;
export const SITE = { x0: 2004.5, x1: 2026, z0: 1031.8, z1: 1049.2 } as const;

/** The house (way/966155068): north-west, north-east, south-east, south-west. */
export const HOUSE: readonly [P, P, P, P] = [[2008.39, 1032.16], [2021.31, 1032.23], [2021.22, 1048.91], [2008.3, 1048.85]];
export const TOP = 5;
/** The shingle roof over the door: how far it runs along the front, how far out, its underside, the top of its board, the top of the shingles, their lean. */
export const PORCH = { z0: 1033.3, z1: 1042.1, x1: 2024, under: 2.55, eaves: 3.05, top: 3.8, lean: 1 } as const;
export const POSTS: readonly P[] = [[2023.7, 1033.6], [2023.7, 1041.8]];
/** The two boards with bulbs round them, on the front: the middle along it, half the width, bottom and top. */
export const NAME = { z: 1045.5, half: 2.95, y0: 3.95, y1: 4.8 } as const;
export const TONIGHT = { z: 1037.6, half: 2.3, y0: 3.92, y1: 4.72 } as const;
/** The steel door the bands load in through, the door leaf with the skeleton (it always stands open), the barrel for the butts. */
export const LOADING = { z: 1046.7, w: 1.05, h: 2.15 } as const;
export const LEAF = { z: 1038.05, w: 1.1, h: 2.2 } as const;
export const BARREL = { x: 2021.95, z: 1042.2, r: 0.34 } as const;
/** People: x, z, the way they look. */
export const WAITING: readonly (readonly [number, number, number])[] = [[2022.6, 1035.4, 0.6], [2023, 1036.3, -2.6], [2022.8, 1043.5, 1.4], [2023.2, 1046.2, -1.2]];
/** Fan palms behind the house: x, z, height. */
export const PALMS: readonly (readonly [number, number, number])[] = [[2006.4, 1035.4, 11], [2006.6, 1038.6, 12.5], [2006.2, 1043.4, 10.5]];
