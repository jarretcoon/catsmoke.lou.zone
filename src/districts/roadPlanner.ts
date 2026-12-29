// Has a street block planned (roadPlan.ts): on another core where the browser can (roadWorker.ts), and the builder waits without holding up the game or the next building;
// here, step by step, where it cannot, and in the tests.
import type { Chunk } from '../world/roadGen.ts';
import { lifeMode } from '../world/lifeMath.ts';
import { partyStreet } from '../realMap/newYearClock.ts';
import type { Lanes } from './laneClear.ts';
import { planRoads, received } from './roadPlan.ts';
import type { PlanOptions, RoadPlan, SentPlan } from './roadPlan.ts';
import type { RoadSource } from './roadSources.ts';
import type { StripTile } from './stripTiles.ts';

export type Ask = { id: number; source: RoadSource; tile: StripTile; options: PlanOptions } | { drop: number };
export type Answer = { id: number; plan: SentPlan } | { id: number; error: string };

/** What a build yields while it waits for something outside itself: the loader works on the next one meanwhile. */
export const WAIT = 'wait';

let worker: Worker | null | undefined;
let asked = 0;
const waiting = new Map<number, (plan: SentPlan | null) => void>();
/** No worker any more: whoever waits plans for himself. */
function without(why: unknown): void {
  console.warn('Roads are planned on the main thread:', why);
  worker?.terminate();
  worker = null;
  for (const answer of [...waiting.values()]) answer(null);
  waiting.clear();
}
function planner(): Worker | null {
  if (worker !== undefined) return worker;
  if (typeof Worker === 'undefined' || /[?&]roadworker=off\b/.test(location.search)) return (worker = null);
  try {
    worker = new Worker(new URL('./roadWorker.ts', import.meta.url), { type: 'module' });
    worker.onerror = (e) => without(e.message);
    worker.onmessage = (e: MessageEvent<Answer>) => {
      const a = e.data;
      const answer = waiting.get(a.id);
      waiting.delete(a.id);
      if ('error' in a) console.warn('A street could not be planned in the worker:', a.error);
      answer?.('plan' in a ? a.plan : null);
    };
  } catch (e) {
    without(e);
  }
  return worker ?? null;
}

/** The plan of a tile. `source`: where the worker finds the same streets as `sets`. */
export function* plannedRoads(tile: StripTile, sets: Chunk[], shared: Lanes, source: RoadSource, valley = false): Generator<string, RoadPlan, void> {
  const options: PlanOptions = { valley, life: lifeMode(location.search) !== 'off', party: partyStreet(location.search) };
  const w = planner();
  if (w) {
    const id = ++asked;
    let plan: SentPlan | null | undefined;
    waiting.set(id, (p) => (plan = p));
    try {
      w.postMessage({ id, source, tile, options } satisfies Ask);
      while (plan === undefined) yield WAIT;
    } finally {
      // (given up: he is somewhere else by now)
      if (waiting.delete(id)) w.postMessage({ drop: id } satisfies Ask);
    }
    if (plan) return received(plan);
  }
  return yield* planRoads(tile, sets, shared, options);
}
