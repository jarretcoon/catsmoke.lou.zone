// Four wedding chapels on Las Vegas Boulevard between the Strat and Fremont Street, a small district each (they are far apart). Where: heroChapelsPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { CHAPELS } from './heroChapelsPlan.ts';
import type { Chapel } from './heroChapelsPlan.ts';
import { bliss, blissCourt } from './heroBliss.ts';
import { flowers, flowersCourt } from './heroFlowers.ts';
import { graceland, gracelandGarden } from './heroGraceland.ts';
import { littleWhite, littleWhiteGarden } from './heroLittleWhite.ts';
import { clearing, lanes } from './laneClear.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
/** The garden first; the house ends with everything the two have gathered. */
type Piece = (b: DistrictBuilder, blocked: Blocked) => Generator<string>;

const BUILT: readonly (readonly [Chapel, number, readonly Piece[]])[] = [
  [CHAPELS.graceland, 25000, [gracelandGarden, graceland]],
  [CHAPELS.little, 60000, [littleWhiteGarden, littleWhite]],
  [CHAPELS.bliss, 30000, [blissCourt, bliss]],
  [CHAPELS.flowers, 45000, [flowersCourt, flowers]],
];

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const ids: string[] = [];
  for (const [c, vertices, pieces] of BUILT) {
    ids.push(...await raiseDistrict(tidy, {
      id: c.id,
      zone: c.zone,
      origin: c.origin,
      site: c.site,
      seenFrom: 260, near: LOW_NEAR,
      paving: null,
      estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 14 },
      pieces: pieces.map((p) => (b: DistrictBuilder) => p(b, (x, z, r) => clear.blocks(x, z, r))),
    }));
  }
  return ids;
}
