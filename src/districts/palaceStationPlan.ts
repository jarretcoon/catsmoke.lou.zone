// Palace Station on West Sahara Avenue, in numbers: the tower of 1991 with its dark mansards, its three glass elevators and the name in bulbs, and before it
// the low casino as it was rebuilt in 2018: the canopy with PALACE and STATION between piers of travertine, the bingo hall, the cinema. Outlines are the map's
// (OpenStreetMap, world metres); the rest is read off photographs. The doors and the rooms: realMap/palaceStationFacts.ts.
import { FRONT, WEST } from '../realMap/palaceStationFacts.ts';
import type { P2 } from './heroFaces.ts';

/** The tower: its middle, the way its long front looks (north, a little east), half its length and half its depth. */
const OUT: P2 = [0.6, -0.8];

export const PALACE = {
  id: 'hero-palace-station', zone: 'Palace Station', ways: ['way/276425915', 'way/543645430'],
  origin: { x: -170, z: -3090 }, site: { x0: -330, x1: -44, z0: -3244, z1: -2990 },
  tower: { x: -262.3, z: -3062.8, out: OUT, half: 51, deep: 12.4, foot: 9.6, row: 5.6, rows: 8, arch: 54.4, cornice: 62.4, end: 13.2, mansard: 73, crown: 77, spire: 92 },
  /** The casino's outline without the canopy, the block of the bingo hall that stands out over its windows, and the cinema behind. */
  casino: [
    [-199.6, -3153.42], [-167.15, -3144.18], [-154.84, -3141.65], FRONT[0], FRONT[1], [-111.92, -3136.89], [-98.47, -3134.32], [-92.88, -3140.47], [-84.8, -3142.82], [-53.59, -3117.07], [-54.08, -3109.98], [-61.4, -3100.98],
    [-53.55, -3094.39], [-62.54, -3083.53], [-57.14, -3079.02], [-66.23, -3066.46], [-72.9, -3069.77], [-96.12, -3039.64], [-98.98, -3043.25], [-102.29, -3038.86], [-120.56, -3014.65], [-124.88, -3008.93], [-119.48, -3005.14],
    [-126.15, -2996.05], [-139.73, -3005.56], [-135.69, -3010.49], [-171.86, -3037.69], [-169.37, -3040.98], [-191.61, -3056.41], [-213.49, -3041.58], WEST[1], WEST[0],
  ] as readonly P2[],
  bingo: [[-199.6, -3153.42], [-197.06, -3162.82], [-201.77, -3165.02], [-198.4, -3177.88], [-160.07, -3168.46], [-167.15, -3144.18]] as readonly P2[],
  cinema: [[-115, -3116.7], [-85, -3096.7], [-126.7, -3035], [-161.7, -3060]] as readonly P2[],
  low: 10.6, hall: 11.8, screens: 16.8,
  /** The canopy: how far it reaches out from the doors' wall, its ceiling, its fascia's top; the three piers on its front edge. */
  canopy: { out: 15.4, half: 21.5, under: 5.4, top: 9.9, piers: [-20.4, 0, 20.4], pier: 11.6 },
  /** The hotel's own, at the tower's foot over the loop of the drive: from the tower's front, `u` along it. */
  porch: { u0: -13, u1: 13, out: 19, under: 5.6, top: 8 },
  /** The one over the covered drive at the tower's west end. */
  valet: [[-290, -3106.7], [-275, -3096.7], [-284, -3084], [-303.3, -3091.7]] as readonly P2[],
  /** The tall sign by the way in from Sahara Avenue: read from the traffic, so its faces look east and west. */
  pylon: { x: -217.6, z: -3227.4, half: 9, h: 24 },
} as const;
