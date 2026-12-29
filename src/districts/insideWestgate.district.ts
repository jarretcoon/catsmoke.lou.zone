// The inside of the Westgate on the true-size map: the lobby behind the doors under the roof over the drive, the casino east of it and the SuperBook south
// of the casino (westgateInterior.ts; where they lie: realMap/westgateFacts.ts). Loaded only near it.
import { WESTGATE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BOOK, LOBBY, TO_BOOK, atDoor } from '../realMap/westgateFacts.ts';
import { WESTGATE_BOOK_LOOK, WESTGATE_LOBBY_LOOK, buildWestgateBook, buildWestgateCasino, buildWestgateDoors, buildWestgateLobby } from '../world/westgateInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const [kx, kz] = atDoor(0, 2);
  return insideDistrict(registry, WESTGATE, [
    buildWestgateDoors,
    (b) => hall(b, { name: 'Westgate Las Vegas • Lobby', ...LOBBY, open: ['west', 'east'], ...WESTGATE_LOBBY_LOOK, floor: WESTGATE_LOBBY_LOOK.floor() }),
    buildWestgateLobby,
    buildWestgateCasino,
    (b) => hall(b, { name: 'SuperBook • Westgate Casino', ...BOOK, open: [], gap: { side: 'north', at: TO_BOOK.x, width: TO_BOOK.half * 2, h: 4.2 }, ...WESTGATE_BOOK_LOOK, floor: WESTGATE_BOOK_LOOK.floor() }),
    buildWestgateBook,
    kickTo(kx, kz),
  ], { vertices: 260000, geometryMB: 17, canvasMB: 50 });
}
