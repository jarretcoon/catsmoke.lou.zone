// The Hard Rock guitar tower (the old Mirage site): the map's outline and published height (no imports, so checks/unit/heroguitar.test.mjs can load it).
// As of December 2026 it has topped out at 660 ft with its blue glass on, over a podium that is still open steel; it opens in 2027.

export const TOWER_ID = 'way/1468774558';
export const HEIGHT_M = 201;

/** The body's outline seen from the front: [metres up, half the width there]. Read off photographs; the widest is the outline's 96 m. */
export const PROFILE: readonly (readonly [number, number])[] = [
  [18, 24], [30, 35], [45, 43], [60, 47.5], [72, 48], [88, 46], [102, 42], [114, 36], [126, 31], [136, 29.5], [148, 32], [162, 34], [176, 33],
  [188, 30], [196, 28], [HEIGHT_M, 27],
];
