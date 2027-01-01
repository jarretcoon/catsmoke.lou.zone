// Downtown Las Vegas at true position and size, from OpenStreetMap (slice 1: the ground and the skyline). The same builder as the Strip's blocks
// (strip.district.ts): paving, lots, pools and grass, every mapped building from its outline, trees and lot lamps. What goes where: downtownPlan.ts.
// Its roads are downtownRoads.district.ts.
//
// Two kinds of district:
//   downtown-skyline  everything 30 m or taller, drawn once and visible from miles away
//   downtown-*        half-mile tiles, built only when somebody is near: nothing of them is built at the south Strip
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { addBuilding, addGround, centroid, elongation, footprintBoxes, groundLook, hangs, hash32, lin, lookOf, polyArea, rng, ringsAt } from '../world/buildingGen.ts';
import type { Area, AreaPoly, Parts } from '../world/buildingGen.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS, UNDERSIDE_GLOW, createFrontageMaterials, frontageMeshes } from '../world/buildingKit.ts';
import { TALL_M, build, heightOf, minHeightOf, plan } from '../world/realBuildings.ts';
import { addPlant } from '../world/roofPlant.ts';
import type { Built, Plan } from '../world/realBuildings.ts';
import { realMeshes, realSigns } from '../world/realBuildingsPaint.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { YARD_TILE_M, deckColor, deckTexture, laidWithPicture, layDeck, paintGroundPictures, rooftopPlant, stripGroundSteps, yardTexture } from '../world/stripGround.ts';
import { desertLeaves } from './desertLeaves.ts';
import { NORTH_DATA_Z } from './handGround.ts';
import FORECOURTS from '../../data/street/forecourts-downtown.json';
import { DOWNTOWN_DIRT } from './downtownDirt.ts';
import { IDS as EVENTS_CENTER } from './eventsCenterPlan.ts';
import { BUILDING_TILES, BY_HAND_LATER, DOWNTOWN_BOX, HAND_PARTS, HEIGHTS, LOOKS, STRIP_EDGE_X, STRIP_EDGE_Z, STRIP_PAVED, downtownOwns } from './downtownPlan.ts';
import { forecourtArea } from './forecourts.ts';
import { verges } from './verges.ts';
import { LOST_GROUND, lostDowntown } from './lostGround.ts';
import type { Forecourt } from './forecourts.ts';
import { BARE_GROUND } from './bareGround.ts';
import { plantedChunk } from './planted.ts';
import { garageFronts } from './garageFronts.ts';
import { garageTops } from './garageTops.ts';
import { layCourts } from './courts.ts';
import { atHandHome, isHandHome } from './handHomes.ts';
import { HERO_IDS } from './heroIds.ts';
import { lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { lotLampsIn } from './s1LotSelect.ts';
import { plantTrees } from './s1Trees.ts';
import type { Tree } from './s1TreeSelect.ts';
import { nameSignMesh } from '../world/nameSignsPaint.ts';
import { NAMES_GLOW, hangNames, surroundings } from './streetNames.ts';
import type { Named } from './streetNames.ts';
import { plantLotCars } from './s2LotCars.ts';
import { parkLotCars, standsNear } from './stripLotCars.ts';
import type { StripTile } from './stripTiles.ts';
import { nearestSpot } from './verge.ts';

type Files = Record<string, () => Promise<AreaChunk>>;
const AREAS = import.meta.glob('../../data/osm/areas/downtown/e*.json', { import: 'default' }) as Files;
/** The Strat's data reaches up into downtown's: what the strip's districts build from it is theirs. */
const STRAT = import.meta.glob('../../data/osm/areas/strat/e*.json', { import: 'default' }) as Files;

/** A tile is built this near: past it a low building is a few pixels, and the towers are the skyline's. */
const TILE_NEAR = { loadM: 1400, keepM: 1700 } as const;
const GROUND_Y = -0.02;
const SOLID_KINDS = new Set(['parking', 'water', 'golf', 'pitch']);

interface Data {
  areas: AreaChunk[];
  /** Everything the data holds, for what stands in the way; `mine` is what downtown builds (downtownPlan.ts). */
  all: Area[];
  mine: Area[];
  ids: ReadonlySet<string>;
  plan: Plan;
}

const read = (files: Files): Promise<AreaChunk[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));

