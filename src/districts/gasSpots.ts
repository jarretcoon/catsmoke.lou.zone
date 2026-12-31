// What Lou can buy at a gas station: he pays at the pump, along every island (gasPlan.ts says where they stand).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Area } from '../world/buildingGen.ts';
import { stationOf } from '../world/gasPlan.ts';
import type { Station } from '../world/gasPlan.ts';
import '../world/gasCatalogs.ts';

/** `fuel`: the canopies of this block, in world metres; `inLane` in the block's own, as addBuilding had it. */
export function sellGas(b: DistrictBuilder, fuel: readonly Area[], origin: readonly [number, number], inLane: (x: number, z: number) => boolean = () => false): Station[] {
  const [ox, oz] = origin;
  return fuel.flatMap((a) => {
    const s = stationOf(a.polys[0].o.map(([x, z]): [number, number] => [x - ox, z - oz]), a.tags, inLane);
    if (!s) return [];
    const name = s.brand === 'Gas' ? a.tags.name ?? 'Gas station' : a.tags.brand ?? s.brand;
    for (const q of s.islands) {
      const end = (t: number) => b.toWorld(q.x + q.dx * t, 0, q.z + q.dz * t);
      b.shopSpots.push({ kind: 'store', catalog: 'gas-pump', position: end(-q.half), end: end(q.half), radius: 1.7, label: name, hint: 'smokes, coffee and a hot dog, paid at the pump' });
    }
    return [s];
  });
}
