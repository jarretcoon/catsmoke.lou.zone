// All that is not a house or a street in the valley round the hand-built map, half a mile square at a time, from data/metro (cells.ts): shops, schools, churches, hotels and
// warehouses from their outlines with the names they have, car parks with their stalls, cars and lamps, parks, ball fields, pools and golf courses. The same builders as
// downtown's blocks (downtown.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictInput } from '../streaming/registry.ts';
import { layCourts } from '../districts/courts.ts';
import { desertLeaves } from '../districts/desertLeaves.ts';
import { garageFronts } from '../districts/garageFronts.ts';
import { garageTops } from '../districts/garageTops.ts';
import type { Lanes } from '../districts/laneClear.ts';
import { plantLotLamps } from '../districts/s1LotLights.ts';
import { lotLampsIn } from '../districts/s1LotSelect.ts';
import { plantTrees } from '../districts/s1Trees.ts';
import type { Tree } from '../districts/s1TreeSelect.ts';
import { plantLotCars } from '../districts/s2LotCars.ts';
import { NAMES_GLOW, hangNames, surroundings } from '../districts/streetNames.ts';
import type { Named } from '../districts/streetNames.ts';
import { lotCarSteps } from '../districts/stripLotCars.ts';
import type { StripTile } from '../districts/stripTiles.ts';
import { nearestSpot } from '../districts/verge.ts';
import { addBuilding, addGround, centroid, elongation, footprintBoxes, groundLook, hangs, hash32, lookOf, lin, polyArea, ringsAt, rng } from '../world/buildingGen.ts';
import type { Area, AreaPoly, Parts } from '../world/buildingGen.ts';
import { UNDERSIDE_GLOW, createFrontageMaterials, frontageMeshes } from '../world/buildingKit.ts';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import { nameSignMesh } from '../world/nameSignsPaint.ts';
import { build, heightOf, minHeightOf, plan } from '../world/realBuildings.ts';
import { addPlant } from '../world/roofPlant.ts';
import type { Plan } from '../world/realBuildings.ts';
import { realMeshes, realSigns } from '../world/realBuildingsPaint.ts';
import { deckColor, deckTexture, laidWithPicture, layDeck, paintGroundPictures, rooftopPlant, stripGroundSteps } from '../world/stripGround.ts';
import { TILE_M, areasOf, cellAt } from './cells.ts';
import type { CellFile, MetroIndex } from './cells.ts';
import { carCare } from './carCare.ts';
import { CARE, carWays } from './carCarePlan.ts';
import type { CarePlace } from './carCarePlan.ts';
import { greens } from './metroTrees.ts';
import { VALLEY_IDS, keptGround } from './valleyIds.ts';
import { truckYards } from './yards.ts';
import type { Warehouse } from './yards.ts';
import { customers } from '../districts/gasCustomers.ts';
import { sellGas } from '../districts/gasSpots.ts';
import { standers } from '../districts/standers.ts';
import './gasBoards.ts';
import { DOUBLED, atPumps, isCanopy, stationYards } from '../world/gasPlan.ts';

const NEAR = { loadM: 1400, keepM: 1700 } as const;
const GROUND_Y = -0.02;
/** Flats stand in groups of a dozen or more, all of one colour under one kind of tile, two floors or three. */
const FLATS = [[0xdcc9ac, 0x8a6a52], [0xcfb89d, 0x7a5a48], [0xd8ccb8, 0x8e5f48], [0xc9b79a, 0x6f6257], [0xe2d6c0, 0x94694f], [0xc2ab90, 0x7e6450], [0xd3c3a6, 0x5f564e], [0xb9a48a, 0x84604c]] as const;
const GROUP_M = 320;
function flats(x: number, z: number): { wall: number; roof: number; height: number } {
  const h = hash32(`flats@${Math.floor(x / GROUP_M)},${Math.floor(z / GROUP_M)}`);
  const [wall, roof] = FLATS[h % FLATS.length];
  return { wall, roof, height: (h >>> 8) % 3 === 0 ? 9.8 : 6.6 };
}

interface Town { areas: Area[]; ids: ReadonlySet<string>; plan: Plan; walls: (x: number, z: number) => boolean; wet: (x: number, z: number) => boolean }
function townOf(file: CellFile): Town {
  const mapped = areasOf(file);
  const areas = [...mapped, ...stationYards(mapped)].sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const rings = (want: (k: string) => boolean): AreaPoly['o'][] => areas.filter((a) => want(a.k)).flatMap((a) => a.polys.map((p) => p.o));
  return { areas, ids: new Set(areas.map((a) => a.id)), plan: plan(areas, () => true, VALLEY_IDS), walls: ringsAt(rings((k) => k === 'building' || k === 'part')), wet: ringsAt(rings((k) => k === 'water')) };
}

const shift = (poly: AreaPoly, o: readonly [number, number]): AreaPoly => ({
  o: poly.o.map((p): [number, number] => [p[0] - o[0], p[1] - o[1]]),
  h: poly.h.map((r) => r.map((p): [number, number] => [p[0] - o[0], p[1] - o[1]])),
});

