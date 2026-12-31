// S1: Las Vegas Boulevard South from Mandalay Bay Rd to the I-215 crossing, 2.1 miles, built at true scale from OpenStreetMap by the shared road
// generator (src/world/roadGen.ts), painted by the road kit (src/world/roadKit.ts). World frame: FRAMES.md (x = -8 + E mi, z = 3,644 - N mi).
//
// Four districts of about half a mile each, one group at each district's own origin, so every float32 vertex is a small number (address.ts).
// A district is a pure function of (id, version, seed) and the committed OSM chunks; the generator reads no clock and no random stream.
//
// Lab entry until the real-map flag lands (streaming PR 5b): `?district=s1` registers them. They are far from the compressed Strip, so a
// normal visit loads nothing and no existing view changes.
import { offLanes, steerSteps } from '../world/resortFronts.ts';
import { standingIn } from './landmarkSolids.ts';
import * as THREE from 'three';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import * as R from '../world/realScale.ts';
import { buildDistrict } from '../world/roadGen.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import { createFurniture, createRoadKit, roadMeshes } from '../world/roadKit.ts';
import { plantLife } from '../world/districtLife.ts';
import { laneMap } from '../world/laneMap.ts';
import { trafficSteps } from '../world/realTraffic.ts';
import { pathsOf } from '../world/roadgen/paths.ts';
import { pavedNear } from '../world/roadgen/paved.ts';
import { movePosts, nearestSpot, pairPosts } from './verge.ts';
import { withAddedLots } from './addedLots.ts';
import { parkLotCars, standsNear } from './stripLotCars.ts';
import { ROADS_NEAR } from './seenFrom.ts';
import { clipAcross, clipSteps, onSidewalkSteps, roadGrid } from './stripClip.ts';
import { openJunctions } from './openJunctions.ts';
import { pavedLines, streetLines } from '../world/roadgen/build.ts';
import { besideOwn } from './pavement.ts';
import type { LifePaths } from '../world/roadgen/paths.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS, UNDERSIDE_GLOW, createFrontageMaterials, frontageMeshes, signMeshes } from '../world/buildingKit.ts';
import { paintLawns } from '../world/stripGround.ts';
import { courseAt } from '../world/golfCourses.ts';
import { S1_EXCLUDE, frontageOf, splitCartPaths } from './s1Frontage.ts';
import { medianLawns, medianPalms, nearTracks, onRoadSurface, turfOf, withoutPolesIn, type Rect } from './s1Median.ts';
import { layTurf } from './medianTurf.ts';
import { GAUGE_M } from '../world/roadgen/consts.ts';
import { paintStripes, plantBeds } from './stripStreet.ts';
import { medianShrubs } from './stripStreetPlan.ts';
import { crossingWalks, crosswalks, junctionPaint } from './stripCrossings.ts';
import { CURB_H } from '../world/roadgen/consts.ts';
import { adopt, buildSignPark, signParkKeepOut, signWalkKeepOut } from './s1Welcome.ts';
import { ROAD_POOL, plantLightPools } from './s1Pools.ts';
import { treesIn } from './s1TreeSelect.ts';
import { plantTrees } from './s1Trees.ts';
import { partyStreet } from '../realMap/newYearClock.ts';
import { underRail } from '../realMap/railLines.ts';
import { closeBoulevard, partyGates } from '../realMap/streetParty.ts';
import { plantGates } from './partyEnds.ts';
import { pinsIn, stopSigns, stopsIn } from './s1StopSelect.ts';
import { plantPins, plantStops } from './s1Stops.ts';
import { lotLampsIn } from './s1LotSelect.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { shifted } from './shifted.ts';
import { withOwner } from '../world/ownership.ts';
import { WELCOME_ISLAND, WELCOME_SIGN_STRIP_Z, buildWelcomeSign } from '../world/welcomeSign.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { fanPalmInto } from './s1FanPalm.ts';
import type { CartPath } from './s1Frontage.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { districtSteps, netOfSteps } from '../world/roadgen/build.ts';
import type { BuildInput } from '../world/roadgen/types.ts';
import { nameSignMesh } from '../world/nameSignsPaint.ts';
import { NAMES_GLOW, hangNames, surroundings } from './streetNames.ts';
import { guideSigns } from './exitSignPlan.ts';
import { hangGuides } from './exitSigns.ts';

