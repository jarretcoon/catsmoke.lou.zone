// Which materials bakeStatic (staticBatch.ts) may fold into the shared vertex-coloured ones: plain, opaque, one-sided colours and nothing else.
import * as THREE from 'three';

/** A fold keeps the colour, the roughness and the metalness; a material that says anything more keeps its own. */
export function plainColour(mat: THREE.MeshStandardMaterial): boolean {
  if (mat.type !== 'MeshStandardMaterial' && !(mat.type === 'MeshPhysicalMaterial' && mat.userData.carRain)) return false;
  // a depth offset is an order of its own: paving that is laid to lie under the roads would come out on top of them
  if (mat.polygonOffset) return false;
  return !mat.map && !mat.transparent && !mat.vertexColors && !mat.wireframe && mat.side === THREE.FrontSide && !mat.userData.streetGlow;
}
