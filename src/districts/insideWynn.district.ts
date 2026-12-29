// The inside of the Wynn on the true-size map: the old map's atrium and casino floor with the Parasol Up lounge, behind the short front between the wings at
// the head of the drive (src/gameplay/insides.ts says where). Loaded only near it.
import { WYNN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { gold, Kit } from '../world/grandInteriors';
import { basic, mat, neonSign } from '../world/props';
import { buildWynnWalkIn } from '../world/wynnInterior';
import { lakeWay, parasolCarpet } from '../world/wynnLake';
import { FIRST_STEPS, WAY_IN } from '../realMap/cabanaFacts.ts';
import { hall, kickTo } from './insideNorthKit.ts';

const WAY = 'Wynn Casino • The way to the lake';
const wayLook = () => ({ floor: parasolCarpet(), wall: 0xead8b4, ceiling: 0xf6ead0, lamp: 0xffd8a8 });

/**
 * The doors lie 100 m from the Boulevard, round the bend of the drive. A bronze slab with the name in lights stands at the corner of the south wing, where the
 * sidewalk from the crosswalk turns in.
 */
function signs(b: WorldBuilder): void {
  const k = new Kit();
  const bronze = mat(0x5a3520, 0.3, 0.6);
  const gilt = gold();
  const [x, z] = [-16.4, -519.2];
  const w = 4.6;
  k.box(bronze, x, 1.75, z, 0.5, 3.5, w);
  k.box(gilt, x, 3.55, z, 0.62, 0.1, w + 0.12);
  k.box(gilt, x, 0.1, z, 0.7, 0.2, w + 0.2);
  k.box(basic(0xffdfae), x - 0.27, 0.62, z, 0.04, 0.05, w - 0.6);
  b.collider(x - 0.35, x + 0.35, z - w / 2 - 0.1, z + w / 2 + 0.1, 0, 3.6, true);
  k.flush(b.root, true);
  b.add(neonSign('WYNN', '#3a1c10', '#ffe2a8', w - 0.4, 2, 'CASINO ENTRANCE  >', 0.1), x - 0.28, 2.1, z, -Math.PI / 2);
  b.light(0xffd8a0, 7, 10, x - 2, 2.6, z, 0);
}

/** Out of that hall to the east, the first steps of the way to the pools, and the word for it over the gap. */
function poolSteps(b: WorldBuilder): void {
  const [x0, z0] = WYNN.turn.back(FIRST_STEPS.x0, FIRST_STEPS.z0);
  const [x1, z1] = WYNN.turn.back(FIRST_STEPS.x1, FIRST_STEPS.z1);
  hall(b, { name: 'Wynn Casino • The way to the pools', x0, x1, z0, z1, h: FIRST_STEPS.h, open: ['east', 'west'], ...wayLook() });
  const z = (z0 + z1) / 2;
  const k = new Kit();
  k.box(gold(), x0 - 0.43, 4.78, z, 0.06, 0.8, 4.3);
  k.flush(b.root, true);
  b.add(neonSign('POOLS', '#4a2414', '#ffe2a8', 4.1, 0.68, 'CABANA BAR & CASINO', 0.04), x0 - 0.48, 4.78, z, -Math.PI / 2);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WYNN, [
    buildWynnWalkIn,
    // the old map's door to Sands Avenue: deep inside the real building, and the way to the bar and the terrace on the lake (insideWynnLake.district.ts)
    (b) => hall(b, { name: WAY, x0: 84.2, x1: 92.8, z0: -422.4, z1: -390.4, h: 5.4, open: ['north', 'south'], ...wayLook() }),
    (b) => hall(b, { name: WAY, x0: 84.2, x1: 92.8, z0: -390.4, z1: -382.2, h: 5.4, open: ['north', 'west'], gap: { side: 'east', at: WYNN.turn.back(FIRST_STEPS.x0, WAY_IN.z)[1], width: WAY_IN.width, h: WAY_IN.h }, ...wayLook() }), // (and on to the pools: insideWynnPools.district.ts)
    (b) => hall(b, { name: WAY, x0: 51.09, x1: 84.2, z0: -390.4, z1: -382.2, h: 5.4, open: ['west', 'east'], ...wayLook() }),
    poolSteps,
    lakeWay,
    signs,
    kickTo(47, -491),
  ], { vertices: 185000, geometryMB: 12, canvasMB: 40 });
}
