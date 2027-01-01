// Luxor Las Vegas at true size, by hand, where the map puts it: the glass pyramid and its beam, the sphinx over the entrance drive, the obelisk at
// the Boulevard and the two stepped towers to the north. Numbers: heroLuxorPlan.ts (FRAMES.md coordinates). Lab entry: `?district=heroLuxor`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { bakeStatic } from '../world/staticBatch.ts';
import { ORIGIN } from './heroLuxorPlan.ts';
import { std } from './heroLuxorKit.ts';
import { buildPyramid } from './heroLuxorPyramid.ts';
import { buildSphinx } from './heroLuxorSphinx.ts';
import { buildObelisk, buildTowers } from './heroLuxorTowers.ts';
import { buildWalk } from './heroLuxorWalk.ts';
import { plantStreetTrees } from './s2Trees.ts';
import { adopt } from './s1Welcome.ts';
import type { PlantedTree } from './s2Trees.ts';
import { clearing } from './laneClear.ts';
import { lampGround } from '../world/groundGlow.ts';
import { addGroundDetail } from '../world/groundDetail.ts';

const ID = 'hero-luxor';
/** The ground the buildings stand on. */
const SITE = { x0: -417, x1: -46, z0: 1962, z1: 2248 } as const;
/**
 * A 107 m landmark has to be there from half a mile away, and the loader measures its 0.3 mile to a district's rectangle: the rectangle is the site
 * grown by 0.25 mile.
 */
const SEEN_FROM = 400;

function* buildLuxor(b: DistrictBuilder): Generator<string, void, void> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  b.zone('Luxor', x(SITE.x0), x(SITE.x1), z(SITE.z0), z(SITE.z1));
  // paving round the pyramid and out to the Boulevard walk
  const paving = addGroundDetail(lampGround(b, std(b, { color: 0xa89878, roughness: 1, ...SITE_PAVING })), { kind: 'paver', slab: 1.5, wear: 0.7 });
  b.floor(x((SITE.x0 + SITE.x1) / 2), z((SITE.z0 + SITE.z1) / 2), SITE.x1 - SITE.x0, SITE.z1 - SITE.z0, paving, SITE_PAVING_Y);
  yield 'ground';
  const outline = buildPyramid(b);
  yield 'pyramid';
  yield* buildSphinx(b);
  yield 'sphinx';
  buildObelisk(b);
  buildWalk(b);
  yield 'obelisk';
  buildTowers(b);
  yield 'towers';

  // the palms along the drive to the sphinx and in front of the pyramid's east face
  const palms: PlantedTree[] = [];
  const row = (wx: number, wz: number, h: number) => palms.push({ x: x(wx), z: z(wz), palm: true, h, seed: 7001 + palms.length });
  for (const wx of [-177, -124, -111]) { // none between x -171 and -155 (the drive) or beside the sphinx's head, which they hid
    row(wx, 2130, 9 + b.rand() * 3);
    row(wx, 2182, 9 + b.rand() * 3);
  }
  for (const wz of [2076, 2092, 2108, 2204, 2220, 2236]) row(-178, wz, 11 + b.rand() * 3);
  for (const wz of [2096, 2110, 2202, 2216]) row(-72, wz, 8 + b.rand() * 2);
  yield* plantStreetTrees(b, palms);
  yield 'palms';

  // the glass and the stone are floodlit from the forecourt at night
  b.light(0xffd9a0, 30, 55, x(-122), 3, z(2124), 0);
  b.light(0xffd9a0, 30, 55, x(-122), 3, z(2188), 0);
  b.light(0xffe4b8, 35, 45, x(-42), 4, z(2154.5), 0);
  // and the sphinx's face from in front of it, one lamp either side
  b.light(0xfff0d6, 70, 48, x(-116), 20, z(2138), 0);
  b.light(0xfff0d6, 70, 48, x(-116), 20, z(2174), 0);
  yield 'lights';

  // the many small pieces (slots, columns, doors, stone blocks) become a few meshes; the glowing materials keep their own
  bakeStatic(b.root, 128, new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat)));
  // the merged meshes and the batcher's own few colour materials go on the district's books, so unloading gives back what is its own
  const baked: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) baked.push(o as THREE.Mesh);
  });
  adopt(b, baked);
  b.root.add(outline);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Luxor district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  const bounds = { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM };
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  registry.add({
    id: ID,
    bounds,
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 90000, geometryMB: 3.5, canvasMB: 5.5 },
    build: (b) => buildLuxor(b),
  });
  return [ID];
}
