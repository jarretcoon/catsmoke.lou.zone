// The two towers on the west side of the Strip north of Circus Circus, a district each: Hilton Grand Vacations Club on the Boulevard and Sky Las Vegas.
// Where: heroNorthTowersPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { hiltonLobby, hiltonTowers, hiltonYard } from './heroHilton.ts';
import { NORTH_TOWERS } from './heroNorthTowersPlan.ts';
import type { NorthTower } from './heroNorthTowersPlan.ts';
import { skyPlaza, skyShaft, skyStreet } from './heroSkyTower.ts';
import { clearing, lanes } from './laneClear.ts';
import { raiseDistrict } from './rowKit.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
/** What stands on the ground first; the last piece ends with everything they have gathered. */
type Piece = (b: DistrictBuilder, blocked: Blocked) => Generator<string>;

const BUILT: readonly (readonly [NorthTower, number, readonly Piece[]])[] = [
  [NORTH_TOWERS.hilton, 75000, [hiltonYard, hiltonLobby, hiltonTowers]],
  [NORTH_TOWERS.sky, 55000, [skyStreet, skyPlaza, skyShaft]],
];

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const ids: string[] = [];
  for (const [t, vertices, pieces] of BUILT) {
    ids.push(...await raiseDistrict(tidy, {
      id: t.id,
      zone: t.zone,
      origin: t.origin,
      site: t.site,
      seenFrom: 900,
      paving: null,
      estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 18 },
      pieces: pieces.map((p) => (b: DistrictBuilder) => p(b, (x, z, r) => clear.blocks(x, z, r))),
    }));
  }
  return ids;
}
