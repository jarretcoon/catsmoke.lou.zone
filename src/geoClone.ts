import { BufferGeometry } from 'three';

/**
 * `geometry.clone()` for the places that clone thousands of parts and keep only their data (attributes, index, bounds): the same buffers, without
 * the cost three.js hides in `clone()`. That is `new this.constructor().copy(this)`, and for a Box, Sphere, Cylinder, Capsule… the constructor draws a
 * whole default shape (a 32 x 16 sphere, a 32-sided cylinder) only for `copy` to throw it away: a second and a half of the Strip's build was that.
 * A plain BufferGeometry takes the data; it is not a SphereGeometry any more (nobody here reads `.parameters`), and it makes one object like
 * `clone()` did, so the check's pinned Math.random stream (a UUID per object) runs the same.
 */
export function cloneData(source: BufferGeometry): BufferGeometry {
  return new BufferGeometry().copy(source);
}
