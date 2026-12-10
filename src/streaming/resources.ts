// What a district made, so unloading it gives everything back (streaming PR 2; plan section 5 "the loader", section 8 budgets).
//
// A district's build function makes its textures, materials and canvases through `ctx.res` instead of with `new`. On unload the scope
// disposes exactly those, and every geometry in the district's group except the ones marked `shared`. Anything else a district uses
// (a material from a module-level cache, a texture other districts share) is NOT the district's to free: disposing it would recompile a
// shader or upload a picture again for everyone still using it. Mark such an object with `res.shared(x)` (a no-op that says so out loud)
// and it is left alone; the churn check (scripts/streaming-probe.mjs) fails when a district leaks a geometry, a texture or a program.
//
// A canvas made with `res.canvas(w, h)` is counted into the district's canvas budget at 4 bytes a pixel (plan section 8 caps the
// resident total).

import * as THREE from 'three';

export interface ResourceStats {
  geometries: number;
  materials: number;
  textures: number;
  /** Megabytes of canvas pixels (width x height x 4) made through the scope. */
  canvasMB: number;
}

export interface ResourceScope {
  geometry<G extends THREE.BufferGeometry>(g: G): G;
  material<M extends THREE.Material>(m: M): M;
  texture<T extends THREE.Texture>(t: T): T;
  /** A canvas for a picture; counted into the district's canvas budget. */
  canvas(width: number, height: number): HTMLCanvasElement;
  /** The canvases made through the scope, in the order they were made (the purity check hashes what was painted on them). */
  canvases(): ReadonlyArray<HTMLCanvasElement>;
  /** The textures made through the scope, in the order they were made (the host uploads them to the GPU a few at a time before the district appears). */
  textures(): ReadonlyArray<THREE.Texture>;
  /** Says this object belongs to everyone (a module-level cache): unload leaves it alone. Returns it. */
  shared<T extends object>(o: T): T;
  isShared(o: object): boolean;
  /** Made through this scope (so unload frees it). */
  owns(o: object): boolean;
  stats(): ResourceStats;
  /** Runs the function when the scope is disposed (the district unloads): for what a district registered outside itself, like its parked cars in the far-car list. */
  onDispose(fn: () => void): void;
  /** Disposes what the scope made; safe to call twice. */
  dispose(): void;
}

export function createResourceScope(): ResourceScope {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const shared = new WeakSet<object>();
  const canvasList: HTMLCanvasElement[] = [];
  let canvasMB = 0;
  let done = false;
  const cleanups: Array<() => void> = [];
  const live = <T>(x: T): T => {
    if (done) throw new Error('resources: this district was already unloaded');
    return x;
  };
  return {
    geometry: (g) => (live(geometries.add(g)), g),
    material: (m) => (live(materials.add(m)), m),
    texture: (t) => (live(textures.add(t)), t),
    canvas(width, height) {
      live(0);
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      canvasMB += (width * height * 4) / 1048576;
      canvasList.push(c);
      return c;
    },
    canvases: () => canvasList,
    textures: () => [...textures],
    shared: (o) => (shared.add(o), o),
    isShared: (o) => shared.has(o),
    owns: (o) => geometries.has(o as THREE.BufferGeometry) || materials.has(o as THREE.Material) || textures.has(o as THREE.Texture),
    stats: () => ({ geometries: geometries.size, materials: materials.size, textures: textures.size, canvasMB }),
    onDispose: (fn) => void cleanups.push(fn),
    dispose() {
      if (done) return;
      done = true;
      for (const fn of cleanups.splice(0)) fn();
      for (const t of textures) if (!shared.has(t)) t.dispose();
      for (const m of materials) if (!shared.has(m)) m.dispose();
      for (const g of geometries) if (!shared.has(g)) g.dispose();
      geometries.clear();
      materials.clear();
      textures.clear();
      for (const c of canvasList) c.width = c.height = 0; // give the pixels back now, not when the garbage collector gets to them
      canvasList.length = 0;
      canvasMB = 0;
    },
  };
}
