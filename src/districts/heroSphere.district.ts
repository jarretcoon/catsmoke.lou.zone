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
import { sphereInside } from '../world/sphere/inside/state.ts';
import { viewer } from '../world/builder';
import { fineByDay } from './heroSphereDay.ts';
import { YARD_REACH, sphereYard } from './heroSphereYard.ts';
import { sphereBridge } from './heroSphereBridge.ts';
import { PATH } from '../world/sphere/bridgePlan.ts';
import { LOTS, spherePlaza } from './heroSpherePlaza.ts';
import { ENTRIES, sphereEntries } from './heroSphereEntries.ts';
import { sphereFolk } from './heroSphereFolk.ts';
import { sphereGrounds } from './heroSphereGrounds.ts';
import { clearing, lanes, type Lanes } from './laneClear.ts';

const ID = 'hero-sphere';

/** The centre of the map's outline (OpenStreetMap way/976405284, a circle of radius 87.5 m = the apron's 285 ft). */
const CX = 955.7;
const CZ = -704;

const REACH = m(SHELL.apronR) + 2;
const BOUNDS = { minX: CX + PATH[0][0] - 2, maxX: CX + LOTS[0], minZ: Math.min(CZ - REACH, ...PATH.map((p) => CZ + p[1] - 7)), maxZ: CZ + LOTS[1] };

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

/** How bright the dome's light is on what stands round it (candela). */
const GLOW = 620;

/** Which picture is held on the dome, -1 for the cycle. Dev and check builds only: `__sphereShow = n` in the console, for the photo checks. */
const debug = {
  get show(): number {
    return import.meta.env.DEV || import.meta.env.MODE === 'check' ? Number((window as unknown as { __sphereShow?: number }).__sphereShow ?? -1) : -1;
  },
};

function* build(b: DistrictBuilder, road: Lanes): Generator<string, void, void> {
  const y0 = R.y(CX, CZ);
  b.zone('Sphere', BOUNDS.minX, CX + REACH, BOUNDS.minZ, CZ + YARD_REACH);
  b.building(CX, CZ, 2 * m(SHELL.R), 2 * m(SHELL.R), '#2b2d33', 'Sphere');
  const skin = buildSkin(b, CX, CZ, debug, true);
  // at night the picture lights the ground, the cars and the walls round the dome in its own colour
  const glow = b.light(0xffffff, 0, 260, CX, y0 + m(SHELL.centreY), CZ, 0);
  b.every(() => {
    const s = skin.spill;
    const top = Math.max(s.r, s.g, s.b, 1e-3);
    glow.color.setRGB(s.r / top, s.g / top, s.b / top);
    glow.intensity = GLOW * top;
  });
  skin.materials.forEach((mat) => fineByDay(b.res.material(mat)));
  adopt(b, b.scene);
  yield 'skin';
  buildBase(b, CX, CZ, true, ENTRIES);
  adopt(b, b.root);
  const core = [...b.colliders];
  // the shared code stands on y = 0; lift it all if the ground here is higher
  for (const o of [...b.scene.children, ...b.root.children]) o.position.y += y0;
  for (const c of b.colliders) {
    c.minY += y0;
    c.topY += y0;
  }
  // while its inside is there and Lou is on foot, what is solid is worked out round him instead (insideSphere.district.ts)
  const tops = core.map((c) => [c.minY, c.topY] as const);
  let hollow = false;
  b.every(() => {
    if (hollow === (sphereInside.open && !viewer.car.on)) return;
    hollow = !hollow;
    core.forEach((c, i) => ([c.minY, c.topY] = hollow ? [-10000, -10000] : tops[i]));
  });
  yield 'base';
  sphereEntries(b, CX, CZ, y0);
  yield 'entries';
  yield* sphereYard(b, CX, CZ, y0);
  sphereBridge(b, CX, CZ, y0);
  yield 'bridge';
  sphereFolk(b, CX, CZ, y0);
  yield 'people';
  yield* spherePlaza(b, CX, CZ, y0, road.blocks);
  yield* sphereGrounds(b, y0, road.blocks);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the block, before it exists
  const road = await lanes();
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 196000, geometryMB: 7.9, canvasMB: 4 }, // measured: 195,748 vertices, 7.9 MB, with the doors, the grounds, the footbridge and the people
    build: (b) => build(b, road),
  });
  return [ID];
}
