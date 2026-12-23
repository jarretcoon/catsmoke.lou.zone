// The shops at BLVD besides the ABC Store, each a district of its own that loads at its own door (src/gameplay/insides.ts, src/world/stripShopRoom.ts).
import { SMALL_SHOP, insideDistrict } from '../gameplay/insideDistrict.ts';
import { ABERCROMBIE_BLVD, ADIDAS_BLVD, HM_BLVD, HOWYA_BLVD, JD_BLVD, LULULEMON_BLVD, PANDORA_BLVD, PUMA_BLVD } from '../gameplay/insides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry, ResidentCost } from '../streaming/registry.ts';
import { buildHowYaDoughn } from '../world/howYaDoughn';
import { LOOKS, buildStripShop } from '../world/stripShopRoom';
import { SHOP_ROOMS } from './heroBlvdPlan.ts';

const COST: ResidentCost = { vertices: 60000, geometryMB: 4, canvasMB: 6 };

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, JD_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.jd, LOOKS.jd)], COST, SMALL_SHOP),
    ...insideDistrict(registry, HM_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.hm, LOOKS.hm)], COST, SMALL_SHOP),
    ...insideDistrict(registry, ADIDAS_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.adidas, LOOKS.adidas)], COST, SMALL_SHOP),
    ...insideDistrict(registry, LULULEMON_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.lululemon, LOOKS.lululemon)], COST, SMALL_SHOP),
    ...insideDistrict(registry, ABERCROMBIE_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.abercrombie, LOOKS.abercrombie)], COST, SMALL_SHOP),
    ...insideDistrict(registry, PANDORA_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.pandora, LOOKS.pandora)], COST, SMALL_SHOP),
    ...insideDistrict(registry, PUMA_BLVD, [(b) => buildStripShop(b, SHOP_ROOMS.puma, LOOKS.puma)], COST, SMALL_SHOP),
    ...insideDistrict(registry, HOWYA_BLVD, [buildHowYaDoughn], COST, SMALL_SHOP),
  ];
}
