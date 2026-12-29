// Core-first Ready (loader step 3b; notes production-12-02/loader-design.md section 2, ready-definition.md section 2). Behind `?loader=core`.
//
// Order, once the Strip (the monolith) is built and Lou's programs are linked:
//   1. the CORE: every registered district whose footprint comes within 300 m of the start point (coreSet.ts), demanded from the loader by id and built
//      by itself, the loader's own update pumped here because the game's frame loop has not started yet (its first frame is drawn after this);
//   2. the SKYLINE: the far ring's first selection of cells (when the ring is on: `?farring=`), pumped the same way, so a building seen at Ready is
//      never swapped for a different one after Play;
//   3. the caller then draws the first frame and says "Ready".
// Nothing here waits forever: a core that has not loaded after `timeoutMs` is reported and Ready goes on (a failed hero chunk or a district that fails to
// build must not leave the title card at "Loading" for good).
//
// Reads no clock and no global: the clock, the marks, the pause between pumps and the loader's update are given, so a unit test runs it on fakes.
// Rules for everything under src/streaming/* (plan section 0.2): deterministic, erasable TypeScript only.

import { CORE_RADIUS_M, coreDistricts } from './coreSet.ts';
import { distanceToBounds } from './tiles.ts';
import type { CoreRow, CoreSource } from './coreSet.ts';

export interface CoreFirstOptions {
  /** The start point, world metres: where Lou stands when he is let loose (the saved position, or the spawn of a new game). */
  at: { x: number; z: number };
  registry: CoreSource;
  /** A second point whose ground is built too, and first, wherever the start is (see `?map=real` in src/main.ts). */
  also?: { x: number; z: number };
  loader: { ensureIds(ids: ReadonlyArray<string>): Promise<void> };
  /** Resolves when the hero district files (`?district=`) have registered their districts; may reject (then there are none to wait for). */
  registered: Promise<unknown>;
  /** One loader update with the focus at `at` (the world's streaming.update). */
  pump: () => void;
  /** Called between pumps once the ground at `also` stands: what is built by then can have its shaders linked while the rest is built. */
  warm?: () => void;
  /** The far ring's side, when it is on: one update (it builds a few cells), and how many of the first selection's cells are still to build. */
  skyline?: { pump: () => void; pending: () => number };
  /** A turn for the browser between pumps (a timer: the title card keeps its progress text moving). */
  pause: () => Promise<void>;
  /** Milliseconds, from any monotonic source. */
  now: () => number;
  /** `performance.mark` in the game, a recorder in a test. */
  mark: (name: string) => void;
  /** How long to wait for the core and for the skyline each, milliseconds (default 20,000). */
  timeoutMs?: number;
}

export interface CoreReport {
  at: { x: number; z: number };
  radiusM: number;
  /** The core districts, nearest first, with the distance from the start to each one's nearest edge. */
  core: CoreRow[];
  /** Milliseconds from the first pump to every core district loaded (0 when there are none). */
  coreMs: number;
  /** The same for the skyline; null when the ring is not on. */
  skylineMs: number | null;
  /** The core or the skyline did not finish inside the timeout. */
  timedOut: boolean;
  /** The first core district that failed to build, with the loader's reason; null when none did. */
  failed: string | null;
}

export async function runCoreFirst(o: CoreFirstOptions): Promise<CoreReport> {
  const timeoutMs = o.timeoutMs ?? 20000;
  try {
    await o.registered; // the districts exist before we ask which of them are near
  } catch {
    // the hero chunk did not load: the registry holds what it holds (nothing), and the report says so by having no core
  }
  const core = coreDistricts(o.registry, o.at.x, o.at.z, CORE_RADIUS_M);
  const first = o.also ? o.registry.within(o.also.x, o.also.z, 1) : [];
  for (const d of first) {
    if (!core.some((r) => r.id === d.id)) core.push({ id: d.id, distanceM: distanceToBounds(d.bounds, o.at.x, o.at.z) });
  }
  const report: CoreReport = { at: { x: o.at.x, z: o.at.z }, radiusM: CORE_RADIUS_M, core, coreMs: 0, skylineMs: null, timedOut: false, failed: null };

  // 1. the core
  const t0 = o.now();
  let settled = core.length === 0;
  let warming = false;
  if (!settled) {
    // what is asked for first is built first; a failure is the whole core's to report
    if (first.length) o.loader.ensureIds(first.map((d) => d.id)).then(() => (warming = true), () => {});
    o.loader.ensureIds(core.map((r) => r.id)).then(
      () => {
        settled = true;
      },
      (e: unknown) => {
        settled = true;
        report.failed = e instanceof Error ? e.message : String(e);
      }
    );
  }
  while (!settled && o.now() - t0 < timeoutMs) {
    o.pump();
    if (warming) o.warm?.();
    await o.pause();
  }
  if (!settled) report.timedOut = true;
  report.coreMs = o.now() - t0;
  o.mark('core-built');

  // 2. the skyline
  if (o.skyline) {
    const s0 = o.now();
    while (o.skyline.pending() > 0 && o.now() - s0 < timeoutMs) {
      o.skyline.pump();
      await o.pause();
    }
    if (o.skyline.pending() > 0) report.timedOut = true;
    report.skylineMs = o.now() - s0;
    o.mark('skyline-built');
  }
  return report;
}
