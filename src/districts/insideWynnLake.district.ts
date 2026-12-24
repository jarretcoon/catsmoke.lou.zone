// The Wynn's Lake of Dreams on the true-size map: the lake, the falls that are a screen, the lit woods, the night show, the Bar Parasol and its terrace
// (src/world/wynnLake.ts builds them; src/gameplay/insides.ts says where). Open air for the most part, but loaded like an inside: the mountain hides it from
// the Boulevard, as it does in reality. The way in is the hall from the casino (insideWynn.district.ts).
import { WYNN_LAKE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { lakeBar, lakeFalls, lakeShow, lakeWoods, parasolCarpet } from '../world/wynnLake';
import { hall } from './insideNorthKit.ts';
import { mizumi } from './wynnMizumi.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WYNN_LAKE, [
    (b) => hall(b, { name: 'Bar Parasol (Wynn Lobby)', x0: 531.4, x1: 567.94, z0: -1284, z1: -1262, h: 7, open: ['west', 'east'], floor: parasolCarpet(), wall: 0xead8b4, ceiling: 0xf6ead0, lamp: 0xffd0a0 }),
    mizumi(551, -1262.4, -1),
    lakeFalls,
    lakeWoods,
    lakeBar,
    lakeShow,
  ], { vertices: 123000, geometryMB: 8, canvasMB: 15 });
}
