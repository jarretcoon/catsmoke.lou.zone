// Whether a ground is plugged in (terrain PR 11b): one bit, in a file of its own so the district builder (which every visit loads) can ask it without
// pulling in the ground client and the height-field reader, which only a `?terrain=` visit needs (groundFlag.ts sets it).
let active = false;

/** True once `?terrain=` has plugged a ground into realScale (a district then draws a draped floor instead of the flat quad). */
export function terrainActive(): boolean {
  return active;
}

export function setTerrainActive(on: boolean): void {
  active = on;
}
