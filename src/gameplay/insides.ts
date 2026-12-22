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

/** M&M'S World at the Showcase: the old block's front wall stands behind the real bowed glass (x 11 to 14.4), its door on the real doors (z 1285.7). */
export const MMS_WORLD = row('inside-mms-world', makeTurn({ from: [30, 394], to: [14.45, 1285.7] }), [
  [30, 68.05, 375.15, 405.05, -0.3, 16.05],
  [26.05, 30.02, 391, 397, 0.02, 3.15], // the lobby through the real front
  [22, 26.05, 391, 397, 0.02, 3.15, 'solids'],
]);

/** ABC Stores #104 at the Showcase, under the Hard Rock Cafe's balconies. */
export const ABC_SHOWCASE = row('inside-abc-showcase', makeTurn({ from: [23.5, 361], to: [13.4, 1198.6] }), [
  [23.32, 40.75, 353.75, 368.25, -0.3, 5.52],
  [20.6, 23.4, 359, 363, 0.02, 3.1], // the lobby through the real front
  [17, 20.6, 359, 363, 0.02, 3.1, 'solids'],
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
 * Caesars Palace: the casino's old front (x -56.4, facing east) stands behind the two lanes of the porte-cochère, which run through the building's front part
 * behind the curved arcade. The arcade is opened in the middle and the lanes' lining is taken out between it and the doors; the road stays.
 */
export const CAESARS = row('inside-caesars', makeTurn({ from: [-56.4, -52], to: [-167, -140] }), [
  [-100.8, -56.2, -80.8, -23.2, -0.3, 12.95],
  [-56.2, -37.8, -59, -45, 0.12, 5.65],
  [-56.2, -36, -56, -48, -0.3, 5.65, 'solids'],
]);

/** The Forum Shops: the lobby, the Roman street and its shops, behind the flat stretch of the real Strip front north of the Trevi fountain. */
export const FORUM_SHOPS = row('inside-forum-shops', makeTurn({ from: [-25.5, -150], to: [-22.2, -502.8] }), [
  [-90, -45.6, -180, -120, -0.3, 15.05],
  [-46.6, -25.5, -162.6, -137.4, -0.3, 10.55],
  [-26.6, -23.5, -153, -147, 0.02, 5],
  [-26.6, -20, -153, -147, -0.3, 5, 'solids'],
]);

/**
 * The Venetian: the lobby, the casino, the Grand Canal Shoppes and St. Mark's Square. The old front wall (x 43.4) stands a hand behind the Doge's Palace's
 * painted arcade, its doors between two of the columns.
 */
export const VENETIAN = row('inside-venetian', makeTurn({ from: [43.4, -276], to: [193.62, -797.3] }), [
  [43.35, 88.8, -318.8, -245.2, -0.3, 18.05],
  [42.9, 43.5, -279, -273, 0.02, 5], // the lobby's doors
  [42.9, 43.5, -308, -302, 0.02, 4.2], // the casino's
  [38.5, 43.5, -308, -302, 0.3, 5.1], // and their canopy, between the columns
]);

/** Wynn: the atrium and the casino, behind the short front that faces the drive between the two wings. */
export const WYNN = row('inside-wynn', makeTurn({ from: [52.5, -491.1], to: [569.35, -1382.9] }), [
  [52.45, 78.2, -496.4, -485.8, -0.3, 10.9],
  [77.3, 100.3, -497.7, -422.3, -0.3, 10.9],
  [84.4, 92.6, -422.4, -415.7, -0.3, 5.8],
  [51.9, 52.6, -494, -488.2, 0.02, 5.6],
]);

/** Every inside, one a line. */
export const INSIDES: readonly InsideRow[] = [
  BELLAGIO,
  ABC_MIRACLE_MILE,
  INNOUT_LINQ,
  CAESARS,
  FORUM_SHOPS,
  VENETIAN,
  WYNN,
  MMS_WORLD,
  ABC_SHOWCASE,
];
