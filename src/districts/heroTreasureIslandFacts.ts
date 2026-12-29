// Treasure Island: which OpenStreetMap outline is which, and how tall (no imports, so checks/unit/herotreasureisland.test.mjs can load it).
// The tower is the map's three-winged part (112 m, 38 floors); the low heights are estimates from photographs.

export const TOWER_ID = 'way/27727145';
/** The casino block under the tower. */
export const CASINO_ID = 'way/33959894';
/** The village round Sirens' Cove, between the casino and the Strip. */
export const COVE_IDS = ['way/180771078', 'way/543638190', 'way/180771079'] as const;

export const TOWER_M = 112;
export const CASINO_M = 15;
/** The roofs of COVE_IDS, in their order: Señor Frog's, the cliff's side with the corner shops, the cove shop. */
export const COVE_M = [10, 9.6, 7.6] as const;
