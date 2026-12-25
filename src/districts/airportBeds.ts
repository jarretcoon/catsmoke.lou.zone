// The planting of the gravel beds inside the airport's road loops (airport.district.ts): palms and low desert shrubs.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Parts } from '../world/buildingGen.ts';
import { createFrontageMaterials, frontageMeshes } from '../world/buildingKit.ts';
import { addDesertPlant } from '../world/desertPlants.ts';
import { desertLeaves } from './desertLeaves.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Plant, Pt } from './airportPlan.ts';

export function* buildBeds(b: DistrictBuilder, plants: readonly Plant[], origin: Pt): Generator<string, void, void> {
  const parts: Parts = new Map();
  const mg = new Merger();
  let n = 0;
  for (const p of plants) {
    const [x, z] = [p.x - origin[0], p.z - origin[1]];
    if (p.palm) {
      palmInto(mg, x, z, 6 + p.r * 2, p.seed);
      b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 5, true);
    } else addDesertPlant(parts, 'paint', x, -0.02, z, p.r, p.seed);
    if (++n % 80 === 0) yield 'plants';
  }
  desertLeaves(b, plants.filter((p) => !p.palm).map((p) => ({ x: p.x - origin[0], y: -0.02, z: p.z - origin[1], r: p.r, seed: p.seed })));
  adopt(b, mg.flush(b));
  yield 'palms';
  if (parts.size) for (const m of frontageMeshes(parts, createFrontageMaterials(b.res), b.res)) b.add(m);
}
