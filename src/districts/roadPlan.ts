// What a street block of the true-size map is made of, worked out from the map alone: lanes, asphalt, curbs, medians, crossings, posts, lamps, palms, signs, the traffic's
// lanes and the walks. Nothing here draws, so it runs on another core (roadWorker.ts, asked by roadPlanner.ts) while the game goes on; it was two thirds of what a street
// cost to build. stripRoads.district.ts draws it. Everything in a `RoadPlan` is plain data: it is handed from one core to the other (`sent`, `received`).
import * as R from '../world/realScale.ts';
import { buildDistrict } from '../world/roadGen.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import { CURB_H } from '../world/roadgen/consts.ts';
import { laneMap } from '../world/laneMap.ts';
import { pathsOf } from '../world/roadgen/paths.ts';
import type { LifePaths } from '../world/roadgen/paths.ts';
import { pavedNear } from '../world/roadgen/paved.ts';
import { netOf, pavedLines, streetLines } from '../world/roadgen/build.ts';
import { besideOwn } from './pavement.ts';
import { roadUnderlay } from './roadUnderlay.ts';
import { atResortFronts, inTheWalk, plantSolids, offLanes, steerSteps } from '../world/resortFronts.ts';
import type { MetaWalkwayInput } from '../streaming/paths.ts';
import { tileGraphSteps } from '../streaming/laneGraph.ts';
import type { TileGraph, TileInput } from '../streaming/laneGraph.ts';
import { flatten, relink } from '../streaming/laneGraphMail.ts';
import type { FlatGraph } from '../streaming/laneGraphMail.ts';
import { PLANTING } from './plantingPlan.ts';
import { standingIn } from './landmarkSolids.ts';
import { DECK, ROOF_ROUNDS } from './heroBlvdPlan.ts';
import { PROMENADE_ROUNDS } from './heroLinqPlan.ts';
import { medianLawns, medianPalms, turfOf, withoutPolesIn } from './s1Median.ts';
import type { Palm, Turf } from './s1Median.ts';
import { boundsOf, BRIDGE_SETS, bridgeKeepOut, DECK_TOP, frameOf } from './stripBridgePlan.ts';
import type { BridgeSet } from './stripBridgePlan.ts';
import { clipSteps, curbSpots, onSidewalkSteps, roadGrid } from './stripClip.ts';
import type { CurbSpot } from './stripClip.ts';
import type { Lanes } from './laneClear.ts';
import { inALane } from './laneNear.ts';
import { movePosts, pairPosts } from './verge.ts';
import { localChunks } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';
import { signalLamps } from './signalLamps.ts';
import { curbStops, stopFootprint } from './deuceStopFit.ts';
import type { PlacedStop } from './deuceStopFit.ts';
import { DEUCE_STOPS_REAL } from '../realMap/deuceStops.ts';
import { underRail } from '../realMap/railLines.ts';
import { closeBoulevard, partyGates } from '../realMap/streetParty.ts';
import type { Gate } from '../realMap/streetParty.ts';
import { VALLEY_ROOFS } from '../metro/valleyIds.ts';
import { blades, curbLamps, curbSolids, lamps, medianShrubs } from './stripStreetPlan.ts';
import type { Blade, Lamp, Shrub } from './stripStreetPlan.ts';
import { nearDeck } from './decks.ts';
import { openJunctions } from './openJunctions.ts';
import { hydrantSpots, inWall, junctionsOf } from './hydrantPlan.ts';
import type { HydrantSpot } from '../world/hydrants.ts';
import { guideSigns } from './exitSignPlan.ts';
import type { GuideSign } from './exitSignPlan.ts';
import { inCourt, nearCourt } from './openCourts.ts';
import { onOwnGround } from './ownGround.ts';
import { crossingWalks, crosswalks, junctionPaint } from './stripCrossings.ts';
import type { Stripe } from './stripCrossings.ts';

export interface PlanOptions {
  /** A square of the city round the hand-built map (src/metro/): no posts along its curbs, those are the Strip's. */
  valley?: boolean;
  /** False with `?life=off`: nobody drives. */
  life?: boolean;
  /** The Boulevard is closed to cars tonight. */
  party?: boolean;
}

