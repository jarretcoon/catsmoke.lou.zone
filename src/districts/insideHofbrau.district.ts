// The inside of the Hofbräuhaus on the true-size map: the beer hall and the garden behind it (hofbrauInterior.ts; where they lie: realMap/hofbrauFacts.ts).
// Loaded only near it.
import { HOFBRAU } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BETWEEN, DOOR, GARDEN, HALL } from '../realMap/hofbrauFacts.ts';
import { HOFBRAU_LOOK as LOOK, buildBeerGarden, buildBeerHall, buildHofbrauDoor } from '../world/hofbrauInterior';
import { hall, kickTo } from './insideNorthKit.ts';

const through = { at: BETWEEN.x, width: BETWEEN.width, h: BETWEEN.h } as const;

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, HOFBRAU, [
    buildHofbrauDoor,
    (b) => hall(b, { name: 'Hofbräuhaus Beer Hall', ...HALL, open: [], gap: [{ side: 'north', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }, { side: 'south', ...through }], floor: LOOK.floor(), wall: LOOK.wall, ceiling: LOOK.ceiling, lamp: LOOK.lamp }),
    buildBeerHall,
    (b) => hall(b, { name: 'Beer Garden • Hofbräuhaus', ...GARDEN, open: [], gap: [{ side: 'north', ...through }], floor: LOOK.garden(), wall: LOOK.wall, ceiling: LOOK.sky, lamp: LOOK.lamp }),
    buildBeerGarden,
    kickTo(DOOR.x, DOOR.z - 1.6),
  ], { vertices: 160000, geometryMB: 10, canvasMB: 26 });
}
