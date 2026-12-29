// The hotels, inns and old houses of a few to a dozen floors, each a district of its own: where and how big in townHousesPlan.ts and innsPlan.ts, built by innKit.ts, what only one
// of them has in innExtras.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/innCatalogs.ts';
import '../world/realShopCatalogs.ts';
import { INN_EXTRA } from './innExtras.ts';
import { ALL_INNS, innId } from './innIds.ts';
import { innPieces } from './innKit.ts';
import { clearing, lanes } from './laneClear.ts';
import type { P } from './motelRowPlan.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

/** Higher than this it is seen from as far off as the towers are. */
const TALL = 28;

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  const open = await clearing(registry);
  const ids: string[] = [];
  for (const m of ALL_INNS) {
    const all: P[] = [...m.blocks.flatMap((q) => q.ring), ...(m.yards ?? []).flat(), ...(m.lawns ?? []).flat(), ...(m.pool?.[1] ?? []), ...(m.pylons ?? []).map((q): P => [q.at[0], q.at[1]]),
      ...(m.cars ?? []).flatMap(([x, z, dx, dz, n]): P[] => [[x, z], [x + dx * n, z + dz * n]]), ...[...(m.palms ?? []), ...(m.dates ?? []), ...(m.leafy ?? [])].map(([x, z]): P => [x, z])];
    const [xs, zs] = [all.map((p) => p[0]), all.map((p) => p[1])];
    const tall = Math.max(...m.blocks.map((q) => q.top)) > TALL;
    const vertices = (m.size ?? 30) * 1000;
    ids.push(...await raiseDistrict(open, {
      id: innId(m),
      zone: m.zone ?? m.name,
      origin: m.at,
      site: { x0: Math.min(...xs) - 5, x1: Math.max(...xs) + 5, z0: Math.min(...zs) - 5, z1: Math.max(...zs) + 5 },
      seenFrom: tall ? 800 : 30,
      ...(tall ? {} : { near: LOW_NEAR }),
      paving: null,
      estimate: { vertices, geometryMB: vertices / 14000, canvasMB: 16 },
      pieces: innPieces(m, road, INN_EXTRA[m.key]),
    }));
  }
  return ids;
}