/** Only the six one-mile cells S1 reads; vite makes one lazy chunk of each, so the other 83 are not deployed with the game. */
const CHUNKS = import.meta.glob('../../data/osm/chunks/south/e{-01,+00}_n{-02,-01,+00}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

/** x runs -460 to 440 (the Boulevard is at -8; side streets, lots and the frontage depth), z in these bands: Mandalay Bay Rd to just north of I-215. */
export const S1_X: [number, number] = [-460, 440];
export const S1_Z = [2300, 3165, 4030, 4895, 5700] as const;
/** The Welcome sign stands in the Boulevard's median at (-8, 3644) (FRAMES.md); it belongs to the third district. */
/** Height of the planted median above the carriageways (roadgen's curb), which everything standing in it is lifted by. */
const MEDIAN_TOP = 0.2;
export const WELCOME_SIGN_AT = { x: -8, z: 3644 } as const;
export const S1_IDS = ['s1-boulevard-1', 's1-boulevard-2', 's1-boulevard-3', 's1-boulevard-4'] as const;

/** The same six cells of buildings and ground cover (scripts/osm-areas.mjs). */
const AREAS = import.meta.glob('../../data/osm/areas/south/e{-01,+00}_n{-02,-01,+00}.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

export interface S1Data {
  roads: Chunk[];
  areas: AreaChunk[];
  /** Golf cart paths: private service ways inside a golf course. They are paths (2.4 m of concrete), not roads, so the road generator never sees them. */
  paths: CartPath[];
}

let loaded: Promise<S1Data> | null = null;
function chunks(): Promise<S1Data> {
  loaded ??= Promise.all([Promise.all(Object.keys(CHUNKS).sort().map((k) => CHUNKS[k]())), Promise.all(Object.keys(AREAS).sort().map((k) => AREAS[k]()))]).then(([roads, areas]) => ({ ...splitCartPaths(roads, areas), areas: withAddedLots(areas) }));
  return loaded;
}

/** The Boulevard's walks are mapped as ways of their own (sidewalk:right=separate), which the chunks don't carry: they are drawn beside the road. */
const walked = new WeakMap<Chunk[], Chunk[]>();
function withWalks(sets: Chunk[]): Chunk[] {
  const had = walked.get(sets);
  if (had) return had;
  const made = sets.map((c) => ({ ...c, ways: c.ways.map((w) => (w.tags.name === 'South Las Vegas Boulevard' && w.tags['sidewalk:right'] === 'separate' ? { ...w, tags: { ...w.tags, 'sidewalk:right': 'yes' } } : w)) }));
  walked.set(sets, made);
  return made;
}

/** The generated road data of one S1 district (no three.js: the lab and the tests read it too). Walks, curbs and medians stop where a road crosses them. */
export const roadsOf = (index: number, sets: Chunk[]): District => clipAcross(buildDistrict(planOf(index, sets)));

function planOf(index: number, sets: Chunk[]): BuildInput {
  const z0 = S1_Z[index];
  const z1 = S1_Z[index + 1];
  const cx = (S1_X[0] + S1_X[1]) / 2;
  const cz = (z0 + z1) / 2;
  return { id: S1_IDS[index], sets: [{ id: 'south', chunks: withWalks(sets) }], cut: [S1_X[0], z0, S1_X[1], z1], ground: { y: R.y }, origin: { x: cx, z: cz }, signs: false };
}

/** The walkways and lanes of one S1 district (no three.js): the same chunks and the same cut as `roadsOf`, so the people stand on the sidewalks it draws and the cars drive in its lanes. */
export const lifeOf = (index: number, sets: Chunk[]): LifePaths => pathsOf({ sets: [{ id: 'south', chunks: withWalks(sets) }], cut: [S1_X[0], S1_Z[index], S1_X[1], S1_Z[index + 1]], ground: { y: R.y } });

/** Tan desert under the district until the terrain PR (streaming PR 11) brings the real ground: a flat quad, grain from a hash, not Math.random. */
function desertTexture(b: DistrictBuilder): THREE.Texture {
  const canvas = b.res.canvas(256, 256);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      let h = (Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b)) >>> 0;
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
      const n = ((h ^ (h >>> 13)) >>> 0) / 4294967296;
      const i = (y * 256 + x) * 4;
      img.data[i] = 176 + (n - 0.5) * 26;
      img.data[i + 1] = 158 + (n - 0.5) * 24;
      img.data[i + 2] = 124 + (n - 0.5) * 20;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function* buildBoulevard(b: DistrictBuilder, index: number, data: S1Data, road: Lanes): Generator<string, void, void> {
  const w = S1_X[1] - S1_X[0];
  const d = S1_Z[index + 1] - S1_Z[index];
  const ground = desertTexture(b);
  ground.repeat.set(w / 12, d / 12);
  b.floor(0, 0, w, d, addGroundDetail(b.res.material(new THREE.MeshStandardMaterial({ map: ground, roughness: 1, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_UNITS })), { kind: 'dirt' }), -0.04);
  b.zone('Las Vegas Boulevard South', -w / 2, w / 2, -d / 2, d / 2);
  yield 'ground';
  // (the roads round it first, an area a step: asked for one by one further down they were a quarter of a second at once, and pushed this block's own network out of the few that are kept)
  yield* road.ready(S1_X[0], S1_X[1], S1_Z[index], S1_Z[index + 1]);

  const cx0 = (S1_X[0] + S1_X[1]) / 2;
  const cz0 = (S1_Z[index] + S1_Z[index + 1]) / 2;
  const signHere = WELCOME_SIGN_AT.z >= S1_Z[index] && WELCOME_SIGN_AT.z < S1_Z[index + 1];
  const net = yield* netOfSteps([{ id: 'south', chunks: withWalks(data.roads) }]); // (kept: the plan and the lanes both start from it)
  yield 'road network';
  const plan = yield* districtSteps(planOf(index, data.roads));
  yield 'road plan';
  const border = (x: number, z: number, r = 0): boolean => Math.abs(x) > w / 2 - 26 - r || Math.abs(z) > d / 2 - 26 - r;
  const theirs = besideOwn(pavedLines([{ id: 'south', chunks: withWalks(data.roads) }], [S1_X[0], S1_Z[index], S1_X[1], S1_Z[index + 1]]), road.paved, cx0, cz0);
  const nextDoor = (x: number, z: number): boolean => border(x, z) && theirs(x, z);
  const generated = yield* clipSteps(plan, nextDoor, (x, z, r) => !border(x, z, r) || !road.paved(x + cx0, z + cz0, r));
  yield 'road clip';
  const lines = streetLines([{ id: 'south', chunks: withWalks(data.roads) }], [S1_X[0] - 26, S1_Z[index] - 26, S1_X[1] + 26, S1_Z[index + 1] + 26]);
  yield 'streets';
  // the median's lamp row runs straight through the sign's walk: those poles are left out (the sign file lights it itself)
  const walked = signHere ? withoutPolesIn(generated, signWalkKeepOut(WELCOME_SIGN_AT.x - cx0, WELCOME_SIGN_AT.z - cz0), { x: cx0, z: cz0 }) : generated;
  // no lamp post or signal mast standing in a driving lane, or anywhere on the pavement (district-local; a post's middle 0.3 m off it)
  const own = pavedNear(generated.parts);
  const paved = (x: number, z: number, reach: number): boolean => own(x, z, reach) || road.paved(x + cx0, z + cz0, reach);
  // a lamp post moves to the nearest walk or median instead, not into the sign's walk
  const inSign = signHere ? signWalkKeepOut(WELCOME_SIGN_AT.x - cx0, WELCOME_SIGN_AT.z - cz0) : null;
  const stands = (x: number, z: number): boolean => !road.blocks(x + cx0, z + cz0, 0) && !underRail(x + cx0, z + cz0, 11) && !paved(x, z, 0.3) && !(inSign && x >= inSign.x0 && x <= inSign.x1 && z >= inSign.z0 && z <= inSign.z1);
  const moved = pairPosts(movePosts(walked, { x: cx0, z: cz0 }, stands, roadGrid(walked, (m) => m === 'median' || m === 'sidewalk')));
  yield 'posts moved';
  const roads = moved.entities.reduce((d, e) => {
    const at = e.at as [number, number, number] | undefined;
    if (!at || e.kind !== 'signal' || !(road.blocks(at[0], at[2], 0) || underRail(at[0], at[2], 11) || paved(at[0] - cx0, at[2] - cz0, 0.3))) return d;
    return withoutPolesIn(d, { x0: at[0] - cx0 - 0.05, x1: at[0] - cx0 + 0.05, z0: at[2] - cz0 - 0.05, z1: at[2] - cz0 + 0.05 }, { x: cx0, z: cz0 });
  }, moved);
  yield 'roads';

  const kit = createRoadKit(b.res, (m) => b.nightGlow(m, 0, GROUND_NIGHT));
  // the paint: the crossings the map marks with their stop lines, and the side roads' mouths the walkers cross where it marks none
  const life = lifeOf(index, data.roads);
  yield 'paths';
  const near = withWalks(data.roads);
  const cut: [number, number, number, number] = [S1_X[0], S1_Z[index], S1_X[1], S1_Z[index + 1]];
  const marked = junctionPaint(generated, near, cut, cx0, cz0, nextDoor);
  yield 'junction paint';
  const mouths = crosswalks(generated, life.walkways, life.lanes, cx0, cz0, marked);
  yield 'side crossings';
  const stripes = [...marked, ...mouths];
  const drawn = yield* openJunctions(roads, lines, stripes, cx0, cz0);
  for (const m of roadMeshes(drawn, kit, b.res)) {
    m.userData.road = true; // laneOpenings.ts leaves the road itself alone
    b.add(m);
  }
  const paint = new Merger();
  paintStripes(b, paint, stripes, cx0, cz0);
  for (const m of paint.flush(b)) {
    m.castShadow = false;
    m.userData.road = true;
    adopt(b, [m]);
  }
  yield 'meshes';

  // lit furniture: the glowing lamp heads (and a light on each, off by day) and the signals, which cycle
  const furn = createFurniture(roads, b.res);
  for (const m of furn.meshes) {
    m.userData.road = true;
    b.add(m);
  }
  for (const m of furn.glowing) b.nightGlow(m, 0.1, 3);
  for (const [lx, ly, lz] of furn.lamps) b.light(0xffd9a8, 7, 26, lx, ly, lz, 0);
  plantLightPools(b, furn.pools, ROAD_POOL);
  b.every((_dt, t) => furn.update(t));
  yield 'furniture';

  // Poles and signal posts are solid; flat bands (road, curb, sidewalk) are the ground and need no collider.
  const placed = new Set(roads.parts.map((p) => p.id));
  b.raised.push(walked.raised);
  for (const c of roads.colliders) {
    if (c.shape !== 'box' || !c.box || !placed.has(c.part)) continue;
    const [x, y, z, bw, bh, bd] = c.box;
    b.collider(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y, y + bh, bh > 1.5);
  }
  yield 'colliders';

  const z0 = S1_Z[index];
  const z1 = S1_Z[index + 1];
  const cx = (S1_X[0] + S1_X[1]) / 2;
  const cz = (z0 + z1) / 2;
  const onRoad = onRoadSurface(roads); // built once: the ground cover under the road, then the trees off it
  const front = frontageOf({ x0: S1_X[0], x1: S1_X[1], z0, z1 }, { x: cx, z: cz }, data.areas, data.paths, undefined, onRoad);
  yield 'frontage';
  const o: [number, number] = [cx, cz];
  const box = { x0: S1_X[0], x1: S1_X[1], z0, z1 };
  const names = nameSignMesh(yield* hangNames(b, front.parts, front.named, o, surroundings(data.areas.flatMap((c) => c.areas), box, o, road, () => false)), b.res);
  if (names) {
    b.add(names.mesh);
    b.nightGlow(names.material, 0, NAMES_GLOW);
  }
  yield 'names';
  const mats = createFrontageMaterials(b.res);
  yield* paintLawns();
  for (const m of frontageMeshes(front.parts, mats, b.res)) {
    b.add(m);
    yield 'frontage mesh'; // (a surface nobody has used yet paints its picture first)
  }
  for (const m of mats.glowing) b.nightGlow(m, 0, m.map ? 1.15 : UNDERSIDE_GLOW);
  for (const m of mats.lamps) b.nightGlow(m, 0, GROUND_NIGHT);
  const tile = { x0: S1_X[0], x1: S1_X[1], z0, z1 };
  const stops = stopsIn(tile, { x: cx, z: cz }, data.areas, data.roads);
  yield 'stop signs';
  const sg = signMeshes([...front.signs, ...stopSigns(stops)], b.res);
  for (const m of sg.meshes) b.add(m);
  for (const g of sg.glowing) b.nightGlow(g.material, 0, g.glow);
  yield 'frontage meshes';
  const guides = guideSigns(net, { ...tile, id: S1_IDS[index] }, (x, z, room) => !road.blocks(x, z, 0.1) && !paved(x - cx0, z - cz0, room));
  if (guides.length) yield* hangGuides(b, guides);
  for (const c of front.colliders) b.collider(c.box[0], c.box[1], c.box[2], c.box[3], c.from ?? 0, c.top, true);
  yield 'frontage colliders';

  // palms down the planted median, one every 16 m: six in ten California fan palms (s1FanPalm.ts), the rest the Strip's Canary-style palm; each solid
  const hasSign = WELCOME_SIGN_AT.z >= z0 && WELCOME_SIGN_AT.z < z1;
  const sx = WELCOME_SIGN_AT.x - cx;
  const sz = WELCOME_SIGN_AT.z - cz;
  const onTracks = nearTracks(roads, { x: cx, z: cz });
  const signPark: Rect[] = hasSign ? [signParkKeepOut(sx, sz)] : [];
  const palms = medianPalms(roads, 16, 3.5, signPark, (x, z) => !road.blocks(x + cx, z + cz, 0.3) && !underRail(x + cx, z + cz, 12, 2.8) && !paved(x, z, 0.75) && !onTracks(x, z, 1), drawn);
  yield 'palms placed';
  if (palms.length) {
    const mg = new Merger();
    let up = 0;
    for (const p of palms) {
      if (++up % 6 === 0) yield 'palms';
      if (p.seed % 10 < 6) fanPalmInto(mg, p.x, p.z, p.h + 2, p.seed, 0.2);
      else palmInto(mg, p.x, p.z, p.h, p.seed, 0.2);
      b.collider(p.x - 0.3, p.x + 0.3, p.z - 0.3, p.z + 0.3, 0, p.h, true);
    }
    // strips of turf between the palms of a row, on the crushed rock
    layTurf(b, mg, turfOf(medianLawns(palms), (x, z, reach) => !paved(x, z, reach) && !onTracks(x, z, reach)), MEDIAN_TOP);
    adopt(b, yield* mg.flushing(b));
  }
  yield 'palms';

  // the railroad goes on over the median between the two carriageways, in concrete planks as in the picture of the crossing
  const inMedian = roadGrid(roads, (m) => m === 'median');
  const tracks = roads.entities.filter((e) => e.kind === 'rail' && !e.deck);
  if (tracks.length) {
    const mg = new Merger();
    const plank = b.res.material(new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.95 }));
    const steel = b.res.material(new THREE.MeshStandardMaterial({ color: 0xc9c9cd, roughness: 0.5, metalness: 0.8 }));
    const STEP = 0.8;
    for (const e of tracks) {
      const line = e.centre as Array<[number, number, number]>;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = [line[i - 1][0] - cx, line[i - 1][2] - cz];
        const [dx, dz] = [line[i][0] - cx - ax, line[i][2] - cz - az];
        const len = Math.hypot(dx, dz);
        const yaw = -Math.atan2(dz, dx);
        for (let s = STEP / 2; s < len; s += STEP) {
          const [x, z] = [ax + (dx * s) / len, az + (dz * s) / len];
          if (!inMedian(x, z)) continue;
          mg.box(plank, x, MEDIAN_TOP - 0.02, z, STEP, 0.1, 2.9, yaw);
          for (const o of [-GAUGE_M / 2, GAUGE_M / 2]) mg.box(steel, x - (dz / len) * o, MEDIAN_TOP + 0.01, z + (dx / len) * o, STEP, 0.1, 0.08, yaw);
        }
      }
    }
    adopt(b, mg.flush(b));
  }
  yield 'railroad';

  // and between them shrubs, agaves and bunch grass, as on the rest of the Boulevard; the Welcome sign's bed has its own
  plantBeds(b, medianShrubs(roads, signPark, 3.2, drawn).filter((s) => !paved(s.x, s.z, s.r + 0.15) && !onTracks(s.x, s.z, s.r) && !underRail(s.x + cx, s.z + cz, 2, s.r)));
  yield 'median planting';

  // the trees OpenStreetMap has here, where it has them (palms or broadleaf: s1TreeSelect.ts)
  const trees = treesIn(tile, { x: cx, z: cz }, data.areas, hasSign ? [signParkKeepOut(sx, sz)] : [], onRoad).filter((t) => !road.blocks(t.x + cx, t.z + cz, 0.3) && !road.underDeck(t.x + cx, t.z + cz, t.h) && !underRail(t.x + cx, t.z + cz, 12, 1) && !paved(t.x, t.z, 0.45));
  yield* plantTrees(b, trees);
  yield 'trees';

  // the RTC bus stops (shelter, bench and bin where OpenStreetMap says so) and the golf flags on the greens
  plantStops(b, stops);
  plantPins(b, pinsIn(tile, { x: cx, z: cz }, data.areas).filter((p) => !courseAt(p.x + cx, p.z + cz)));
  yield 'stops';

  // every lot of 600 m2 or more is lit by a grid of tall poles (s1LotSelect.ts)
  const lotLamps = lotLampsIn(tile, { x: cx, z: cz }, data.areas).flatMap((l) => {
    // a lot lamp on an aisle moves off it, to between the rows
    const spot = nearestSpot(l.x, l.z, (x, z) => !road.blocks(x + cx, z + cz, 0.2) && !underRail(x + cx, z + cz, 9, 1.9) && !paved(x, z, 0.35));
    return spot ? [{ ...l, x: spot[0], z: spot[1] }] : [];
  });
  plantLotLamps(b, lotLamps);
  yield 'lot lamps';

  // and cars in them, off the aisles and clear of the trees and the trains' columns
  const free = (x: number, z: number): boolean => !road.blocks(x + cx, z + cz, 0.3) && !paved(x, z, 0.3) && !underRail(x + cx, z + cz, 99, 1.5);
  yield* parkLotCars(b, tile, { x: cx, z: cz }, data.areas, lotLamps, [...trees.map((q) => ({ x: q.x, z: q.z, radius: 0.8 })), ...standsNear(tile, { x: cx, z: cz })], (a, x, z) => !S1_EXCLUDE.some((e) => e.test(a, x, z)), free);

  // people on the sidewalks (world/districtLife.ts) and cars in the lanes (world/realTraffic.ts); `?life=off` leaves them out
  const traffic = yield* trafficSteps({ id: S1_IDS[index], lanes: [...life.lanes, ...life.gaps], ...laneMap(data.roads, life), box: [S1_X[0], S1_Z[index], S1_X[1], S1_Z[index + 1]] });
  const beside = yield* onSidewalkSteps(life.walkways, generated, cx0, cz0);
  // and over the crossings at the lights, clear of the posts; nobody is in a traffic lane except on that paint (a stop line, which has a length of its own, is not a crossing)
  const posts = roads.entities.flatMap((e) => {
    const at = e.at as [number, number, number] | undefined;
    return at && (e.kind === 'pole' || e.kind === 'signal') ? [{ x: at[0], z: at[2], r: 0.25 }] : [];
  });
  // (nor through what is built along the street)
  const solid = [...posts, ...standingIn(S1_X[0], S1_Z[index], S1_X[1], S1_Z[index + 1])];
  const past = yield* steerSteps(beside, solid, life.lanes);
  const over = yield* steerSteps(crossingWalks(generated, near, cut, cx0, cz0, (x, z) => R.y(x, z) + CURB_H), solid, life.lanes);
  yield 'walks over';
  const crossings = stripes.filter((s) => !s.len).map((s) => ({ x: s.x + cx0, z: s.z + cz0, w: s.w }));
  const walkways = offLanes([...past, ...over], life.lanes, crossings);
  yield 'walks off the lanes';
  const party = partyStreet(location.search) ? closeBoulevard(traffic) : [];
  if (party.length) plantGates(b, partyGates(traffic), b.frame.x, b.frame.z);
  plantLife(b, { walkways: [...walkways, ...party], traffic });
  yield 'life';

  if (hasSign) {
    // the sign was built for the compressed Strip (origin on the Boulevard, z 907.3): shift it to its real place, without the people (the streamed builder refuses them)
    yield* buildSignPark(b, sx, sz, MEDIAN_TOP);
    // the sign's textures and materials belong to this district's scope, so unloading frees them (world/ownership.ts)
    withOwner({ texture: (t) => b.res.texture(t), material: (m) => b.res.material(m) }, () => buildWelcomeSign(shifted(b, { dx: sx, dz: sz - WELCOME_SIGN_STRIP_Z, dy: MEDIAN_TOP }), { people: false, centrePalms: false, asItStands: true }));
    // he walks on the island and its lot, not 9 in into them (a low solid is a floor to him, and cars roll over it)
    const { x0, x1, z0, z1, top } = WELCOME_ISLAND;
    b.collider(sx + x0, sx + x1, sz + z0 - WELCOME_SIGN_STRIP_Z, sz + z1 - WELCOME_SIGN_STRIP_Z, 0, MEDIAN_TOP + top);
    yield 'welcome sign';
  }
}

