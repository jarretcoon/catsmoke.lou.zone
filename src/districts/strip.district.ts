// The real Strip's buildings and ground at true position and size, from OpenStreetMap (map-first pass 1). First slice: Mandalay Bay Rd to
// Tropicana Avenue, with the resorts S1 leaves out south of Mandalay Bay Rd; second slice: on north to z 1,000 (New York-New York, MGM Grand,
// Park MGM, T-Mobile Arena). World frame: FRAMES.md (x = -8 + E mi, z = 3,644 - N mi).
//
// Two kinds of district:
//   strip-skyline  everything 100 ft (30 m) or taller, drawn once and visible from miles away (realBuildingsPaint.ts, the skyline rule). Its bounds
//                  reach down to S1's end, so it is there whenever the player is near the south Strip.
//   strip-*        half-mile tiles: the lower buildings, the ground, palms, trees and lot lamps.
// Roads are the cars lane's, so there are none here. A landmark listed in heroIds.ts is left out.
//
// `?district=strip` also registers S1, so the Boulevard and the Welcome sign are there to look from.
import * as THREE from 'three';
import { isRealMap } from '../realMap/places.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { addBuilding, addGround, centroid, elongation, footprintBoxes, groundLook, hangs, hash32, lin, lookOf, polyArea, rng, ringsAt } from '../world/buildingGen.ts';
import type { Area, AreaPoly, Parts } from '../world/buildingGen.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS, UNDERSIDE_GLOW, createFrontageMaterials, frontageMeshes } from '../world/buildingKit.ts';
import { TALL_M, build, heightOf, minHeightOf, plan } from '../world/realBuildings.ts';
import { addPlant } from '../world/roofPlant.ts';
import type { Built, Plan } from '../world/realBuildings.ts';
import { realMeshes, realSigns } from '../world/realBuildingsPaint.ts';
import { BY_HAND, doorSpot, FRONT_REACH_M, frontMesh, frontPart, nearestBoulevard, placeShops, streetWalls } from '../world/streetFront.ts';
import type { Fronted } from '../world/streetFront.ts';
import '../world/realShopCatalogs';
import { STREET_SHOPS } from '../world/realShops.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { YARD_TILE_M, apronTexture, deckColor, deckTexture, laidWithPicture, layDeck, rooftopPlant, stripGroundSteps, yardTexture, paintGroundPictures } from '../world/stripGround.ts';
import { paveStrip, reachesStrip } from './stripPaving.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { desertLeaves } from './desertLeaves.ts';
import { garageFronts } from './garageFronts.ts';
import { garageTops } from './garageTops.ts';
import { plantLotCars } from './s2LotCars.ts';
import { layCourts } from './courts.ts';
import { atHandHome, isHandHome } from './handHomes.ts';
import { HERO_IDS } from './heroIds.ts';
import { register as registerBoulevard } from './s1Boulevard.district.ts';
import { register as registerCityCenter } from './heroCityCenter.district.ts';
import { register as registerFlamingo } from './heroFlamingo.district.ts';
import { register as registerGuitar } from './heroGuitar.district.ts';
import { register as registerLinq } from './heroLinq.district.ts';
import { register as registerShow } from './heroFashionShow.district.ts';
import { register as registerStrat } from './heroStrat.district.ts';
import { register as registerIsland } from './heroTreasureIsland.district.ts';
import { MANDALAY_SIGN, mandalaySign } from './heroMandalaySign.ts';
import { lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { lotLampsIn } from './s1LotSelect.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { nameSignMesh } from '../world/nameSignsPaint.ts';
import { NAMES_GLOW, hangNames, surroundings } from './streetNames.ts';
import { EAST_BLOCKS, inEastBlocks } from './airportPlan.ts';
import { NORTH_DATA_Z, PARADISE_DATA_X, WEST_DATA_X } from './handGround.ts';
import type { Named } from './streetNames.ts';
import { nearestSpot } from './verge.ts';
import { withAddedLots } from './addedLots.ts';
import { parkLotCars, standsNear } from './stripLotCars.ts';
import { plantTrees } from './s1Trees.ts';
import { BRIDGE_SETS, bridgeKeepOut } from './stripBridges.ts';
import type { Tree } from './s1TreeSelect.ts';
import { underRail } from '../realMap/railLines.ts';
import { adopt } from './s1Welcome.ts';
import { FAR_WEST_X, TOWN_SQUARE_X, TOWN_SQUARE_Z } from './stripTiles.ts';

const AREAS = import.meta.glob('../../data/osm/areas/south/e{-01,+00}_n{+00,+01}.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;
/** North of Harmon (only with `?map=real`): the last southern cells and the middle of the Strip. */
const NORTH_AREAS = import.meta.glob(['../../data/osm/areas/south/e{-01,+00}_n+02.json', '../../data/osm/areas/south/e+01_n{+00,+01}.json', '../../data/osm/areas/south/e{-01,+00}_n{-02,-01}.json', '../../data/osm/areas/strip/e*.json', '../../data/osm/areas/strat/e*.json'], { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** What is built: x from 0.75 mile west of the Boulevard to 0.8 mile east; z from north of Harmon's blocks' start (1,000) to the south end of Mandalay Bay. */
const X0 = -1200;
const X1 = 1300;
/** North of z 1,000 the old map stands, so that stretch (to Harmon Avenue) is built only with `?map=real`. */
const REAL_MAP = typeof location !== 'undefined' && isRealMap(location.search);
const Z_NORTH = REAL_MAP ? -4500 : 1000;
/** Harmon Avenue: north of it the box is wider (the Rio stands a mile west). */
const HARMON_Z = 660;
const X0_NORTH = FAR_WEST_X.north;
const PARK_Z = 1000;
/** North of this the Boulevard runs north-east, up to the Sahara: the box reaches further east. */
const BEND_Z = -900;
const X1_NORTH = 1950;
const TROPICANA_Z = 1557;
const Z_SOUTH = 3150;
/** Beside S1, west of x -460, the blocks go on south past Russell Road and Sunset Road to where the road tiles end (stripTiles.ts, WEST_SIDE). */
const WEST_Z = [Z_SOUTH, 4030, TOWN_SQUARE_Z, 5700] as const;
const westEnd = (z: number): number => (z < TOWN_SQUARE_Z ? -460 : TOWN_SQUARE_X);
const inWestBlocks = (x: number, z: number): boolean => x >= X0 && x < westEnd(z) && z >= Z_SOUTH && z < WEST_Z[3];
/** And south of Harmon, on to Valley View Boulevard, where the road tiles end. */
const inFarWest = (x: number, z: number): boolean => x >= FAR_WEST_X.south && x < X0 && z >= HARMON_Z && z < WEST_Z[3];
/** S1's box (its buildings are its own) except the Strip resorts it leaves out, west of x -45 and north of z 3150. */
const S1_NORTH = 2300;
const inS1Box = (x: number, z: number): boolean => z >= S1_NORTH && x >= -460 && x < 440;
const s1Owns = (x: number, z: number): boolean => inS1Box(x, z) && !(x < -45 && z < 3150);
const mine = (x: number, z: number): boolean => x >= (z < HARMON_Z ? X0_NORTH : X0) && x < (z < BEND_Z ? X1_NORTH : X1) && z >= Z_NORTH && z < Z_SOUTH && !s1Owns(x, z) || REAL_MAP && (inEastBlocks(x, z) || inWestBlocks(x, z) || inFarWest(x, z));
/** Half-mile rows from Harmon to past the Strat (the northern row is deeper: the map ends a little past it). */
const NORTH_ROWS: [string, number, number][] = [['r0', Z_NORTH, -3300], ['r1', -3300, -2500], ['r2', -2500, -1700], ['r3', -1700, -900], ['r4', -900, -100], ['r5', -100, HARMON_Z]];
/** East of the Strip's blocks (airportPlan.ts): built only near them, so the Strip does not pay for them. */
const EAST_NEAR = { loadM: 900, keepM: 1150 } as const;
const EAST_TILES = [['p1', EAST_BLOCKS.paradise.x0, EAST_BLOCKS.paradise.x1, -900, -100], ['p2', EAST_BLOCKS.paradise.x0, EAST_BLOCKS.paradise.x1, -100, 660], ['p3', EAST_BLOCKS.paradise.x0, EAST_BLOCKS.paradise.x1, 660, 1450], ['unlv', EAST_BLOCKS.unlv.x0, EAST_BLOCKS.unlv.x1, 660, 1450], ['unlv-n', EAST_BLOCKS.unlv.x0, EAST_BLOCKS.unlv.x1, EAST_BLOCKS.unlv.z0, 660], ...(['bronze', 'orange'] as const).map((k, i) => [`cv${i + 1}`, EAST_BLOCKS[k].x0, EAST_BLOCKS[k].x1, EAST_BLOCKS[k].z0, EAST_BLOCKS[k].z1] as const)] as const;
const EAST_IDS = new Set(EAST_TILES.map(([id]) => `strip-${id}`));
const WEST_TILES = WEST_Z.slice(1).map((z1, i) => [`sw${i + 2}`, X0, westEnd(WEST_Z[i]), WEST_Z[i], z1] as const);
const WEST_IDS = new Set(WEST_TILES.map(([id]) => `strip-${id}`));
const FAR_WEST_Z = [HARMON_Z, TROPICANA_Z, 2300, ...WEST_Z];
const FAR_WEST_TILES = FAR_WEST_Z.slice(1).map((z1, i) => [`fw${i + 1}`, FAR_WEST_X.south, X0, FAR_WEST_Z[i], z1] as const);
const FAR_WEST_IDS = new Set(FAR_WEST_TILES.map(([id]) => `strip-${id}`));
const NORTH_TILES = NORTH_ROWS.flatMap(([row, z0, z1]) => ([['w', X0_NORTH, -460], ['c', -460, 440], ['e', 440, z1 <= BEND_Z ? X1_NORTH : X1]] as const).map(([col, x0, x1]) => [`${row}-${col}`, x0, x1, z0, z1] as const));
/** Paving where the tile's data ends short of its box (handGround.ts): past that the valley has its own houses and gardens. */
const FLOORS: Record<string, Partial<Box>> = {
  s: { x1: -45 },
  'r0-w': { x0: WEST_DATA_X, z0: NORTH_DATA_Z }, 'r1-w': { x0: WEST_DATA_X }, 'r2-w': { x0: WEST_DATA_X }, 'r3-w': { x0: WEST_DATA_X }, 'r0-c': { z0: NORTH_DATA_Z }, 'r0-e': { z0: NORTH_DATA_Z },
  p1: { x1: PARADISE_DATA_X }, p2: { x1: PARADISE_DATA_X },
};

interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
/** `floor` is the paving the tile lays; S1 lays its own under its box, except that the resort lots are paved over it. */
const TILES: { id: string; box: Box; floor: Box }[] = [
  ...(REAL_MAP ? [...NORTH_TILES, ...EAST_TILES, ...WEST_TILES, ...FAR_WEST_TILES] : []),
  ...(REAL_MAP ? ([['cc-w', X0, -460, HARMON_Z, PARK_Z], ['cc', -460, 440, HARMON_Z, PARK_Z], ['cc-e', 440, X1, HARMON_Z, PARK_Z]] as const) : []),
  ['trop-w', X0, -460, PARK_Z, TROPICANA_Z],
  ['trop', -460, 440, PARK_Z, TROPICANA_Z],
  ['trop-e', 440, X1, PARK_Z, TROPICANA_Z],
  ['nw', X0, -460, TROPICANA_Z, S1_NORTH],
  ['n', -460, 440, TROPICANA_Z, S1_NORTH],
  ['ne', 440, X1, TROPICANA_Z, S1_NORTH],
  ['sw', X0, -460, S1_NORTH, Z_SOUTH],
  ['s', -460, 440, S1_NORTH, Z_SOUTH],
  ['se', 440, X1, S1_NORTH, Z_SOUTH],
].map(([id, x0, x1, z0, z1]) => {
  const box = { x0: x0 as number, x1: x1 as number, z0: z0 as number, z1: z1 as number };
  return { id: `strip-${id}`, box, floor: { ...box, ...FLOORS[id as string] } };
});
/** Stretches of the palm row left open for the footbridges (cars lane): Park Avenue, and the two sides of Tropicana. */
const FOOTBRIDGES: [number, number][] = [[1170, 1183], [1468, 1498], [1628, 1640]];
/** Measured vertices and geometry MB of each tile (the loader's guess before it has built one). Palms, lot trees and lamps are most of it. */
const COST: Record<string, [number, number]> = { 'strip-unlv-n': [150000, 7], 'strip-cv1': [21000, 1], 'strip-cv2': [36000, 2], 'strip-fw1': [65000, 3], 'strip-fw2': [112000, 5], 'strip-fw3': [116000, 5], 'strip-fw4': [98000, 5], 'strip-fw5': [93000, 5], 'strip-fw6': [64000, 3], 'strip-sw2': [138000, 6], 'strip-sw3': [86000, 4], 'strip-sw4': [42000, 2], 'strip-r0-w': [412000, 19], 'strip-r0-c': [226000, 11], 'strip-r0-e': [389000, 18], 'strip-r1-w': [347000, 16], 'strip-r1-c': [143000, 7], 'strip-r1-e': [136000, 6], 'strip-r2-w': [278000, 13], 'strip-r2-c': [140000, 6], 'strip-r2-e': [225000, 10], 'strip-r3-w': [226000, 11], 'strip-r3-c': [110000, 5], 'strip-r3-e': [229000, 10], 'strip-r4-w': [198000, 9], 'strip-r4-c': [90000, 4], 'strip-r4-e': [140000, 6], 'strip-r5-w': [143000, 7], 'strip-r5-c': [87000, 4], 'strip-r5-e': [215000, 10], 'strip-cc-w': [40000, 2], 'strip-cc': [92000, 4], 'strip-cc-e': [80000, 4], 'strip-trop-w': [82000, 4], 'strip-trop': [110000, 5], 'strip-trop-e': [149000, 7], 'strip-nw': [125000, 6], 'strip-n': [280000, 12], 'strip-ne': [121000, 6], 'strip-sw': [633000, 23], 'strip-s': [247000, 10], 'strip-se': [61000, 3], 'strip-p1': [220000, 10], 'strip-p2': [157000, 7], 'strip-p3': [209000, 9], 'strip-unlv': [460000, 20] };
const SKYLINE_ID = 'strip-skyline';
/** The road tiles with a lane that runs through a tower's foot, the drives under the hotels. The skyline is built before every start, and lies over 25 tiles: the lanes of all of them
 *  took more than a second of it (checks/unit/quickstart.test.mjs says when another is needed). */
const SKYLINE_LANES: ReadonlySet<string> = new Set(['strip-roads-boulevard-7', 'strip-roads-east-2']);
const SKYLINE_BOX: Box = { x0: REAL_MAP ? X0_NORTH : X0, x1: REAL_MAP ? EAST_BLOCKS.unlv.x1 : X1, z0: Z_NORTH, z1: 5700 };

interface Data {
  areas: AreaChunk[];
  all: Area[];
  plan: Plan;
  /** Every building's outline, for what stands in front of a wall; and those whose street level another lane makes by hand. */
  outlines: AreaPoly['o'][];
  byHand: AreaPoly['o'][];
}

let loaded: Promise<Data> | null = null;
function data(): Promise<Data> {
  const files = REAL_MAP ? { ...AREAS, ...NORTH_AREAS } : AREAS;
  loaded ??= Promise.all(Object.keys(files).sort().map((k) => files[k]())).then((chunks) => {
    // areas that straddle two cells' borders are in both: each id and each tree once
    const byId = new Map<string, Area>();
    const planted = new Set<string>();
    const areas = withAddedLots(chunks).map((c) => ({
      ...c,
      areas: c.areas.filter((a) => (byId.has(a.id) ? false : (byId.set(a.id, a), true))),
      trees: c.trees?.filter(([x, z]) => (planted.has(`${x},${z}`) ? false : (planted.add(`${x},${z}`), true))),
    }));
    // (the pool of a hotel that is gone is gone too)
    const all = [...byId.values()].filter((a) => a.k !== 'water' || !REAL_MAP || !HERO_IDS.has(a.id)).sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
    // the landmarks load with the real map; without it the generic buildings stand in, so nothing is left as a hole
    const buildings = all.filter((a) => a.k === 'building');
    const outlines = buildings.flatMap((a) => a.polys.map((p) => p.o));
    const byHand = buildings.filter((a) => BY_HAND.test(a.tags.name ?? '')).flatMap((a) => a.polys.map((p) => p.o));
    return { areas, all, outlines, byHand, plan: plan(all, mine, REAL_MAP ? HERO_IDS : new Set<string>()) };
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
  const tall = d.plan.groups.filter((g) => g.top >= TALL_M);
  const built = build(tall, origin);
  yield 'towers';
  place(b, built, true);
  yield 'tower meshes';
  solid(b, built.footprints);
  yield 'tower colliders';
}

const GROUND_Y = -0.02;
const SOLID_KINDS = new Set(['parking', 'water', 'golf', 'pitch']);

function* buildTile(b: DistrictBuilder, box: Box, floor: Box, d: Data, origin: [number, number], road: Lanes): Generator<string, void, void> {
  const [ox, oz] = origin;
  // nothing thin stands in a driving lane: canopy columns, palms, trees and lot lamps there are left out, drawn and solid alike
  // (and off the pavement: a car park's aisles are roads with no traffic lane of their own)
  const inLane = (x: number, z: number): boolean => road.blocks(x + ox, z + oz, 0.3) || road.paved(x + ox, z + oz, 0.4);
  const inTile = (x: number, z: number): boolean => x >= box.x0 && x < box.x1 && z >= box.z0 && z < box.z1 && mine(x, z);
  yield* paintGroundPictures(); // (painted once a game: without this the first tile stands still for half a second)
  const paving = yardTexture(b.res);
  const w = floor.x1 - floor.x0;
  const dz = floor.z1 - floor.z0;
  paving.repeat.set(w / YARD_TILE_M, dz / YARD_TILE_M);
  paving.offset.set(floor.x0 / YARD_TILE_M, -floor.z1 / YARD_TILE_M);
  // over S1's sand where the two overlap (the resort lots), so it is pushed back less than S1's own floor
  // (with the roads' grain: its own picture is eight pixels to the metre, a blur at Lou's feet)
  const yard = lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: paving, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET - 1, polygonOffsetUnits: GROUND_FLOOR_UNITS - 5 }), { kind: 'asphalt', wear: 0.45 }));
  if (reachesStrip(floor)) paveStrip(yard, apronTexture(b.res)); // slabs along the Boulevard
  b.floor((floor.x0 + floor.x1) / 2 - ox, (floor.z0 + floor.z1) / 2 - oz, w, dz, b.nightGlow(b.res.material(yard), 0, GROUND_NIGHT), -0.035);
  b.zone(b.def.id.startsWith('strip-unlv') ? 'University of Nevada, Las Vegas' : EAST_IDS.has(b.def.id) ? 'Paradise Road' : b.def.id === 'strip-sw2' ? 'Russell Road' : WEST_IDS.has(b.def.id) ? 'Sunset Road' : FAR_WEST_IDS.has(b.def.id) ? 'Valley View Boulevard' : 'Las Vegas Strip', box.x0 - ox, box.x1 - ox, box.z0 - oz, box.z1 - oz);
  yield 'ground';

  // lots with stalls, grass, pools and sand, in painter's order: layer, then biggest first
  const parts: Parts = new Map();
  const cover: { a: Area; size: number }[] = [];
  for (const a of d.all) {
    if (a.k === 'building' || a.k === 'part' || !groundLook(a) || (REAL_MAP && HERO_IDS.has(a.id))) continue;
    const [cx, cz] = centroid(a.polys[0].o);
    // S1 lays the grass and sand of its own box, resorts included
    if (inTile(cx, cz) && (SOLID_KINDS.has(a.k) || !inS1Box(cx, cz))) cover.push({ a, size: a.polys.reduce((s, p) => s + polyArea(p), 0) });
  }
  cover.sort((p, q) => groundLook(p.a)!.layer - groundLook(q.a)!.layer || q.size - p.size || (p.a.id < q.a.id ? -1 : 1));
  // bare ground and lawns are laid with their own pictures (stripGround)
  for (const { a } of cover) if (!laidWithPicture(a)) addGround(parts, a, origin, groundLook(a)!, GROUND_Y);
  // the plants round a lot keep off the roads and driveways, and out of the footbridges' stairs and lifts
  const bridges = REAL_MAP ? BRIDGE_SETS.flatMap((set) => bridgeKeepOut(set, 0, 0)) : [];
  const open = (x: number, z: number, r: number): boolean => !bridges.some((q) => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) && !road.blocks(x, z, r) && !road.paved(x, z, r + 0.15) && !atHandHome(x, z, r);
  const laid = yield* stripGroundSteps(parts, b.res, d.all, inTile, origin, GROUND_Y, open, inS1Box);
  for (const m of laid.meshes) b.add(m);
  for (const m of laid.lit) b.nightGlow(m, 0, GROUND_NIGHT);
  layCourts(b, cover.map((c) => c.a), origin, GROUND_Y);
  desertLeaves(b, laid.plants);
  yield 'ground cover';

  const boxes: { poly: AreaPoly; top: number; from?: number }[] = [];
  const posts: [number, number][] = [];
  const fronted: Fronted[] = [];
  const named: Named[] = [];
  const shopFront = (x: number, z: number): boolean => nearestBoulevard(x + origin[0], z + origin[1]).d < FRONT_REACH_M; // these walls get fronts below
  let raised = 0;
  for (const a of d.plan.generic) {
    if (REAL_MAP && isHandHome(a.id)) continue;
    const [cx, cz] = centroid(a.polys[0].o);
    if (!inTile(cx, cz)) continue;
    if (++raised % 12 === 0) yield 'buildings';
    const rnd = rng(hash32(a.id));
    const size = a.polys.reduce((s, p) => s + polyArea(p), 0);
    const base = lookOf(a, size, elongation(a.polys[0].o), rnd);
    // the roof takes a membrane of its own, and its plant is laid out here rather than by the shared generator
    const look = { ...base, height: heightOf(a.tags) ?? base.height, base: minHeightOf(a.tags), roof: base.name === 'house' ? base.roof : deckColor(undefined, a.id), gear: 0 };
    posts.push(...addBuilding(parts, a, origin, look, rnd, inLane, shopFront));
    if (!look.canopy && !look.gable) for (const p of a.polys) {
      const local = shift(p, origin);
      for (const q of rooftopPlant(local.o, local.h, a.id)) addPlant(parts, q, look.height, lin(q.color));
    }
    if (!look.canopy) for (const p of a.polys) boxes.push({ poly: shift(p, origin), top: look.height, from: hangs(look) });
    if (a.tags.name) named.push({ a, look });
    if (!look.canopy && !look.gable && !hangs(look)) for (const p of a.polys) fronted.push({ poly: p, top: look.height, plain: look.facade === 'garage' || look.facade === 'panel', id: a.id });
  }
  yield 'buildings';
  const roadside = surroundings(d.all, box, origin, road, shopFront);
  const signs = yield* hangNames(b, parts, named, origin, roadside);
  yield 'names';

  const low = d.plan.groups.filter((g) => {
    const [cx, cz] = centroid(g.area.polys[0].o);
    return g.top < TALL_M && inTile(cx, cz);
  });
  const upstairs = garageTops(parts, low, origin);
  signs.push(...garageFronts(parts, low, origin, roadside));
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

  const built = build(low, origin);
  place(b, built, false);
  solid(b, built.footprints);
  plantLotCars(b, upstairs);
  yield 'resorts';

  // shop fronts on the walls that face the Boulevard, the towers' podiums included
  const tall = build(d.plan.groups.filter((g) => {
    const [cx, cz] = centroid(g.area.polys[0].o);
    return g.top >= TALL_M && inTile(cx, cz);
  }), origin);
  for (const f of [...built.footprints, ...tall.footprints]) {
    const poly = shift(f.poly, [-ox, -oz]);
    fronted.push({ poly, top: f.top, plain: false, id: `${Math.round(poly.o[0][0])},${Math.round(poly.o[0][1])}` });
  }
  const street = streetWalls(fronted, d.outlines, d.byHand);
  for (const p of placeShops(street)) {
    const shop = STREET_SHOPS[p.shop];
    if (!shop.catalog) continue;
    const [x, z] = doorSpot(p, 1.1);
    b.shopSpots.push({ kind: 'store', position: b.toWorld(x - ox, 0, z - oz), radius: 2.4, label: shop.name, hint: shop.hint ?? '', catalog: shop.catalog });
  }
  const front = yield* frontMesh(frontPart(street, origin), b.res);
  if (front) {
    b.add(front.mesh);
    b.nightGlow(front.material, 0, 1.15);
  }
  yield 'street fronts';

  // palms along the resorts' Strip side, a row 47 m west of the Boulevard, and the trees the map has
  const walls: AreaPoly['o'][] = [];
  const wet: AreaPoly['o'][] = [];
  for (const a of d.all) {
    if (a.k === 'building' || a.k === 'part') for (const p of a.polys) walls.push(p.o);
    else if (a.k === 'water') for (const p of a.polys) wet.push(p.o);
  }
  const [inWall, inWater] = [ringsAt(walls), ringsAt(wet)];
  yield 'planting';
  const clear = (x: number, z: number): boolean => !inWall(x, z) && !inWater(x, z);
  const mg = new Merger();
  // (north of Harmon the Boulevard bends east, so the row stops there)
  for (let z = (REAL_MAP ? HARMON_Z : PARK_Z) + 10; z < Z_SOUTH; z += 14) {
    const x = -55;
    if (!inTile(x, z) || !clear(x, z) || road.blocks(x, z, 0.3) || road.paved(x, z, 0.75) || (z > 2325 && z < 2400) || Math.abs(z - TROPICANA_Z) < 35) continue; // Mandalay Bay Road, Tropicana Avenue
    if (FOOTBRIDGES.some(([a, c]) => z >= a && z <= c)) continue;
    const seed = hash32(`palm@${z}`) % 1000;
    const h = 11 + (seed % 5);
    palmInto(mg, x - ox, z - oz, h, seed, 0);
    b.collider(x - ox - 0.3, x - ox + 0.3, z - oz - 0.3, z - oz + 0.3, 0, h, true);
  }
  adopt(b, mg.flush(b));
  yield 'planting';
  const trees: Tree[] = [];
  for (const c of d.areas) {
    yield 'planting';
    for (const [wx, wz, kind, height] of c.trees ?? []) {
      // S1 plants its own box, but not the resort part of it
      if (!inTile(wx, wz) || !clear(wx, wz) || road.blocks(wx, wz, 0.3) || underRail(wx, wz, 12, 1) || road.paved(wx, wz, 0.75)) continue;
      const seed = hash32(`tree@${wx},${wz}`);
      const u = ((seed >>> 8) % 1000) / 1000;
      const h = height > 0 ? height : kind === 1 ? 7.5 + u * 5 : 4.5 + u * 3;
      if (!road.underDeck(wx, wz, h)) trees.push({ x: wx - ox, z: wz - oz, palm: kind === 1, h, seed: seed % 1000 });
    }
  }
  yield 'trees placed';
  yield* plantTrees(b, trees);
  yield 'planting';
  if (inTile(MANDALAY_SIGN.x, MANDALAY_SIGN.z)) yield* mandalaySign(b, ox, oz);

  const lotLamps = lotLampsIn(box, { x: ox, z: oz }, d.areas, (_a, cx, cz) => mine(cx, cz)).flatMap((l) => {
    // a lot lamp on an aisle moves off it, to between the rows
    const spot = nearestSpot(l.x, l.z, (x, z) => !inLane(x, z) && !underRail(x + ox, z + oz, 9, 1.9) && clear(x + ox, z + oz));
    return spot ? [{ ...l, x: spot[0], z: spot[1] }] : [];
  });
  plantLotLamps(b, lotLamps);
  yield 'lot lamps';

  // and cars in the lots, clear of what stands in them, of the aisles, and of the trains' columns and the footbridges' stairs
  const standing = [...trees.map((q) => ({ x: q.x, z: q.z, radius: 0.8 })), ...posts.map(([x, z]) => ({ x, z, radius: 0.5 })), ...standsNear(box, { x: ox, z: oz })];
  const free = (x: number, z: number): boolean => open(x + ox, z + oz, 0.3) && !underRail(x + ox, z + oz, 99, 1.5);
  yield* parkLotCars(b, box, { x: ox, z: oz }, d.areas, lotLamps, standing, (_a, cx, cz) => mine(cx, cz), free);
}

/** The hero loader's entry (`?district=strip`). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = [SKYLINE_ID, ...TILES.map((t) => t.id)];
  if (registry.has(SKYLINE_ID)) return ids;
  const asked = typeof location !== 'undefined' && /^strip/i.test(new URLSearchParams(location.search).get('district') ?? '');
  // this data first: S1 and these districts then appear in the registry together
  const d = await data();
  const road = await lanes();
  const boulevard = asked ? await registerBoulevard(registry) : [];
  // the hand-built landmarks among these blocks (heroIds.ts) stand in the northern stretch
  const heroes = REAL_MAP ? [...(await registerLinq(registry)), ...(await registerCityCenter(registry)), ...(await registerFlamingo(registry)), ...(await registerIsland(registry)), ...(await registerGuitar(registry)), ...(await registerShow(registry)), ...(await registerStrat(registry))] : [];
  const add = (id: string, box: Box, estimate: { vertices: number; geometryMB: number; canvasMB: number }, fn: (b: DistrictBuilder, origin: [number, number]) => Generator<string, void, void>): void => {
    const origin: [number, number] = [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2];
    // the last step of every build: a wall's boxes are cut back where they reach a driving lane (world/laneBoxes.ts)
    const build = function* (b: DistrictBuilder): Generator<string, void, void> {
      yield* fn(b, origin);
      yield* road.keepClear(b, id === SKYLINE_ID ? SKYLINE_LANES : undefined);
    };
    registry.add({ id, bounds: { minX: box.x0, maxX: box.x1, minZ: box.z0, maxZ: box.z1 }, origin: { x: origin[0], z: origin[1] }, version: 1, ...(EAST_IDS.has(id) || WEST_IDS.has(id) || FAR_WEST_IDS.has(id) ? { near: EAST_NEAR } : {}), estimate, build });
  };
  add(SKYLINE_ID, SKYLINE_BOX, { vertices: REAL_MAP ? 223000 : 67000, geometryMB: REAL_MAP ? 11 : 3, canvasMB: 12 }, (b, origin) => buildSkyline(b, d, origin));
  for (const t of TILES) add(t.id, t.box, { vertices: COST[t.id][0], geometryMB: COST[t.id][1], canvasMB: 2 }, (b, origin) => buildTile(b, t.box, t.floor, d, origin, road));
  return [...boulevard, ...heroes, ...ids];
}
