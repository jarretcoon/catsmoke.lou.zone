// The LINQ and the High Roller at true size, by hand, on the map's outlines (`?district=heroLinq`; the strip district brings it along with the north).
// The High Roller is not a building in the map data: it stands at 36.1176 N, 115.1680 W.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { CASINO_ID, CHAYO_ID, HALL_ID, NORTH_ROW_ID, SHADE_ID, SOUTH_ROW_ID, TOWER_ID, WHEEL_AT } from './heroLinqFacts.ts';
import { buildBlocks } from './heroLinqBlocks.ts';
import { buildFront } from './heroLinqFront.ts';
import { finish, linqKit, onePaint, settle, ORIGIN } from './heroLinqKit.ts';
import { buildShops } from './heroLinqShops.ts';
import { buildStation } from './heroLinqStation.ts';
import { buildWalk } from './heroLinqWalk.ts';
import { buildWheel } from './heroLinqWheel.ts';
import { buildZip } from './heroLinqZip.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';
import { finishLeds } from './ledBoards.ts';
import { sitters } from './sitters.ts';

const ID = 'hero-linq';
const SITE = { x0: 0, x1: 448, z0: -440, z1: -225 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const AREAS = import.meta.glob('../../data/osm/areas/strip/e+00_n+02.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

function* buildLinq(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  b.zone('The LINQ', x(SITE.x0), x(SITE.x1), z(SITE.z0), z(SITE.z1));
  const q = linqKit(b);
  yield 'linq pictures';
  buildBlocks(q, rings);
  yield 'linq blocks';
  yield* buildFront(q);
  yield* buildShops(q);
  yield* buildWalk(q);
  sitters(b, (s) => s.kind === 'chair', (i) => i % 5 < 2);
  yield 'linq guests';
  const local = (id: string): Pt[] => rings.get(id)!.map(([wx, wz]) => [x(wx), z(wz)]);
  buildStation(q, local(SOUTH_ROW_ID), local(HALL_ID), local(SHADE_ID));
  yield 'high roller front';
  buildZip(q);
  yield 'fly linq';
  buildWheel(q, x(WHEEL_AT[0]), z(WHEEL_AT[1]));
  finish(q, { x: x(WHEEL_AT[0]), z: z(WHEEL_AT[1]), r: 420 });
  yield 'high roller';
  settle(q);
  onePaint(b.root);
  yield* finishLeds(b);
  yield 'linq whole';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set([TOWER_ID, CASINO_ID, NORTH_ROW_ID, SOUTH_ROW_ID, CHAYO_ID, HALL_ID, SHADE_ID]);
  const rings = new Map<string, Pt[]>();
  for (const c of chunks) for (const a of c.areas) if (wanted.has(a.id)) rings.set(a.id, a.polys[0].o as Pt[]);
  const clear = await lanes();
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(ID)) return [ID];
  registry.add({
    id: ID,
    bounds: { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM },
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 2,
    estimate: { vertices: 260000, geometryMB: 14, canvasMB: 64 },
    build: function* (b) {
      yield* buildLinq(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
