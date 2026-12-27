// Hilton Grand Vacations Club on the Boulevard and Sky Las Vegas, the two towers on the west side of the Strip north of Circus Circus, in numbers: which
// outlines of the map each replaces, where its fronts are, its floors, its posts and its doors. Outlines are OpenStreetMap's; the rest is read off
// photographs. World metres. heroHilton.ts and heroSkyTower.ts draw them, checks/unit/northtowers.test.mjs checks them.
import { front, on } from './heroChapelsPlan.ts';
import type { P } from './heroChapelsPlan.ts';

export interface NorthTower {
  readonly id: string;
  readonly zone: string;
  readonly ways: readonly string[];
  readonly origin: { readonly x: number; readonly z: number };
  readonly site: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  /** Where one is served, and the way from the Boulevard's sidewalk to it. */
  readonly door: P;
  readonly way: readonly P[];
  /** Posts, signs and trunks on the ground, each with its reach. */
  readonly things: readonly (readonly [string, P, number])[];
}

// ---- Hilton Grand Vacations Club on the Boulevard, 2650 S Las Vegas Boulevard
/** The tall wing looks south over the drive, its narrow end at the Boulevard; the long wing looks east; the lobby lies in the corner between them. */
export const TALL = front([1054.72, -2786.03], [1125.27, -2807.27]);
export const LONG = front([1073.3, -2692.46], [1048.1, -2776.61]);
export const LOBBY = front([1048.1, -2776.61], [1054.72, -2786.03]);
/** The wings' outlines in their fronts' numbers, and how high they go: the walls between the two end blocks, and the blocks. */
export const TALL_WING = {
  ring: [[-36.85, 0], [36.85, 0], [36.85, -6.37], [41.55, -6.37], [41.55, -18.88], [-27.7, -18.88], [-27.7, -23.17], [-36.85, -23.17]] as readonly P[],
  u0: -27.7, u1: 29, back: -18.88, foot: 18.3, crown: 97.6, top: 116, ends: 121.5,
} as const;
export const LONG_WING = {
  ring: [[-43.9, 0], [43.9, 0], [43.9, -18.65], [-34.6, -18.65], [-34.6, -15.9], [-42.5, -15.9], [-42.5, -6.75], [-43.9, -6.75]] as readonly P[],
  u0: -34.6, u1: 35, back: -18.65, foot: 15.25, crown: 79.3, top: 86, ends: 90,
} as const;
/** The low round house behind the lobby, and the lobby's own piece between it and the wings. */
export const ROTUNDA: readonly P[] = [[1037.58, -2805.98], [1044.91, -2801.87], [1050.01, -2788.54], [1047.68, -2783.18], [1045.87, -2779.03], [1030.58, -2774.27], [1024.21, -2778.4], [1018.79, -2792.99], [1023.25, -2802.5]];
export const LOBBY_RING: readonly P[] = [[1048.1, -2776.61], [1054.72, -2786.03], [1053.2, -2791], [1048.6, -2791.5], [1045.4, -2780], [1046.6, -2776.2]];
/** The roof over the drive, in the lobby front's numbers: from the doors out over the bend, its nose round. */
export const PORTE = { v0: 1.2, turn: 13.5, half: 13, reach: 26.6, soffit: 5.7, top: 8.3 } as const;
export const PORTE_POSTS: readonly P[] = [[1.6, 24.6], [6.6, 23.2], [-10.8, 11.2], [10.8, 10.2], [-4.6, 4.6], [4.6, 4.6]];
/** The preview centre's own small canopy on the long wing. */
export const PREVIEW = { u: 17, half: 5, out: 4.2, y0: 4.3, y1: 6 } as const;
export const HILTON_SIGN = { x: 1116.2, z: -2760.6, yaw: 1.1, w: 5.4 } as const;

// ---- Sky Las Vegas, 2700 S Las Vegas Boulevard
/** Its front on the Boulevard. The map's outline reaches over the side street's walk by a metre or two: the walls stand back from it. */
export const PLAZA = front([1038.2, -2609.9], [1058.2, -2646.6]);
export const PLAZA_RING: readonly P[] = [[-17.7, 0], [20.9, 0], [22.3, -5], [21.9, -21.3], [22.4, -39.8], [26.5, -51.1], [17.1, -68.7], [12.9, -77.8], [-16.1, -35.3], [-24.4, -22.2]];
/** The glass corner box, the open walk under the offices with its columns, the residents' porch. */
export const PLAZA_BOX = { u0: -17.5, u1: -8.6, v: 0.6, back: -10.4, top: 13.2 } as const;
export const PLAZA_WALK = { u0: -8.6, u1: 13.8, v: -3.2, h: 4.7, posts: [-1.1, 6.3, 13.4] } as const;
export const PLAZA_PORCH = { u0: 14.6, u1: 20.4, out: 2.6, h: 4.4 } as const;
export const PLAZA_NORTH = { u0: 13.8, u1: 20.9, top: 9.2 } as const;
export const DECK = 12.6;
export const OFFICES = { back: -15, top: 17.6 } as const;
/** The tower: `u` along it (north), `v` across (east). It leans over the street on the map (the outline was drawn from a slanted picture): here it stands inside its podium. */
export const SHAFT = { x: 1025, z: -2640, yaw: Math.atan2(0.964, -0.267), long: 24, half: 11.4, flat: 13, floor: 3.2, ends: 139, top: 148, tip: 152 } as const;
export const CVS_DOOR = -5.6;

export const NORTH_TOWERS = {
  hilton: {
    id: 'hero-hilton',
    zone: 'Hilton Grand Vacations Club',
    ways: ['relation/6138877'],
    origin: { x: 1080, z: -2760 },
    site: { x0: 1012, x1: 1136, z0: -2834, z1: -2684 },
    door: on(LOBBY, 0, 2.2),
    way: [[1122.6, -2768.6], [1112, -2784], [1080, -2780.6], [1067, -2777.4], on(LOBBY, 0, 12), on(LOBBY, 0, 1.6)],
    things: [
      ...PORTE_POSTS.map(([u, v]) => ['post', on(LOBBY, u, v), 0.62] as const),
      ...[-1, 1].map((s) => ['sign', [HILTON_SIGN.x + Math.cos(HILTON_SIGN.yaw) * s * 2.4, HILTON_SIGN.z - Math.sin(HILTON_SIGN.yaw) * s * 2.4], 0.5] as const),
      ...[-1, 1].map((s) => ['preview post', on(LONG, PREVIEW.u + s * (PREVIEW.half - 0.4), PREVIEW.out - 0.4), 0.35] as const),
    ],
  },
  sky: {
    id: 'hero-sky',
    zone: 'Sky Las Vegas',
    ways: ['way/543641002', 'way/134068316'],
    origin: { x: 1025, z: -2640 },
    site: { x0: 979, x1: 1069, z0: -2686, z1: -2603 },
    door: on(PLAZA, CVS_DOOR, -1.6),
    way: [on(PLAZA, CVS_DOOR, 7), on(PLAZA, CVS_DOOR, -2.4)],
    things: [
      ...PLAZA_WALK.posts.map((u) => ['column', on(PLAZA, u, -0.5), 0.6] as const),
      ...[PLAZA_PORCH.u0 + 0.2, PLAZA_PORCH.u1 - 0.2].map((u) => ['porch post', on(PLAZA, u, PLAZA_PORCH.out - 0.2), 0.2] as const),
    ],
  },
} as const satisfies Record<string, NorthTower>;
