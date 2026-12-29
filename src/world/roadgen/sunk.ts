// A way tagged `sunk` runs below the ground (nothing else of the road generator goes below it). The tag says how deep: "z:depth z:depth ...",
// going south, straight between those, and on the ground north of the first and south of the last. Erasable TypeScript only.
export const SUNK_TAG = 'sunk';
/** The strip of shoulder between a lane and the wall of a sunk way. */
export const SUNK_SHOULDER_M = 0.6;

/** How far below ground a way with this `sunk` tag is at z. */
export function depthAt(tag: string, z: number): number {
  const at = tag.split(' ').map((s) => s.split(':').map(Number));
  if (z <= at[0][0] || z >= at[at.length - 1][0]) return 0;
  let i = 1;
  while (z > at[i][0]) i++;
  const [[az, ad], [bz, bd]] = [at[i - 1], at[i]];
  return ad + ((bd - ad) * (z - az)) / (bz - az);
}
