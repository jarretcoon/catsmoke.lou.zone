import * as THREE from 'three';
import { SIGHT_WINDOW_GLSL, SIGHT_WINDOW_HEAD, sightLou } from '../sightLine';

const made = new WeakMap<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();

/**
 * A lit material for shelves and racks that stand free in a room: where one comes between the camera and Lou it opens a window round him (sightLine.ts).
 * Its solid takes `seeOver` (builder.ts), so that the camera rises and looks down over it: in an aisle two yards wide there is no other place for the camera.
 */
export function sightWindow(from: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let m = made.get(from);
  if (!m) {
    m = from.clone();
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSightLou = sightLou;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${SIGHT_WINDOW_HEAD}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${SIGHT_WINDOW_GLSL}`);
    };
    m.customProgramCacheKey = () => 'sight-window';
    m.userData.holes = true;
    m.userData.sightWindow = true; // for the static batch, which folds plain colours into one material (staticBatch.ts)
    made.set(from, m);
  }
  return m;
}
