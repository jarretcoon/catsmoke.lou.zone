// The Sphere at true size on its real spot (`?district=heroSphere`). The shell, its shows and its base are the ones the Sphere lab
// renders (src/world/sphere); this file puts them on the map's outline, gives its own dome the fine grey day lattice (heroSphereDay.ts), adds what
// stands round the foot (heroSphereYard.ts) and makes unloading free it all.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { buildBase } from '../world/sphere/base.ts';
import { buildSkin } from '../world/sphere/skin.ts';
import { SHELL, m } from '../world/sphere/spec.ts';
import { fineByDay } from './heroSphereDay.ts';
import { WALK, YARD_REACH, sphereYard } from './heroSphereYard.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-sphere';

/** The centre of the map's outline (OpenStreetMap way/976405284, a circle of radius 87.5 m = the apron's 285 ft). */
const CX = 955.7;
const CZ = -704;

const REACH = m(SHELL.apronR) + 2;
const BOUNDS = { minX: WALK[0][0] - 2, maxX: CX + REACH, minZ: Math.min(CZ - REACH, ...WALK.map((p) => p[1] - 6)), maxZ: CZ + YARD_REACH };

/** The shared Sphere code makes its materials with `new`; hand every one to the district's scope. */
function adopt(b: DistrictBuilder, root: THREE.Object3D): void {
  const seen = new Set<THREE.Material>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material as THREE.Material;
    if (seen.has(mat)) return;
    seen.add(mat);
    b.res.material(mat);
    if (mat instanceof THREE.ShaderMaterial)
      for (const u of Object.values(mat.uniforms)) if (u.value instanceof THREE.Texture) b.res.texture(u.value);
  });
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(CX, CZ);
  b.zone('Sphere', BOUNDS.minX, BOUNDS.maxX, BOUNDS.minZ, BOUNDS.maxZ);
  b.building(CX, CZ, 2 * m(SHELL.R), 2 * m(SHELL.R), '#2b2d33', 'Sphere');
  const skin = buildSkin(b, CX, CZ);
  fineByDay(skin.mesh.material as THREE.ShaderMaterial);
  adopt(b, b.scene);
  yield 'skin';
  buildBase(b, CX, CZ);
  adopt(b, b.root);
  // the shared code stands on y = 0; lift it all if the ground here is higher
  for (const o of [...b.scene.children, ...b.root.children]) o.position.y += y0;
  for (const c of b.colliders) {
    c.minY += y0;
    c.topY += y0;
  }
  yield 'base';
  yield* sphereYard(b, CX, CZ, y0);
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
    estimate: { vertices: 46000, geometryMB: 1.8, canvasMB: 2.1 }, // measured: 45,271 vertices, 1.6 MB, plus the 1024 x 512 title sheet
    build,
  });
  return [ID];
}
