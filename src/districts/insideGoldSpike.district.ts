// The inside of the Gold Spike on the true-size map: the Lounge with its bar, games and dance floor between the doors on Ogden Avenue and the ones to the yard
// (goldSpikeInterior.ts; where it lies: realMap/goldSpikeFacts.ts). Loaded only near it.
import { GOLD_SPIKE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, LOUNGE, PASSAGE, YARD_DOOR, YARD_PASSAGE } from '../realMap/goldSpikeFacts.ts';
import { SPIKE_LOOK, buildSpikeDoors, buildSpikeLounge } from '../world/goldSpikeInterior';
import { hall } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, GOLD_SPIKE, [
    buildSpikeDoors,
    (b) => hall(b, {
      name: 'The Lounge • Gold Spike',
      ...LOUNGE,
      open: [],
      gap: [{ side: 'south', at: DOOR.x, width: PASSAGE.x1 - PASSAGE.x0, h: PASSAGE.h }, { side: 'north', at: YARD_DOOR.x, width: YARD_PASSAGE.x1 - YARD_PASSAGE.x0, h: YARD_PASSAGE.h }],
      ...SPIKE_LOOK,
      floor: SPIKE_LOOK.floor(),
    }),
    buildSpikeLounge,
  ], { vertices: 60000, geometryMB: 4, canvasMB: 16 });
}
