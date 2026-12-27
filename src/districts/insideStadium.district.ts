// The inside of Allegiant Stadium (stadiumInside.ts) in its true place: there from the moment Lou is near one of its five doors, and gone again after.
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { STADIUM } from '../gameplay/insides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/stadiumCatalogs';
import { buildStadium } from './stadiumInside.ts';

/** How many turns the build is given, and how long one of them may take (ms): the drawing goes on where it stopped, the last turn does all that is left. */
const [TURNS, MS] = [90, 12];

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  let work: Generator<string> | null = null;
  const turn = (last: boolean): void => {
    const from = performance.now();
    while (work && (last || performance.now() - from < MS)) if (work.next().done) work = null;
  };
  const turns = Array.from({ length: TURNS }, (_, i) => () => turn(i === TURNS - 1));
  const start = (b: DistrictBuilder): void => void (work = buildStadium(b));
  return insideDistrict(registry, STADIUM, turns, { vertices: 200000, geometryMB: 10, canvasMB: 22 }, { loadM: 60, keepM: 110, maxSpeed: 15 * 0.44704 }, start);
}
