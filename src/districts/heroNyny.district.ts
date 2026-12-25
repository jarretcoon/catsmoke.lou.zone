// New York-New York, built by hand at true size on the map's footprint (`?district=heroNyny`): the skyline of towers, the Statue
// of Liberty, the Brooklyn Bridge walk, the little house fronts, the coaster's track and the signs.
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { merge } from './heroNynyKit.ts';
import { PLINTH, buildLiberty } from './heroNynyLiberty.ts';
import { nynyCorner } from './heroNynyCorner.ts';
import { buildCoaster } from './heroNynyCoaster.ts';
import { buildStreet, garageSign } from './heroNynyStreet.ts';
import { buildTowers } from './heroNynyTowers.ts';
import { clearing } from './laneClear.ts';
import { finishLeds } from './ledBoards.ts';

const ID = 'hero-nyny';
const BOUNDS = { minX: -395, maxX: -50, minZ: 1288, maxZ: 1545 };

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(-170, 1420); // the block stands level, like the real one
  b.zone('New York-New York', -285, -52, 1295, 1545);
  b.building(-172, 1412, 190, 215, '#c98a5a', 'New York-New York');
  b.building(-351, 1430, 78, 190, '#8a8578', 'NYNY Parking');
  yield* buildTowers(b, y0);
  yield* buildStreet(b, y0);
  garageSign(b, y0);
  buildLiberty(b, y0);
  yield 'liberty';
  yield* nynyCorner(b, y0, PLINTH);
  yield* buildCoaster(b, y0);
  yield* merge(b);
  yield* finishLeds(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the block, before it exists
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 210000, geometryMB: 8, canvasMB: 19 }, // measured: 108,642 vertices, 4.3 MB, 18.9 MB of painted canvas
    build,
  });
  return [ID];
}
