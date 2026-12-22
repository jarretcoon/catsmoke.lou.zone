// The insides of the true-size map: which pieces of the old map stand in which real buildings, and where.
//
// One row an inside. `turn` puts the old piece in its place (turn.ts: quarter turns only), and `rooms` are the old map's own numbers of every room of it,
// walls and roof included, with its doorways: that space is taken out of the building around it while the inside is loaded (openings.ts). The district that
// builds it is src/districts/inside<Name>.district.ts. How to add one: catsmoke-notes/gameplay-12-22/RECIPE.md.
//
// Pure data (node reads it in checks/unit/gameplay-insides.test.mjs).

import type { Space } from './carve.ts';
import type { Inside } from './openings.ts';
import { makeTurn } from './turn.ts';
import type { Turn } from './turn.ts';

/** A room in the old map's numbers: x, z, then from what height to what height. */
type OldRoom = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, solids?: 'solids'];

export interface InsideRow extends Inside {
  readonly turn: Turn;
  /** The rectangle the loader measures to. */
  readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

function row(id: string, turn: Turn, old: readonly OldRoom[]): InsideRow {
  const rooms: Space[] = old.map(([x0, x1, z0, z1, y0, y1, solids]) => {
    const r = turn.rect({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
    return { x0: r.minX, x1: r.maxX, z0: r.minZ, z1: r.maxZ, y0: y0 + turn.y, y1: y1 + turn.y, ...(solids ? { solids: true } : {}) };
  });
  const bounds = { minX: Math.min(...rooms.map((r) => r.x0)), maxX: Math.max(...rooms.map((r) => r.x1)), minZ: Math.min(...rooms.map((r) => r.z0)), maxZ: Math.max(...rooms.map((r) => r.z1)) };
  return { id, turn, rooms, bounds };
}

/**
 * Bellagio: the lobby, the casino and the Conservatory. The old lobby's door faces south; the real one faces east, under the porte-cochère at the end of
 * Bellagio Drive. The old front wall (z 100.5) stands a hand behind the real wall (x -258). (In the real hotel the Conservatory is on the far side of the
 * lobby, not the near one: the old rooms stay in their old order.)
 */
export const BELLAGIO = row('inside-bellagio', makeTurn({ from: [-122, 100.5], to: [-258.15, 323.4], quarter: 1 }), [
  [-125.6, -78.4, 16.4, 63.6, -0.3, 12.1], // the casino
  [-133.2, -111.2, 61.2, 100.52, -0.3, 12.6], // the lobby
  [-112.7, -79.3, 65.3, 98.7, -0.3, 9.8], // the Conservatory
  [-112.7, -79.3, 63.4, 65.5, -0.3, 5.7], // the passage between those two
  [-79.5, -72.7, 21.2, 104.3, -0.3, 5.7], // the gallery that joins the casino's and the Conservatory's east doors (insideBellagio.district.ts)
  [-86.9, -72.7, 98.6, 104.3, -0.3, 5.7], // and round to the Conservatory's south door
  [-126, -118, 100, 101.4, 0.02, 4.8], // the doorway
  [-126, -118, 100, 108, -0.3, 4.8, 'solids'],
]);

/** ABC Stores in the Miracle Mile Shops' Strip front (the old map's #103): its front stands a hand's breadth proud of the mall's wall. */
export const ABC_MIRACLE_MILE = row('inside-abc-miracle-mile', makeTurn({ from: [21.5, 158], to: [24, 632] }), [
  [21.35, 39.8, 144.7, 171.3, -0.3, 5.6],
  [19, 21.5, 156, 160, 0.02, 3.1, 'solids'],
]);

/**
 * In-N-Out on the LINQ Promenade, Ste L24: the south row's 12.8 m bay at x 237.3 to 250.1 (its point on the map is x 252, z -279). The old stone front stands
 * a hand's breadth proud of the bay's wall (z -282.6); awnings, blade sign and the Company Store window hang over the walk as they did.
 */
export const INNOUT_LINQ = row('inside-innout-linq', makeTurn({ from: [100, -97], to: [243.7, -282.75] }), [
  [92.7, 107.3, -96.5, -87.2, -0.3, 11.9], // the restaurant and the storey above it
  [92.7, 107.3, -97.5, -96.5, 0.02, 11.9], // the front (the paving under it stays)
]);

/**
 * Luxor: the old atrium stands inside the true pyramid behind its east face, on the entrance's own line. The old pyramid is steeper than the true one, so it
 * stays inside it at every height; the rooms are its floors, each as wide as the old pyramid is at the floor's top. The way in runs from the middle doors
 * under the sphinx (x -171) through the link building to the old tunnel.
 */
export const LUXOR = row('inside-luxor', makeTurn({ from: [-78, 1724 / 3], to: [-218.5, 2156] }), [
  ...[[-0.3, 6, 23.06], [6, 9, 20.59], [9, 12, 18.12], [12, 15, 15.65], [15, 18, 13.18], [18, 21, 10.71], [21, 24, 8.24], [24, 28, 4.94]].map(([y0, y1, r]): OldRoom => [-78 - r, -78 + r, 1724 / 3 - r, 1724 / 3 + r, y0, y1]),
  [-56.6, -45.7, 1724 / 3 - 3.4, 1724 / 3 + 3.4, -0.3, 4.95], // the old tunnel
  [-45.8, -30.8, 1724 / 3 - 3.45, 1724 / 3 + 3.45, -0.3, 4.7], // the way in (insideLuxor.district.ts)
  [-31, -30.2, 1724 / 3 - 3.1, 1724 / 3 + 3.1, 0.02, 4.4], // its doorway
]);

/**
 * New York-New York: the main door is in the blue house of the Boulevard front (z 1406 to 1420), whose painted doors it opens; the old Brooklyn Bridge door
 * comes out beside Nine Fine Irishmen. The house fronts are 4 to 6 m deep: the casino's own wall stands behind them.
 */
export const NYNY = row('inside-nyny', makeTurn({ from: [-44, 400.5], to: [-89.2, 1413] }), [
  [-86.7, -43.3, 376.3, 424.3, -0.3, 10.9],
  [-43.4, -37.9, 396.15, 404.85, -0.3, 4.95], // the way in from the blue house
  [-38.1, -37.3, 396.5, 404.5, 0.02, 4.1],
  [-43.4, -35.8, 409.65, 416.35, -0.3, 4.95], // the way in beside the Irishmen
  [-36, -35.1, 410, 416, 0.02, 3.3],
]);

/**
 * MGM Grand: the Lion Rotunda's doors stand in the recess of the Strip wall south of the tall sign (z 1452 to 1459), the rotunda and the casino floor behind
 * them. The strip in front keeps its paving; the bushes in the way are gone while the inside is loaded.
 */
export const MGM_GRAND = row('inside-mgm', makeTurn({ from: [44, 414.7], to: [25.5, 1455.6] }), [
  [67.9, 120.7, 379.3, 424.5, -0.3, 13.9], // the casino
  [43.3, 69, 404.9, 424.5, -0.3, 13.9], // the Lion Rotunda
  [40.8, 43.5, 409.9, 419.5, -0.3, 4.9], // the way in
  [40, 41, 411.5, 417.9, 0.02, 4.6],
  [31, 40.5, 411.6, 417.8, 0.03, 3], // the bushes in front
]);

/** Excalibur's gate looks north-east along a diagonal, and rooms are boxes along the axes: the way through it is a stair of thin ones (old numbers). */
const gateSteps = (from: number, to: number, y0: number, solids?: 'solids'): OldRoom[] => {
  const steps: OldRoom[] = [];
  for (let z = 417; z < 454; z += 0.5) {
    // the gate stands at x -37.5, z 447.1: `out` is how far a point is in front of it, `across` how far to its side
    let lo = Infinity;
    let hi = -Infinity;
    for (let x = -45; x < -5; x += 0.05) {
      const out = (x + 37.5 - (z + 0.25 - 447.1)) * Math.SQRT1_2;
      const across = (x + 37.5 + (z + 0.25 - 447.1)) * Math.SQRT1_2;
      if (out > from && out < to && Math.abs(across) < 3.95) (lo = Math.min(lo, x)), (hi = Math.max(hi, x));
    }
    if (hi > lo) steps.push([lo, hi, z, z + 0.5, y0, 5.45, solids]);
  }
  return steps;
};

/**
 * Excalibur: along a causeway under the covered walkway, over the drawbridge and through the castle gate into a hall behind it (insideExcalibur.district.ts), and from there through the north wall of
 * the old casino, which stands in the middle of the podium. (Its old door was in the east wall.)
 */
export const EXCALIBUR = row('inside-excalibur', makeTurn({ from: [-50, 472], to: [-164, 1699.4] }), [
  [-78.7, -49.3, 471.3, 516.7, -0.3, 10.9], // the casino
  [-63.3, -39.7, 452.3, 471.4, -0.3, 7.6], // the castle hall
  [-46.3, -34.4, 449.7, 462.9, -0.3, 7.6], // its end at the gate
  [-46.3, -40.2, 444.1, 449.8, -0.3, 7.6],
  [-40.3, -37.7, 446.8, 449.8, -0.3, 7.6],
  ...gateSteps(-2.2, 1.95, 0.02),
  ...gateSteps(1.9, 2.75, 0.42, 'solids'), // the corners of the gate's solid stick out over the planks
  ...gateSteps(34.4, 37.9, 0.02), // the moat's stone edge, where the way out of the drawbridge meets the pavement
]);

/**
 * Mandalay Bay: the old casino floor behind the podium's Strip front, its own east door in line with the middle of the straight piece of that front
 * (x -165, z 2498 to 2528). The old south and north doors are walls here: the resort goes on behind them.
 */
export const MANDALAY = row('inside-mandalay', makeTurn({ from: [-46, 662], to: [-171, 2512] }), [
  [-84.7, -45.3, 647.3, 698.7, -0.3, 12.9],
  [-45.4, -39.8, 658.65, 665.35, -0.3, 5.15], // the way in
  [-40.2, -39.2, 659, 665, 0.02, 4.7],
]);

/**
 * Shark Reef: its real place on the south side of Mandalay Bay, 0.25 miles behind the casino, in the building of the convention center beside it. The old
 * hall behind the north wall there (z 2904), its door by the row of palms.
 */
export const SHARK_REEF = row('inside-shark-reef', makeTurn({ from: [-64, 732], to: [-334, 2904.1] }), [
  [-82.1, -45.9, 734.15, 752.1, -0.3, 7.9],
  [-67.4, -60.6, 732.1, 734.3, -0.3, 5.05], // the way in
  [-67.05, -60.95, 731.4, 732.4, 0.02, 4.6],
]);

/**
 * Park MGM: the old covered walk begins at the Strip wall north of Eataly (x -64, z 1118.7 to 1121.3), the casino behind it. Its four restaurants outside
 * the old casino's south wall are on a restaurant row here (insideParkMgm.district.ts).
 */
export const PARK_MGM = row('inside-park-mgm', makeTurn({ from: [-20.2, 329.6], to: [-63.95, 1120] }), [
  [-62.7, -29.1, 318.3, 336.3, -0.3, 9.9],
  [-29.3, -20.25, 326.2, 332.9, -0.3, 6.8], // the covered walk
  [-28.1, -21.1, 332.5, 347.4, -0.3, 5.1], // restaurant row: south from the walk, west behind Eataly, and the four fronts
  [-47.5, -27.9, 343.1, 347.4, -0.3, 5.1],
  [-62.4, -46.6, 336.1, 347.4, -0.3, 5.1],
  [-20.6, -19.4, 328.3, 330.9, 0.02, 3.4], // the door
]);

/**
 * Aria: the hotel's front door on the curved drop-off (its middle, x -326.5, z 838 to 854), the old hall behind it.
 */
export const ARIA_CASINO = row('inside-aria', makeTurn({ from: [-62, 280], to: [-332.5, 846] }), [
  [-104.7, -61.2, 255.3, 304.7, -0.3, 12.9],
  [-61.4, -55.8, 276.1, 283.9, -0.3, 5.05], // the way in
  [-56.2, -55.2, 276.5, 283.5, 0.02, 4.6],
  [-53.8, -53, 279.4, 280.4, 0.06, 2.99], // the one post of the drop-off's roof that stands in the middle of the doorway
]);

/**
 * The Cosmopolitan: through the podium's Strip front (x -65) between its two towers. The podium is 10 m high, the old casino was 12: it has a lower ceiling
 * here (insideCosmo.district.ts).
 */
export const COSMO = row('inside-cosmo', makeTurn({ from: [-24, 182], to: [-70.9, 570] }), [
  [-62.7, -23.3, 159.3, 204.7, -0.3, 9.93],
  [-23.4, -17.9, 177.9, 186.1, -0.3, 5.05], // the way in
  [-18.3, -17.3, 178.3, 185.7, 0.02, 4.6],
]);

/** Planet Hollywood: a door in the recess of the mall's Strip front (x 18.4, z 575), the casino behind the shops. */
export const PLANET = row('inside-planet-hollywood', makeTurn({ from: [21.6, 141.95], to: [24.8, 575] }), [
  [20.6, 62.1, 115.9, 144.1, -0.3, 14.9],
  [14.6, 21.1, 139.8, 144.1, -0.3, 5.1], // the way in
  [13.6, 15.4, 140.2, 143.7, 0.02, 3.95],
]);

/**
 * The Miracle Mile Shops: from the Strip door beside the white drum with the red M (z 516.5) down the mall to the court with the rain show. New: its
 * own numbers are the true-size map's, 2.5 m north.
 */
export const MIRACLE_SHOPS = row('inside-miracle-mile-shops', makeTurn({ from: [11.15, 514], to: [11.1, 516.5] }), [
  [15.9, 66.2, 508.4, 519.6, -0.3, 7.3],
  [65.9, 87.4, 503.6, 524.4, -0.3, 10.6],
  [11.45, 16.1, 509.4, 518.6, -0.3, 5.2], // the way in
  [10.4, 12.7, 510.6, 517.4, 0.02, 4.6],
]);

/**
 * Paris: the door in the front behind the tower's Strip leg (x 30, z 280 to 288), where the old map's shops stood in the way of the old one.
 */
export const PARIS = row('inside-paris', makeTurn({ from: [36, 92], to: [35.4, 284] }), [
  [35.3, 86.7, 57.3, 98.7, -0.3, 12.9],
  [30.7, 35.5, 88.1, 95.9, -0.3, 5.05], // the way in
  [29.9, 30.9, 88.7, 95.3, 0.02, 4.6],
  [27.5, 30.5, 88.7, 95.3, 0.02, 4.6, 'solids'], // the building's solid stands two metres in front of its wall here
]);

/** Horseshoe: under the porte-cochere behind the Grand Bazaar Shops, the casino's own west front (x 190, z 60 to 115). */
export const HORSESHOE = row('inside-horseshoe', makeTurn({ from: [54, 37], to: [195.3, 88] }), [
  [53.3, 94.7, 17.3, 56.7, -0.3, 11.9],
  [48.6, 53.5, 32.6, 41.4, -0.3, 5.05], // the way in
  [47.8, 48.9, 33.1, 40.9, 0.02, 4.6],
]);

/**
 * The Grand Bazaar Shops: the tenants' fronts in the lane between the market's roofs, outdoors. Nothing is taken out of the buildings, so its rooms lie
 * under the ground: they only say where the loader measures to.
 */
export const GRAND_BAZAAR = row('inside-grand-bazaar', makeTurn({ from: [45, 100], to: [45, 100] }), [
  [39, 46, 87, 119, -0.3, -0.2, 'solids'],
  [100.8, 102.6, 51, 63, -0.3, -0.2, 'solids'],
]);

/** Every inside, one a line. */
export const INSIDES: readonly InsideRow[] = [
  BELLAGIO,
  ABC_MIRACLE_MILE,
  INNOUT_LINQ,
  LUXOR,
  NYNY,
  MGM_GRAND,
  EXCALIBUR,
  MANDALAY,
  SHARK_REEF,
  PARK_MGM,
  ARIA_CASINO,
  COSMO,
  PLANET,
  MIRACLE_SHOPS,
  PARIS,
  HORSESHOE,
  GRAND_BAZAAR,
];
