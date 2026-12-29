// The three.js side of the loader: opens a district's builder, puts a finished district into the world, takes it out, and frees it
// (streaming PR 2; plan section 5). The loader (loader.ts) decides which district and when; this decides what that means for the
// scene and for the lists the rest of the game reads.
//
//   open    a fresh DistrictBuilder (its group is not in the scene yet)
//   step    one resumption of the build, with three.js's uuid draws kept off the world's random stream (isolation.ts). Once the build
//           itself is over, and when a renderer is attached (`attach`; the game does it, a node test does not), the same call carries on
//           with the two things that used to land in the first frame that drew the district (streaming PR 3), after making equal vertices one (weld.ts):
//             uploads   the district's textures go to the GPU one per step (`renderer.initTexture`), so the loader's millisecond budget
//                       spreads them over frames instead of one frame uploading every canvas the district painted;
//             compile   `renderer.compileAsync` builds the shader programs the district's materials need while the game keeps drawing; the
//                       step answers 'wait' until the GPU says they are linked, so no frame ever stands waiting for a link.
//   finish  adds the group and the district's lights to the scene, appends the district's records to the world's own lists
//           (`world.colliders` and the rest, the arrays the cat, the cars and the minimap read), tells the light pool, measures the cost
//   unload  takes all of that out again, exactly (by object, never by position in a list), and disposes what the district owns
//   abort   disposes a build that never finished (a compile still running is told to stop caring)
//
// Nothing here runs unless a district is registered: with an empty registry the loader never calls the host.
//
// Not covered, on purpose: three.js has no way to upload a geometry ahead of its first draw, so the vertex buffers of a district go up in
// the first frame that sees it (spread by frustum culling, and measured by the hitch gate in scripts/streaming-probe.mjs).

import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import type { PropDef } from '../chaos';
import type { RestaurantDef } from '../world/food';
import { freePeople, peopleSteps } from '../npcs';
import type { PeopleSet } from '../npcs';
import { DistrictBuilder, MERGED_LISTS } from './districtBuilder.ts';
import { FarBatch, farBatches } from './farBatch.ts';
import { GpuQueue, programsOf, shadowPrograms, useOnce } from './firstUse.ts';
import { onPlainCanvas } from './plainCanvas.ts';
import { raisedRoads } from '../world/raisedRoads.ts';
import { pictureOf } from '../world/textureKeep.ts';
import type { Raised } from '../world/raisedRoads.ts';
import { readWalls } from './coverWalls.ts';
import { drawnWalls } from './drawnWalls.ts';
import { ShutWalls } from './shutWalls.ts';
import { districtParts } from './partCull.ts';
import { coverGlow } from '../world/drawOrder.ts';
import { cheapDraws } from './cheapDraws.ts';
import { lods, weldSteps } from './weld.ts';
import { trimSmall } from './farLite.ts';
import type { MergedList } from './districtBuilder.ts';
import { counterRandom, withRandom } from './isolation.ts';
import type { DistrictHost } from './loader.ts';
import type { DistrictDef, ResidentCost } from './registry.ts';

export interface HostOptions {
  /** The real scene district groups and lights are added to. */
  scene: THREE.Scene;
  /** The world's own builder: its lists are what the rest of the game reads. */
  target: WorldBuilder;
  /** Read live: whether the world's point lights are records only (the light pool is on). */
  pooledLights: () => boolean;
  /** Read live: the light pool, to tell it the list of anchors changed. */
  lightPool: () => { rebind(): void } | null;
  /** Draw each district's plain meshes as batches in the far pass (farBatch.ts). */
  batchFar?: boolean;
  /** Parts under this many m2 are shown only near (farLite.ts); 0 or not given: always. */
  smallPartsM2?: number;
  /** Whether a district arriving now is near enough to show them. */
  near?: (def: DistrictDef<DistrictBuilder>) => boolean;
  /** Read live: Lou has VIP, so the ropes of a district that loads now are already down. */
  vipOpen?: () => boolean;
  /** Rooms that open in other districts' buildings (src/gameplay/openings.ts). */
  openings?: () => DistrictOpenings | null;
}

