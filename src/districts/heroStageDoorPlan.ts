// The numbers of the Stage Door Casino (heroStageDoor.district.ts): the outlines are the map's own, the heights from photographs of 2024 to 2026. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 388, z: -4 } as const;
export const SITE = { x0: 374.6, x1: 400, z0: -27, z1: 18 } as const;

/** The house (way/1423439012), walls and a little parapet over the roof. */
export const HOUSE: readonly P[] = [[396.58, -25.54], [396.82, -5.83], [397.07, 13.73], [378.61, 13.96], [378.38, -5.08], [382.27, -5.12], [382.02, -25.35]];
export const TOP = 5.9;
/** The flat roof over the walk on Linq Lane (way/1423439013) and the awning on Flamingo Road and the east side (way/1423439015). */
export const WEST_ROOF: readonly P[] = [[382.27, -5.12], [378.38, -5.08], [376.85, -5.05], [376.6, -25.28], [377.47, -25.29], [382.02, -25.35]];
export const AWNING: readonly P[] = [[396.82, -5.83], [397.68, -5.84], [398.48, -5.85], [398.72, 15.78], [378.65, 16.02], [378.61, 13.96], [397.07, 13.73]];
/** The underside of both, and the top of the painted board round them. */
export const EDGE = { under: 3.05, top: 3.85 } as const;
/** The white boards with the black letters, standing on the edge. */
export const BOARD = { y0: 4, y1: 5.5 } as const;

/** Posts under the west roof: x, z. */
export const POSTS: readonly P[] = [[377, -24.8], [377, -18.4], [377, -9.6], [377.1, -5.5]];
/** Yellow bollards before the walk. */
export const BOLLARDS: readonly P[] = [[376.2, -21.6], [376.2, -15], [376.2, -12], [376.2, -7.4], [381, 16.8], [384.4, 16.8], [388.4, 16.8], [392.4, 16.8], [396.4, 16.8]];
/** The sign on its pole: across Flamingo Road, so that both ways read it. */
export const MAST = { x: 376.9, z: 15.6, r: 0.24, wide: 3.4, y0: 6.6, top: 12.2 } as const;
/** People: x, z, the way they look. */
export const WAITING: readonly (readonly [number, number, number])[] = [[379, -9.4, 1.2], [379.8, -8.2, -2.4], [378.4, -17.2, -1.6], [386.6, 15.2, 0.4], [387.8, 15.5, -1.8], [379.7, 15.1, 0.2]];