let loaded: Promise<Data> | null = null;
function data(): Promise<Data> {
  loaded ??= Promise.all([read(AREAS), read(STRAT)]).then(([chunks, strat]) => {
    const theirs = new Set(strat.flatMap((c) => c.areas.map((a) => a.id)));
    const theirTrees = new Set(strat.flatMap((c) => (c.trees ?? []).map(([x, z]) => `${x},${z}`)));
    const byId = new Map<string, Area>();
    const planted = new Set<string>();
    // (with the car parks the map leaves blank: scripts/forecourts.mjs)
    const areas = [...chunks, { areas: [...(FORECOURTS as unknown as Forecourt[]).map(forecourtArea), ...LOST_GROUND.filter(lostDowntown), ...verges(), ...BARE_GROUND], trees: [] }, plantedChunk()].map((c) => ({
      ...c,
      areas: c.areas.filter((a) => (byId.has(a.id) ? false : (byId.set(a.id, a), true))),
      trees: c.trees?.filter(([x, z]) => {
        const at = `${x},${z}`;
        if (planted.has(at) || (theirTrees.has(at) && x < STRIP_EDGE_X && z >= STRIP_EDGE_Z)) return false;
        planted.add(at);
        return true;
      }),
    }));
    const all = [...byId.values(), ...HAND_PARTS, ...DOWNTOWN_DIRT]
      .map((a) => (HEIGHTS[a.id] ? { ...a, tags: { ...a.tags, height: String(HEIGHTS[a.id]) } } : a))
      .sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
    // a part goes with whichever outline holds it, so all of them are kept
    const mine = all.filter((a) => a.k === 'part' || downtownOwns(...centroid(a.polys[0].o), theirs.has(a.id)) && !BY_HAND_LATER.has(a.id));
    const made = plan(mine, () => true, HERO_IDS);
    for (const g of made.groups) g.resort = LOOKS[g.area.id] ?? g.resort;
    return { areas, all, mine, ids: new Set(mine.map((a) => a.id)), plan: made };
  });
  return loaded;
}

/** Solid boxes for footprints; `b.collider` takes district-local numbers. */
function solid(b: DistrictBuilder, polys: readonly { poly: AreaPoly; top: number; from?: number }[]): void {
  for (const { poly, top, from } of polys) for (const [x0, x1, z0, z1] of footprintBoxes(poly)) b.collider(x0, x1, z0, z1, from ?? 0, top, true);
}

function place(b: DistrictBuilder, built: Built, sky: boolean): void {
  for (const m of [realMeshes(built.parts, b.res, sky), realSigns(built.signs, b.res, sky)]) {
    for (const mesh of m.meshes) b.add(mesh);
    for (const g of m.glowing) b.nightGlow(g.material, 0, g.glow);
  }
}

const shift = (poly: AreaPoly, o: [number, number]): AreaPoly => ({
  o: poly.o.map((p): [number, number] => [p[0] - o[0], p[1] - o[1]]),
  h: poly.h.map((r) => r.map((p): [number, number] => [p[0] - o[0], p[1] - o[1]])),
});

function* buildSkyline(b: DistrictBuilder, d: Data, origin: [number, number]): Generator<string, void, void> {
  const built = build(d.plan.groups.filter((g) => g.top >= TALL_M), origin);
  yield 'towers';
  place(b, built, true);
  yield 'tower meshes';
  solid(b, built.footprints);
  yield 'tower colliders';
}

