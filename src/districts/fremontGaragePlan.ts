// The Fremont Street Experience's garage, between 4th Street and Las Vegas Boulevard across from Neonopolis: where it stands and what is in its ground floor.
// The mall's grid of neonopolisPlan.ts: u east along Fremont Street, v south across it. Plain data (no three.js).
import { NEONOPOLIS } from './neonopolisPlan.ts';
import type { P2 } from './neonopolisPlan.ts';

/** Its outline on the map (way/132225807): Fremont's front, the Boulevard's, the one to Carson, the red stair's corner, 4th Street's. */
export const RING: readonly P2[] = [[-53.25, 76.65], [34.92, 76.88], [34.07, 197.55], [-13.68, 197.12], [-47.04, 196.74], [-47.1, 191.02], [-52.94, 190.83]];
export const GARAGE = { id: 'hero-fremont-garage', way: 'way/132225807', zone: 'Fremont Street Garage', origin: { x: 2795, z: -5993 }, yaw: NEONOPOLIS.yaw, site: { x0: 2725, x1: 2866, z0: -6070, z1: -5915 } } as const;
/** The decks over the street, the top one open, and the top of its wall. */
export const DECKS = [4.6, 7.6, 10.6, 13.6] as const;
export const TOP = 14.6;
/** What is behind the shops and the parked cars on the ground: nobody gets in there. An aisle 12 m deep goes round it on three sides. */
export const CORE: readonly P2[] = [[-53.25, 76.65], [34.92, 76.88], [34.67, 112.4], [22.8, 112.4], [22.8, 185], [-41, 185], [-41, 94.6], [-53.17, 94.6]];
/** The way in and out on 4th Street: the bay (counted from Fremont) over the driveway the map has at v 146 to 152. Its first pier stands a step aside, off the drive. */
export const DRIVE = { bay: 8, pier: 145.2, island: 150.6 } as const;
/** The big glass of beer at the corner of 4th Street. */
export const PINT = { u: -48.6, v: 81.2, y0: 6.2, y1: 24.4, r0: 4.3, r1: 5.6 } as const;
export const DOORS = {
  walgreens: { u: 36.6, v: 81, label: 'Walgreens (Fremont Street)', hint: 'sunscreen, smokes and snacks, all night', catalog: 'walgreens-polo' },
  tavern: { u: -44.2, v: 75.2, label: 'Hennessey’s Tavern', hint: 'pints, under the biggest one there is', catalog: 'fsg-tavern' },
  mickie: { u: -13.4, v: 75.2, label: 'Mickie Finnz', hint: 'fish tacos and buckets', catalog: 'fsg-mickie' },
  brass: { u: 4.3, v: 75.2, label: 'Brass Lounge', hint: 'cold and dark, on purpose', catalog: 'fsg-brass' },
} as const;
/** Cars left on the ground floor [u, v, the way the nose points in quarter turns from u (0) to v (1), kind]. */
export const PARKED: readonly (readonly [number, number, number, number])[] = [
  ...[98.6, 101.4, 107, 112.6, 115.4, 121, 126.6, 132.2, 157.4, 163, 165.8, 171.4, 179.8].map((v, i) => [-43.8, v, i % 3 ? 0 : 2, i % 4 === 1 ? 1 : i % 5 === 3 ? 3 : 0] as const),
  ...[-32, -26.4, -23.6, -15.2, -9.6, -1.2, 4.4, 7.2, 15.6].map((u, i) => [u, 187.8, i % 3 ? 3 : 1, i % 3 === 1 ? 1 : 0] as const),
  ...[118, 123.6, 126.4, 134.8, 143.2, 146, 154.4, 162.8, 168.4, 176.8].map((v, i) => [25.6, v, i % 3 ? 2 : 0, i % 4 === 2 ? 1 : i % 5 === 1 ? 2 : 0] as const),
];
