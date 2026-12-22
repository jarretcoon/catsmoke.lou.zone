// The lamps of a junction. The curb lamps (stripStreet.curbLamps) follow the curbs, and a junction has none, so the ground in the middle of a wide
// one was black at night. The real Strip's signal masts carry a luminaire: every mast gets one here, as an entity for the generator's furniture
// (glow, light and pool of light on the road), which stripStreet.lamps then draws round the mast.
const HEIGHT = 10.5; // the curb lamps' height, above the mast arm (6 m) and its heads
const REACH = 2.6; // the head, out along the arm

/** `skip` says where no lamp may stand (under or beside a footbridge deck). */
export function signalLamps<E extends { id: string; kind: string; at?: unknown; heads?: unknown }>(d: { entities: readonly E[] }, skip: (x: number, z: number) => boolean): E[] {
  return d.entities.flatMap((e) => {
    if (e.kind !== 'signal' || !e.heads) return [];
    const [x, y, z] = e.at as [number, number, number];
    if (skip(x, z)) return [];
    const far = (e.heads as [number, number, number][])[2];
    const l = Math.hypot(far[0] - x, far[2] - z) || 1;
    const [ux, uz] = [(far[0] - x) / l, (far[2] - z) / l];
    return [{ id: `${e.id}/lamp`, kind: 'pole', prim: 'P16', role: 'solid', lit: true, height: HEIGHT, yaw: Math.atan2(uz, ux), lamp: [x + ux * REACH, y + HEIGHT - 0.45, z + uz * REACH], at: [x, y, z] } as unknown as E];
  });
}
