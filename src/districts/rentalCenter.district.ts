// Harry Reid's Rent-A-Car Center at 7135 Gilespie Street, where the airport shuttle ends: the lobby with its ten companies (rentalLobby.ts) and the garage
// round it full of their cars (rentalGarage.ts). Lab entry: `?district=rentalCenter`.
import { placeOld } from '../gameplay/placed.ts';
import { makeTurn } from '../gameplay/turn.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { lanes } from './laneClear.ts';
import { RENTAL_AT as AT, buildRentalGarage } from './rentalGarage.ts';
import { buildRentalLobby } from './rentalLobby.ts';

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has('rental-garage')) return [];
  const road = await lanes();
  registry.add({
    id: 'rental-garage',
    bounds: { minX: AT.x - 149, maxX: AT.x + 61, minZ: AT.z - 176, maxZ: AT.z + 176 },
    origin: { x: AT.x, z: AT.z },
    near: { loadM: 800, keepM: 1000 },
    estimate: { vertices: 90000, geometryMB: 6, canvasMB: 4 },
    build: (b) => buildRentalGarage(b, road),
  });
  registry.add({
    id: 'rental-center',
    bounds: { minX: AT.x - 46, maxX: AT.x + 55, minZ: AT.z - 65, maxZ: AT.z + 65 },
    origin: { x: AT.x, z: AT.z },
    near: { loadM: 450, keepM: 560 },
    estimate: { vertices: 120000, geometryMB: 8, canvasMB: 12 },
    build: (b) => placeOld(b, { name: 'rental-center', turn: makeTurn({ from: [0, 0], to: [AT.x, AT.z] }), parts: [buildRentalLobby] }),
  });
  return ['rental-garage', 'rental-center'];
}