/** The hero loader's entry (src/streaming/heroLoader.ts: `?district=s1` finds this file by its name prefix): registers the four S1 districts. Loads the twelve chunk files first (about 1.5 MB of JSON), so the builds themselves are synchronous. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(S1_IDS[0])) return [...S1_IDS]; // S2 registers S1 too (it needs the streets east of x -460)
  await ensureTerrain({ minX: S1_X[0], minZ: S1_Z[0], maxX: S1_X[1], maxZ: S1_Z[S1_Z.length - 1] }); // `?terrain=` only: the ground under the four districts, before they exist
  const data = await chunks();
  const road = await lanes();
  const ids: string[] = [];
  for (let i = 0; i < S1_IDS.length; i++) {
    const z0 = S1_Z[i];
    const z1 = S1_Z[i + 1];
    registry.add({
      id: S1_IDS[i],
      bounds: { minX: S1_X[0], maxX: S1_X[1], minZ: z0, maxZ: z1 },
      origin: { x: (S1_X[0] + S1_X[1]) / 2, z: (z0 + z1) / 2 },
      version: 1,
      ground: true,
      near: ROADS_NEAR,
      estimate: { vertices: 25000, geometryMB: 2, canvasMB: 1 },
      build: function* (b) {
        yield* buildBoulevard(b, i, data, road);
        yield* road.keepClear(b);
      },
    });
    ids.push(S1_IDS[i]);
  }
  return ids;
}