export interface RoadPlan {
  raised: District['raised'];
  /** All of it but what is drawn: the posts, lamps and signals. */
  entities: District['entities'];
  /** What stops Lou, [min x, max x, min z, max z, from, to] each. */
  boxes: Array<[number, number, number, number, number, number]>;
  drawn: District;
  /** Plain asphalt under the streets (roadUnderlay.ts). */
  under: District['parts'][number];
  stripes: Stripe[];
  stops: PlacedStop[];
  spots: CurbSpot[];
  palms: Palm[];
  turf: Turf[];
  signs: Blade[];
  shrubs: Shrub[];
  posted: Lamp[];
  hydrants: HydrantSpot[];
  /** The green signs over the freeway. */
  guides: GuideSign[];
  traffic: TileGraph | undefined;
  walkways: MetaWalkwayInput[];
  gates: Gate[];
}
/** A plan on its way: its traffic's lanes as flat lists. */
export type SentPlan = Omit<RoadPlan, 'traffic'> & { traffic: FlatGraph | undefined };
/** With what is handed over whole, so that it is not copied: the geometry. */
export function sent(plan: RoadPlan): { plan: SentPlan; transfer: ArrayBuffer[] } {
  const transfer = new Set([...plan.drawn.parts, plan.under].flatMap((p) => [p.positions.buffer, p.uvs.buffer, p.indices.buffer] as ArrayBuffer[]));
  return { plan: { ...plan, traffic: plan.traffic && flatten(plan.traffic) }, transfer: [...transfer] };
}
export const received = (plan: SentPlan): RoadPlan => ({ ...plan, traffic: plan.traffic && relink(plan.traffic) });

/** A post's middle stays this far from the pavement (half its width and a curb's), and a palm's this far (it needs soil). */
const POST_ROOM = 0.3;
const PALM_ROOM = 0.75;

export function roadsOf(tile: StripTile, sets: Chunk[]): District {
  const origin = { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 };
  return buildDistrict({ id: tile.id, sets: [{ id: 'south', chunks: localChunks(tile, sets) }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y }, origin, signs: false });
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

/** The lanes the traffic drives in, a slice at a time. */
function* carsOf(input: TileInput): Generator<string, TileGraph, void> {
  const steps = tileGraphSteps(input);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
    yield 'traffic';
  }
}

