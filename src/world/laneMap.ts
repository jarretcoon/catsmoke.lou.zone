// The map a tile's lane graph (streaming/laneGraph.ts) is made from: its roads and nodes, where the halves of a street that splits are drawn, and the
// lights' phases worked out by the rule the lamps are drawn by. Pure functions, no state.
import type { GraphWay, TileInput } from '../streaming/laneGraph.ts';
import { crossingAxis, crossingMove, goneCrossing } from './crossingAxes.ts';
import type { LifePaths } from './roadgen/paths.ts';
import { signalPhases } from './roadgen/signals.ts';
import type { ChunkNode, ChunkWay } from './roadgen/types.ts';

export function laneMap(chunks: ReadonlyArray<{ ways: ChunkWay[]; nodes: ChunkNode[] }>, { ends }: Pick<LifePaths, 'ends'>): Pick<TileInput, 'ways' | 'nodes' | 'signals'> {
  const ways = chunks.flatMap((c) => c.ways);
  // (cars stop where the paint is: districts/stripCrossings.ts)
  const nodes = chunks.flatMap((c) => c.nodes).map((n) => {
    if (n.tags?.highway !== 'crossing') return n;
    if (goneCrossing(n.id)) return { ...n, tags: {} };
    const [axis, [mx, mz]] = [crossingAxis(n.id), crossingMove(n.id)];
    return axis || mx || mz ? { ...n, axis: axis ?? undefined, moved: [mx, mz] as const } : n;
  });
  return {
    ways: ways.map((w): GraphWay => {
      const e = ends.get(w.id);
      return e ? { ...w, drawn: e.line, into: e.into, outOf: e.outOf } : w;
    }),
    nodes,
    signals: signalPhases(ways, nodes),
  };
}
