// The two rooms of the old map's Showcase, behind the real fronts of the true-size block (heroShowcase.district.ts): M&M'S World with its four floors, and
// ABC Stores #104. Where they stand: src/gameplay/insides.ts. The real front stays; a short lobby joins its open doors to the room behind.
import { ABC_SHOWCASE, MMS_WORLD } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildAbcStore } from '../world/abcStore';
import type { WorldBuilder } from '../world/builder';
import { glowMat } from '../world/interiorKit';
import { buildMMsWorldShell, buildMMsWorldWalkIn } from '../world/mmsWorldInterior';
import { mat } from '../world/props';
import { Merger } from '../world/southKit';

/** The lobby between a real front and the old front wall behind it, in the old map's numbers: two walls, a ceiling with a lamp, a floor. */
function lobby(b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, tall: number, wall: number, floor: number): void {
  const m = new Merger();
  const side = mat(wall, 0.6);
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  for (const z of [z0 - 0.04, z1 + 0.04]) m.box(side, cx, tall / 2, z, w, tall, 0.1);
  m.box(side, cx, tall + 0.04, cz, w, 0.1, z1 - z0 + 0.18);
  m.box(glowMat(), cx, tall - 0.03, cz, w * 0.6, 0.05, (z1 - z0) * 0.6);
  m.box(mat(floor, 0.5), cx, 0.01, cz, w, 0.06, z1 - z0);
  m.flush(b);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, MMS_WORLD, [(b) => lobby(b, 26.45, 30.05, 391, 397, 3.15, 0x3a1a0a, 0xefe8dc), buildMMsWorldShell, buildMMsWorldWalkIn], { vertices: 120000, geometryMB: 7, canvasMB: 24 }),
    ...insideDistrict(registry, ABC_SHOWCASE, [(b) => lobby(b, 21.35, 23.4, 359, 363, 3.1, 0x0b4ea2, 0xe9e3d6), (b) => void buildAbcStore(b, 32, 361, -Math.PI / 2, { label: 'ABC Stores #104 (Showcase)', w: 14, d: 17 })], { vertices: 40000, geometryMB: 3, canvasMB: 6 }),
  ];
}
