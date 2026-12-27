// The inside of Virgin Hotels Las Vegas on the true-size map: the lobby behind the doors under the gold canopy, the casino behind it, and The Kitchen beside
// that (virginInterior.ts; where they lie: realMap/virginFacts.ts). Loaded only near it.
import { VIRGIN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { KITCHEN, LOBBY, PASSAGE, atDoor } from '../realMap/virginFacts.ts';
import { VIRGIN_KITCHEN_LOOK, VIRGIN_LOBBY_LOOK, buildVirginCasino, buildVirginDoors, buildVirginKitchen, buildVirginLobby } from '../world/virginInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const [kx, kz] = atDoor(0, 1.9);
  return insideDistrict(registry, VIRGIN, [
    buildVirginDoors,
    (b) => hall(b, { name: 'Virgin Hotels Las Vegas Lobby', ...LOBBY, open: ['north'], gap: { side: 'south', at: (PASSAGE.x0 + PASSAGE.x1) / 2, width: PASSAGE.x1 - PASSAGE.x0, h: PASSAGE.h }, ...VIRGIN_LOBBY_LOOK, floor: VIRGIN_LOBBY_LOOK.floor() }),
    buildVirginLobby,
    buildVirginCasino,
    (b) => hall(b, { name: 'The Kitchen at Commons Club • Virgin Hotels Casino', ...KITCHEN, open: ['east'], ...VIRGIN_KITCHEN_LOOK, floor: VIRGIN_KITCHEN_LOOK.floor() }),
    buildVirginKitchen,
    kickTo(kx, kz),
  ], { vertices: 150000, geometryMB: 10, canvasMB: 34 });
}
