// Bellagio at true size, by hand, where the map puts it: the curved tower with its cupola, the casino and lakeside houses, and the lake with its
// fountains. Outlines and numbers: heroBellagioPlan.ts (FRAMES.md coordinates). Lab entry: `?district=heroBellagio`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import * as R from '../world/realScale.ts';
import { bakeStatic } from '../world/staticBatch.ts';
import { Glow } from './heroBellagioKit.ts';
import { ORIGIN } from './heroBellagioPlan.ts';
import { buildBase } from './heroBellagioBase.ts';
import { SITE, buildFountains, buildLake } from './heroBellagioLake.ts';
import { SIGN, bellagioSign } from './heroBellagioSign.ts';
import { buildTower } from './heroBellagioTower.ts';
import { adopt } from './s1Welcome.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-bellagio';
/** The loader measures to this rectangle, so it is grown to keep the tower in sight from half a mile. */
const SEEN_FROM = 500;
const BOUNDS = { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM };

function* build(b: DistrictBuilder): Generator<string> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  b.zone('Bellagio', x(SITE.x0), x(SITE.x1), z(SITE.z0), z(SITE.z1));

  const glow = new Glow();
  const glowing = () => new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat));
  // each piece is baked on its own, so that no bake is a long step
  const parts: THREE.Group[] = [];
  const bake = () => {
    const g = new THREE.Group();
    g.add(...b.root.children);
    bakeStatic(g, 256, glowing());
    parts.push(g);
  };
  yield* buildTower(b, glow);
  bake();
  yield 'tower baked';
  yield* buildBase(b);
  bake();
  yield 'base baked';
  yield* buildLake(b, glow);
  bake();
  yield 'lake baked';

  // floodlights on the lake front of the tower and along the houses
  b.light(0xffd39a, 110, 90, x(-290), 16, z(150), 0);
  b.light(0xffd39a, 110, 90, x(-290), 16, z(250), 0);
  b.light(0xffc070, 80, 70, x(-180), 8, z(225), 0);
  b.root.add(...parts);
  // the merged meshes and the batcher's own colour materials go on the district's books, so unloading gives back what is its own
  const baked: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) baked.push(o as THREE.Mesh);
  });
  adopt(b, baked);
  // after the bake: the moving water must not be merged, and the far lights are not meshes
  b.root.add(buildFountains(b, glow));
  b.root.add(...glow.build(b));
  yield 'fountains';
  yield* bellagioSign(b, R.y(SIGN.x, SIGN.z));
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Bellagio district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 150000, geometryMB: 6, canvasMB: 16 },
    build: (b) => build(b),
  });
  return [ID];
}
