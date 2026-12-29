// How deep the Airport Connector is under the runways. Both bores run north to south and go down and come up at the same places, so the depth
// is a matter of z alone (world metres, z south). No imports: the airport's roads, its tunnel and the tests all read it.

/** How far the road is below ground under the airfield, metres. */
export const SUNK_DEPTH_M = 5.2;
/** Going south: where the road leaves the ground, where it is at full depth (the north mouths), where it starts up (the south mouths), where it is back. */
export const SUNK_Z = [3885, 3961, 4830, 4884] as const;
/** The strip of shoulder between a lane and the wall. */
export const SHOULDER_M = 0.6;

/** How far below ground the sunk road is at z. */
export function sunkDepth(z: number): number {
  const [top, north, south, end] = SUNK_Z;
  if (z <= top || z >= end) return 0;
  if (z < north) return (SUNK_DEPTH_M * (z - top)) / (north - top);
  if (z > south) return (SUNK_DEPTH_M * (end - z)) / (end - south);
  return SUNK_DEPTH_M;
}

/** The same, as the `sunk` tag the flat roads put on the connector's ways. */
export const SUNK_PROFILE = [0, SUNK_DEPTH_M, SUNK_DEPTH_M, 0].map((d, i) => `${SUNK_Z[i]}:${d}`).join(' ');
