// The lane graphs of the true-size Strip's road tiles, made from the shipped road data the way the districts make them.
import fs from 'node:fs';
import { pathsOf } from '../../../src/world/roadgen/paths.ts';
import { localChunks, oneOwner, stripTiles } from '../../../src/districts/stripTiles.ts';
import { signalPhases } from '../../../src/world/roadgen/signals.ts';
import { tileGraph } from '../../../src/streaming/laneGraph.ts';

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
export const EDGE = 2300;
const S1_Z = [2300, 3165, 4030, 4895, 5700];

/** Every tile the traffic drives on: { id, chunks, box }. */
export function trafficTiles() {
  const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
  const s1 = read('south', /^e(-01|\+00)_n(-02|-01|\+00)\.json$/);
  return [
    ...stripTiles(EDGE).map((t) => ({ id: t.id, chunks: localChunks(t, sets), box: [t.x0, t.z0, t.x1, t.z1] })),
    ...S1_Z.slice(1).map((z1, i) => ({ id: `s1-boulevard-${i + 1}`, chunks: s1, box: [-460, S1_Z[i], 440, z1] })),
  ];
}
export function graphOf(t) {
  const paths = pathsOf({ sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: () => 0 } });
  const ways = t.chunks.flatMap((c) => c.ways);
  const nodes = t.chunks.flatMap((c) => c.nodes);
  return tileGraph({ id: t.id, lanes: [...paths.lanes, ...paths.gaps], ways, nodes, box: t.box, signals: signalPhases(ways, nodes) });
}