/** (The airport's tiles are planned with it too.) */
export function* planRoads(tile: StripTile, sets: Chunk[], shared: Lanes, { valley = false, life: alive = true, party = false }: PlanOptions = {}): Generator<string, RoadPlan, void> {
  const cx = (tile.x0 + tile.x1) / 2;
  const cz = (tile.z0 + tile.z1) / 2;
  const bridges = bridgesOn(tile);
  const keepOut = bridges.flatMap((set) => bridgeKeepOut(set, cx, cz));
  if (valley) for (const [x0, x1, z0, z1] of VALLEY_ROOFS) if (x1 > tile.x0 && x0 < tile.x1 && z1 > tile.z0 && z0 < tile.z1) keepOut.push({ x0: x0 - cx, x1: x1 - cx, z0: z0 - cz, z1: z1 - cz });
  const net = netOf([{ id: 'south', chunks: localChunks(tile, sets) }]); // (kept: the lanes, the plan and the paving all start from it)
  yield 'road network';
  // out there every street is next to a tile nobody has built yet, so what they share is worked out here and not in the middle of another step
  if (valley) yield* shared.ready(tile.x0, tile.x1, tile.z0, tile.z1);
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
  const spots = curbs.map((s) => (s.post && (valley || blocked(s.x + cx, s.z + cz) || paved(s.x, s.z, POST_ROOM)) ? { ...s, post: false } : s));
  yield 'curb posts';
  // a curb lamp stands a step behind its post, which may be on the next road: then it moves like the others
  const behind = movePosts({ ...standing, entities: curbLamps(spots, cx, cz), parts: [], colliders: [] }, { x: cx, z: cz }, stands, raised).entities;
  const placedPosts = { ...standing, entities: [...standing.entities, ...behind] };
  const onMasts = signalLamps(standing, nearDeck);
  const laid = { ...placedPosts, entities: [...placedPosts.entities, ...onMasts] };
  yield 'roads';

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
  const stood = pairPosts(movePosts(placedPosts, { x: cx, z: cz }, (x, z) => !onStreet(x, z, POST_ROOM) && stands(x, z), roadGrid(drawn, (m) => m === 'median' || m === 'sidewalk')), onMasts);
  const roads = { ...stood, entities: [...stood.entities, ...onMasts] };
  yield 'posts on it';
  const placed = new Set(roads.parts.map((p) => p.id));
  const boxes = roads.colliders.flatMap((c): RoadPlan['boxes'] => {
    if (c.shape !== 'box' || !c.box || !placed.has(c.part)) return [];
    const [x, y, z, bw, bh, bd] = c.box;
    return [[x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y, y + bh]];
  });
  const guides = guideSigns(net, tile, (x, z, room) => !blocked(x, z) && !paved(x - cx, z - cz, room) && !nearDeck(x, z));
  yield 'solids';

  // palms down the planted medians, one every 16 m, as on the Boulevard further south; only where the finished street still has its median (they stood in the
  // middle of its junctions with Bellagio Drive and at the Wynn, 12-28)
  const palms = medianPalms(roads, 16, 3.5, keepOut, (x, z) => !blocked(x + cx, z + cz) && !paved(x, z, PALM_ROOM) && !onOwnGround(x + cx, z + cz), drawn);
  const turf = turfOf(medianLawns(palms), (x, z, reach) => !paved(x, z, reach));
  yield 'palms placed';

  const signs = blades(roads, near, cx, cz);
  const shrubs = medianShrubs(roads, keepOut, undefined, drawn).filter((s) => !paved(s.x, s.z, s.r + CURB_H) && !onOwnGround(s.x + cx, s.z + cz));
  const posted = lamps(roads, cx, cz);
  yield 'street plan';
  const box = [tile.x0, tile.z0, tile.x1, tile.z1] as const;
  const landmarks = standingIn(...box);
  // nobody walks through the resort fronts' planting, the lamp posts and signal masts, the curbs' posts and rails, or a landmark
  const posts = roads.entities.flatMap((e) => {
    const at = e.at as [number, number, number] | undefined;
    return at && (e.kind === 'pole' || e.kind === 'signal') ? [{ x: at[0], z: at[2], r: 0.25 }] : [];
  });
  const solids = [...PLANTING.flatMap(([, plan]) => plantSolids(plan)), ...posts, ...curbSolids(spots, cx, cz), ...fills.flatMap((f) => f.solids), ...landmarks];
  // and nobody is in a traffic lane except on those crossings (a stop line, which has a length of its own, is not one)
  const crossings = [...marked, ...mouths].filter((s) => !s.len).map((s) => ({ x: s.x + cx, z: s.z + cz, w: s.w }));
  const traffic = alive ? yield* carsOf({ id: tile.id, lanes: [...life.lanes, ...life.gaps], ...laneMap(near, life), box: [tile.x0, tile.z0, tile.x1, tile.z1] }) : undefined;
  // and the people on the LINQ Promenade and on BLVD's roof
  const rounds = [...PROMENADE_ROUNDS.map((r) => ({ ...r, y: 0 })), ...ROOF_ROUNDS.map((points) => ({ points, width: 1.1, y: DECK, density: 17 }))]
    .map((r, i) => ({ ...r, id: `${tile.id}/round#${i}`, kind: 'plaza' as const, points: [...r.points], flow: 0 as const }))
    .filter(({ points: [x, z] }) => x >= tile.x0 && x < tile.x1 && z >= tile.z0 && z < tile.z1);
  const over = crossingWalks(roads, near, [tile.x0, tile.z0, tile.x1, tile.z1], cx, cz, (x, z) => R.y(x, z) + CURB_H);
  yield 'walks over';
  const beside = yield* onSidewalkSteps(life.walkways, drawn, cx, cz);
  const steered = yield* steerSteps([...beside, ...over], solids, life.lanes);
  yield 'walks steered';
  const walkways = offLanes(steered, life.lanes, crossings);
  yield 'walks';
  // the fire hydrants: clear of everything that has been stood here by now, of the people who walk past, and not where they step off the curb
  const walled = inWall(box);
  const taken = [...boxes.map(([x0, x1, z0, z1]) => ({ x: (x0 + x1) / 2 + cx, z: (z0 + z1) / 2 + cz, r: Math.min(2, Math.max(x1 - x0, z1 - z0) / 2) + 0.6 })), ...roads.entities.flatMap((e) => (e.at && (e.kind === 'pole' || e.kind === 'signal') ? [{ x: (e.at as number[])[0], z: (e.at as number[])[2], r: 0.9 }] : [])), ...[...marked, ...mouths].map((s) => ({ x: s.x + cx, z: s.z + cz, r: s.w / 2 + 1.6 })), ...landmarks.map((s) => ({ ...s, r: s.r + 0.6 })), ...curbSolids(spots, cx, cz).map((s) => ({ ...s, r: s.r + 0.75 })), ...fills.flatMap((f) => f.solids.map((s) => ({ ...s, r: s.r + 2 }))), ...PLANTING.flatMap(([, made]) => plantSolids(made)).map((s) => ({ ...s, r: s.r + 0.5 }))];
  const onWay = inTheWalk(walkways, 0.28);
  const hydrants = hydrantSpots(standing, junctionsOf(near), box, valley ? { every: 150, along: false } : { every: 90, along: true }, (x, z) =>
    !blocked(x + cx, z + cz) && !paved(x, z, 0.4) && !nearDeck(x + cx, z + cz) && !keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) && !inCourt(x + cx, z + cz) && !onWay(x + cx, z + cz) && !walled(x + cx, z + cz) && !taken.some((s) => (s.x - x - cx) ** 2 + (s.z - z - cz) ** 2 < s.r * s.r));
  yield 'hydrants';
  const closed = party ? closeBoulevard(traffic) : [];
  const under = roadUnderlay(pavedLines([{ id: 'south', chunks: near }], [tile.x0, tile.z0, tile.x1, tile.z1], -0.3), cx, cz);
  return {
    raised: asMade.raised, entities: roads.entities, boxes, drawn: { ...drawn, entities: [], colliders: [] }, under, stripes: [...marked, ...mouths], stops, spots, palms, turf, signs, shrubs, posted, hydrants, guides, traffic,
    walkways: [...walkways, ...rounds, ...closed], gates: closed.length ? partyGates(traffic) : [],
  };
}
