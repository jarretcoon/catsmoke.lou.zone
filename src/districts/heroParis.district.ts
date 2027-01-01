// Paris Las Vegas at true size, by hand, where the map puts it: the half-size Eiffel Tower, the hotel tower, the Louvre and Opera fronts, the Arc
// de Triomphe and the balloon sign. Numbers: heroParisPlan.ts (FRAMES.md coordinates). Lab entry: `?district=heroParis`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { bakeStatic } from '../world/staticBatch.ts';
import { Glow, std } from './heroParisKit.ts';
import { ORIGIN } from './heroParisPlan.ts';
import { buildEiffel } from './heroParisEiffel.ts';
import { buildHotel } from './heroParisHotel.ts';
import { runLift } from './heroParisLift.ts';
import { buildFront } from './heroParisFront.ts';
import { adopt } from './s1Welcome.ts';
import { finishLeds } from './ledBoards.ts';
import { clearing, lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { lampGround } from '../world/groundGlow.ts';
import { addGroundDetail } from '../world/groundDetail.ts';

const ID = 'hero-paris';
/** The ground the property stands on, from the Boulevard's east edge to the car park. */
const SITE = { x0: 0, x1: 346, z0: 204, z1: 392 } as const;
/** The loader measures to this rectangle, so it is grown to keep a 165 m tower in sight from half a mile. */
const SEEN_FROM = 400;
const BOUNDS = { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM };

function* build(b: DistrictBuilder, road: Lanes): Generator<string> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  b.zone('Paris Las Vegas', x(SITE.x0), x(SITE.x1), z(SITE.z0), z(SITE.z1));
  const paving = addGroundDetail(lampGround(b, std(b, { color: 0xb6a890, roughness: 0.95, ...SITE_PAVING })), { kind: 'paver', slab: 1.5, wear: 0.7 });
  b.floor(x((SITE.x0 + SITE.x1) / 2), z((SITE.z0 + SITE.z1) / 2), SITE.x1 - SITE.x0, SITE.z1 - SITE.z0, paving, SITE_PAVING_Y);
  yield 'ground';

  const glow = new Glow();
  const glowing = () => new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat));
  // each landmark is baked on its own, so that no bake is a long step
  const parts: THREE.Group[] = [];
  const bake = () => {
    const g = new THREE.Group();
    g.add(...b.root.children);
    bakeStatic(g, 256, glowing());
    parts.push(g);
  };
  yield* buildEiffel(b, glow);
  bake();
  yield 'eiffel baked';
  yield* buildHotel(b, glow);
  bake();
  yield 'hotel baked';
  yield* buildFront(b, glow, road);
  bake();
  yield 'front baked';

  // floodlights on the Strip front, under the tower and on the balloon
  b.light(0xffd9a0, 90, 80, x(2), 14, z(270), 0);
  b.light(0xffd9a0, 70, 70, x(6), 12, z(330), 0);
  b.light(0xffb860, 60, 50, x(46), 20, z(270), 0);
  b.root.add(...parts);
  // the merged meshes and the batcher's own colour materials go on the district's books, so unloading gives back what is its own
  const baked: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) baked.push(o as THREE.Mesh);
  });
  adopt(b, baked);
  // after the bake, which drops whatever is not a mesh
  runLift(b);
  b.root.add(...glow.build(b));
  yield* finishLeds(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Paris district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 150000, geometryMB: 6, canvasMB: 13 },
    build: (b) => build(b, road),
  });
  return [ID];
}
