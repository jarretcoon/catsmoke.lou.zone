// Plans a street block on another core (roadPlan.ts), one after the other in the order they were asked for. It reads the map for itself; the plan goes back with its geometry
// handed over, not copied.
import { planRoads, sent } from './roadPlan.ts';
import type { Answer, Ask } from './roadPlanner.ts';
import { streetsFor } from './roadSources.ts';

const post = (self as unknown as { postMessage(message: Answer, options?: { transfer: Transferable[] }): void }).postMessage.bind(self);
const gone = new Set<number>();
let last: Promise<void> = Promise.resolve();

async function make({ id, source, tile, options }: Extract<Ask, { source: unknown }>): Promise<void> {
  if (gone.delete(id)) return;
  try {
    const { sets, shared } = await streetsFor(source);
    const steps = planRoads(tile, sets, shared, options);
    let r = steps.next();
    while (!r.done) r = steps.next();
    const { plan, transfer } = sent(r.value);
    post({ id, plan }, { transfer });
  } catch (e) {
    post({ id, error: e instanceof Error ? e.message : String(e) });
  }
}

self.onmessage = (e: MessageEvent<Ask>) => {
  const ask = e.data;
  if ('drop' in ask) gone.add(ask.drop);
  else last = last.then(() => make(ask));
};
