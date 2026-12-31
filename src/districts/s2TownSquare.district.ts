// S2: Town Square Las Vegas, built at true scale from OpenStreetMap: the lifestyle centre west of the Boulevard (x -690 to 100, z 4860 to 5760: 0.49 by 0.56 miles), dressed
// in the Mediterranean kit (src/world/mediterranean.ts). Two districts across the site. World frame: FRAMES.md (x = -8 + E mi, z = 3,644 - N mi).
//
// What S2 draws that S1 does not: the buildings, car parks and water of the site (S1 leaves them out: s1Frontage.ts `isTownSquare`), and the roads, trees and ground cover of the strip
// west of S1's edge (x -460). Everything east of x -460 (the Boulevard, the side streets, Town Square's own streets) is S1's: load `?district=s1,s2` for the whole picture.
//
// No picture memory: this file makes no canvas of its own. The Mediterranean walls use the shared `stucco` facade picture; the ground is plain colour; the brick pavement is vertex
// colour. (The road kit paints one small canvas per road material per district; the strip west of S1 has about five road materials: the PR body reports the count.)
//
// Lab entry until the real-map flag lands (streaming PR 5b): `?district=s2` registers them.
import { offLanes, steerSteps } from '../world/resortFronts.ts';
import { standingIn } from './landmarkSolids.ts';
import { openJunctions } from './openJunctions.ts';
import { streetLines } from '../world/roadgen/build.ts';
import { crossingWalks, crosswalks, junctionPaint } from './stripCrossings.ts';
import { paintStripes } from './stripStreet.ts';
import { adopt } from './s1Welcome.ts';
import { Merger } from '../world/southKit.ts';
import { CURB_H } from '../world/roadgen/consts.ts';
import * as THREE from 'three';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import * as R from '../world/realScale.ts';
import { buildDistrict } from '../world/roadGen.ts';
import { districtSteps } from '../world/roadgen/build.ts';
import type { BuildInput } from '../world/roadgen/types.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import { createFurniture, createRoadKit, roadMeshes } from '../world/roadKit.ts';
import { plantLife } from '../world/districtLife.ts';
import type { LifePaths as LifeWays } from '../world/districtLife.ts';
import { laneMap } from '../world/laneMap.ts';
import { trafficSteps } from '../world/realTraffic.ts';
import { pathsOf } from '../world/roadgen/paths.ts';
import type { LifePaths } from '../world/roadgen/paths.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS, UNDERSIDE_GLOW, createFrontageMaterials, frontageMeshes } from '../world/buildingKit.ts';
import { paintLawns } from '../world/stripGround.ts';
import { frontageOf, isTownSquare } from './s1Frontage.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { onRoadSurface } from './s1Median.ts';
import { pavedNear } from '../world/roadgen/paved.ts';
import { movePosts, nearestSpot, pairPosts } from './verge.ts';
import { roadGrid } from './stripClip.ts';
import { plantLightPools } from './s1Pools.ts';
import { plantStreetTrees } from './s2Trees.ts';
import { plantFurniture } from './s2Furniture.ts';
import { paintShops } from './s2ShopArt.ts';
import { SHEET } from '../world/shopCells.ts';
import { sitters } from './sitters.ts';
import { plantAmc } from './s2Amc.ts';
import { monumentPalms, monumentSigns, monumentsOf } from './s2Monument.ts';
import { TENANTS } from './s2Tenants.ts';
import { placeTenants } from './s2TenantSigns.ts';
import { placeSort, storeDoors, tenantSort } from './s2Stores.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { plantMonuments } from './s2MonumentBuild.ts';
import { lotLampsIn } from './s1LotSelect.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { lotTreesIn } from './s2LotTreeSelect.ts';
import { plantLotTrees } from './s2LotTrees.ts';
import { plantLotCars } from './s2LotCars.ts';
import { islandKeepouts, lotCarsIn } from './s2LotCarSelect.ts';
import { register as registerS1 } from './s1Boulevard.district.ts';
import { plantLanterns } from './s2Lanterns.ts';
import { plantStrings } from './s2Strings.ts';
import { stringSpans } from './s2StringsPlan.ts';
import { FRONT_STREETS, S2_IDS, S2_WEST_EDGE, S2_Z, addPavement, buildingRings, frontStreets, furnitureOf, lanternsOf, shopperWalks, streetTrees, streetWays, tileOf, townSquareStyle } from './s2Frontage.ts';
import { PLACES, placeSigns, signFronts, withTraced } from './s2Places.ts';
import { plantEntrances } from './s2Entrances.ts';
import { HERO_IDS } from './heroIds.ts';
import { plantSigns } from './s2Signs.ts';
import { lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { withoutPolesIn } from './s1Median.ts';

/** The four one-mile cells the site lies in; vite makes one lazy chunk of each (the same files S1 reads, so they are not downloaded twice). */
const CHUNKS = import.meta.glob('../../data/osm/chunks/south/e{-01,+00}_n{-02,-01}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const AREAS = import.meta.glob('../../data/osm/areas/south/e{-01,+00}_n{-02,-01}.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** The site's paving stops at the Beltway's ramp behind its last car park (the 2025 aerial): south of it is open ground. */
const BELTWAY_Z = 5604;
/** And it ends under the Boulevard: on the far side, south of the golf course, is sand and gravel (a square of the grey stood out there). */
const BOULEVARD_X = 26;
/** Lou looks into these windows from a yard away: 130 dots a metre. */
const SHEET_SCALE = 1.5;

export interface S2Data {
  roads: Chunk[];
  areas: AreaChunk[];
}

let loaded: Promise<S2Data> | null = null;
function chunks(): Promise<S2Data> {
  loaded ??= Promise.all([Promise.all(Object.keys(CHUNKS).sort().map((k) => CHUNKS[k]())), Promise.all(Object.keys(AREAS).sort().map((k) => AREAS[k]()))]).then(([roads, areas]) => ({ roads, areas: [...areas, { areas: withTraced([]) }].map((c) => ({ ...c, areas: c.areas.filter((a) => !HERO_IDS.has(a.id)) })) })); // the traced footprints (s2Places.ts) ride with the OSM ones
  return loaded;
}

/**
 * The roads of the strip west of S1 (district 1 only): every road but the freeway, its ramps and the bridges. I-15 and the Sunset Road viaduct over it are the freeway slice's (S6): a
 * viaduct cut at the district edge would end in the air, and the new bridge rule (roadgen/network.ts) lowers a bridge with nothing beneath it, so none is drawn here.
 */
export const roadsOf = (sets: Chunk[]): District => buildDistrict(planOf(sets));

function planOf(sets: Chunk[]): BuildInput {
  const t = tileOf(0);
  const kept = streetsOf(sets);
  const cx = (t.x0 + t.x1) / 2;
  const cz = (t.z0 + t.z1) / 2;
  return { id: S2_IDS[0], sets: [{ id: 'south', chunks: kept }], cut: [t.x0, t.z0, S2_WEST_EDGE, t.z1], ground: { y: R.y }, origin: { x: cx, z: cz } };
}

/** (The same list each time: the network made of it is kept by it.) */
const streetsMade = new WeakMap<Chunk[], Chunk[]>();
function streetsOf(sets: Chunk[]): Chunk[] {
  const made = streetsMade.get(sets) ?? sets.map((c) => ({ ...c, ways: c.ways.filter((w) => !w.cls.startsWith('motorway') && !w.tags.bridge) }));
  streetsMade.set(sets, made);
  return made;
}

/** The walkways and lanes of the strip west of S1 (district 1 only): the same ways and the same cut as `roadsOf`. */
export function lifeOf(sets: Chunk[]): LifePaths {
  const t = tileOf(0);
  const kept = streetsOf(sets);
  const paths = pathsOf({ sets: [{ id: 'south', chunks: kept }], cut: [t.x0, t.z0, S2_WEST_EDGE, t.z1], ground: { y: R.y } });
  return paths;
}

function* buildTownSquare(b: DistrictBuilder, index: number, data: S2Data, road: Lanes): Generator<string, void, void> {
  const t = tileOf(index);
  const w = t.x1 - t.x0;
  const d = t.z1 - t.z0;
  const cx = (t.x0 + t.x1) / 2;
  const cz = (t.z0 + t.z1) / 2;
  b.zone('Town Square', -w / 2, w / 2, -d / 2, d / 2);
  const west = index === 0; // the strip west of S1's edge belongs to the first district

  // the unmapped ground of the site is paved, not desert (the 2018 and 2025 aerials: every gap between the mapped car parks and buildings is lot, lane or plaza): a weathered-concrete grey floor
  // under the whole site east of S1's edge, no picture (S2-D3; the grain is the shader's; mapped asphalt, lawns and pavement are drawn above it). It lies over S1's sand, so it is a little
  // higher and pushed back less, like the paving of the Strip's blocks: at one height the two showed through each other in stripes, over the whole site
  const gx0 = west ? S2_WEST_EDGE : t.x0;
  const gx1 = Math.min(t.x1, BOULEVARD_X);
  const gd = Math.min(t.z1, BELTWAY_Z) - t.z0;
  b.floor((gx0 + gx1) / 2 - cx, (gd - d) / 2, gx1 - gx0, gd, addGroundDetail(b.res.material(new THREE.MeshStandardMaterial({ color: 0x77746f, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET - 1, polygonOffsetUnits: GROUND_FLOOR_UNITS - 5 })), { kind: 'asphalt', wear: 0.6 }), -0.035);

  let onRoad: ((x: number, z: number) => boolean) | undefined;
  let onWest: LifeWays = { walkways: [] };
  if (west) {
    // plain colour desert under the strip (a flat colour costs no picture and matches S1's mean; the grain is the shader's)
    const fx = (t.x0 + S2_WEST_EDGE) / 2 - cx;
    const fw = S2_WEST_EDGE - t.x0;
    b.floor(fx, 0, fw, d, addGroundDetail(b.res.material(new THREE.MeshStandardMaterial({ color: 0xb09e7c, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_UNITS })), { kind: 'dirt' }), -0.04);
    yield 'ground';
    yield* road.ready(t.x0, S2_WEST_EDGE, t.z0, t.z1); // (the roads round it first, an area a step, as in s1Boulevard.district.ts)

    const generated = yield* districtSteps(planOf(data.roads));
    yield 'road plan';
    // no lamp post or signal mast standing in a driving lane, or on the pavement
    const paved = pavedNear(generated.parts);
    const stands = (x: number, z: number): boolean => !road.blocks(x + cx, z + cz, 0) && !paved(x, z, 0.3);
    const moved = pairPosts(movePosts(generated, { x: cx, z: cz }, stands, roadGrid(generated, (m) => m === 'median' || m === 'sidewalk')));
    const roads = moved.entities.reduce((d2, e) => {
      const at = e.at as [number, number, number] | undefined;
      if (!at || e.kind !== 'signal' || !(road.blocks(at[0], at[2], 0) || paved(at[0] - cx, at[2] - cz, 0.3))) return d2;
      return withoutPolesIn(d2, { x0: at[0] - cx - 0.05, x1: at[0] - cx + 0.05, z0: at[2] - cz - 0.05, z1: at[2] - cz + 0.05 }, { x: cx, z: cz });
    }, moved);
    yield 'roads';
    const kit = createRoadKit(b.res, (m) => b.nightGlow(m, 0, GROUND_NIGHT));
    // the crossings the map marks with their stop lines, and the side roads' mouths the walkers cross where it marks none (as in s1Boulevard.district.ts)
    const life = lifeOf(data.roads);
    yield 'paths';
    const cut: [number, number, number, number] = [t.x0, t.z0, S2_WEST_EDGE, t.z1];
    const near = streetsOf(data.roads);
    const marked = junctionPaint(generated, near, cut, cx, cz);
    const stripes = [...marked, ...crosswalks(generated, life.walkways, life.lanes, cx, cz, marked)];
    yield 'crossings';
    const drawn = yield* openJunctions(roads, streetLines([{ id: 'south', chunks: near }], [cut[0] - 26, cut[1] - 26, cut[2] + 26, cut[3] + 26]), stripes, cx, cz);
    const paint = new Merger();
    paintStripes(b, paint, stripes, cx, cz);
    for (const m of paint.flush(b)) {
      m.castShadow = false;
      m.userData.road = true;
      adopt(b, [m]);
    }
    for (const m of roadMeshes(drawn, kit, b.res)) {
      m.userData.road = true; // laneOpenings.ts leaves the road itself alone
      b.add(m);
    }
    yield 'meshes';
    const furn = createFurniture(roads, b.res);
    for (const m of furn.meshes) {
      m.userData.road = true;
      b.add(m);
    }
    for (const m of furn.glowing) b.nightGlow(m, 0.1, 3);
    for (const [lx, ly, lz] of furn.lamps) b.light(0xffd9a8, 7, 26, lx, ly, lz, 0);
    plantLightPools(b, furn.pools, { radius: 13, glow: 0.6, lift: 0.22 });
    b.every((_dt, tt) => furn.update(tt));
    yield 'furniture';
    const placed = new Set(roads.parts.map((p) => p.id));
    b.raised.push(generated.raised);
    for (const c of roads.colliders) {
      if (c.shape !== 'box' || !c.box || !placed.has(c.part)) continue;
      const [x, y, z, bw, bh, bd] = c.box;
      b.collider(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y, y + bh, bh > 1.5);
    }
    onRoad = onRoadSurface(roads);
    yield 'colliders';
    // people on its sidewalks (world/districtLife.ts), cars in its lanes (world/realTraffic.ts)
    const traffic = yield* trafficSteps({ id: b.def.id, lanes: [...life.lanes, ...life.gaps], ...laneMap(data.roads, life), box: [t.x0, t.z0, S2_WEST_EDGE, t.z1] });
    yield 'life';
    const over = crossingWalks(generated, near, cut, cx, cz, (x, z) => R.y(x, z) + CURB_H);
    const past = yield* steerSteps([...life.walkways, ...over], standingIn(...cut), life.lanes);
    const painted = stripes.filter((s) => !s.len).map((s) => ({ x: s.x + cx, z: s.z + cz, w: s.w }));
    onWest = { walkways: offLanes(past, life.lanes, painted), traffic };
  }

  // the wall signs of the named places, all in one picture (s2Signs.ts); a sign belongs to the district its centre is in
  const flatAreas = data.areas.flatMap((c) => c.areas);
  const shopStreets = streetWays(data.roads, FRONT_STREETS).map((w) => w.pts);
  const allSigns = placeSigns(flatAreas, PLACES, shopStreets);
  yield 'named signs';
  const homeOf = (s: { x: number; home?: number }): number => s.home ?? s.x;
  const here = allSigns.filter((s) => homeOf(s) >= t.x0 && homeOf(s) < t.x1);
  // the entrance monuments' lettering joins the district's one sign picture (s2Monument.ts)
  const monuments = monumentsOf(flatAreas).filter((m) => m.wallX >= t.x0 && m.wallX < t.x1);
  // a fascia sign for every shop of the map (s2TenantSigns.ts), clear of the named places' and the monuments' signs
  const shopSigns = placeTenants(flatAreas, TENANTS, [...allSigns, ...monuments.flatMap(monumentSigns)], shopStreets).filter((s) => homeOf(s) >= t.x0 && homeOf(s) < t.x1);
  yield 'shop signs';
  const streets = frontStreets(data.roads, { x: cx, z: cz });
  // the stores open: a door in every front, the tenant's own where one has its sign over it (s2Stores.ts)
  const homes = storeDoors([...here.filter((s) => !s.door).map((s) => ({ ...placeSort(s.id), sign: s })), ...shopSigns.map((s) => ({ ...tenantSort(s.id), sign: s }))], { x: cx, z: cz });
  const front = frontageOf(t, { x: cx, z: cz }, data.areas, [], [], onRoad, townSquareStyle(streets, homes.doors));
  yield 'fronts';
  addPavement(front.parts, data.roads, t, { x: cx, z: cz }, buildingRings(data.areas));
  yield 'frontage';
  const kitMats = createFrontageMaterials(b.res);
  // the shop glass of the arcades: slate by day, a warm glow by night (calmer than the lit canopy ceilings the kit's own glowing material is made for)
  const shopGlass = b.res.material(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.35, metalness: 0.2 }));
  b.nightGlow(shopGlass, 0, 0.55);
  // the shops behind the arches: one picture for all of them, bright enough by day to look into and lit up at night
  const sheet = b.res.canvas(SHEET.w * SHEET_SCALE, SHEET.h * SHEET_SCALE);
  const pen = sheet.getContext('2d') as CanvasRenderingContext2D;
  pen.scale(SHEET_SCALE, SHEET_SCALE);
  paintShops(pen);
  yield 'shop picture';
  const shops = b.res.texture(new THREE.CanvasTexture(sheet));
  shops.colorSpace = THREE.SRGBColorSpace;
  shops.anisotropy = 8;
  const shopFront = b.res.material(new THREE.MeshStandardMaterial({ map: shops, emissive: 0xffffff, emissiveMap: shops, emissiveIntensity: 0.12, roughness: 0.25, metalness: 0.1 }));
  b.nightGlow(shopFront, 0.12, 0.5);
  const mats = { glowing: kitMats.glowing, lamps: kitMats.lamps, forKey: (key: string) => (key === 'shopglass' ? shopGlass : key === 'shopfront' ? shopFront : kitMats.forKey(key)) };
  yield* paintLawns();
  for (const m of frontageMeshes(front.parts, mats, b.res)) {
    b.add(m);
    yield 'frontage mesh';
  }
  for (const m of mats.glowing) b.nightGlow(m, 0, m.map ? 1.15 : UNDERSIDE_GLOW);
  for (const m of mats.lamps) b.nightGlow(m, 0, GROUND_NIGHT);
  yield 'frontage meshes';
  for (const c of front.colliders) b.collider(c.box[0], c.box[1], c.box[2], c.box[3], c.from ?? 0, c.top, true);
  yield 'frontage colliders';

  plantSigns(b, [...here, ...monuments.flatMap(monumentSigns), ...shopSigns], { x: cx, z: cz });
  const inRow = homes.stores();
  // a sign on a plain wall: a pair of glass doors of its own under it
  const own = homes.homeless().map((r) => ({ ...r.sign, door: { x: r.sign.x - r.sign.nx * 0.12, z: r.sign.z - r.sign.nz * 0.12, w: 3, h: 2.9, color: 0x2e3a44, canopy: true, sill: 0 }, who: r }));
  plantEntrances(b, [...here, ...own], { x: cx, z: cz });
  const entrances = [...here.filter((q) => q.door).map((q) => ({ ...q, who: placeSort(q.id) })), ...own];
  for (const s of [...inRow, ...entrances.map((q) => ({ name: q.who.name, sort: q.who.sort, x: q.door!.x, z: q.door!.z, nx: q.nx, nz: q.nz }))]) {
    const sells = mallStore(s.sort, s.name);
    if (sells) b.shopSpots.push({ ...sells, position: new THREE.Vector3(s.x + s.nx * 1.3, 0, s.z + s.nz * 1.3), radius: 2.4, label: s.name });
  }
  plantAmc(b, here.find((s) => s.id === 'amc'), { x: cx, z: cz });
  yield 'signs';

  // OpenStreetMap has no tree nodes in Town Square: palms and shade trees along the shopping streets by rule (s2Frontage.ts), and the iron lanterns
  const trees = streetTrees(t, { x: cx, z: cz }, data.areas, data.roads, signFronts(allSigns));
  yield 'street trees placed';
  yield* plantStreetTrees(b, [...trees, ...monumentPalms(monuments, { x: cx, z: cz })].filter((p) => !road.blocks(p.x + cx, p.z + cz) && !road.paved(p.x + cx, p.z + cz, 0.75)));
  yield 'trees';
  // a post that would stand on the asphalt goes to the nearest sidewalk instead (left out, whole streets had none and were black at night)
  const offRoad = (x: number, z: number, r: number): boolean => !road.blocks(x + cx, z + cz, r) && !road.paved(x + cx, z + cz, r);
  const lanterns = lanternsOf(t, { x: cx, z: cz }, data.areas, data.roads).flatMap((p) => {
    const spot = nearestSpot(p.x, p.z, (x, z) => offRoad(x, z, 0.45));
    return spot ? [{ ...p, x: spot[0], z: spot[1] }] : [];
  });
  yield 'lanterns placed';
  yield* plantLanterns(b, lanterns);
  yield 'lanterns built';
  // and what they light: the globe hangs 1.4 m out over the kerb
  plantLightPools(b, lanterns.map((l) => [l.x + Math.cos(l.yaw) * 1.2, 0, l.z + Math.sin(l.yaw) * 1.2] as const), { radius: 9.5, glow: 0.34, lift: 0.17, color: 0xffd9a8, stops: [[0, 255], [0.25, 190], [0.6, 80], [1, 0]] });
  // festoon lighting: a string of bulbs, and a bell lamp on every second one, between the posts that face each other across a street
  plantStrings(b, stringSpans(lanterns));
  yield 'lanterns';
  // benches with a trash can each, and terracotta planters, by rule along the shopping streets (s2Frontage.ts `furnitureOf`)
  const all = furnitureOf(t, { x: cx, z: cz }, data.areas, data.roads, trees, lanterns, signFronts(allSigns));
  yield 'street furniture placed';
  const benches = all.benches.filter((p) => offRoad(p.x, p.z, 0.95));
  // (a bin goes with its bench: alone at a corner it stands in the road)
  const pieces = { benches, bins: all.bins.filter((p) => offRoad(p.x, p.z, 0.4) && benches.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2)), planters: all.planters.filter((p) => offRoad(p.x, p.z, 0.6)) };
  plantFurniture(b, pieces);
  // two benches in five have somebody on them
  sitters(b, (s) => s.kind === 'bench', (i) => i % 5 === 1 || i % 5 === 3);
  yield 'street furniture';
  // the shoppers: along the brick past the shops, round whatever stands on it
  const solid = (r: number) => (p: { x: number; z: number }) => ({ x: p.x + cx, z: p.z + cz, r });
  const inTheWay = [...trees.map(solid(0.3)), ...lanterns.map(solid(0.4)), ...pieces.benches.map(solid(0.9)), ...pieces.bins.map(solid(0.35)), ...pieces.planters.map(solid(0.5))];
  const walks = shopperWalks(t, data.areas, data.roads, (x, z) => road.blocks(x, z, 0.3) || road.paved(x, z, 0.5));
  yield 'shopper walks';
  const shoppers = yield* steerSteps(walks, [...inTheWay, ...standingIn(t.x0, t.z0, t.x1, t.z1)]);
  yield 'shoppers steered';
  if (shoppers.length || onWest.walkways.length) plantLife(b, { ...onWest, walkways: [...onWest.walkways, ...shoppers] });
  yield 'shoppers';
  plantMonuments(b, monuments, { x: cx, z: cz });
  yield 'monuments';

  // every lot of 600 m2 or more is lit by a grid of tall poles (s1LotSelect.ts): here the lots S1 leaves out
  const lotLamps = lotLampsIn(t, { x: cx, z: cz }, data.areas, isTownSquare).flatMap((p) => {
    const spot = nearestSpot(p.x, p.z, (x, z) => !road.blocks(x + cx, z + cz) && !road.paved(x + cx, z + cz, 0.35));
    return spot ? [{ ...p, x: spot[0], z: spot[1] }] : [];
  });
  plantLotLamps(b, lotLamps);
  yield 'lot lamps';

  // the car parks' landscape islands with a shade tree, on the painted double-row lines (s2LotTreeSelect.ts), clear of the lamps, buildings and roads
  const lotTrees = lotTreesIn(t, { x: cx, z: cz }, data.areas, data.roads, lotLamps, isTownSquare).filter((p) => !road.blocks(p.x + cx, p.z + cz));
  plantLotTrees(b, lotTrees);
  yield 'lot trees';
  // and the stalls painted in them are not empty: cars by rule in the real mix of bodies and colours, thickest by the shops (s2LotCarSelect.ts)
  const lotCars = lotCarsIn(t, { x: cx, z: cz }, data.areas, data.roads, lotLamps, islandKeepouts(lotTrees), isTownSquare);
  yield 'lot cars placed';
  plantLotCars(b, lotCars);
  yield 'lot cars';
}