/** What lets a building that is already drawn open up for a room that is a district of its own. */
export interface DistrictOpenings {
  /** Called when a district's build is over, before anything of it is batched, uploaded or shown: one yield a step. */
  cut(b: DistrictBuilder): Generator<unknown, void, void>;
  /** What is left of upright walls (`Raised.walls`) of that district outside every room: also where a room only takes the solid things out and leaves what is drawn. */
  clear(b: DistrictBuilder, walls: readonly number[]): readonly number[];
  /** A district is in the world, or is leaving it. */
  mounted(id: string, b: DistrictBuilder): void;
  unmounted(id: string, b: DistrictBuilder): void;
  /** The inside whose room that spot is in, if it is there now, and the house light it wants (0 to 1). */
  room(x: number, y: number, z: number): {
    readonly id: string;
    readonly house?: number;
    readonly rooms: readonly RoomSpace[];
  } | null;
  /** The rooms under the open sky that an inside's own rooms look out on: he sees them as one with his. */
  terraces(id: string): readonly RoomSpace[];
}

export interface RoomSpace {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
}

/** The parts of the game that keep lists of their own of what a district brings. */
export interface GameHooks {
  /** The people Lou can beg from, pose for and steal from, and the guards (npcs.ts StripCrowdSystem). */
  crowd: { join(p: PeopleSet): void; leave(p: PeopleSet): void };
  /** What Lou can knock over (chaos.ts PropPhysics). Districts in the world before the game attached are already in it (`world.props`). */
  props: { register(defs: PropDef[]): void; unregister(defs: readonly PropDef[]): void };
}

/** Who works, queues and eats in a restaurant, and Lou's order there (src/restaurants.ts). */
export interface RestaurantHooks {
  join(def: RestaurantDef): void;
  leave(def: RestaurantDef): void;
}

/** What the host needs of the game's renderer to prepare a district before it appears. */
export interface GpuHandle {
  renderer: THREE.WebGLRenderer;
  camera: THREE.Camera;
  /** The target the game draws into (the bloom composer's buffer) or null for the screen: shaders must be compiled for the one that will be used. */
  target(): THREE.WebGLRenderTarget | null;
}

/** Totals over every district prepared since the last reset: what the hitch gate and the PR report read. */
export interface PrepStats {
  districts: number;
  /** Resumptions of a district's own build function, the time in them, and the longest one (the part of a step the district's author controls). */
  buildSteps: number;
  buildMs: number;
  longestBuildStepMs: number;
  /** `finish`: putting the district into the scene and the world's lists. */
  finishMs: number;
  longestFinishMs: number;
  textures: number;
  uploadMs: number;
  longestUploadMs: number;
  /** The time spent making equal vertices one (weld.ts), and the longest piece of it. */
  weldMs: number;
  longestWeldStepMs: number;
  compiles: number;
  /** The part of `compileAsync` that runs at once on the main thread (building the programs' source and handing it to the driver). */
  compileSyncMs: number;
  longestCompileSyncMs: number;
  /** Updates a district spent waiting for the GPU to link its shaders. */
  waits: number;
  /** Steps a finished shader waited for the GPU's queue to be empty, steps a depth shader was still linking, and questions about the queue that got no answer (firstUse.ts). */
  queueWaits: number;
  shadowWaits: number;
  queueGaveUp: number;
  /** Compiles that gave up waiting (a driver that never says ready) and carried on. */
  timeouts: number;
  /** Compiles that threw (reported to the console, the district carries on). */
  failures: number;
}

/**
 * One district's way to the scene, in milliseconds on the real clock (the frozen sim clock of the check does not touch it): what `T_load` of the loader gate is made of
 * (loader-design.md section 2, the pop-in rule). Timings vary run to run, so nothing may compare them for equality; they only describe.
 */
export interface DistrictPrepRow {
  id: string;
  /** Resumptions of the district's own build, and the time in them. */
  buildSteps: number;
  buildMs: number;
  /** The longest one of them, and the name it yielded ('end' for the work after the last): what the game stood still for. */
  longestStepMs: number;
  longestStep: string;
  /** Textures sent to the GPU before it appeared, and the time that took. */
  textures: number;
  uploadMs: number;
  /** The part of `compileAsync` that ran at once on the main thread. */
  compileSyncMs: number;
  /** From the compile being asked to the GPU saying every program is linked. */
  linkWaitMs: number;
  /** `finish`: putting it into the scene and the world's lists. */
  finishMs: number;
  /** From the first step of its build to the end of `finish` (includes the turns the loader's budget gave to other work). */
  totalMs: number;
}

