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

/** Every inside, one a line. */
export const INSIDES: readonly InsideRow[] = [
  BELLAGIO,
  ABC_MIRACLE_MILE,
  INNOUT_LINQ,
  LUXOR,
  NYNY,
  MGM_GRAND,
];
