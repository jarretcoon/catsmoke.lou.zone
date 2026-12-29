// The true-size roads of the Strip north of S1 (MAP-FIRST, 12-21), from Mandalay Bay Road to Sahara Avenue: roads, curbs, sidewalks, medians, signals,
// lamps, the footbridges and the street furniture (stripStreet.ts). The same road generator, furniture and life as S1 (s1Boulevard.district.ts); buildings, lots and the ground between the roads are
// stripBlocks' (another file). Half-mile tiles; the southern edge is S1's northern one (z 2300), so a lane runs on from one into the other.
//
// `?district=stripRoads` registers S1 as well, so the drive up the Boulevard from the Welcome sign has road all the way.
import * as THREE from 'three';
import { openFloor } from '../world/airportTunnel.ts';
import { addValley } from '../realMap/valley.ts';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import * as R from '../world/realScale.ts';
import { buildDistrict } from '../world/roadGen.ts';
import { CURB_H } from '../world/roadgen/consts.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS, signMeshes } from '../world/buildingKit.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import { createFurniture, createRoadKit, roadMeshes } from '../world/roadKit.ts';
import { plantLife } from '../world/districtLife.ts';
import { laneMap } from '../world/laneMap.ts';
import { trafficSteps } from '../world/realTraffic.ts';
import { pathsOf } from '../world/roadgen/paths.ts';
import { pavedNear } from '../world/roadgen/paved.ts';
import { type CrowdLane, atResortFronts, plantSolids, offLanes, steerSteps } from '../world/resortFronts.ts';
import { PLANTING } from './plantingPlan.ts';
import { standingIn } from './landmarkSolids.ts';
import { DECK, ROOF_ROUNDS } from './heroBlvdPlan.ts';
import { PROMENADE_ROUNDS } from './heroLinqPlan.ts';
import type { LifePaths } from '../world/roadgen/paths.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { fanPalmInto } from './s1FanPalm.ts';
import { medianLawns, medianPalms, withoutPolesIn } from './s1Median.ts';
import { ROAD_POOL, plantLightPools } from './s1Pools.ts';
import { adopt } from './s1Welcome.ts';
import { register as registerS1, S1_Z } from './s1Boulevard.district.ts';
import { boundsOf, BRIDGE_SETS, bridgeKeepOut, DECK_TOP, frameOf, plantBridges } from './stripBridges.ts';
import type { BridgeSet } from './stripBridges.ts';
import { clipSteps, curbSpots, onSidewalkSteps, roadGrid } from './stripClip.ts';
import { lanes } from './laneClear.ts';
import { inALane } from './laneNear.ts';
import { layTurf } from './medianTurf.ts';
import { movePosts, nearestSpot } from './verge.ts';
import { ROADS_NEAR } from './seenFrom.ts';
import type { Lanes } from './laneClear.ts';
import { innerWays, onClosed } from './edgePlan.ts';
import type { EdgeRoads } from './edgePlan.ts';
import { localChunks, oneOwner, stripTiles } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';
import { signalLamps } from './signalLamps.ts';
import { curbStops, stopFootprint } from './deuceStopFit.ts';
import { stopSigns, tangentOf } from './s1StopSelect.ts';
import { plantStops } from './s1Stops.ts';
import { DEUCE_STOPS_REAL } from '../realMap/deuceStops.ts';
import { underRail } from '../realMap/railLines.ts';
import { blades, curbLamps, curbSolids, lamps, medianShrubs, plantStreet } from './stripStreet.ts';
import { nearDeck } from './decks.ts';
import { openJunctions } from './openJunctions.ts';
import { inCourt, nearCourt } from './openCourts.ts';
import { hidesSign } from './neonTrailPlan.ts';
import { onOwnGround } from './ownGround.ts';
import { pavedLines, streetLines } from '../world/roadgen/build.ts';
import { besideOwn } from './pavement.ts';
import { crossingWalks, crosswalks, junctionPaint } from './stripCrossings.ts';
import { netOf } from '../world/roadgen/build.ts';

