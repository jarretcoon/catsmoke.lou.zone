// Restaurants of the true-size map (src/gameplay/insides.ts says where): walk in, order, wait for the number, eat. Drawn in the old map's numbers, like every inside.
import { INNOUT_BLVD, INNOUT_DEAN_MARTIN, INNOUT_LINQ, INNOUT_UNLV } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { placeOld } from '../gameplay/placed.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { innoutRoom, LINQ_PLAN } from '../world/innoutRoom';
import { BLVD_PLAN, blvdFront, DEAN_MARTIN_PLAN, DEAN_MARTIN_STORE, innoutStore, UNLV_PLAN, UNLV_STORE } from '../world/innoutStore';
import { Kit } from '../world/interiorKit';
import { inNOutFront } from '../world/linqInNOut';
import { plantLotCars } from './s2LotCars.ts';
import { innoutRetro, innoutRetroCars } from '../world/innoutRetro';
import { makeTurn } from '../gameplay/turn.ts';
import { COMPANY_AT, companyStore } from './innoutCompany.ts';
import { innoutDress } from './innoutDress.ts';

function linqRestaurant(b: WorldBuilder): void {
  b.restaurants.push(innoutRoom(b, LINQ_PLAN));
  innoutDress(b, LINQ_PLAN, true);
}

function linqFront(b: WorldBuilder): void {
  const k = new Kit();
  inNOutFront(b, k, true);
  k.flush(b.root);
  b.collider(93, 107, -97, -87.5, 5.7, 11.4, false);
}

function deanMartinRestaurant(b: WorldBuilder): void {
  b.restaurants.push(innoutRoom(b, DEAN_MARTIN_PLAN));
  innoutDress(b, DEAN_MARTIN_PLAN);
}

function unlvRestaurant(b: WorldBuilder): void {
  b.restaurants.push(innoutRoom(b, UNLV_PLAN));
  innoutDress(b, UNLV_PLAN);
}

function blvdRestaurant(b: WorldBuilder): void {
  b.restaurants.push(innoutRoom(b, BLVD_PLAN));
  innoutDress(b, BLVD_PLAN);
}

/** The building at Dean Martin Drive from outside: seen from the freeway and Tropicana, so it is there long before its room is. */
function deanMartinStore(registry: DistrictRegistry<DistrictBuilder>): string {
  const id = 'store-innout-deanmartin';
  const { turn, bounds } = INNOUT_DEAN_MARTIN;
  if (!registry.has(id))
    registry.add({
      id,
      bounds: { minX: bounds.minX - 32, maxX: bounds.maxX + 12, minZ: bounds.minZ - 4, maxZ: bounds.maxZ + 26 },
      origin: { x: -874, z: 1512 },
      near: { loadM: 450, keepM: 520 },
      estimate: { vertices: 9000, geometryMB: 1, canvasMB: 5 },
      build: (b) => placeOld(b, { name: id, turn, parts: [(old) => innoutStore(old, DEAN_MARTIN_STORE)] }),
    });
  return id;
}

/** Cars waiting in the lane round the back of the one by UNLV: middle, and where the nose points. */
const UNLV_LINE = [
  [3158.6, 1178.1, -13, 4, 0, 0xd9dadc],
  [3152.6, 1179.9, -13, 4, 1, 0x7a1b1f],
  [3146.4, 1181.6, -12, 3, 0, 0x24406b],
  [3133.2, 1190.8, -1, 6, 1, 0xf1f1ee],
] as const;

function unlvStore(registry: DistrictRegistry<DistrictBuilder>): string {
  const id = 'store-innout-unlv';
  const { turn, bounds } = INNOUT_UNLV;
  if (!registry.has(id))
    registry.add({
      id,
      bounds: { minX: bounds.minX - 14, maxX: bounds.maxX + 18, minZ: bounds.minZ - 10, maxZ: bounds.maxZ + 6 },
      origin: { x: 3158, z: 1190 },
      near: { loadM: 450, keepM: 520 },
      estimate: { vertices: 30000, geometryMB: 2, canvasMB: 5 },
      *build(b) {
        yield* placeOld(b, { name: id, turn, parts: [(old) => innoutStore(old, UNLV_STORE)] });
        yield 'its cars';
        plantLotCars(b, UNLV_LINE.map(([x, z, dx, dz, kind, color]) => ({ x: x - b.frame.x, z: z - b.frame.z, yaw: Math.atan2(dx, dz), kind, color })));
      },
    });
  return id;
}

function company(registry: DistrictRegistry<DistrictBuilder>): string {
  const id = 'store-innout-company';
  if (!registry.has(id))
    registry.add({
      id,
      bounds: { minX: -873, maxX: -806, minZ: 1424, maxZ: 1486 },
      origin: { ...COMPANY_AT },
      near: { loadM: 450, keepM: 520 },
      estimate: { vertices: 60000, geometryMB: 4, canvasMB: 6 },
      build: companyStore,
    });
  return id;
}

/** The one by the stadium has no room to walk into: the kitchen, its windows and the patio are all there is, so one district holds it. */
function russellStore(registry: DistrictRegistry<DistrictBuilder>): string {
  const id = 'store-innout-russell';
  if (!registry.has(id))
    registry.add({
      id,
      bounds: { minX: -1134, maxX: -1070, minZ: 3214, maxZ: 3271 },
      origin: { x: -1099, z: 3238 },
      near: { loadM: 450, keepM: 520 },
      estimate: { vertices: 30000, geometryMB: 2, canvasMB: 4 },
      *build(b) {
        yield* placeOld(b, { name: id, turn: makeTurn({ from: [0, 0], to: [-1113, 3232] }), parts: [innoutRetro] });
        yield 'its cars';
        plantLotCars(b, innoutRetroCars().map((c) => ({ ...c, x: c.x - 1113 - b.frame.x, z: c.z + 3232 - b.frame.z })));
      },
    });
  return id;
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, INNOUT_LINQ, [linqRestaurant, linqFront], { vertices: 60000, geometryMB: 4, canvasMB: 10 }),
    deanMartinStore(registry),
    unlvStore(registry),
    company(registry),
    russellStore(registry),
    ...insideDistrict(registry, INNOUT_BLVD, [blvdRestaurant, blvdFront], { vertices: 60000, geometryMB: 4, canvasMB: 10 }),
    ...insideDistrict(registry, INNOUT_UNLV, [unlvRestaurant], { vertices: 60000, geometryMB: 4, canvasMB: 10 }),
    ...insideDistrict(registry, INNOUT_DEAN_MARTIN, [deanMartinRestaurant], { vertices: 60000, geometryMB: 4, canvasMB: 10 }),
  ];
}
