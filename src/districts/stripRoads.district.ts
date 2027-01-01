// The true-size roads of the Strip north of S1 (MAP-FIRST, 12-21), from Mandalay Bay Road to Sahara Avenue: roads, curbs, sidewalks, medians, signals,
// lamps, the footbridges and the street furniture (stripStreet.ts). The same road generator, furniture and life as S1 (s1Boulevard.district.ts); buildings, lots and the ground between the roads are
// stripBlocks' (another file). Half-mile tiles; the southern edge is S1's northern one (z 2300), so a lane runs on from one into the other.
//
// `?district=stripRoads` registers S1 as well, so the drive up the Boulevard from the Welcome sign has road all the way.
import * as THREE from 'three';
import { openFloor } from '../world/airportTunnel.ts';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS, signMeshes } from '../world/buildingKit.ts';
import type { Chunk } from '../world/roadGen.ts';
import { createFurniture, createRoadKit, roadMeshes } from '../world/roadKit.ts';
import { plantLife } from '../world/districtLife.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { fanPalmInto } from './s1FanPalm.ts';
import { ROAD_POOL, plantLightPools } from './s1Pools.ts';
import { adopt } from './s1Welcome.ts';
import { register as registerS1, S1_Z } from './s1Boulevard.district.ts';
import { plantBridges } from './stripBridges.ts';
import { lanes } from './laneClear.ts';
import { layTurf } from './medianTurf.ts';
import { ROADS_NEAR } from './seenFrom.ts';
import type { Lanes } from './laneClear.ts';
import { stripTiles } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';
import { stopSigns, tangentOf } from './s1StopSelect.ts';
import { plantStops } from './s1Stops.ts';
import { plantGates } from './partyEnds.ts';
import { plantStreet } from './stripStreet.ts';
import { hidesSign } from './neonTrailPlan.ts';
import { plantHydrants } from './hydrantKit.ts';
import { hangGuides } from './exitSigns.ts';
import { bridgesOn } from './roadPlan.ts';
import { plannedRoads } from './roadPlanner.ts';
import { roadSets } from './roadSources.ts';
import type { RoadSource } from './roadSources.ts';

export { lifeOf, roadsOf } from './roadPlan.ts';

export const STRIP_TILES: readonly StripTile[] = stripTiles(S1_Z[0]);

/** Draws a tile's streets as they were planned (roadPlan.ts). `source`: where the planner finds the same streets as `sets` for itself. `valley`: a square
 * of the city round the hand-built map (src/metro/). */
export function* buildRoads(b: DistrictBuilder, tile: StripTile, sets: Chunk[], shared: Lanes, source: RoadSource, valley = false): Generator<string, void, void> {
  const cx = (tile.x0 + tile.x1) / 2;
  const cz = (tile.z0 + tile.z1) / 2;
  const plan = yield* plannedRoads(tile, sets, shared, source, valley);
  yield 'planned';
  // a plain desert base under the tile, well below the ground stripBlocks lays (y -0.04), so theirs covers it where they meet
  const sand = addGroundDetail(b.res.material(new THREE.MeshStandardMaterial({ color: 0xab9a7b, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_UNITS })), { kind: 'dirt' });
  const bed = b.floor(0, 0, tile.x1 - tile.x0, tile.z1 - tile.z0, sand, -0.08);
  openFloor(bed.geometry as THREE.PlaneGeometry, cx, cz); // (nothing but over the airport tunnel's ramps)
  yield 'roads';

  const kit = createRoadKit(b.res, (m) => b.nightGlow(m, 0, GROUND_NIGHT));
  // stripStreet draws the lamps
  for (const m of roadMeshes({ ...plan.drawn, parts: [...plan.drawn.parts.filter((p) => p.material !== 'pole'), plan.under] }, kit, b.res)) b.add(m);
  yield 'meshes';

  // lamp heads, pools of light at night, and the signals, which cycle
  const furn = createFurniture({ ...plan.drawn, entities: plan.entities }, b.res);
  for (const m of furn.meshes) b.add(m);
  for (const m of furn.glowing) b.nightGlow(m, 0.1, 3);
  for (const [lx, ly, lz] of furn.lamps) b.light(0xffd9a8, 7, 26, lx, ly, lz, 0);
  plantLightPools(b, furn.pools, ROAD_POOL);
  b.every((_dt, t) => furn.update(t));
  yield 'furniture';

  b.raised.push(plan.raised);
  for (const [x0, x1, z0, z1, y0, y1] of plan.boxes) b.collider(x0, x1, z0, z1, y0, y1, y1 - y0 > 1.5);
  yield 'colliders';

  for (const set of bridgesOn(tile)) {
    plantBridges(b, set, cx, cz);
    const [x0, x1, z0, z1] = set.zone;
    b.zone(set.name, x0 - cx, x1 - cx, z0 - cz, z1 - cz);
    yield 'bridges';
  }

  if (plan.palms.length) {
    const mg = new Merger();
    let up = 0;
    for (const p of plan.palms) {
      if (hidesSign(p.x + cx, p.z + cz)) continue;
      if (++up % 6 === 0) yield 'palms';
      if (p.seed % 10 < 6) fanPalmInto(mg, p.x, p.z, p.h + 2, p.seed, 0.2);
      else palmInto(mg, p.x, p.z, p.h, p.seed, 0.2);
      b.collider(p.x - 0.3, p.x + 0.3, p.z - 0.3, p.z + 0.3, 0, p.h, true);
    }
    layTurf(b, mg, plan.turf, 0.2);
    adopt(b, yield* mg.flushing(b));
  }
  yield 'palms';

  yield* plantStreet(b, plan.spots, plan.signs, plan.shrubs, plan.posted, plan.stripes, kit.material('sidewalk'), cx, cz);
  plantHydrants(b, plan.hydrants, cx, cz);
  yield 'street';
  if (plan.guides.length) yield* hangGuides(b, plan.guides);

  const { stops } = plan;
  plantStops(b, stops);
  const plates = stops.map((s) => {
    const [tx, tz] = tangentOf(s);
    return { art: 'text:15161a:e0b54a:DEUCE', x: s.x + tx * 2.2 + s.nx * 0.45, y: 2.94, z: s.z + tz * 2.2 + s.nz * 0.45, nx: tx, nz: tz, w: 0.52, h: 0.22, sides: 2 as const, glow: 0.35 };
  });
  const boards = signMeshes([...stopSigns(stops), ...plates], b.res);
  for (const m of boards.meshes) b.add(m);
  for (const { material, glow } of boards.glowing) b.nightGlow(material, 0, glow);
  yield 'stops';

  if (plan.gates.length) plantGates(b, plan.gates, cx, cz);
  plantLife(b, { walkways: plan.walkways, traffic: plan.traffic });
  yield 'life';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const south = await registerS1(registry);
  const ids = STRIP_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return [...south, ...ids];
  await ensureTerrain({ minX: Math.min(...STRIP_TILES.map((t) => t.x0)), minZ: Math.min(...STRIP_TILES.map((t) => t.z0)), maxX: Math.max(...STRIP_TILES.map((t) => t.x1)), maxZ: Math.max(...STRIP_TILES.map((t) => t.z1)) });
  const sets = await roadSets('strip');
  const shared = await lanes();
  for (const tile of STRIP_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: ROADS_NEAR,
      estimate: { vertices: 30000, geometryMB: 2, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, 'strip'),
    });
  }
  return [...south, ...ids];
}
