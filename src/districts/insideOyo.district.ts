// The inside of the OYO Las Vegas on the true-size map: the lobby behind the doors under the drive's roof, the casino floor behind it, Steak 'n Shake with
// its own door to the car park, and the Indian kitchen in the pavilion out front (oyoInterior.ts; where they lie: realMap/oyoFacts.ts). Loaded only near it.
import { OYO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, LOBBY, STEAK, STEAK_DOOR, TAJ, TAJ_DOOR } from '../realMap/oyoFacts.ts';
import { OYO_LOBBY_LOOK, OYO_STEAK_LOOK, OYO_TAJ_LOOK, buildOyoCasino, buildOyoDoors, buildOyoLobby, buildOyoSteak, buildOyoTaj } from '../world/oyoInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, OYO, [
    buildOyoDoors,
    (b) => hall(b, { name: 'OYO Las Vegas Lobby', ...LOBBY, open: ['south'], gap: { side: 'north', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }, ...OYO_LOBBY_LOOK, floor: OYO_LOBBY_LOOK.floor() }),
    buildOyoLobby,
    buildOyoCasino,
    (b) => hall(b, { name: 'Steak ’n Shake • OYO Casino', ...STEAK, open: ['south'], gap: { side: 'north', at: STEAK_DOOR.x, width: STEAK_DOOR.half * 2, h: STEAK_DOOR.h }, ...OYO_STEAK_LOOK, floor: OYO_STEAK_LOOK.floor() }),
    buildOyoSteak,
    (b) => hall(b, { name: 'Taj Palace • OYO Casino', ...TAJ, open: [], gap: { side: 'east', at: TAJ_DOOR.z, width: TAJ_DOOR.half * 2, h: TAJ_DOOR.h }, ...OYO_TAJ_LOOK, floor: OYO_TAJ_LOOK.floor() }),
    buildOyoTaj,
    kickTo(DOOR.x, DOOR.z - 2),
  ], { vertices: 160000, geometryMB: 11, canvasMB: 34 });
}
