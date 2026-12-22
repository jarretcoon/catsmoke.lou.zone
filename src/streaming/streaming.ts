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
import type { DeviceFacts } from './budget.ts';
import type { DistrictHostApi, DistrictOpenings, GameHooks, GpuHandle, PrepStats, RestaurantHooks } from './districtHost.ts';
import type { DistrictBuilder } from './districtBuilder.ts';
import { FULL_DETAIL_M, MIN_PART_M2 } from './farLite.ts';
import { distanceToBounds } from './tiles.ts';
import { createJumps } from './jumps.ts';
import { createLoader } from './loader.ts';
import type { DistrictLoader, FocusPoint, LoaderConfig } from './loader.ts';
import { createMapLayer, createMapPyramid } from './mapPyramid.ts';
import type { MapLayer, MapPyramid, MapPyramidStats, MapTileInput } from './mapPyramid.ts';
import { createMetaStore } from './metaStore.ts';
import type { EnsureReport, MetaStore, MetaStoreStats } from './metaStore.ts';
import type { DistrictMeta, MetaInput } from './meta.ts';
import type { PackedRows, TileRow } from './rows.ts';
import type { TileKit } from './tileBuild.ts';
import type { TileLayer, TileLayerOptions, TileLayerStats } from './tileLayer.ts';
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
  /** Draw each district's plain meshes as batches in the far pass (farBatch.ts). */
  batchFar?: boolean;
  /** Districts' small parts are shown only near somebody, so the far ones cost less (farLite.ts). */
  lighterFar?: boolean;
  /** Read live: Lou has VIP (the ropes of a district that loads now are down). */
  vipOpen?: () => boolean;
  /** Rooms that open in other districts' buildings (src/gameplay/openings.ts). */
  openings?: () => DistrictOpenings | null;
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
  /** The meta store: hero meta held, fine meta loaded, how often the ring was recomputed. */
  meta: MetaStoreStats;
  /** The map tile pyramid: tiles held, fetches running. */
  map: MapPyramidStats;
  /** The generated-tile layer (tileLayer.ts): null until tile data with a `blob` is set and the layer's chunk has loaded. */
  tiles: TileLayerStats | null;
}

