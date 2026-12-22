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
 * a hand's breadth proud of the bay's wall (z -282.6); awnings, blade sign and the Company Store window hang over the walk as they did. The room behind it is
 * this store's own (src/world/innoutRoom.ts, LINQ_PLAN), deeper than the old one.
 */
export const INNOUT_LINQ = row('inside-innout-linq', makeTurn({ from: [100, -97], to: [243.7, -282.75] }), [
  [92.7, 107.3, -96.5, -87.2, -0.3, 11.9], // the restaurant and the storey above it
  [92.7, 107.3, -87.2, -80.3, -0.3, 4.5], // the kitchen, under the building's own roof
  [92.7, 107.3, -97.5, -96.5, 0.02, 11.9], // the front (the paving under it stays)
]);

/**
 * In-N-Out at 4888 Dean Martin Drive, west of the freeway: a building of its own (src/world/innoutStore.ts, on the map's outline way/257307259), its short
 * front to the west. The room is the front three quarters of it.
 */
export const INNOUT_DEAN_MARTIN = row('inside-innout-deanmartin', makeTurn({ from: [0, 0], to: [-874.75, 1505.95], quarter: 1 }), [
  [-6.54, 6.54, 0.31, 21.96, -0.3, 4.6],
  [-1.5, 1.5, -0.7, 0.31, 0.046, 3.3], // the doorway (over its paving; a wall left standing there may be no higher than 5 cm, or it stops him)
]);

/**
 * In-N-Out at BLVD, Suite 3-150: on the roof deck (heroBlvdPlan.ts DECK), in the west arm of the third floor. The deck stays as it is under the room, and the
 * wall over the awning too.
 */
export const INNOUT_BLVD = row('inside-innout-blvd', makeTurn({ from: [0, 0], to: [15.4, 950.97], quarter: 1, y: 14.4 }), [
  [-6.5, 6.5, 0.31, 19.2, 0.02, 4.6],
  [-6.5, 6.5, -0.45, 0.31, 0.02, 2.72], // the front under the awning, doors and windows (the wall is solid from x 15.0, in squares of a metre)
]);

/** Every inside, one a line. */
export const INSIDES: readonly InsideRow[] = [
  BELLAGIO,
  ABC_MIRACLE_MILE,
  INNOUT_LINQ,
  INNOUT_DEAN_MARTIN,
  INNOUT_BLVD,
];
