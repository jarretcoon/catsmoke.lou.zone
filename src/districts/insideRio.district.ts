// The inside of the Rio on the true-size map: the casino behind the doors under the roof over the drive, the Lapa Lounge west of it and the Canteen Food
// Hall east of it (rioInterior.ts; where they lie: realMap/rioFacts.ts). Loaded only near it.
import { RIO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { CANTEEN, LOUNGE, atDoor } from '../realMap/rioFacts.ts';
import { RIO_CANTEEN_LOOK, RIO_LOUNGE_LOOK, buildRioCanteen, buildRioCasino, buildRioDoors, buildRioLounge } from '../world/rioInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const [kx, kz] = atDoor(0, 2);
  return insideDistrict(registry, RIO, [
    buildRioDoors,
    buildRioCasino,
    (b) => hall(b, { name: 'Lapa Lounge • Rio Casino', ...LOUNGE, open: ['east'], ...RIO_LOUNGE_LOOK, floor: RIO_LOUNGE_LOOK.floor() }),
    buildRioLounge,
    (b) => hall(b, { name: 'Canteen Food Hall • Rio Casino', ...CANTEEN, open: ['west'], ...RIO_CANTEEN_LOOK, floor: RIO_CANTEEN_LOOK.floor() }),
    buildRioCanteen,
    kickTo(kx, kz),
  ], { vertices: 220000, geometryMB: 14, canvasMB: 46 });
}
