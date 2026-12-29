// Terminal 1's baggage claim at Harry Reid International, behind the curb doors where Lou arrives (src/districts/airportBaggage.ts). Loaded only near it.
import { TERMINAL_ONE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildBaggageClaim } from './airportBaggage';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, TERMINAL_ONE, [buildBaggageClaim], { vertices: 275000, geometryMB: 16, canvasMB: 16 });
}
