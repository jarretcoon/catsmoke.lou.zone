// Who frees what a build function makes. A build function written for the compressed Strip (the Welcome sign) makes its own textures and materials with `new`,
// which is right there (the Strip is never unloaded) and a leak in a streamed district (the loader gives districts back: districtBuilder.ts, resources.ts). So the
// sign's constructors go through `ownTex` and `ownMat`: with nobody set they hand the object back untouched, and a streamed district sets its resource scope
// for the length of the build (`withOwner`) so unload frees them. Pure three.js: no DOM, so a unit test can run it.
import type * as THREE from 'three';

export interface Owner {
  texture<T extends THREE.Texture>(t: T): T;
  material<M extends THREE.Material>(m: M): M;
}

const NOBODY: Owner = { texture: (t) => t, material: (m) => m };
let current: Owner = NOBODY;

/** Runs `build` with `owner` taking every texture and material made through `ownTex` and `ownMat`; the previous owner is back afterwards, even if `build` throws. */
export function withOwner<R>(owner: Owner, build: () => R): R {
  const before = current;
  current = owner;
  try {
    return build();
  } finally {
    current = before;
  }
}

/** A texture the current owner frees on unload (nobody, outside a `withOwner`). */
export function ownTex<T extends THREE.Texture>(t: T): T {
  return current.texture(t);
}

/** A material the current owner frees on unload (nobody, outside a `withOwner`). */
export function ownMat<M extends THREE.Material>(m: M): M {
  return current.material(m);
}
