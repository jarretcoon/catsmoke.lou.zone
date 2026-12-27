// The lane graphs of the true-size Strip's road tiles, made from the shipped road data the way the districts make them.
import fs from 'node:fs';
import { pathsOf } from '../../../src/world/roadgen/paths.ts';
import { localChunks, oneOwner, stripTiles } from '../../../src/districts/stripTiles.ts';
import { laneMap } from '../../../src/world/laneMap.ts';
import { tileGraph } from '../../../src/streaming/laneGraph.ts';
import { buildDistrict } from '../../../src/world/roadGen.ts';
import * as R from '../../../src/world/realScale.ts';
import { atResortFronts, offLanes, plantSolids, steerClear } from '../../../src/world/resortFronts.ts';
import { crossingWalks, crosswalks, junctionPaint } from '../../../src/districts/stripCrossings.ts';
import { PLANTING } from '../../../src/districts/plantingPlan.ts';
import { standing } from '../../../src/districts/landmarkSolids.ts';
import { ROAD_TILES, flatRoads } from '../../../src/districts/airportPlan.ts';
import { drivenPart, edgeChunks, goneAt, innerWays, onClosed, portalsOf } from '../../../src/districts/edgePlan.ts';
import { EDGE_TILES } from '../../../src/districts/edgeTiles.ts';
import { SOUTH_TILES, southRoads } from '../../../src/districts/southPlan.ts';

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
export const EDGE = 2300;
const S1_Z = [2300, 3165, 4030, 4895, 5700];

/** The roads past the border (scripts/edge-roads.mjs): the tiles inside read those that begin there, and nobody drives on a street that ends at a closure. */
const PAST = JSON.parse(fs.readFileSync('data/street/edge-roads.json', 'utf8'));
const CLOSED = new Set(PAST.closed);
const PORTALS = portalsOf(PAST);
/** The tiles past the border that touch one of these (cityEdgeRoads.district.ts). */
export function edgeTiles(beside) {
  const [south, strip, strat, downtown] = ['south', 'strip', 'strat', 'downtown'].map((d) => read(d, /^e.*\.json$/));
  const maps = oneOwner(oneOwner(oneOwner(south, strip), strat), downtown);
  return EDGE_TILES.filter((t) => beside.some(({ box: b }) => t.x0 <= b[2] && t.x1 >= b[0] && t.z0 <= b[3] && t.z1 >= b[1]))
    .map((t) => ({ id: t.id, chunks: edgeChunks(t, maps, PAST), box: [t.x0, t.z0, t.x1, t.z1], closed: CLOSED, past: true }));
}

/** The Boulevard past the Beltway (southRoads.district.ts). */
export function southTiles() {
  const sets = southRoads([...read('south', /^e(-0[12]|\+0[01])_n-0[1234]\.json$/), ...innerWays(PAST)]);
  return SOUTH_TILES.map((t) => ({ id: t.id, chunks: localChunks(t, sets), box: [t.x0, t.z0, t.x1, t.z1], closed: CLOSED }));
}
/** Every tile the traffic drives on: { id, chunks, box }. */
export function trafficTiles() {
  const sets = oneOwner(oneOwner(read('south', /^e(-0[12]|\+00)_n(-0[12]|\+0[012])\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
  const s1 = read('south', /^e(-01|\+00)_n(-02|-01|\+00)\.json$/);
  const all = [...sets, ...innerWays(PAST)];
  const tiles = [
    ...stripTiles(EDGE).map((t) => ({ id: t.id, chunks: localChunks(t, all), box: [t.x0, t.z0, t.x1, t.z1], closed: CLOSED })),
    ...S1_Z.slice(1).map((z1, i) => ({ id: `s1-boulevard-${i + 1}`, chunks: s1, box: [-460, S1_Z[i], 440, z1] })),
    ...southTiles(),
  ];
  return [...tiles, ...edgeTiles(tiles)];
}
/** The road tiles round the airport (airportRoads.district.ts), for what is tried out there. */
export function airportTiles() {
  const sets = flatRoads(oneOwner(read('south', /^e(-01|\+0[0-3])_n(-0[123]|\+0[012])\.json$/), read('strip', /^e\+0[01]_n.*\.json$/)), JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8')).boundary);
  const all = [...sets, ...innerWays(PAST)];
  const tiles = ROAD_TILES.map((t) => ({ id: t.id, chunks: localChunks(t, all), box: [t.x0, t.z0, t.x1, t.z1], closed: CLOSED })).filter((t) => t.chunks.some((c) => c.ways.some((w) => w.k === 'road')));
  return [...tiles, ...edgeTiles(tiles)];
}
export function graphOf(t) {
  const paths = pathsOf({ sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: () => 0 } });
  const driven = [...paths.lanes, ...paths.gaps].filter((l) => !t.closed || !onClosed(l.id, t.closed));
  return tileGraph({ id: t.id, lanes: t.past ? drivenPart(driven, PORTALS) : driven, ...laneMap(t.chunks, paths), box: t.box, ...(t.past ? { exit: (x, z) => goneAt(PORTALS, x, z) } : {}) });
}

const solids = [
  ...PLANTING.flatMap(([, plan]) => plantSolids(plan)),
  ...standing(),
];
/** The walks of one of the Strip's tiles as stripRoads.district.ts hands them to the crowd (the footbridges aside). */
export function walksOf(t) {
  const cx = (t.box[0] + t.box[2]) / 2;
  const cz = (t.box[1] + t.box[3]) / 2;
  const args = { sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: R.y } };
  const paths = pathsOf(args);
  const walks = atResortFronts(paths);
  const roads = buildDistrict({ id: t.id, ...args, origin: { x: cx, z: cz } });
  const marked = junctionPaint(roads, t.chunks, args.cut, cx, cz);
  const mouths = crosswalks(roads, walks, paths.lanes, cx, cz).filter((s) => !marked.some((m) => Math.hypot(m.x - s.x, m.z - s.z) < 6));
  const crossings = [...marked, ...mouths].filter((s) => !s.len).map((s) => ({ x: s.x + cx, z: s.z + cz, w: s.w }));
  const over = crossingWalks(roads, t.chunks, args.cut, cx, cz, (x, z) => R.y(x, z) + 0.15);
  return offLanes(steerClear([...walks, ...over], solids, paths.lanes), paths.lanes, crossings);
}
