// The lane graphs of the true-size Strip's road tiles, made from the shipped road data the way the districts make them.
import fs from 'node:fs';
import { pathsOf } from '../../../src/world/roadgen/paths.ts';
import { localChunks, oneOwner, stripTiles } from '../../../src/districts/stripTiles.ts';
import { signalPhases } from '../../../src/world/roadgen/signals.ts';
import { tileGraph } from '../../../src/streaming/laneGraph.ts';
import { buildDistrict } from '../../../src/world/roadGen.ts';
import * as R from '../../../src/world/realScale.ts';
import { atResortFronts, offLanes, plantSolids, steerClear } from '../../../src/world/resortFronts.ts';
import { crossingWalks, crosswalks, junctionPaint } from '../../../src/districts/stripCrossings.ts';
import { PLANTING } from '../../../src/districts/plantingPlan.ts';
import { LANDMARK_SOLIDS } from '../../../src/districts/landmarkSolids.ts';
import { ROAD_TILES, flatRoads } from '../../../src/districts/airportPlan.ts';

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
export const EDGE = 2300;
const S1_Z = [2300, 3165, 4030, 4895, 5700];

/** Every tile the traffic drives on: { id, chunks, box }. */
export function trafficTiles() {
  const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n(-0[12]|\+0[012])\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
  const s1 = read('south', /^e(-01|\+00)_n(-02|-01|\+00)\.json$/);
  return [
    ...stripTiles(EDGE).map((t) => ({ id: t.id, chunks: localChunks(t, sets), box: [t.x0, t.z0, t.x1, t.z1] })),
    ...S1_Z.slice(1).map((z1, i) => ({ id: `s1-boulevard-${i + 1}`, chunks: s1, box: [-460, S1_Z[i], 440, z1] })),
  ];
}
/** The road tiles round the airport (airportRoads.district.ts), for what is tried out there. */
export function airportTiles() {
  const sets = flatRoads(oneOwner(read('south', /^e(-01|\+0[012])_n(-0[12]|\+0[012])\.json$/), read('strip', /^e\+0[01]_n.*\.json$/)), JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8')).boundary);
  return ROAD_TILES.map((t) => ({ id: t.id, chunks: localChunks(t, sets), box: [t.x0, t.z0, t.x1, t.z1] })).filter((t) => t.chunks.some((c) => c.ways.some((w) => w.k === 'road')));
}
export function graphOf(t) {
  const paths = pathsOf({ sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: () => 0 } });
  const ways = t.chunks.flatMap((c) => c.ways);
  const nodes = t.chunks.flatMap((c) => c.nodes);
  return tileGraph({ id: t.id, lanes: [...paths.lanes, ...paths.gaps], ways, nodes, box: t.box, signals: signalPhases(ways, nodes) });
}

const solids = [
  ...PLANTING.flatMap(([, plan]) => plantSolids(plan)),
  ...Array.from({ length: LANDMARK_SOLIDS.length / 2 }, (_, i) => ({ x: LANDMARK_SOLIDS[2 * i], z: LANDMARK_SOLIDS[2 * i + 1], r: 0.55 })),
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
