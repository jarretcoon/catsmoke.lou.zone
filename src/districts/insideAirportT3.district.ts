// Terminal 3 at Harry Reid International, behind the curb doors where the shuttles stop (src/districts/airportT3.ts). Loaded only near it.
import { TERMINAL_THREE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildTerminal3 } from './airportT3';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, TERMINAL_THREE, [buildTerminal3], { vertices: 260000, geometryMB: 14, canvasMB: 14 });
}
