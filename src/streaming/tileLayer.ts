// The tile layer (streaming PR 5a-3; plan section 5, section 8): the tile source and the governor, wired to the registry and the loader.
//
//   - the class a phone STARTS in comes from what the browser says about it (budget.ts `classify`), unless the caller names one;
//   - the tile source (tileSource.ts) keeps the registry in step with the player under that class's budget;
//   - the loader is told the distances tiles load and stay at (`setTileRadii`: the light radius and that plus the margin), so it builds what the
//     source registers out to where it reaches;
//   - the governor (budget.ts) is fed the time of every frame and steps the class DOWN when frames are slow (and up, rarely, below the ceiling the
//     caller set): a step hands the source the new budget (it applies at once, without the hysteresis) and the loader the new radii.
//
// One `update` a frame: the governor first, then the source. Nothing here knows three.js or the network: `makeInput` and `blob` are given
// (tileBuild.ts and packClient.ts in the game, fakes in the tests). The facade (streaming.ts) makes one when tile data with a `blob` is set, and
// only then; with none, none of this code is even downloaded.
//
// Rules for everything under src/streaming/* (plan section 0.2): a SET of focus points, no Math.random, no clock (the frame time is given),
// no player singleton, erasable TypeScript only.

import { budgetFor, classify, createGovernor } from './budget.ts';
import type { DeviceClass, DeviceFacts, Governor, GovernorOptions } from './budget.ts';
import type { DistrictLoader, FocusPoint } from './loader.ts';
import type { DistrictInput, DistrictRegistry } from './registry.ts';
import type { PackedRows, TileRow } from './rows.ts';
import type { BuiltDensity } from './tileShape.ts';
import { createTileSource } from './tileSource.ts';
import type { TileSource, TileSourceOptions, TileSourceStats } from './tileSource.ts';

export interface TileLayerOptions<Ctx> {
  registry: DistrictRegistry<Ctx>;
  /** What the layer needs of the loader: to ask whether it has let go of a district, and to tell it how far tiles reach. */
  loader: Pick<DistrictLoader, 'state' | 'setTileRadii'>;
  rows: PackedRows;
  /** The bytes of a tile (packClient.ts `blob`). */
  blob: (row: TileRow) => Promise<Uint8Array>;
  /** The district for a tile at a density (tileBuild.ts `tileDistrictInput`). */
  makeInput: (row: TileRow, bytes: Uint8Array, density: BuiltDensity) => DistrictInput<Ctx>;
  /** What the browser says about the device; the class it starts in follows (budget.ts `classify`). Ignored when `cls` is given. */
  facts?: DeviceFacts;
  /** The class to start in, whatever the device says (a check, a flag). */
  cls?: DeviceClass;
  /** The class the governor may step UP to. Default: the start class, so it never steps up. A step down lowers it. */
  ceiling?: DeviceClass;
  /** The governor's own settings, or false for no governor (a fixed class). */
  governor?: GovernorOptions | false;
  /** Passed to the tile source (the margin, the cell, the retry wait, a fixed number of adds a frame). */
  source?: Partial<Pick<TileSourceOptions<Ctx>, 'hysteresisM' | 'cellM' | 'retryAfterUpdates' | 'addsPerUpdate'>>;
}

export interface TileLayerStats extends TileSourceStats {
  cls: DeviceClass;
  ceiling: DeviceClass;
  /** Frames the governor has seen. */
  frames: number;
  /** Class changes so far and the class each one went to, in order. */
  classChanges: number;
  classes: DeviceClass[];
}

export interface TileLayer {
  /** Once a frame: how long the last frame took in milliseconds (the governor's evidence; 0 or less is a paused game and counts for nothing), and where the players are. */
  update(frameMs: number, focuses: ReadonlyArray<FocusPoint>): void;
  readonly cls: DeviceClass;
  readonly source: TileSource;
  stats(): TileLayerStats;
  /** True when the source holds no tile and has no fetch running. */
  idle(): boolean;
  /** Takes every tile it registered out of the registry. The loader's radii are the caller's to put back (`setTileRadii(null)`). */
  reset(): void;
}

export function createTileLayer<Ctx>(o: TileLayerOptions<Ctx>): TileLayer {
  const start = o.cls ?? classify(o.facts ?? {});
  const governor: Governor | null = o.governor === false ? null : createGovernor(start, { ceiling: o.ceiling, ...o.governor });
  const source = createTileSource<Ctx>({
    registry: o.registry,
    rows: o.rows,
    blob: o.blob,
    makeInput: o.makeInput,
    budget: budgetFor(start),
    gone: (id) => o.loader.state(id) === 'unloaded',
    ...o.source,
  });
  o.loader.setTileRadii(source.radii());
  let cls: DeviceClass = start;
  let frames = 0;
  const classes: DeviceClass[] = [];

  const step = (next: DeviceClass): void => {
    cls = next;
    classes.push(next);
    source.setBudget(budgetFor(next));
    o.loader.setTileRadii(source.radii());
  };

  return {
    update(frameMs, focuses) {
      frames++;
      // a frame of no time is a paused game (the main loop passes 0 while a menu is open), not a fast one: it is no evidence either way
      const next = governor && frameMs > 0 ? governor.frame(frameMs) : null;
      if (next) step(next);
      source.update(focuses);
    },
    get cls() {
      return cls;
    },
    source,
    stats: () => ({ ...source.stats(), cls, ceiling: governor ? governor.ceiling : cls, frames, classChanges: classes.length, classes: [...classes] }),
    idle: () => source.idle(),
    reset: () => source.reset(),
  };
}