export interface DistrictHostApi extends DistrictHost<DistrictBuilder> {
  /** Each district that reached the world since the last `resetPrepStats` (the last 256), oldest first. */
  districtLog(): DistrictPrepRow[];
  /** The game's renderer: from now on a district's textures are uploaded and its shaders compiled before it appears. null turns that off. */
  attach(gpu: GpuHandle | null): void;
  /** The game's own lists, once they exist: from now on people and props join them with their district and leave with it. */
  attachGame(game: GameHooks): void;
  /** The restaurants (src/restaurants.ts), once they exist: a district's joins them with it and leaves with it. */
  attachRestaurants(r: RestaurantHooks): void;
  prepStats(): PrepStats;
  resetPrepStats(): void;
  /** Districts that are in the world right now. */
  mountedCount(): number;
  /** Shows or leaves out a district's small parts; the size not shown is taken off the GPU. */
  showSmall(id: string, on: boolean): void;
  /** The districts that have small parts, and whether they are shown. */
  smallState(): Map<string, boolean>;
  /** Builds a district to the end without putting it in the world (the purity check); the caller frees it with `abort`. */
  buildDetached(def: DistrictDef<DistrictBuilder>): DistrictBuilder;
  /** What three.js's uuid draws are sent to while a district builds: a counter by default; the purity check passes real entropy. */
  setRandom(source: (() => number) | null): void;
}

type Merged = Map<MergedList, Set<unknown>>;

/** Where a district is on its way to the scene: building, then (with a renderer) uploads, then compile, then ready for `finish`. */
interface Prep {
  phase: 'build' | 'paint' | 'people' | 'openings' | 'walls' | 'weld' | 'batch' | 'uploads' | 'compile' | 'shadows' | 'linking' | 'use' | 'ready';
  people?: Generator<void>;
  cutting?: Generator<unknown, void, void>;
  /** Where its walls are drawn (drawnWalls.ts), read before anything is welded. */
  reading?: Generator<void, void, void>;
  /** Which of them nothing makes solid (shutWalls.ts). */
  shut?: ShutWalls;
  shutting?: Generator<void, Raised | null, void>;
  /** Its large walls (coverWalls.ts), read then too. */
  covering?: Generator<void, void, void>;
  welding?: Generator<void, void, void>;
  /** `batchFar`: the district's far-pass batches, being built and then built. */
  batching?: ReturnType<typeof FarBatch.build>;
  far?: FarBatch | null;
  queue: THREE.Texture[];
  /** The depth shaders it was the first to need, and the programs still to be asked about (firstUse.ts). */
  shadows?: THREE.Material[];
  use?: ReturnType<typeof programsOf>;
  gpuQueue?: GpuQueue;
  /** Set by `abort`: a compile that comes back later finds nobody waiting. */
  cancelled: boolean;
  linked: boolean;
  startedAt: number;
  /** The district's own row of `districtLog`, and when its first step ran. */
  row: DistrictPrepRow;
  firstAt: number;
}

/** How long the welding and the batches are worked on before the loader gets its turn back (most steps are small). */
const BATCH_SLICE_MS = 4;

/** Give up waiting for the GPU to link a district's shaders after this long and carry on (the old behaviour: link inside the first frame). */
const LINK_TIMEOUT_MS = 60000; // showing a district whose shaders are not ready freezes the page until they are: the Sphere's screen takes 20 s on Windows

/** The real clock. The PR check replaces `performance.now` with a frozen sim clock (`__game.freeze`); the prototype's is still the real one. */
export const realNow = (): number => Performance.prototype.now.call(performance);

function removeAll(list: unknown[], gone: Set<unknown>): void {
  let j = 0;
  for (let i = 0; i < list.length; i++) if (!gone.has(list[i])) list[j++] = list[i];
  list.length = j;
}

const LOG_ROWS = 256;
const emptyRow = (id: string): DistrictPrepRow => ({ id, buildSteps: 0, buildMs: 0, longestStepMs: 0, longestStep: '', textures: 0, uploadMs: 0, compileSyncMs: 0, linkWaitMs: 0, finishMs: 0, totalMs: 0 });