/** The hero loader's entry (src/streaming/heroLoader.ts: `?district=s2` finds this file by its name prefix): registers the two Town Square districts. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  await ensureTerrain({ minX: tileOf(0).x0, minZ: S2_Z[0], maxX: tileOf(S2_IDS.length - 1).x1, maxZ: S2_Z[1] }); // `?terrain=` only: the ground under the two districts, before they exist
  const data = await chunks();
  const road = await lanes();
  // S2 needs S1 for the streets east of x -460 (Town Square's own streets and the Boulevard): register it too, once
  const ids: string[] = registry.has('s1-boulevard-1') ? [] : await registerS1(registry);
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    registry.add({
      id: S2_IDS[i],
      bounds: { minX: t.x0, maxX: t.x1, minZ: S2_Z[0], maxZ: S2_Z[1] },
      origin: { x: (t.x0 + t.x1) / 2, z: (S2_Z[0] + S2_Z[1]) / 2 },
      version: 1,
      // measured 12-09 (loader.resident() after each district loads, canvases counted as they are made): district 1 = 262,000 vertices, 9.6 MB of geometry, 8 canvases / 0.46 MB (six road strips and two lamp-pool discs); district 2 = 80,000, 3.1 MB, 1 canvas / 0.06 MB
      estimate: i === 0 ? { vertices: 330000, geometryMB: 12.5, canvasMB: 19 } : { vertices: 120000, geometryMB: 4.8, canvasMB: 19 },
      build: function* (b) {
        yield* buildTownSquare(b, i, data, road);
        yield* road.keepClear(b);
      },
    });
    ids.push(S2_IDS[i]);
  }
  return ids;
}