function* buildTile(b: DistrictBuilder, box: StripTile, d: Data, origin: [number, number], road: Lanes): Generator<string, void, void> {
  const [ox, oz] = origin;
  const inLane = (x: number, z: number): boolean => road.blocks(x + ox, z + oz, 0.3) || road.paved(x + ox, z + oz, 0.4);
  const inBox = (x: number, z: number): boolean => x >= box.x0 && x < box.x1 && z >= box.z0 && z < box.z1;
  yield* paintGroundPictures();
  const paving = yardTexture(b.res);
  // (beside the Strat the Strip's own tile paves as far north as its data goes: handGround.ts)
  const floor = box.id === STRIP_PAVED ? { ...box, z1: NORTH_DATA_Z } : box;
  const w = floor.x1 - floor.x0;
  const dz = floor.z1 - floor.z0;
  paving.repeat.set(w / YARD_TILE_M, dz / YARD_TILE_M);
  paving.offset.set(floor.x0 / YARD_TILE_M, -floor.z1 / YARD_TILE_M);
  b.floor((floor.x0 + floor.x1) / 2 - ox, (floor.z0 + floor.z1) / 2 - oz, w, dz, b.nightGlow(b.res.material(lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: paving, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET - 1, polygonOffsetUnits: GROUND_FLOOR_UNITS - 5 }), { kind: 'asphalt', wear: 0.45 }))), 0, GROUND_NIGHT), -0.035);
  b.zone('Downtown Las Vegas', box.x0 - ox, box.x1 - ox, box.z0 - oz, box.z1 - oz);
  yield 'ground';

  // lots with stalls, grass, pools and bare ground, in painter's order: layer, then biggest first
  const parts: Parts = new Map();
  const cover: { a: Area; size: number }[] = [];
  for (const a of d.mine) {
    if (a.k === 'building' || a.k === 'part' || !groundLook(a)) continue;
    if (inBox(...centroid(a.polys[0].o))) cover.push({ a, size: a.polys.reduce((s, p) => s + polyArea(p), 0) });
  }
  cover.sort((p, q) => groundLook(p.a)!.layer - groundLook(q.a)!.layer || q.size - p.size || (p.a.id < q.a.id ? -1 : 1));
  for (const { a } of cover) if (!laidWithPicture(a)) addGround(parts, a, origin, groundLook(a)!, GROUND_Y);
  const open = (x: number, z: number, r: number): boolean => !road.blocks(x, z, r) && !road.paved(x, z, r + 0.15) && !atHandHome(x, z, r);
  // (the events center lays its own ground: no apron and no yard of stones round what the map has standing on its field)
  const laid = yield* stripGroundSteps(parts, b.res, d.mine.filter((a) => !EVENTS_CENTER.includes(a.id)), inBox, origin, GROUND_Y, open);
  for (const m of laid.meshes) b.add(m);
  for (const m of laid.lit) b.nightGlow(m, 0, GROUND_NIGHT);
  layCourts(b, cover.map((c) => c.a), origin, GROUND_Y);
  desertLeaves(b, laid.plants);
  yield 'ground cover';

  const boxes: { poly: AreaPoly; top: number; from?: number }[] = [];
  const posts: [number, number][] = [];
  const named: Named[] = [];
  let raised = 0;
  for (const a of d.plan.generic) {
    if (isHandHome(a.id)) continue;
    const [cx, cz] = centroid(a.polys[0].o);
    if (!inBox(cx, cz)) continue; // plan() holds only what downtown owns
    if (++raised % 12 === 0) yield 'buildings';
    const rnd = rng(hash32(a.id));
    const size = a.polys.reduce((s, p) => s + polyArea(p), 0);
    const base = lookOf(a, size, elongation(a.polys[0].o), rnd);
    const look = { ...base, height: heightOf(a.tags) ?? base.height, base: minHeightOf(a.tags), roof: base.name === 'house' ? base.roof : deckColor(undefined, a.id), gear: 0 };
    posts.push(...addBuilding(parts, a, origin, look, rnd, inLane));
    if (!look.canopy && !look.gable) for (const p of a.polys) {
      const local = shift(p, origin);
      for (const q of rooftopPlant(local.o, local.h, a.id)) addPlant(parts, q, look.height, lin(q.color));
    }
    if (!look.canopy) for (const p of a.polys) boxes.push({ poly: shift(p, origin), top: look.height, from: hangs(look) });
    if (a.tags.name) named.push({ a, look });
  }
  yield 'buildings';
  const street = surroundings(d.all, box, origin, road, () => false);
  const signs = yield* hangNames(b, parts, named, origin, street);
  yield 'names';

  const groups = d.plan.groups.filter((g) => {
    const [cx, cz] = centroid(g.area.polys[0].o);
    return g.top < TALL_M && inBox(cx, cz);
  });
  const upstairs = garageTops(parts, groups, origin);
  signs.push(...garageFronts(parts, groups, origin, street));
  yield 'garage decks';

  layDeck(parts, 'roof', origin);
  const mats = createFrontageMaterials(b.res);
  const deck = b.res.material(new THREE.MeshStandardMaterial({ map: deckTexture(b.res), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  for (const m of frontageMeshes(parts, mats, b.res)) {
    if (m.name === 'roof') m.material = deck;
    b.add(m);
  }
  for (const m of mats.glowing) b.nightGlow(m, 0, m.map ? 1.15 : UNDERSIDE_GLOW);
  for (const m of mats.lamps) b.nightGlow(m, 0, GROUND_NIGHT);
  yield 'building meshes';
  const names = nameSignMesh(signs, b.res);
  if (names) {
    b.add(names.mesh);
    b.nightGlow(names.material, 0, NAMES_GLOW);
  }
  yield 'names';
  solid(b, boxes);
  for (const [x, z] of posts) b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 3, true);
  yield 'building colliders';

  const low = build(groups, origin);
  place(b, low, false);
  solid(b, low.footprints);
  plantLotCars(b, upstairs);
  yield 'hotels and garages';

  const walls: AreaPoly['o'][] = [];
  const wet: AreaPoly['o'][] = [];
  for (const a of d.all) {
    if (BY_HAND_LATER.has(a.id)) continue;
    if (a.k === 'building' || a.k === 'part') for (const p of a.polys) walls.push(p.o);
    else if (a.k === 'water') for (const p of a.polys) wet.push(p.o);
  }
  const [inWall, inWater] = [ringsAt(walls), ringsAt(wet)];
  yield 'planting';
  const clear = (x: number, z: number): boolean => !inWall(x, z) && !inWater(x, z);
  const trees: Tree[] = [];
  for (const c of d.areas) {
    for (const [wx, wz, kind, height] of c.trees ?? []) {
      if (!inBox(wx, wz) || !clear(wx, wz) || road.blocks(wx, wz, 0.3) || road.paved(wx, wz, 0.75)) continue;
      const seed = hash32(`tree@${wx},${wz}`);
      const u = ((seed >>> 8) % 1000) / 1000;
      const h = height > 0 ? height : kind === 1 ? 7.5 + u * 5 : 4.5 + u * 3;
      if (!road.underDeck(wx, wz, h)) trees.push({ x: wx - ox, z: wz - oz, palm: kind === 1, h, seed: seed % 1000 });
    }
    yield 'planting';
  }
  yield* plantTrees(b, trees);
  yield 'planting';

  const lamps = lotLampsIn(box, { x: ox, z: oz }, d.areas, (a) => d.ids.has(a.id)).flatMap((l) => {
    const spot = nearestSpot(l.x, l.z, (x, z) => !inLane(x, z) && clear(x + ox, z + oz));
    return spot ? [{ ...l, x: spot[0], z: spot[1] }] : [];
  });
  plantLotLamps(b, lamps);
  yield 'lot lamps';

  // and cars in the lots, clear of what stands in them and of the streets
  const standing = [...trees.map((q) => ({ x: q.x, z: q.z, radius: 0.8 })), ...posts.map(([x, z]) => ({ x, z, radius: 0.5 })), ...standsNear(box, { x: ox, z: oz })];
  yield* parkLotCars(b, box, { x: ox, z: oz }, d.areas, lamps, standing, (a) => d.ids.has(a.id), (x, z) => open(x + ox, z + oz, 0.3) && clear(x + ox, z + oz));
}

/** The hero loader's entry (`?district=downtown`). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const SKYLINE_ID = 'downtown-skyline';
  const ids = [SKYLINE_ID, ...BUILDING_TILES.map((t) => t.id)];
  if (registry.has(SKYLINE_ID)) return ids;
  const d = await data();
  const road = await lanes();
  const add = (box: { x0: number; x1: number; z0: number; z1: number }, def: { id: string; near?: typeof TILE_NEAR; estimate: { vertices: number; geometryMB: number; canvasMB: number } }, fn: (b: DistrictBuilder, origin: [number, number]) => Generator<string, void, void>): void => {
    const origin: [number, number] = [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2];
    const build = function* (b: DistrictBuilder): Generator<string, void, void> {
      yield* fn(b, origin);
      yield* road.keepClear(b);
    };
    registry.add({ ...def, bounds: { minX: box.x0, maxX: box.x1, minZ: box.z0, maxZ: box.z1 }, origin: { x: origin[0], z: origin[1] }, version: 1, build });
  };
  add(DOWNTOWN_BOX, { id: SKYLINE_ID, estimate: { vertices: 60000, geometryMB: 3, canvasMB: 12 } }, (b, origin) => buildSkyline(b, d, origin));
  for (const t of BUILDING_TILES) add(t, { id: t.id, near: TILE_NEAR, estimate: { vertices: 80000, geometryMB: 4, canvasMB: 2 } }, (b, origin) => buildTile(b, t, d, origin, road));
  return ids;
}
