// The houses round the Strip, the airport and downtown, drawn as the valley's are (src/metro/metroHouses.ts): a driveway with a car in it, a walled yard, a tree, lit windows.
import { houseRows } from '../metro/metroHouses.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { handHomes } from './handHomes.ts';

/** As far as the blocks they stand in are drawn (downtown.district.ts); past that the painted city shows them. */
const NEAR = { loadM: 1400, keepM: 1700 } as const;

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const rows = houseRows(handHomes(), 'hand-homes', NEAR);
  for (const row of rows) if (!registry.has(row.id)) registry.add(row);
  return rows.map((r) => r.id);
}
