// The shared road generator (S0 PR 1): OSM way chunks to roads, ramps, bridges, trenches, rail, poles, barriers and exit signs.
// Entry point and the numbers other systems may read. Nothing imports this file yet: it is built and tested ahead of the slices
// that use it (S1 and on), and behind ?map=real when they do. Pure data out (typed arrays and records), no three.js, no globals.
export { buildDistrict, gather, LOOP_BANK } from './roadgen/build.ts';
export { dumpDistrict } from './roadgen/dump.ts';
export { clipPolyline, bendDeg, miter, rowsOf } from './roadgen/geom.ts';
export { buildNet, primOf, heightsOf } from './roadgen/network.ts';
export { bandsOf, specsOf, lanesOf } from './roadgen/section.ts';
export { SIGN_ROWS, SIGN_PLACEMENT_IDS, cellUV, cellRect, normRef } from './roadgen/signs.ts';
export * as C from './roadgen/consts.ts';
export type { BuildInput, Chunk, ChunkNode, ChunkSet, ChunkWay, District, Entity, Ground, MeshPart, Prim } from './roadgen/types.ts';

import { buildDistrict as build } from './roadgen/build.ts';
import type { ChunkWay, District, XZ } from './roadgen/types.ts';

/** A straight span: the two-node case of the node-list API, the default call for a road with no bends. */
export function straightRoad(from: XZ, to: XZ, tags: Record<string, string>, cls = 'primary', id = 1): District {
  const way: ChunkWay = { id, k: 'road', cls, tags, nodes: [id * 100, id * 100 + 1], pts: [from, to] };
  const chunk = { _license: '', _source: null, cell: { e: 0, n: 0, miles: 1 }, bounds: [0, 0, 0, 0] as [number, number, number, number], ways: [way], nodes: [] };
  return build({ id: `straight/${id}`, sets: [{ id: 'straight', chunks: [chunk] }], ground: { y: () => 0 } });
}
