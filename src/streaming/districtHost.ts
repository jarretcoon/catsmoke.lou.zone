// The three.js side of the loader: opens a district's builder, puts a finished district into the world, takes it out, and frees it
// (streaming PR 2; plan section 5). The loader (loader.ts) decides which district and when; this decides what that means for the
// scene and for the lists the rest of the game reads.
//
//   open    a fresh DistrictBuilder (its group is not in the scene yet)
//   step    one resumption of the build, with three.js's uuid draws kept off the world's random stream (isolation.ts)
//   finish  adds the group and the district's lights to the scene, appends the district's records to the world's own lists
//           (`world.colliders` and the rest, the arrays the cat, the cars and the minimap read), tells the light pool, measures the cost
//   unload  takes all of that out again, exactly (by object, never by position in a list), and disposes what the district owns
//   abort   disposes a build that never finished
//
// Nothing here runs unless a district is registered: with an empty registry the loader never calls the host.

import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { DistrictBuilder, MERGED_LISTS } from './districtBuilder.ts';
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
}

export interface DistrictHostApi extends DistrictHost<DistrictBuilder> {
  /** Districts that are in the world right now. */
  mountedCount(): number;
  /** Builds a district to the end without putting it in the world (the purity check); the caller frees it with `abort`. */
  buildDetached(def: DistrictDef<DistrictBuilder>): DistrictBuilder;
  /** What three.js's uuid draws are sent to while a district builds: a counter by default; the purity check passes real entropy. */
  setRandom(source: (() => number) | null): void;
}

type Merged = Map<MergedList, Set<unknown>>;

function removeAll(list: unknown[], gone: Set<unknown>): void {
  let j = 0;
  for (let i = 0; i < list.length; i++) if (!gone.has(list[i])) list[j++] = list[i];
  list.length = j;
}

export function createDistrictHost(o: HostOptions): DistrictHostApi {
  const mounted = new Map<string, Merged>();
  const idCounter = counterRandom(0x51ab);
  let random: (() => number) | null = null;
  const draw = (): number => (random ? random() : idCounter());

  const free = (b: DistrictBuilder): void => {
    for (const g of b.ownedGeometries()) g.dispose();
    b.res.dispose();
    b.mount.removeFromParent();
    b.mount.clear();
    b.worldObjects.length = 0;
  };

  const api: DistrictHostApi = {
    open: (def) => withRandom(draw, () => new DistrictBuilder(o.scene, def, o.pooledLights())),
    step: (_def, _b, gen) => withRandom(draw, () => gen.next().done === true),
    finish(def, b) {
      b.assertSupported();
      const merged: Merged = new Map();
      withRandom(draw, () => {
        o.scene.add(b.mount);
        for (const obj of b.worldObjects) o.scene.add(obj);
        for (const k of MERGED_LISTS) {
          const items = b[k] as unknown[];
          const into = o.target[k] as unknown[];
          for (let i = 0; i < items.length; i++) into.push(items[i]);
          merged.set(k, new Set(items));
        }
        b.mount.updateMatrixWorld(true);
      });
      mounted.set(def.id, merged);
      o.lightPool()?.rebind();
      return b.measure() satisfies ResidentCost;
    },
    abort(_def, b) {
      free(b);
    },
    unload(def, b) {
      const merged = mounted.get(def.id);
      if (merged) {
        for (const [k, gone] of merged) removeAll(o.target[k] as unknown[], gone);
        mounted.delete(def.id);
      }
      for (const obj of b.worldObjects) o.scene.remove(obj);
      o.scene.remove(b.mount);
      o.lightPool()?.rebind();
      free(b);
    },
    mountedCount: () => mounted.size,
    buildDetached(def) {
      const b = api.open(def);
      try {
        const gen = def.build(b);
        while (!api.step!(def, b, gen)) {
          // every step of the build, back to back
        }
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