/** Whether an outline comes within three metres of a square. */
function reaches(o: AreaPoly['o'], box: StripTile): boolean {
  const [xs, zs] = [o.map((p) => p[0]), o.map((p) => p[1])];
  return Math.max(...xs) > box.x0 - 3 && Math.min(...xs) < box.x1 + 3 && Math.max(...zs) > box.z0 - 3 && Math.min(...zs) < box.z1 + 3;
}

function* buildTile(b: DistrictBuilder, box: StripTile, d: Town, road: Lanes): Generator<string, void, void> {
  const origin: [number, number] = [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2];
  const [ox, oz] = origin;
  const inBox = (x: number, z: number): boolean => x >= box.x0 && x < box.x1 && z >= box.z0 && z < box.z1;
  const inLane = (x: number, z: number): boolean => road.blocks(x + ox, z + oz, 0.3) || road.paved(x + ox, z + oz, 0.4) || drivenAt(x + ox, z + oz, 0.4);
  const open = (x: number, z: number, r: number): boolean => !road.blocks(x, z, r) && !road.paved(x, z, r + 0.15);
  const clear = (x: number, z: number): boolean => !d.walls(x, z) && !d.wet(x, z) && !keptGround(x, z);
  const drivenAt = carWays(box);
  const solid = (list: readonly { poly: AreaPoly; top: number; from?: number }[]): void => {
    for (const { poly, top, from } of list) for (const [x0, x1, z0, z1] of footprintBoxes(poly)) b.collider(x0, x1, z0, z1, from ?? 0, top, true);
  };
  yield* road.ready(box.x0, box.x1, box.z0, box.z1);
  yield* paintGroundPictures();
  const mine = d.areas.filter((a) => inBox(...centroid(a.polys[0].o)));

  // lots, grass, pools and bare ground, in painter's order: layer, then biggest first
  const parts: Parts = new Map();
  const cover = mine.filter((a) => a.k !== 'building' && a.k !== 'part' && groundLook(a)).map((a) => ({ a, size: a.polys.reduce((s, p) => s + polyArea(p), 0) }));
  cover.sort((p, q) => groundLook(p.a)!.layer - groundLook(q.a)!.layer || q.size - p.size || (p.a.id < q.a.id ? -1 : 1));
  for (const { a } of cover) if (!laidWithPicture(a)) addGround(parts, a, origin, groundLook(a)!, GROUND_Y);
  // (with the neighbours' lots that reach into this square: a lot's planted border grew through the stalls of the one over the line)
  const near = d.areas.filter((a) => a.polys.some((p) => reaches(p.o, box)));
  const laid = yield* stripGroundSteps(parts, b.res, near, inBox, origin, GROUND_Y, open);
  for (const m of laid.meshes) b.add(m);
  for (const m of laid.lit) b.nightGlow(m, 0, GROUND_NIGHT);
  layCourts(b, cover.map((c) => c.a), origin, GROUND_Y);
  desertLeaves(b, laid.plants);
  yield 'ground cover';

  const boxes: { poly: AreaPoly; top: number; from?: number }[] = [];
  const posts: [number, number][] = [];
  const fuel: Area[] = [];
  const named: Named[] = [];
  const care: CarePlace[] = [];
  const works: Warehouse[] = [];
  let raised = 0;
  for (const a of d.plan.generic) {
    if (DOUBLED.has(a.id)) continue;
    if (!inBox(...centroid(a.polys[0].o))) continue;
    if (++raised % 12 === 0) yield 'buildings';
    // a car wash and a repair shop are driven into (carCare.ts)
    const drivenInto = CARE.get(a.id);
    if (drivenInto) {
      care.push(drivenInto);
      continue;
    }
    const rnd = rng(hash32(a.id));
    const size = a.polys.reduce((s, p) => s + polyArea(p), 0);
    const base = lookOf(a, size, elongation(a.polys[0].o), rnd);
    const look = { ...base, roof: base.name === 'house' ? base.roof : deckColor(undefined, a.id), ...(base.name === 'flats' ? flats(...centroid(a.polys[0].o)) : {}), base: minHeightOf(a.tags), gear: 0 };
    look.height = heightOf(a.tags) ?? look.height;
    if (look.name === 'warehouse-flex') works.push({ a, size, height: look.height });
    posts.push(...addBuilding(parts, a, origin, look, rnd, inLane));
    if (!look.canopy && !look.gable) for (const p of a.polys) {
      const local = shift(p, origin);
      for (const q of rooftopPlant(local.o, local.h, a.id)) addPlant(parts, q, look.height, lin(q.color));
    }
    if (!look.canopy) for (const p of a.polys) boxes.push({ poly: shift(p, origin), top: look.height, from: hangs(look) });
    if (look.name === 'fuel-canopy' && isCanopy(a)) fuel.push(a); // (it has its name on its band)
    else if (a.tags.name) named.push({ a, look });
  }
  yield 'buildings';
  const street = surroundings(d.areas, box, origin, road, () => false);
  const signs = yield* hangNames(b, parts, named, origin, street);
  yield 'names';
  const groups = d.plan.groups.filter((g) => inBox(...centroid(g.area.polys[0].o)));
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
  for (const m of mats.lamps) b.nightGlow(m, 0, GROUND_NIGHT); // (every lot of the valley was black at night without it)
  yield 'building meshes';
  const names = nameSignMesh(signs, b.res);
  if (names) {
    b.add(names.mesh);
    b.nightGlow(names.material, 0, NAMES_GLOW);
  }
  yield 'names';
  solid(boxes);
  for (const [x, z] of posts) b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 3, true);
  const stations = sellGas(b, fuel, origin, inLane);
  const pumping = atPumps(stations);
  yield 'building colliders';
  if (groups.length) {
    const low = build(groups, origin);
    for (const m of [realMeshes(low.parts, b.res, false), realSigns(low.signs, b.res, false)]) {
      for (const mesh of m.meshes) b.add(mesh);
      for (const g of m.glowing) b.nightGlow(g.material, 0, g.glow);
    }
    solid(low.footprints);
    plantLotCars(b, upstairs);
    yield 'hotels and garages';
  }

  yield* carCare(b, care, ox, oz);
  const stalls = ringsAt(mine.filter((a) => a.k === 'parking' || a.k === 'sand').flatMap((a) => a.polys.map((p) => p.o)));
  const asphalt = ringsAt(mine.filter((a) => a.k === 'yard').flatMap((a) => a.polys.map((p) => p.o)));
  yield* truckYards(b, mine, works, origin, d.walls, (x, z) => clear(x, z) && open(x, z, 0.3) && !drivenAt(x, z, 0.4), (x, z) => asphalt(x, z) && !stalls(x, z));
  const trees: Tree[] = greens(mine, (x, z) => inBox(x, z) && clear(x, z) && !drivenAt(x, z, 1) && !road.blocks(x, z, 0.3) && !road.paved(x, z, 0.75)).filter((t) => !road.underDeck(t.x, t.z, t.h)).map((t) => ({ ...t, x: t.x - ox, z: t.z - oz }));
  yield* plantTrees(b, trees);
  yield 'planting';
  const chunks = [{ areas: mine, trees: [] }] as unknown as Parameters<typeof lotLampsIn>[2];
  // (a lot is its square's whose middle it has; its cars and lamps go by its first corner, which may lie over the border: one lot in twelve stood dark and empty)
  const lots = { ...box };
  for (const a of mine) if (a.k === 'parking') for (const { o: [[x, z]] } of a.polys) {
    lots.x0 = Math.min(lots.x0, x);
    lots.x1 = Math.max(lots.x1, x + 1);
    lots.z0 = Math.min(lots.z0, z);
    lots.z1 = Math.max(lots.z1, z + 1);
  }
  const lamps = lotLampsIn(lots, { x: ox, z: oz }, chunks, () => true).flatMap((l) => {
    const spot = nearestSpot(l.x, l.z, (x, z) => !inLane(x, z) && clear(x + ox, z + oz));
    return spot ? [{ ...l, x: spot[0], z: spot[1] }] : [];
  });
  plantLotLamps(b, lamps);
  yield 'lot lamps';
  const standing = [...trees.map((q) => ({ x: q.x, z: q.z, radius: 0.8 })), ...posts.map(([x, z]) => ({ x, z, radius: 0.5 }))];
  const filling = customers(stations, origin, (x, z) => open(x + ox, z + oz, 0.3) && !drivenAt(x + ox, z + oz, 0.6)); // (the canopy is one of the walls)
  standers(b, 'pumps', filling.people);
  const parked = yield* lotCarSteps(lots, { x: ox, z: oz }, chunks, lamps, standing, () => true, (x, z) => open(x + ox, z + oz, 0.3) && clear(x + ox, z + oz) && !drivenAt(x + ox, z + oz, 0.6) && !pumping(x, z));
  plantLotCars(b, [...filling.cars, ...parked]);
  yield 'lot cars';
  yield* road.keepClear(b);
}

export function townRows(file: CellFile, index: MetroIndex, road: Lanes): DistrictInput<DistrictBuilder>[] {
  const [ci, cj] = file.cell;
  let town: Town | null = null;
  return index.blocks.flatMap(([i, j, , areas]) => {
    const [x0, z0] = [i * TILE_M, j * TILE_M];
    const [a, c] = cellAt(x0 + 1, z0 + 1);
    if (!areas || a !== ci || c !== cj) return [];
    const box: StripTile = { id: `metro-town-${i}_${j}`, x0, x1: x0 + TILE_M, z0, z1: z0 + TILE_M };
    return [{
      id: box.id,
      bounds: { minX: box.x0, maxX: box.x1, minZ: box.z0, maxZ: box.z1 },
      origin: { x: x0 + TILE_M / 2, z: z0 + TILE_M / 2 },
      version: 1,
      near: NEAR,
      estimate: { vertices: 50000, geometryMB: 3, canvasMB: 2 },
      build: (b: DistrictBuilder) => buildTile(b, box, (town ??= townOf(file)), road),
    }];
  });
}
