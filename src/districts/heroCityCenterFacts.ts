// Cosmopolitan, Aria and Vdara: which OpenStreetMap outline is which, and how tall (no imports, so checks/unit/herocitycenter.test.mjs can load it).
// Heights: the map's tags where it has them; Vdara has none (578 ft published), and the split between its three crescents is an estimate.

export type Skin = 'cosmo' | 'aria' | 'vdara';

export interface Tower {
  id: string;
  /** Which of the outline's polygons. */
  poly: number;
  skin: Skin | 'podium';
  height: number;
  /** Metres of crown above the last floor. */
  crown: number;
}

export const TOWERS: readonly Tower[] = [
  // The Cosmopolitan: the slim tower by the Strip, the long bent slab behind it, and the podium between them and the sidewalk
  { id: 'way/134795273', poly: 0, skin: 'cosmo', height: 184, crown: 3 },
  { id: 'way/27897905', poly: 0, skin: 'cosmo', height: 184, crown: 4 },
  { id: 'way/472669744', poly: 0, skin: 'podium', height: 50, crown: 0 },
  // Aria: two tall curved wings, a third, and the two low ones
  { id: 'way/134930092', poly: 0, skin: 'aria', height: 183, crown: 7 },
  { id: 'way/134930090', poly: 0, skin: 'aria', height: 163, crown: 7 },
  { id: 'way/134930088', poly: 0, skin: 'aria', height: 100, crown: 5 },
  { id: 'way/134930089', poly: 0, skin: 'aria', height: 65, crown: 4 },
  { id: 'way/134930091', poly: 0, skin: 'aria', height: 65, crown: 4 },
  // Vdara: three crescents stepped one behind the other, on a podium
  { id: 'relation/20214578', poly: 0, skin: 'vdara', height: 164, crown: 3 },
  { id: 'relation/20214578', poly: 1, skin: 'vdara', height: 176, crown: 4 },
  { id: 'relation/20214578', poly: 2, skin: 'vdara', height: 150, crown: 3 },
  { id: 'relation/20214578', poly: 3, skin: 'podium', height: 16, crown: 0 },
];
