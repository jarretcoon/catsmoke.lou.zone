// The streaming controller (streaming PR 2): the registry, the loader and the three.js host, wired to the world.
//
// The world (src/vegasWorld.ts) makes one of these and calls `update(dt, focus)` once a frame with the cat's position; with no
// district registered (every normal visit) it returns at once and nothing else here runs. `?district=test` (or `registerTestField()`
// in a check or dev build) registers four small districts far out in the desert (testDistrict.ts) to exercise the whole path.
//
// Plan section 0.2 rule 1: the loader takes a SET of focus points. The single-player game passes one (the cat, with its smoothed
// velocity worked out here from where it was last frame); a server passes every player.

import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { hashDistrict } from './districtHash.ts';
import { createDistrictHost, realNow } from './districtHost.ts';
import type { DistrictHostApi, GpuHandle, PrepStats } from './districtHost.ts';
import type { DistrictBuilder } from './districtBuilder.ts';
import { createLoader } from './loader.ts';
import type { DistrictLoader, FocusPoint, LoaderConfig } from './loader.ts';
import { createRegistry } from './registry.ts';
import type { DistrictRegistry, ResidentCost } from './registry.ts';

export interface StreamingOptions {
  scene: THREE.Scene;
  target: WorldBuilder;
  /** Read live (the pool may be created after this). */
  lightPool: () => { rebind(): void } | null;
  /** Read live: whether the world's point lights are records only. */
  pooledLights: () => boolean;
  config?: Partial<LoaderConfig>;
  /** Milliseconds, for the loader's build budget. Default: the real clock (not the check's frozen one). */
  clock?: () => number;
}

export interface StreamingStats {
  districts: number;
  loaded: string[];
  building: string | null;
  mounted: number;
  resident: ResidentCost;
  loader: ReturnType<DistrictLoader['stats']>;
  /** Texture uploads and shader compiles done before districts appeared (zero until a renderer is attached and a district loads). */
  prep: PrepStats;
}

export interface PurityRow {
  id: string;
  first: string;
  second: string;
  same: boolean;
}

export interface Streaming {
  readonly registry: DistrictRegistry<DistrictBuilder>;
  readonly loader: DistrictLoader;
  readonly host: DistrictHostApi;
  /** Once a frame: `focus` is where the player is (world metres). Does nothing while nothing is registered or loaded. */
  update(dt: number, focus: THREE.Vector3): void;
  /** The PR check's reset: everything unloaded. */
  reset(): void;
  /**
   * Gives the streaming code the game's renderer: from then on a district's textures are uploaded a few at a time and its shaders compiled
   * (while the game keeps drawing) before it appears, inside the loader's millisecond budget. Without it (a test, a game that has none) a
   * district's textures upload in the first frame that draws it, as before.
   */
  attach(gpu: GpuHandle | null): void;
  /** Turns the upload drip and the shader compile off and on again (the hitch gate runs the same field without them to show what they save). */
  setPrepare(on: boolean): void;
  /** Zeroes the timing numbers (the loader's longest step and update, the host's upload and compile totals). */
  resetTimings(): void;
  stats(): StreamingStats;
  /** Check and dev builds: registers the four test districts (testDistrict.ts, loaded on demand); returns their ids. */
  registerTestField(opts?: { spot?: boolean; heavy?: boolean; shape?: Partial<import('./testDistrict.ts').HeavyShape> }): Promise<string[]>;
  /** Check and dev builds: how many times the test districts' `every` updater has run (0 until the test field is registered). */
  testTicks(): number;
  /**
   * Check and dev builds: builds each district twice with Math.random and the clock replaced by things that differ on every call
   * (the second pass in the opposite order, so state left behind by another district shows) and compares the geometry hashes.
   */
  purity(ids?: string[]): PurityRow[];
  /** The hash of one district built once (detached, not in the world). */
  hash(id: string): string;
}

/** Real entropy that does not go through Math.random (the purity check replaces that). */
function entropy(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

export function createStreaming(o: StreamingOptions): Streaming {
  const registry = createRegistry<DistrictBuilder>();
  const host = createDistrictHost({ scene: o.scene, target: o.target, pooledLights: o.pooledLights, lightPool: o.lightPool });
  const loader = createLoader(registry, host, o.config, o.clock ?? realNow);
  const focus: FocusPoint = { id: 'cat', x: 0, z: 0, vx: 0, vz: 0 };
  const focuses: FocusPoint[] = [focus];
  let started = false;
  let gpu: GpuHandle | null = null;
  let ticks: () => number = () => 0;
  /** A jump this far in one frame is a teleport (a ride, Continue): the velocity it implies is nonsense. */
  const TELEPORT_M = 30;

  const buildHash = (id: string): string => {
    const def = registry.get(id);
    if (!def) throw new Error(`streaming: no district ${id}`);
    const b = host.buildDetached(def);
    try {
      return hashDistrict(b);
    } finally {
      host.abort(def, b);
    }
  };

  return {
    registry,
    loader,
    host,
    update(dt, p) {
      if (registry.size === 0 && loader.idle()) {
        started = false;
        return;
      }
      if (!started) {
        focus.vx = focus.vz = 0;
        started = true;
      } else if (dt > 0) {
        const dx = p.x - focus.x;
        const dz = p.z - focus.z;
        if (dx * dx + dz * dz > TELEPORT_M * TELEPORT_M) {
          focus.vx = focus.vz = 0;
        } else {
          const k = 1 - Math.exp(-dt / 0.25); // smoothed over about a quarter of a second
          focus.vx += (dx / dt - focus.vx) * k;
          focus.vz += (dz / dt - focus.vz) * k;
        }
      }
      focus.x = p.x;
      focus.z = p.z;
      loader.update(focuses);
    },
    reset() {
      loader.unloadAll();
      started = false;
    },
    attach(handle) {
      gpu = handle;
      host.attach(handle);
    },
    setPrepare: (on) => host.attach(on ? gpu : null),
    resetTimings() {
      loader.resetTimings();
      host.resetPrepStats();
    },
    stats: () => ({
      districts: registry.size,
      loaded: loader.loadedIds(),
      building: loader.buildingId(),
      mounted: host.mountedCount(),
      resident: loader.resident(),
      loader: loader.stats(),
      prep: host.prepStats(),
    }),
    async registerTestField(opts) {
      const m = await import('./testDistrict.ts');
      ticks = () => m.testFieldStats.ticks;
      if (opts?.heavy) return m.registerHeavyField(registry, opts.shape);
      return m.registerTestField(registry, opts);
    },
    testTicks: () => ticks(),
    purity(ids = registry.all().map((d) => d.id)) {
      const realNow = Date.now;
      const realPerf = performance.now;
      let tick = 0;
      // the clock jumps by an odd amount on every read, so a build that reads it gets different numbers each time
      Date.now = () => 1.7e12 + (tick += 7919) + entropy() * 1e6;
      performance.now = () => (tick += 104729) + entropy() * 1e3;
      host.setRandom(entropy);
      try {
        const first = ids.map((id) => buildHash(id));
        const second = [...ids].reverse().map((id) => buildHash(id)).reverse();
        return ids.map((id, i) => ({ id, first: first[i], second: second[i], same: first[i] === second[i] }));
      } finally {
        host.setRandom(null);
        Date.now = realNow;
        performance.now = realPerf;
      }
    },
    hash: buildHash,
  };
}
