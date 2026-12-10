// The one place a shader may ask where it is in the world (streaming PR 7b-1; plan section 4, "no shader derives a UV from float32 world position").
//
// Why: a vertex shader that writes `modelMatrix * position` into a varying hands the fragment shader a float32 WORLD position. At 5 miles from the
// origin a float32 step is 0.5 mm, at 40 miles 4 mm; a texture coordinate or noise cell computed from it swims by up to 2.8 px at 40 miles
// (measured, plan 0.3c). Three computes `modelViewMatrix` in JavaScript doubles and rounds once, so anything built from it is exact at any
// distance: the camera is the origin of view space. These helpers build the few things a shader really needs from view space:
//   * `worldY`: the height of a point. Heights stay under a few kilometres, so float32 holds them to 0.1 mm (phase and fade effects, not UVs);
//   * `cameraRel`: the vector from the camera to a point, in the world's own axes (what `vWorld - cameraPosition` was);
//   * `FLAT_DISTANCE`: the horizontal distance from the camera to the object's origin (what `length(cameraPosition.xz - origin.xz)` was).
// The shaders that still read a world x/z for a pattern (noise, stripes, phases) are the ones listed in PENDING of checks/unit/worldframe.test.mjs;
// PR 7b-2 moves them onto a local position plus a district offset and empties that list. A new shader must come through here, not around it.
//
// Rules (same as realScale.ts, so the unit test can import this file in Node): no import of any kind, plain strings and pure functions, no
// Math.random, no clock, no browser global, erasable TypeScript only.

/** GLSL expression: the world height of a model-space point (`local` is a GLSL expression such as `transformed`). Height only: float32 is plenty. */
export function worldY(local: string): string {
  return `(modelMatrix * vec4(${local}, 1.0)).y`;
}

/**
 * GLSL expression: the vector from the camera to a model-space point, in the world's axes (not view axes): `viewMatrix` has no scale, so its
 * transpose is its inverse rotation. Exact at any distance because the translation comes from `modelViewMatrix` (doubles on the CPU).
 */
export function cameraRel(local: string): string {
  return `(transpose(mat3(viewMatrix)) * (modelViewMatrix * vec4(${local}, 1.0)).xyz)`;
}

/**
 * GLSL function `float wfFlatDistance()` for a vertex shader: the distance on the ground plane (x/z) from the camera to the object's origin.
 * In view space the origin is `c`; the world's up in view space is the second column of `viewMatrix`; take the up part off and what is left is flat.
 */
export const FLAT_DISTANCE = /* glsl */ `
float wfFlatDistance() {
  vec3 c = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float h = dot(c, viewMatrix[1].xyz);
  return sqrt(max(dot(c, c) - h * h, 0.0));
}
`;

/** The same two quantities in JavaScript doubles, for the unit test and the GPU probe to compare a shader's float32 answer against. */
export function flatDistance(cam: readonly [number, number, number], origin: readonly [number, number, number]): number {
  return Math.hypot(origin[0] - cam[0], origin[2] - cam[2]);
}
