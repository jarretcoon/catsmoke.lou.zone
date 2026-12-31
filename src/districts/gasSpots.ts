// What a gas station sells: smokes, coffee and snacks to a cat on foot, premium to the car he drives up in (carCareGame.ts), along every island of pumps.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Area } from '../world/buildingGen.ts';
import { stationOf } from '../world/gasPlan.ts';
import type { Station } from '../world/gasPlan.ts';
import { pumpRows } from '../world/carCareSpots.ts';
import type { PumpRow } from '../world/carCareSpots.ts';
import '../world/gasCatalogs.ts';

/** The islands of one block, in world metres. */
export function sellAtPumps(b: DistrictBuilder, rows: readonly PumpRow[]): void {
  if (!rows.length) return;
  for (const q of rows) {
    const end = (t: number): THREE.Vector3 => new THREE.Vector3(q.x + q.dx * t, 0, q.z + q.dz * t);
    b.shopSpots.push({ kind: 'store', catalog: 'gas-pump', position: end(-q.half), end: end(q.half), radius: 2.5, label: q.name, hint: 'smokes, coffee and a hot dog, paid at the pump' });
  }
  pumpRows.add(rows);
  b.res.onDispose(() => void pumpRows.delete(rows));
}

/** `fuel`: the canopies of this block, in world metres; `inLane` in the block's own, as addBuilding had it. */
export function sellGas(b: DistrictBuilder, fuel: readonly Area[], origin: readonly [number, number], inLane: (x: number, z: number) => boolean): Station[] {
  const [ox, oz] = origin;
  const rows: PumpRow[] = [];
  const stations = fuel.flatMap((a) => {
    const s = stationOf(a.polys[0].o.map(([x, z]): [number, number] => [x - ox, z - oz]), a.tags, inLane);
    if (!s) return [];
    const name = s.brand === 'Gas' ? a.tags.name ?? 'Gas station' : a.tags.brand ?? s.brand;
    for (const q of s.islands) rows.push({ name, x: q.x + ox, z: q.z + oz, dx: q.dx, dz: q.dz, half: q.half });
    return [s];
  });
  sellAtPumps(b, rows);
  return stations;
}