/** A post's middle stays this far from the pavement (half its width and a curb's), and a palm's this far (it needs soil). */
const POST_ROOM = 0.3;
const PALM_ROOM = 0.75;

/** The one-mile road cells these tiles read (vite makes a lazy chunk of each): the south data up to lat 36.112 and the strip data north of it. A road is in the cell its first
 * point lies in: Tropicana, Russell and the Beltway begin a cell further west than the tiles. */
const SOUTH = import.meta.glob('../../data/osm/chunks/south/e{-02,-01,+00}_n{-02,-01,+00,+01,+02}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const NORTH = import.meta.glob('../../data/osm/chunks/strip/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const STRAT = import.meta.glob('../../data/osm/chunks/strat/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

export const STRIP_TILES: readonly StripTile[] = stripTiles(S1_Z[0]);

/** What leaves the map: the streets that go on past its edge, and the freeway's link to downtown (scripts/edge-of-town.mjs). */
const EDGE = import.meta.glob('../../data/street/edge-roads.json', { import: 'default' }) as Record<string, () => Promise<EdgeRoads>>;
export const edgeRoads = (): Promise<EdgeRoads> => Object.values(EDGE)[0]();

let loaded: Promise<Chunk[]> | null = null;
const read = (files: Record<string, () => Promise<Chunk>>): Promise<Chunk[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));
const chunks = (): Promise<Chunk[]> => (loaded ??= Promise.all([read(SOUTH), read(NORTH), read(STRAT), edgeRoads()]).then(([south, north, strat, edge]) => [...oneOwner(oneOwner(south, north), strat), ...innerWays(edge)]));

export function roadsOf(tile: StripTile, sets: Chunk[]): District {
  const origin = { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 };
  return buildDistrict({ id: tile.id, sets: [{ id: 'south', chunks: localChunks(tile, sets) }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y }, origin });
}

export const bridgesOn = (tile: StripTile): BridgeSet[] =>
  BRIDGE_SETS.filter((s) => s.decks.map(boundsOf).every(([x0, x1, z0, z1]) => x0 >= tile.x0 && x1 <= tile.x1 && z0 >= tile.z0 && z1 <= tile.z1));

/** Without the crossing gates and crossing signals that stand in a lane (where the two carriageways of Desert Inn run side by side through one crossing). */
function withoutGatesIn(d: District, blocked: (x: number, z: number) => boolean): District {
  const gone = new Set(d.entities.filter((e) => (e.kind === 'gate' || e.kind === 'crossing-signal') && blocked((e.at as number[])[0], (e.at as number[])[2])).map((e) => e.id));
  if (!gone.size) return d;
  return { ...d, entities: d.entities.filter((e) => !gone.has(e.id)), parts: d.parts.filter((p) => !(p.entity && gone.has(p.entity))) };
}

/** The lanes and sidewalks of a tile, plus the walkways over the footbridges where they stand. */
export function lifeOf(tile: StripTile, sets: Chunk[]): LifePaths {
  const paths = pathsOf({ sets: [{ id: 'south', chunks: localChunks(tile, sets) }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y } });
  for (const set of bridgesOn(tile)) {
    set.decks.slice(0, set.walks).forEach((d, i) => {
      const { ux, uz } = frameOf(d);
      const points = [d.a[0] + ux, d.a[1] + uz, d.b[0] - ux, d.b[1] - uz];
      const y = R.y((d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2) + DECK_TOP;
      paths.walkways.push({ id: `${tile.id}/${set.name}#${i}`, kind: 'bridge', points, width: d.w - 1.2, y, density: 9, flow: 0 });
    });
  }
  paths.walkways = atResortFronts(paths); // the Boulevard's walks, thick at the resort fronts and thin between them
  return paths;
}

/** How near the border the tile next door's roads are asked for: its widest median and walk reach over by less. */
const BORDER_M = 26;

/** What is different about a tile past the map's edge (and nobody put posts along its curbs: those are the Strip's). */
export interface RoadsPastTheEdge {
  /** Where each lane is driven, when that is not all of it. */
  driven(lanes: LifePaths['lanes']): LifePaths['lanes'];
  exit(x: number, z: number): boolean;
}

/** (airportRoads.district.ts lays the airport's tiles with it too, and cityEdgeRoads.district.ts what lies past the edge.) `closed`: the streets that end at a closure, where nobody drives or walks. */
export function* buildRoads(b: DistrictBuilder, tile: StripTile, sets: Chunk[], shared: Lanes, closed: ReadonlySet<number>, past?: RoadsPastTheEdge, noWalk: readonly CrowdLane[] = []): Generator<string, void, void> {
  const cx = (tile.x0 + tile.x1) / 2;
  const cz = (tile.z0 + tile.z1) / 2;
  const bridges = bridgesOn(tile);
  const keepOut = bridges.flatMap((set) => bridgeKeepOut(set, cx, cz));
  netOf([{ id: 'south', chunks: localChunks(tile, sets) }]); // (kept: the lanes, the plan and the paving all start from it)
  yield 'road network';
  // past the edge every street is next to a tile nobody has built yet, so what they share is worked out here and not in the middle of another step
  if (past) yield* shared.ready(tile.x0, tile.x1, tile.z0, tile.z1);
  const life = lifeOf(tile, sets);
  yield 'road lanes'; // (each job here is 20 to 100 ms: a build step runs without a break, so they take one each)
  // a lane of the tile next door comes right up to the border, so what stands here is checked against the shared lanes too (laneClear.ts)
  const own = inALane(life.lanes);
  const blocked = (x: number, z: number): boolean => own(x, z) || shared.blocks(x, z, 0.1) || underRail(x, z, 11, 2.8); // (the tram passes over, and a lamp's arm reaches out from its post)
  // no lamp post or signal mast through a walkway, a stair or a lift, or standing in a lane
  const asMade = roadsOf(tile, sets);
  yield 'road plan';
  // and off the pavement: what is clear of every lane's middle can still stand in a pocket, a mouth or a shoulder (district-local); the tile's own
  // surface to the centimetre, and the shared map of the pavement for the tile next door, whose asphalt comes over the border
  const own2 = pavedNear(asMade.parts);
  // at the border and past it (a curb runs a few metres over) the next tile's curb returns are asphalt too, which the shared map's straight
  // lines do not have: stand further back there
  const edge = (x: number, z: number): boolean => x + cx < tile.x0 + 8 || x + cx > tile.x1 - 8 || z + cz < tile.z0 + 8 || z + cz > tile.z1 - 8;
  const paved = (x: number, z: number, reach: number): boolean => own2(x, z, reach) || shared.paved(x + cx, z + cz, edge(x, z) ? reach + 1.5 : reach);
  // a lamp post with no legal spot where the generator stood it moves to the nearest walk or median, clear of the footbridges
  const stands = (x: number, z: number): boolean => !blocked(x + cx, z + cz) && !paved(x, z, POST_ROOM) && !nearDeck(x + cx, z + cz) && !keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  const raised = roadGrid(asMade, (m) => m === 'median' || m === 'sidewalk');
  yield 'road ground';
  const generated = movePosts(asMade, { x: cx, z: cz }, stands, raised);
  yield 'posts moved';
  // a signal mast was walked back by the generator; one that still has nowhere to stand is left out
  for (const e of generated.entities) {
    const at = e.at as [number, number, number] | undefined;
    if (at && e.kind === 'signal' && (blocked(at[0], at[2]) || paved(at[0] - cx, at[2] - cz, POST_ROOM))) keepOut.push({ x0: at[0] - cx - 0.05, x1: at[0] - cx + 0.05, z0: at[2] - cz - 0.05, z1: at[2] - cz + 0.05 });
  }
  // the Deuce's stops: nothing else stands where their pole and shelter do
  const stops = curbStops(DEUCE_STOPS_REAL, life.lanes, { x: cx, z: cz }, [tile.x0, tile.z0, tile.x1, tile.z1]).filter((s) => !blocked(s.x + cx, s.z + cz));
  const fills = stops.map((s) => stopFootprint(s, { x: cx, z: cz }));
  for (const f of fills) keepOut.push(f.rect);
  const cleared = keepOut.reduce((d, r) => withoutPolesIn(d, r, { x: cx, z: cz }), generated);
  const standing = withoutGatesIn(cleared, blocked);
  yield 'road posts';
  // the curbs' posts and lamps are placed before the furniture is built, so that the lamps are lit with the generator's own
  const near = localChunks(tile, sets);
  const curbs = curbSpots(standing, near, keepOut.map((r) => ({ x0: r.x0 - 0.4, x1: r.x1 + 0.4, z0: r.z0 - 0.4, z1: r.z1 + 0.4 })));
  yield 'curbs';
  const spots = curbs.map((s) => (s.post && (past || blocked(s.x + cx, s.z + cz) || paved(s.x, s.z, POST_ROOM)) ? { ...s, post: false } : s));
  yield 'curb posts';
  // a curb lamp stands a step behind its post, which may be on the next road: then it moves like the others
  const behind = movePosts({ ...standing, entities: curbLamps(spots, cx, cz), parts: [], colliders: [] }, { x: cx, z: cz }, stands, raised).entities;
  const posted = { ...standing, entities: [...standing.entities, ...behind] };
  const onMasts = signalLamps(standing, nearDeck);
  const laid = { ...posted, entities: [...posted.entities, ...onMasts] };
  // a plain desert base under the tile, well below the ground stripBlocks lays (y -0.04), so theirs covers it where they meet
  const sand = addGroundDetail(b.res.material(new THREE.MeshStandardMaterial({ color: 0xab9a7b, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_UNITS })), { kind: 'dirt' });
  const bed = b.floor(0, 0, tile.x1 - tile.x0, tile.z1 - tile.z0, past ? addValley(sand) : sand, -0.08); // (past the edge the valley's painted city goes on over it, but for the ground under our own houses)
  openFloor(bed.geometry as THREE.PlaneGeometry, cx, cz); // (nothing but over the airport tunnel's ramps)
  yield 'roads';

  const kit = createRoadKit(b.res, (m) => b.nightGlow(m, 0, GROUND_NIGHT));
  // the roads next door that come up to the border, from the shared map of the pavement (a hand inside its straight edges, so nothing is cut that need not be)
  const atBorder = (x: number, z: number, r: number): boolean => x + cx < tile.x0 + BORDER_M + r || x + cx > tile.x1 - BORDER_M - r || z + cz < tile.z0 + BORDER_M + r || z + cz > tile.z1 - BORDER_M - r;
  const theirs = besideOwn(pavedLines([{ id: 'south', chunks: near }], [tile.x0, tile.z0, tile.x1, tile.z1]), shared.paved, cx, cz);
  const nextDoor = (x: number, z: number): boolean => atBorder(x, z, 0) && theirs(x, z);
  // the map's marked crossings, and the side roads' mouths the walkers cross where it marks none
  const marked = junctionPaint(laid, near, [tile.x0, tile.z0, tile.x1, tile.z1], cx, cz, nextDoor);
  yield 'junction paint';
  const mouths = crosswalks(laid, life.walkways.filter((w) => w.kind !== 'bridge'), life.lanes, cx, cz, marked);
  yield 'side crossings';
  // (nor is a curb drawn over the floor of a paved court)
  const cut = yield* clipSteps(laid, (x, z) => nextDoor(x, z) || inCourt(x + cx, z + cz), (x, z, r) => (!atBorder(x, z, r) || !shared.paved(x + cx, z + cz, r)) && !nearCourt(x + cx, z + cz, r));
  yield 'road clip';
  const streets = streetLines([{ id: 'south', chunks: near }], [tile.x0 - BORDER_M, tile.z0 - BORDER_M, tile.x1 + BORDER_M, tile.z1 + BORDER_M]);
  yield 'streets';
  const drawn = yield* openJunctions(cut, streets, [...marked, ...mouths], cx, cz);
  // the finished street ends its medians short of where the generator did, at a crossing: a post that stood on such an end moves back with it
  const onStreet = pavedNear(cut.parts);
  yield 'finished street';
  const stood = movePosts(posted, { x: cx, z: cz }, (x, z) => !onStreet(x, z, POST_ROOM) && stands(x, z), roadGrid(drawn, (m) => m === 'median' || m === 'sidewalk'));
  const roads = { ...stood, entities: [...stood.entities, ...onMasts] };
  yield 'posts on it';
  // stripStreet draws the lamps
  for (const m of roadMeshes({ ...drawn, parts: drawn.parts.filter((p) => p.material !== 'pole') }, kit, b.res)) b.add(m);
  yield 'meshes';

  // lamp heads, pools of light at night, and the signals, which cycle
  const furn = createFurniture(roads, b.res);
  for (const m of furn.meshes) b.add(m);
  for (const m of furn.glowing) b.nightGlow(m, 0.1, 3);
  for (const [lx, ly, lz] of furn.lamps) b.light(0xffd9a8, 7, 26, lx, ly, lz, 0);
  plantLightPools(b, furn.pools, ROAD_POOL);
  b.every((_dt, t) => furn.update(t));
  yield 'furniture';

  const placed = new Set(roads.parts.map((p) => p.id));
  b.raised.push(asMade.raised);
  for (const c of roads.colliders) {
    if (c.shape !== 'box' || !c.box || !placed.has(c.part)) continue;
    const [x, y, z, bw, bh, bd] = c.box;
    b.collider(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y, y + bh, bh > 1.5);
  }
  yield 'colliders';

  for (const set of bridges) {
    plantBridges(b, set, cx, cz);
    const [x0, x1, z0, z1] = set.zone;
    b.zone(set.name, x0 - cx, x1 - cx, z0 - cz, z1 - cz);
    yield 'bridges';
  }

  // palms down the planted medians, one every 16 m, as on the Boulevard further south; only where the finished street still has its median (they stood in the
  // middle of its junctions with Bellagio Drive and at the Wynn, 12-28)
  const palms = medianPalms(roads, 16, 3.5, keepOut, (x, z) => !blocked(x + cx, z + cz) && !paved(x, z, PALM_ROOM) && !onOwnGround(x + cx, z + cz), drawn);
  if (palms.length) {
    const mg = new Merger();
    let up = 0;
    for (const p of palms) {
      if (hidesSign(p.x + cx, p.z + cz)) continue;
      if (++up % 6 === 0) yield 'palms';
      if (p.seed % 10 < 6) fanPalmInto(mg, p.x, p.z, p.h + 2, p.seed, 0.2);
      else palmInto(mg, p.x, p.z, p.h, p.seed, 0.2);
      b.collider(p.x - 0.3, p.x + 0.3, p.z - 0.3, p.z + 0.3, 0, p.h, true);
    }
    layTurf(b, mg, medianLawns(palms), 0.2, (x, z, reach) => !paved(x, z, reach));
    adopt(b, yield* mg.flushing(b));
  }
  yield 'palms';

  const signs = blades(roads, near, cx, cz);
  const shrubs = medianShrubs(roads, keepOut, undefined, drawn).filter((s) => !paved(s.x, s.z, s.r + CURB_H) && !onOwnGround(s.x + cx, s.z + cz));
  const lights = lamps(roads, cx, cz);
  yield 'street plan';
  yield* plantStreet(b, spots, signs, shrubs, lights, [...marked, ...mouths], cx, cz);
  yield 'street';

  plantStops(b, stops);
  const plates = stops.map((s) => {
    const [tx, tz] = tangentOf(s);
    return { art: 'text:15161a:e0b54a:DEUCE', x: s.x + tx * 2.2 + s.nx * 0.45, y: 2.94, z: s.z + tz * 2.2 + s.nz * 0.45, nx: tx, nz: tz, w: 0.52, h: 0.22, sides: 2 as const, glow: 0.35 };
  });
  const boards = signMeshes([...stopSigns(stops), ...plates], b.res);
  for (const m of boards.meshes) b.add(m);
  for (const { material, glow } of boards.glowing) b.nightGlow(material, 0, glow);
  yield 'stops';

  // nobody walks through the resort fronts' planting, the lamp posts and signal masts, the curbs' posts and rails, or a landmark
  const posts = roads.entities.flatMap((e) => {
    const at = e.at as [number, number, number] | undefined;
    return at && (e.kind === 'pole' || e.kind === 'signal') ? [{ x: at[0], z: at[2], r: 0.25 }] : [];
  });
  const solids = [...PLANTING.flatMap(([, plan]) => plantSolids(plan)), ...posts, ...curbSolids(spots, cx, cz), ...fills.flatMap((f) => f.solids), ...standingIn(tile.x0, tile.z0, tile.x1, tile.z1)];
  // and nobody is in a traffic lane except on those crossings (a stop line, which has a length of its own, is not one)
  const crossings = [...marked, ...mouths].filter((s) => !s.len).map((s) => ({ x: s.x + cx, z: s.z + cz, w: s.w }));
  const driven = [...life.lanes, ...life.gaps].filter((l) => !onClosed(l.id, closed));
  const traffic = yield* trafficSteps({ id: tile.id, lanes: past ? past.driven(driven) : driven, ...laneMap(near, life), box: [tile.x0, tile.z0, tile.x1, tile.z1], ...(past ? { exit: past.exit } : {}) });
  // and the people on the LINQ Promenade and on BLVD's roof
  const rounds = [...PROMENADE_ROUNDS.map((r) => ({ ...r, y: 0 })), ...ROOF_ROUNDS.map((points) => ({ points, width: 1.1, y: DECK, density: 17 }))]
    .map((r, i) => ({ ...r, id: `${tile.id}/round#${i}`, kind: 'plaza' as const, points: [...r.points], flow: 0 as const }))
    .filter(({ points: [x, z] }) => x >= tile.x0 && x < tile.x1 && z >= tile.z0 && z < tile.z1);
  const over = crossingWalks(roads, near, [tile.x0, tile.z0, tile.x1, tile.z1], cx, cz, (x, z) => R.y(x, z) + CURB_H);
  yield 'walks over';
  const beside = yield* onSidewalkSteps(closed.size ? life.walkways.filter((w) => !onClosed(w.id, closed)) : life.walkways, drawn, cx, cz);
  const steered = yield* steerSteps([...beside, ...over], solids, life.lanes);
  yield 'walks steered';
  const walkways = offLanes(steered, [...life.lanes, ...noWalk], crossings); // (`noWalk`: strips nobody walks on either)
  yield 'walks';
  plantLife(b, { walkways: [...walkways, ...rounds], traffic });
  yield 'life';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const south = await registerS1(registry);
  const ids = STRIP_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return [...south, ...ids];
  await ensureTerrain({ minX: Math.min(...STRIP_TILES.map((t) => t.x0)), minZ: Math.min(...STRIP_TILES.map((t) => t.z0)), maxX: Math.max(...STRIP_TILES.map((t) => t.x1)), maxZ: Math.max(...STRIP_TILES.map((t) => t.z1)) });
  const sets = await chunks();
  const shared = await lanes();
  const closed = new Set((await edgeRoads()).closed);
  for (const tile of STRIP_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: ROADS_NEAR,
      estimate: { vertices: 30000, geometryMB: 2, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, closed),
    });
  }
  return [...south, ...ids];
}
