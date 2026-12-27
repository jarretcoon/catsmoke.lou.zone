import * as THREE from 'three';
import type { ResourceScope } from '../streaming/resources.ts';

const kept = new Map<string | object, THREE.CanvasTexture>();

/**
 * A picture that comes out the same in every district is drawn once and kept: each district gets a texture of its own (its own repeat and offset, freed with
 * the district) over that one canvas, and the graphics card holds the pixels once too (three uploads by source). From the LINQ the ground, the roofs, the
 * leaves and the tunnels' lining were 400 pictures of ten kinds and an eighth of all the room there is. `make` draws it on a canvas that no district owns; `what` is its name, or the thing that describes it.
 */
export function sharedPicture(res: ResourceScope, what: string | object, make: () => THREE.CanvasTexture): THREE.CanvasTexture {
  let own = kept.get(what);
  if (!own) kept.set(what, (own = make()));
  return res.texture(own.clone());
}

/** A canvas for `sharedPicture`: it outlives the district that happens to draw it first. */
export function keptCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}
