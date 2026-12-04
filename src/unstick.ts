import type { PlatformBox } from './world/builder';

/**
 * "Stuck? Get me out" (pause menu button, key U): the one way out of any place the world might trap Lou in.
 * It puts him on the nearest open, known-good bit of street, so whatever hole a future building leaves
 * (the Sphere's sealed ground floor was one, 12-03) costs a player a button press, not the game.
 * Pure data and maths, no three.js and no DOM: main.ts does the teleport, scripts/check.mjs checks every spot is clear.
 */

export interface SafeSpot {
  x: number;
  z: number;
  /** Finishes "Lou is back on ___." */
  name: string;
}

/** The Strip's sidewalks, one spot every 100 m on each side (x = ±15.3 is the middle of the sidewalk, between the curb at 11.6 and the frontage at 19). */
const SIDEWALK_Z = [-950, -850, -750, -650, -550, -450, -350, -250, -150, -50, 50, 150, 250, 350, 450, 550, 650, 750, 850];
/** Spots the world's furniture sits on: nudged to the open ground beside them. */
const NUDGE_Z: Record<string, number> = { '-1,-150': -148 };

export const SAFE_SPOTS: readonly SafeSpot[] = [
  ...[-1, 1].flatMap((side) =>
    SIDEWALK_Z.map((z) => ({ x: side * 15.3, z: NUDGE_Z[`${side},${z}`] ?? z, name: side < 0 ? 'the Strip, west sidewalk' : 'the Strip, east sidewalk' }))
  ),
  // The Sphere's plaza, in front of its doors (the doors face west-south-west: Sphere.ts DOOR_A 150 degrees)
  { x: 160.6, z: -334, name: 'the Sphere plaza' },
];

/** Where he goes if every spot has somehow been built over: the Bellagio Fountains reset point (the R key's). */
export const FALLBACK_SPOT: SafeSpot = { x: -15, z: 40, name: 'the Bellagio Fountains' };

/** How much open ground a spot needs round it (m). */
export const SPOT_CLEAR_R = 0.9;

/** Nothing solid on the ground there: no wall, no box taller than a curb, no low roof, within `SPOT_CLEAR_R`. */
export function spotIsClear(s: SafeSpot, cols: readonly PlatformBox[]): boolean {
  const r = SPOT_CLEAR_R;
  for (const b of cols) {
    if (s.x + r > b.minX && s.x - r < b.maxX && s.z + r > b.minZ && s.z - r < b.maxZ && b.minY < 1.2 && (b.isWall || b.topY > 0.3)) return false;
  }
  return true;
}

/** The nearest clear spot to (x, z), by straight-line distance. */
export function nearestSafeSpot(x: number, z: number, cols: readonly PlatformBox[]): SafeSpot {
  const byDistance = [...SAFE_SPOTS].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  return byDistance.find((s) => spotIsClear(s, cols)) ?? FALLBACK_SPOT;
}