const emptyPrep = (): PrepStats => ({ districts: 0, buildSteps: 0, buildMs: 0, longestBuildStepMs: 0, finishMs: 0, longestFinishMs: 0, textures: 0, uploadMs: 0, longestUploadMs: 0, weldMs: 0, longestWeldStepMs: 0, compiles: 0, compileSyncMs: 0, longestCompileSyncMs: 0, waits: 0, queueWaits: 0, shadowWaits: 0, queueGaveUp: 0, timeouts: 0, failures: 0 });

export function createDistrictHost(o: HostOptions): DistrictHostApi {
  const mounted = new Map<string, { merged: Merged; b: DistrictBuilder }>();
  let game: GameHooks | null = null;
  let diners: RestaurantHooks | null = null;
  const preps = new WeakMap<DistrictBuilder, Prep>();
  const batched = new WeakMap<DistrictBuilder, FarBatch>();
  const smalls = new Map<string, { meshes: THREE.Mesh[]; on: boolean }>();
  const show = (meshes: THREE.Mesh[], on: boolean): void => {
    const off = new Set<THREE.BufferGeometry>();
    for (const m of meshes) {
      const lod = lods.get(m);
      if (!lod) m.layers.mask = on ? 1 : 0; // a whole small mesh: out of every camera, its own `visible` left to its district
      else {
        m.geometry = on ? lod.full : lod.far;
        off.add(on ? lod.far : lod.full);
      }
    }
    for (const g of off) g.dispose(); // its GPU buffers; they are made again when it is shown
  };
  let gpu: GpuHandle | null = null;
  let prep: PrepStats = emptyPrep();
  let log: DistrictPrepRow[] = [];
  const idCounter = counterRandom(0x51ab);
  let random: (() => number) | null = null;
  const draw = (): number => (random ? random() : idCounter());

  /** True when the GPU already holds this texture's current pixels. */
  const uploaded = (t: THREE.Texture): boolean => {
    const p = (gpu as GpuHandle).renderer.properties.get(t) as { __webglTexture?: unknown; __version?: number };
    return p.__webglTexture !== undefined && p.__version === t.version;
  };

  /** Every texture the district's materials or its resource scope hold that is not on the GPU yet, biggest picture last (small ones first lets more fit in a budget). */
  const pendingTextures = (b: DistrictBuilder): THREE.Texture[] => {
    const seen = new Set<THREE.Texture>(b.res.textures());
    b.mount.traverse((obj) => {
      const m = (obj as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      for (const x of Array.isArray(m) ? m : [m]) {
        for (const v of Object.values(x)) if ((v as THREE.Texture | null)?.isTexture === true) seen.add(v as THREE.Texture);
      }
    });
    const size = (t: THREE.Texture): number => {
      const img = pictureOf(t);
      return (img?.width ?? 0) * (img?.height ?? 0);
    };
    return [...seen].filter((t) => t.version > 0 && !uploaded(t)).sort((a, b2) => size(a) - size(b2));
  };

  /** Start compiling the district's shaders for the target the game draws into; the sync part runs here, the linking in the GPU process. */
  const startCompile = (b: DistrictBuilder, p: Prep): void => {
    const g = gpu as GpuHandle;
    const t0 = realNow();
    // The district's own point lights are real scene lights when the pool is off: they change how many lights every shader is written for,
    // so they go into what is compiled (compile() reads the lights of the object it is given). They are re-parented to the scene by `finish`.
    const bundle = withRandom(draw, () => {
      const group = new THREE.Group();
      group.add(b.mount);
      for (const obj of b.worldObjects) group.add(obj);
      return group;
    });
    const prevTarget = g.renderer.getRenderTarget();
    try {
      g.renderer.setRenderTarget(g.target());
      withRandom(draw, () =>
        g.renderer.compileAsync(bundle, g.camera, o.scene).then(
          () => {
            p.linked = true;
          },
          (e: unknown) => {
            console.warn('District shader compile failed:', e);
            prep.failures++;
            p.linked = true;
          },
        ),
      );
    } catch (e) {
      console.warn('District shader compile failed:', e);
      prep.failures++;
      p.linked = true;
    } finally {
      g.renderer.setRenderTarget(prevTarget);
      // leave the group: `finish` (or `abort`) puts each object where it belongs
      bundle.clear();
    }
    const took = realNow() - t0;
    prep.compiles++;
    prep.compileSyncMs += took;
    if (took > prep.longestCompileSyncMs) prep.longestCompileSyncMs = took;
    p.row.compileSyncMs = took;
    p.startedAt = realNow();
  };

  /** The build is over: upload, compile, wait. True when the district is ready for `finish`. */
  const prepareStep = (b: DistrictBuilder, p: Prep): boolean | 'wait' => {
    const g = gpu as GpuHandle;
    if (p.phase === 'uploads') {
      const t = p.queue.shift();
      if (t) {
        const t0 = realNow();
        g.renderer.initTexture(t);
        const took = realNow() - t0;
        prep.textures++;
        prep.uploadMs += took;
        p.row.textures++;
        p.row.uploadMs += took;
        if (took > prep.longestUploadMs) prep.longestUploadMs = took;
        return false;
      }
      p.phase = 'compile';
    }
    if (p.phase === 'compile') {
      startCompile(b, p);
      p.phase = 'shadows';
      return false;
    }
    if (p.phase === 'shadows') {
      p.shadows = withRandom(draw, () => shadowPrograms(g.renderer, o.scene, g.camera, [b.mount, ...b.worldObjects]));
      p.phase = 'linking';
      if (!p.linked) return 'wait';
    }
    if (p.phase === 'linking') {
      if (!p.linked && realNow() - p.startedAt > LINK_TIMEOUT_MS) {
        console.warn(`District ${b.def.id}: the GPU did not report its shaders ready in ${LINK_TIMEOUT_MS / 1000} s; showing it anyway`);
        prep.timeouts++;
        p.linked = true;
      }
      if (!p.linked) {
        prep.waits++;
        return 'wait';
      }
      p.phase = 'use';
      p.use = programsOf(g.renderer, [b.mount, ...b.worldObjects], p.shadows);
      p.gpuQueue = new GpuQueue(g.renderer);
      p.row.linkWaitMs = realNow() - p.startedAt;
      prep.districts++;
    }
    if (p.phase === 'use') {
      // one a step, and none while the GPU has work queued: the question would hold the page until that is done
      const list = p.use ?? [];
      const late = realNow() - p.startedAt > LINK_TIMEOUT_MS;
      const at = list.findIndex((x) => x.isReady());
      if (at >= 0 && !late) {
        if (!p.gpuQueue!.done()) {
          prep.queueWaits++;
          return 'wait';
        }
        useOnce(list.splice(at, 1)[0]);
      } else if (list.length && !late) {
        prep.shadowWaits++; // a depth shader still linking
        return 'wait';
      } else {
        prep.queueGaveUp += p.gpuQueue!.gaveUp;
        p.gpuQueue!.drop();
        p.phase = 'ready';
      }
      if (p.phase === 'use') return false;
    }
    return true;
  };

  /** One resumption of the build alone (no uploads, no compile): what the detached purity builds run. */
  const buildStep = (gen: Generator<unknown, void, void>): IteratorResult<unknown, void> => withRandom(draw, () => onPlainCanvas(() => gen.next()));

  /** Paints the next picture its sheets wait for; false when there is none. */
  const paintStep = (b: DistrictBuilder): boolean => {
    const next = b.paints.shift();
    if (next) withRandom(draw, () => onPlainCanvas(next));
    return !!next;
  };

  const free = (b: DistrictBuilder): void => {
    b.paints.length = 0;
    const p = preps.get(b);
    if (p) p.cancelled = true;
    p?.gpuQueue?.drop();
    preps.delete(b);
    const far = batched.get(b);
    if (far) farBatches.delete(far);
    districtParts.delete(b.mount);
    drawnWalls.drop(b);
    raisedRoads.drop(b);
    b.mount.traverse((o) => {
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); // its matrices and colours (the geometry's own attributes go with the geometry)
    });
    for (const g of b.ownedGeometries()) g.dispose();
    freePeople(b.people);
    b.res.dispose();
    b.mount.removeFromParent();
    b.mount.clear();
    b.worldObjects.length = 0;
  };

  const api: DistrictHostApi = {
    open: (def) => withRandom(draw, () => new DistrictBuilder(o.scene, def, o.pooledLights(), o.target)),
    step(_def, b, gen) {
      let p = preps.get(b);
      if (!p) preps.set(b, (p = { phase: 'build', queue: [], cancelled: false, linked: false, startedAt: 0, row: emptyRow(b.def.id), firstAt: realNow() }));
      if (p.phase === 'build') {
        const t0 = realNow();
        const at = buildStep(gen);
        const took = realNow() - t0;
        if (took > p.row.longestStepMs) {
          p.row.longestStepMs = took;
          p.row.longestStep = at.done ? 'end' : String(at.value);
        }
        prep.buildSteps++;
        prep.buildMs += took;
        if (took > prep.longestBuildStepMs) prep.longestBuildStepMs = took;
        p.row.buildSteps++;
        p.row.buildMs += took;
        if (!at.done) return at.value === 'wait' ? 'wait' : false; // (its plan is made on another core: districts/roadPlanner.ts)
        p.phase = 'paint';
      }
      if (p.phase === 'paint') {
        const t0 = realNow();
        if (paintStep(b)) {
          const took = realNow() - t0;
          prep.buildMs += took;
          p.row.buildMs += took;
          if (took > prep.longestBuildStepMs) prep.longestBuildStepMs = took;
          if (took > p.row.longestStepMs) {
            p.row.longestStepMs = took;
            p.row.longestStep = 'a picture';
          }
          return false;
        }
        p.phase = 'people';
      }
      if (p.phase === 'people') {
        // the people it asked for, one a step (each is a body of their own); they are in none of the game's lists until `finish`
        p.people ??= peopleSteps(b.crowd, b.people, (g) => b.worldObjects.push(g), b.firstPerson, 1);
        const steps = p.people;
        if (!withRandom(draw, () => steps.next().done)) return false;
        p.phase = 'openings';
      }
      if (p.phase === 'openings') {
        const openings = o.openings?.();
        if (openings) {
          p.cutting ??= openings.cut(b);
          const steps = p.cutting;
          if (!withRandom(draw, () => steps.next().done)) return false;
        }
        p.phase = 'walls';
      }
      if (p.phase === 'walls') {
        // (before the question for the renderer: what stands round the place he starts in is built before there is one)
        if (o.batchFar) {
          p.shut ??= new ShutWalls(b.def.bounds);
          p.reading ??= drawnWalls.read(b, b.mount, p.shut.take);
          if (!p.reading.next().done) return false;
          p.shutting ??= p.shut.shut(b.colliders, b.raised);
          const more = p.shutting.next();
          if (!more.done) return false;
          if (more.value) b.raised.push({ floors: [], walls: o.openings?.()?.clear(b, more.value.walls) ?? more.value.walls });
          p.covering ??= readWalls(b.mount);
          if (!p.covering.next().done) return false;
          cheapDraws(b.mount, (m) => b.res.shared(m));
        }
        if (!gpu) return true; // no renderer attached (a node test, a build with no game): nothing to prepare
        // (an inside is not welded: its builder is older than this and may keep hold of a geometry to move it; and it is never in the far pass)
        // (streets and planting say that theirs may be)
        p.phase = b.def.near && !b.def.near.thin ? 'uploads' : 'weld';
        if (p.phase === 'uploads') p.queue = pendingTextures(b);
        return false;
      }
      if (p.phase === 'weld') {
        p.welding ??= weldSteps(b.mount, b.res, o.smallPartsM2 ? trimSmall(o.smallPartsM2) : undefined);
        const from = realNow();
        let done = false;
        do {
          const t0 = realNow();
          done = p.welding.next().done === true;
          const took = realNow() - t0;
          prep.weldMs += took;
          if (took > prep.longestWeldStepMs) prep.longestWeldStepMs = took;
        } while (!done && realNow() - from < BATCH_SLICE_MS);
        if (!done) return false;
        p.phase = o.batchFar && (!b.def.near || b.def.near.batched) ? 'batch' : 'uploads';
        if (p.phase === 'uploads') p.queue = pendingTextures(b);
        return false;
      }
      if (p.phase === 'batch') {
        // in steps of its own: the batches' textures and shaders are uploaded and compiled with the rest
        p.batching ??= FarBatch.build(b.mount, b.res);
        const from = realNow();
        let step = p.batching.next();
        while (!step.done && realNow() - from < BATCH_SLICE_MS) step = p.batching.next();
        if (!step.done) return false;
        p.far = step.value;
        p.phase = 'uploads';
        p.queue = pendingTextures(b);
        return false;
      }
      return prepareStep(b, p);
    },
    finish(def, b) {
      const t0 = realNow();
      b.assertSupported();
      const merged: Merged = new Map();
      withRandom(draw, () => {
        o.scene.add(b.mount);
        for (const obj of b.worldObjects) o.scene.add(obj);
        for (const k of MERGED_LISTS) {
          const vip = k === 'colliders' && b.vipColliders.length > 0 && o.vipOpen?.() ? new Set<unknown>(b.vipColliders) : null;
          const items = vip ? (b[k] as unknown[]).filter((c) => !vip.has(c)) : (b[k] as unknown[]);
          const into = o.target[k] as unknown[];
          for (let i = 0; i < items.length; i++) into.push(items[i]);
          merged.set(k, new Set(items));
        }
        b.mount.updateMatrixWorld(true);
        coverGlow(b.mount); // only now: the far batches were built from the plain order, so they cost no extra draws
        for (const obj of b.worldObjects) {
          obj.updateMatrixWorld(true);
          coverGlow(obj);
        }
      });
      mounted.set(def.id, { merged, b });
      raisedRoads.add(b, b.raised);
      if (o.batchFar) districtParts.add(b.mount, def.bounds);
      const small: THREE.Mesh[] = [];
      b.mount.traverse((x) => {
        if (lods.has(x) || x.userData.small) small.push(x as THREE.Mesh);
      });
      if (small.length) {
        const on = o.near?.(def) ?? true;
        show(small, on);
        smalls.set(def.id, { meshes: small, on });
      }
      if (game) {
        game.crowd.join(b.people);
        if (b.props.length) game.props.register(b.props);
      }
      for (const r of b.restaurants) diners?.join(r);
      o.openings?.()?.mounted(def.id, b);
      const far = preps.get(b)?.far;
      if (far) {
        farBatches.add(far);
        batched.set(b, far);
      }
      o.lightPool()?.rebind();
      const cost = b.measure() satisfies ResidentCost;
      const took = realNow() - t0;
      prep.finishMs += took;
      if (took > prep.longestFinishMs) prep.longestFinishMs = took;
      const p = preps.get(b);
      if (p) {
        p.row.finishMs = took;
        p.row.totalMs = realNow() - p.firstAt;
        log.push(p.row);
        if (log.length > LOG_ROWS) log.shift();
      }
      return cost;
    },
    abort(_def, b) {
      free(b);
    },
    unload(def, b) {
      smalls.delete(def.id);
      const row = mounted.get(def.id);
      if (row) {
        for (const [k, gone] of row.merged) removeAll(o.target[k] as unknown[], gone);
        mounted.delete(def.id);
        if (game) {
          game.crowd.leave(b.people);
          game.props.unregister(b.props);
        }
        for (const r of b.restaurants) diners?.leave(r);
        o.openings?.()?.unmounted(def.id, b);
      }
      for (const obj of b.worldObjects) o.scene.remove(obj);
      o.scene.remove(b.mount);
      o.lightPool()?.rebind();
      free(b);
    },
    mountedCount: () => mounted.size,
    showSmall(id, on) {
      const s = smalls.get(id);
      if (!s || s.on === on) return;
      s.on = on;
      show(s.meshes, on);
    },
    smallState: () => new Map([...smalls].map(([id, s]) => [id, s.on])),
    attach(handle) {
      gpu = handle;
    },
    attachRestaurants(r) {
      diners = r;
      for (const { b } of mounted.values()) for (const def of b.restaurants) r.join(def);
    },
    attachGame(g) {
      game = g;
      for (const { b } of mounted.values()) g.crowd.join(b.people);
    },
    prepStats: () => ({ ...prep }),
    districtLog: () => log.map((r) => ({ ...r })),
    resetPrepStats() {
      prep = emptyPrep();
      log = [];
    },
    buildDetached(def) {
      const b = api.open(def);
      try {
        const gen = def.build(b);
        while (!buildStep(gen).done) {
          // every step of the build, back to back (no uploads, no compile: nothing is shown)
        }
        while (paintStep(b));
        b.assertSupported();
      } catch (e) {
        api.abort(def, b); // a build that throws must not leave its half-made district behind
        throw e;
      }
      return b;
    },
    setRandom(source) {
      random = source;
    },
  };
  return api;
}