/** What PR 5's tile-data loader gives the game once it has the pack's index: the tile rows and the two ways to fetch a tile's data. */
export interface TileData {
  rows: PackedRows | null;
  /** Fetches a generated tile's fine meta (zones, stops, map shapes). Without it nothing is range-loaded. */
  fetchMeta?: (id: string, row: TileRow) => Promise<MetaInput>;
  /** Fetches a tile of the map pyramid. Without it the map shows only the hero districts. */
  fetchMapTile?: (id: string) => Promise<MapTileInput>;
  /**
   * The bytes of a generated tile (packClient.ts `blob`). With `rows` and this, the tiles around the player are built as districts (tileLayer.ts); the
   * code for that is a chunk of its own, loaded when this is first set. Without it nothing is built from the rows.
   */
  blob?: (row: TileRow) => Promise<Uint8Array>;
  /** For a check or a flag: the class the tile layer starts in, the class its governor may step up to, its governor's settings (false = a fixed class) and the tile source's. */
  tiles?: Pick<TileLayerOptions<unknown>, 'cls' | 'ceiling' | 'governor' | 'source'>;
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
  /**
   * The always-on meta of every district and the range-loaded meta of the tiles around the player (meta.ts, metaStore.ts): zone names, map
   * shapes, stops and markers, whether the district is built or not.
   */
  readonly meta: MetaStore;
  /** The map tile pyramid (mapPyramid.ts): the shapes of the valley by level, loaded by view. */
  readonly pyramid: MapPyramid;
  /** What the phone map reads beyond the Strip's own shapes: hero meta always, pyramid tiles by view. Idle (and free) while there is neither. */
  readonly mapLayer: MapLayer;
  /** The tile data of the valley: sets the meta store's rows and fetcher and the pyramid's grid and fetcher, or takes them away with null. */
  setTileData(d: TileData | null): void;
  /** Once a frame: `focus` is where the player is (world metres). Does nothing while nothing is registered or loaded. */
  /** `vehicle`: Lou is in a car or on a ride. */
  update(dt: number, focus: THREE.Vector3, vehicle?: boolean): void;
  /** The PR check's reset: everything unloaded. */
  reset(): void;
  /**
   * For a jump (a ride, Continue, a map tap): fetches the meta of the tiles within `radiusM` (default 800 m) of world (x, z) first in the queue
   * and answers when each is in or has failed. Answers at once when nothing is missing (no districts, no tiles, or all loaded), so a caller
   * can ask every time. With tile data set (`hasTileData()`) it also makes the generated tiles within `radiusM` of that point wanted, as if the
   * player stood there, and answers once each is built, has failed, or 900 updates have passed (the answer is never an error); the point is let
   * go when it answers, so a caller that must keep the tiles has to ask again or arrive. Hero districts are the loader's (`loader.ensureLoaded`).
   */
  ensureLoaded(x: number, z: number, radiusM?: number): Promise<EnsureReport>;
  /** True from `setTileData` with rows and a `blob` until the data is taken away: the game's jump sites only call `ensureLoaded` while it is. */
  hasTileData(): boolean;
  /**
   * Gives the streaming code the game's renderer: from then on a district's textures are uploaded a few at a time and its shaders compiled
   * (while the game keeps drawing) before it appears, inside the loader's millisecond budget. Without it (a test, a game that has none) a
   * district's textures upload in the first frame that draws it, as before.
   */
  attach(gpu: GpuHandle | null): void;
  /** Gives it the crowd and the props physics: the people and the knockable things of a district join them with it and leave with it. */
  attachGame(game: GameHooks): void;
  /** And the restaurants, which the game makes later. */
  attachRestaurants(r: RestaurantHooks): void;
  /** Turns the upload drip and the shader compile off and on again (the hitch gate runs the same field without them to show what they save). */
  setPrepare(on: boolean): void;
  /** Zeroes the timing numbers (the loader's longest step and update, the host's upload and compile totals). */
  resetTimings(): void;
  stats(): StreamingStats;
  /** Check and dev builds: registers the four test districts (testDistrict.ts, loaded on demand); returns their ids. */
  registerTestField(opts?: { spot?: boolean; heavy?: boolean; shape?: Partial<import('./testDistrict.ts').HeavyShape> }): Promise<string[]>;
  /** Check and dev builds: registers a patch of generated tiles with rows and fine meta that needs no network (testDistrict.ts), for the meta probe. */
  registerMetaField(): Promise<{ ids: string[]; centre: { x: number; z: number } }>;
  /**
   * Check and dev builds: gives the streaming code a block of generated tiles (rows and a blob fetcher that make the same bytes every time and need no
   * network, synthTile.ts) far out in the desert, which the tile layer then builds around the player; returns where it is.
   */
  registerTileField(opts?: { side?: number; seed?: number; tiles?: TileData['tiles'] }): Promise<{ side: number; tileM: number; centre: { x: number; z: number }; origin: { x: number; z: number }; failNext(id: string): void; blobs(): number; failed(): number }>;
  /** The generated-tile layer (tileLayer.ts), or null until tile data with a `blob` is set and the layer's chunk has loaded. */
  tiles(): TileLayer | null;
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

/** What the browser says about this device (any of it may be hidden): the tile layer's starting class follows. */
function deviceFacts(): DeviceFacts {
  if (typeof navigator === 'undefined') return {};
  return { cores: navigator.hardwareConcurrency, memoryGB: (navigator as { deviceMemory?: number }).deviceMemory };
}

/** Real entropy that does not go through Math.random (the purity check replaces that). */
function entropy(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

export function createStreaming(o: StreamingOptions): Streaming {
  const registry = createRegistry<DistrictBuilder>();
  const host = createDistrictHost({ scene: o.scene, target: o.target, pooledLights: o.pooledLights, lightPool: o.lightPool, batchFar: o.batchFar, vipOpen: o.vipOpen, openings: o.openings, smallPartsM2: o.lighterFar ? MIN_PART_M2 : 0, near: (def) => near(def, 0) });
  const near = (def: { bounds: Parameters<typeof distanceToBounds>[0] }, slack: number): boolean => focuses.some((f) => distanceToBounds(def.bounds, f.x, f.z) <= FULL_DETAIL_M + slack);
  let looks = 0;
  /** Which districts show their small parts: the near ones (50 m of slack on the way out, so one does not flicker). */
  const showNear = (): void => {
    if (looks++ % 10) return;
    for (const [id, on] of host.smallState()) {
      const def = registry.get(id);
      if (def) host.showSmall(id, near(def, on ? 50 : 0));
    }
  };
  const loader = createLoader(registry, host, o.config, o.clock ?? realNow);
  const meta = createMetaStore({});
  const pyramid = createMapPyramid({});
  const mapLayer = createMapLayer({
    pyramid,
    heroFeatures: (b) => meta.heroFeaturesWithin(b),
    heroMarkers: (b) => meta.heroMarkersWithin(b),
    noHeroes: () => meta.stats().heroes === 0,
    extent() {
      const r = meta.rows?.extent ?? null;
      const h = meta.heroBounds();
      if (!r) return h;
      if (!h) return r;
      return { minX: Math.min(r.minX, h.minX), maxX: Math.max(r.maxX, h.maxX), minZ: Math.min(r.minZ, h.minZ), maxZ: Math.max(r.maxZ, h.maxZ) };
    },
  });
  // The generated tiles: made when tile data with a `blob` is set, from chunks that are downloaded then and not before (a visit without them pays nothing).
  let tileLayer: TileLayer | null = null;
  let tileKit: TileKit | null = null;
  let tileToken = 0;
  const stopTiles = (): void => {
    tileToken++; // a start that is still waiting for its chunks gives up
    if (tileLayer) tileLayer.reset();
    tileLayer = null;
    loader.setTileRadii(null);
  };
  const startTiles = async (d: TileData & { rows: PackedRows; blob: NonNullable<TileData['blob']> }): Promise<void> => {
    const token = ++tileToken;
    const [layerMod, buildMod] = await Promise.all([import('./tileLayer.ts'), import('./tileBuild.ts')]);
    if (token !== tileToken) return;
    // one material and one window atlas for every tile, kept for the session (a quarter megabyte): tiles still being unloaded are drawing with it
    const kit = (tileKit ??= buildMod.createTileKit());
    const grid = d.rows.grid;
    tileLayer = layerMod.createTileLayer({
      registry,
      loader,
      rows: d.rows,
      blob: d.blob,
      makeInput: (row, bytes, density) => buildMod.tileDistrictInput(row, bytes, density, grid, kit),
      facts: deviceFacts(),
      ...d.tiles,
    });
  };
  let tileData = false;
  const setTileData = (d: TileData | null): void => {
    releaseJumps(); // whoever waits for tiles of the old data is let go
    tileData = !!(d?.rows && d.blob);
    meta.setRows(d?.rows ?? null);
    meta.setFetcher(d?.fetchMeta);
    pyramid.setGrid(d?.rows?.grid ?? null);
    pyramid.setFetcher(d?.fetchMapTile);
    stopTiles();
    if (d?.rows && d.blob) {
      startTiles({ ...d, rows: d.rows, blob: d.blob }).catch((e: unknown) => {
        console.warn('Streaming: the tile layer could not start:', e);
        releaseJumps();
      });
    }
  };
  /** The meta of every district that has one, as the registry gave it (so a district whose row is unchanged is not checked again). */
  let heroSrc = new Map<string, DistrictMeta>();
  let metaSynced = -1;
  const syncMeta = (): void => {
    metaSynced = registry.version;
    const seen = new Map<string, DistrictMeta>();
    for (const d of registry.all()) {
      if (!d.meta) continue;
      seen.set(d.id, d.meta);
      if (heroSrc.get(d.id) !== d.meta) meta.setHero(d.meta);
    }
    for (const id of heroSrc.keys()) if (!seen.has(id)) meta.removeHero(id);
    heroSrc = seen;
  };
  const focus: FocusPoint = { id: 'cat', x: 0, z: 0, vx: 0, vz: 0 };
  const focuses: FocusPoint[] = [focus];
  // Jumps (ensureLoaded with tile data set): each is one more focus point until the tiles around it are built (jumps.ts). Every wanted tile near the point
  // is built (the loader holds it) or has failed; a point with no tiles near it is ready at once.
  const jumps = createJumps({
    focuses,
    ready: (x, z, radiusM) =>
      tileLayer !== null &&
      tileLayer.source.near(x, z, radiusM).every((t) => t.state === 'failed' || (t.state === 'registered' && ['loaded', 'failed'].includes(loader.state(t.id)))),
  });
  function releaseJumps(): void {
    jumps.releaseAll();
  }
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
    meta,
    pyramid,
    mapLayer,
    setTileData,
    update(dt, p, vehicle = false) {
      if (registry.version !== metaSynced) syncMeta();
      if (!tileLayer && registry.size === 0 && loader.idle() && meta.idle()) {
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
      focus.vehicle = vehicle;
      if (!meta.idle()) meta.setFocus(focuses);
      if (tileLayer) tileLayer.update(dt * 1000, focuses); // the tiles it registers are the loader's to build, in this same frame
      loader.update(focuses);
      showNear();
      if (jumps.size) jumps.settle(dt);
    },
    reset() {
      releaseJumps();
      if (tileLayer) tileLayer.reset();
      loader.unloadAll();
      meta.reset();
      pyramid.reset();
      started = false;
    },
    ensureLoaded(x, z, radiusM = 800) {
      const metaDone = meta.ensureLoaded(x, z, radiusM);
      if (!tileData) return metaDone;
      return Promise.all([metaDone, jumps.add(x, z, radiusM)]).then(([report]) => report);
    },
    hasTileData: () => tileData,
    attach(handle) {
      gpu = handle;
      host.attach(handle);
    },
    attachGame: (game) => host.attachGame(game),
    attachRestaurants: (r) => host.attachRestaurants(r),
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
      small: host.smallState(),
      meta: meta.stats(),
      map: pyramid.stats(),
      tiles: tileLayer ? tileLayer.stats() : null,
    }),
    async registerTestField(opts) {
      const m = await import('./testDistrict.ts');
      ticks = () => m.testFieldStats.ticks;
      if (opts?.heavy) return m.registerHeavyField(registry, opts.shape);
      return m.registerTestField(registry, opts);
    },
    tiles: () => tileLayer,
    async registerTileField(opts) {
      const m = await import('./testDistrict.ts');
      return m.registerTileField({ setTileData: (d) => setTileData(d) }, opts);
    },
    async registerMetaField() {
      const m = await import('./testDistrict.ts');
      return m.registerMetaField({ setTileData: (d) => setTileData(d) });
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
