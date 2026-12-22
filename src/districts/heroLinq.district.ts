// The LINQ and the High Roller at true size, by hand, on the map's outlines (`?district=heroLinq`; the strip district brings it along with the north).
// The High Roller is not a building in the map data: it stands at 36.1176 N, 115.1680 W.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { CASINO_ID, CHAYO_ID, NORTH_ROW_ID, SOUTH_ROW_ID, TOWER_ID } from './heroLinqFacts.ts';
import { buildStreet } from './heroLinqStreet.ts';
import { buildWheel } from './heroLinqWheel.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';

const ID = 'hero-linq';
/** The wheel's centre, world metres. */
const WHEEL_AT: Pt = [424, -310];
const SITE = { x0: 0, x1: 448, z0: -440, z1: -225 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob('../../data/osm/areas/strip/e+00_n+02.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

function* buildLinq(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  b.zone('The LINQ', x(SITE.x0), x(SITE.x1), z(SITE.z0), z(SITE.z1));
  buildStreet(b, rings, ORIGIN.x, ORIGIN.z);
  yield 'linq';
  buildWheel(b, x(WHEEL_AT[0]), z(WHEEL_AT[1]));
  yield 'high roller';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set([TOWER_ID, CASINO_ID, NORTH_ROW_ID, SOUTH_ROW_ID, CHAYO_ID]);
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
    version: 1,
    estimate: { vertices: 120000, geometryMB: 4.5, canvasMB: 14 },
    build: function* (b) {
      yield* buildLinq(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
