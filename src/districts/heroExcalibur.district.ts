// Excalibur at true size, by hand, where the map puts it: the castle and its coloured turrets, the two white hotel towers, the moat with its walkway
// and drawbridge, and the marquee on the Boulevard. Numbers: heroExcaliburPlan.ts (FRAMES.md coordinates). Lab entry: `?district=heroExcalibur`.
import { underRail } from '../realMap/railLines.ts';
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { bakeStatic } from '../world/staticBatch.ts';
import { ORIGIN } from './heroExcaliburPlan.ts';
import { mesh, std } from './heroLuxorKit.ts';
import { buildCastle } from './heroExcaliburCastle.ts';
import { buildHotelTowers } from './heroExcaliburTowers.ts';
import { buildSign } from './heroExcaliburSign.ts';
import { twinkle } from './heroExcaliburKit.ts';
import type { Lights } from './heroExcaliburKit.ts';
import { adopt } from './s1Welcome.ts';
import { finishLeds } from './ledBoards.ts';
import { clearing } from './laneClear.ts';
import { lampGround } from '../world/groundGlow.ts';
import { addGroundDetail } from '../world/groundDetail.ts';

const ID = 'hero-excalibur';
/** The ground the property stands on. */
const SITE = { x0: -420, x1: -42, z0: 1590, z1: 1956 } as const;
/** As for Luxor: the loader measures to this rectangle, so it is grown to keep an 80 m castle in sight from half a mile. */
const SEEN_FROM = 400;
const BOUNDS = { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM };

function* build(b: DistrictBuilder): Generator<string> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  b.zone('Excalibur', x(SITE.x0), x(SITE.x1), z(SITE.z0), z(SITE.z1));
  const paving = addGroundDetail(lampGround(b, std(b, { color: 0xb3a894, roughness: 0.95, ...SITE_PAVING })), { kind: 'paver', slab: 1.5, wear: 0.7 });
  b.floor(x((SITE.x0 + SITE.x1) / 2), z((SITE.z0 + SITE.z1) / 2), SITE.x1 - SITE.x0, SITE.z1 - SITE.z0, paving, SITE_PAVING_Y);
  yield 'ground';

  const lights: Lights = { pos: [], col: [] };
  yield* buildCastle(b, lights);
  yield 'castle';
  // the hundreds of battlements and turret parts become a few meshes; the glowing materials keep their own. The castle is baked on its own,
  // so that neither of the two bakes is a long step
  const glowing = () => new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat));
  const castle = new THREE.Group();
  castle.add(...b.root.children);
  bakeStatic(castle, 192, glowing());
  yield 'castle baked';
  yield* buildHotelTowers(b, lights);
  yield* buildSign(b);
  yield 'sign';

  // the tall thin cypresses along the castle's foot and by the sign, as in the photos
  const green = std(b, { color: 0x24402a, roughness: 1 });
  const cypress = new THREE.ConeGeometry(1.1, 10, 8);
  const spots: Array<[number, number]> = [];
  for (let i = 0; i < 7; i++) spots.push([-139 + i * 0.4, 1780 + i * 9]);
  for (let i = 0; i < 5; i++) spots.push([-214 + i * 7.5, 1667]);
  for (const [wx, wz] of spots) {
    if (underRail(wx, wz, 10.4, 1.1)) continue; // the tram passes there
    mesh(b, cypress, green, x(wx), 5.4, z(wz));
    b.collider(x(wx) - 0.4, x(wx) + 0.4, z(wz) - 0.4, z(wz) + 0.4, 0, 3, true);
  }

  // floodlights on the gate front and the sign
  b.light(0xfff0d8, 80, 70, x(-120), 12, z(1645), 0);
  b.light(0xfff0d8, 70, 60, x(-120), 12, z(1750), 0);
  b.light(0xffe4b8, 40, 40, x(-40), 6, z(1792), 0);
  yield 'lights';

  bakeStatic(b.root, 192, glowing());
  b.root.add(castle);
  // the merged meshes and the batcher's own few colour materials go on the district's books, so unloading gives back what is its own
  const baked: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) baked.push(o as THREE.Mesh);
  });
  adopt(b, baked);
  // after the bake, which drops whatever is not a mesh
  b.root.add(twinkle(b, lights));
  yield* finishLeds(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Excalibur district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 250000, geometryMB: 10, canvasMB: 11 },
    build: (b) => build(b),
  });
  return [ID];
}
