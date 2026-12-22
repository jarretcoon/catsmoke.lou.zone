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
 * The LINQ's casino: the old covered walk stands a hand behind the shop front at the west end of the Promenade's north side, its doors in the middle of that
 * front. The room's roof is a little higher than the row's (9 m); the front's parapet hides it from the walk (insideLinq.district.ts closes it over).
 */
export const LINQ_CASINO = row('inside-linq-casino', makeTurn({ from: [30.7, -111.5], to: [52.6, -289.7] }), [
  [26.9, 56.7, -138.8, -117.2, -0.3, 10], // the casino
  [27.4, 33.1, -117.3, -111.6, -0.3, 4.9], // the covered walk
  [28.4, 33, -111.7, -110.6, 0.02, 3.95], // the opening in the front
  [28.4, 33, -110.6, -108.5, -0.3, 3.95, 'solids'],
]);

/** Brooklyn Bowl: the old hall behind the middle door of its brick front on the Promenade's south side. */
export const BROOKLYN_BOWL = row('inside-brooklyn-bowl', makeTurn({ from: [118.6, -97], to: [287, -294.95] }), [
  [113.95, 124.05, -97.02, -88.1, -0.3, 5.5], // the hall
  [117.4, 119.8, -97.95, -96.6, 0.02, 3.95], // the opening in the front
  [117.4, 119.8, -99.5, -97.95, -0.3, 3.95, 'solids'],
]);

/** ABC Stores at BLVD: the old store, narrower, set back two metres behind the real front, which has its doors at z 907.9. */
export const ABC_BLVD = row('inside-abc-blvd', makeTurn({ from: [19.4, 158], to: [10.75, 907.9] }), [
  [19.5, 39.8, 149.3, 166.7, -0.3, 5.6],
  [18.7, 19.6, 156.97, 159.03, 0.02, 2.88], // the leaves of the shut door
  [17.4, 18.7, 156.97, 159.03, -0.3, 2.88, 'solids'],
]);

/** Every inside, one a line. */
export const INSIDES: readonly InsideRow[] = [
  BELLAGIO,
  ABC_MIRACLE_MILE,
  INNOUT_LINQ,
  LINQ_CASINO,
  BROOKLYN_BOWL,
  ABC_BLVD,
];
