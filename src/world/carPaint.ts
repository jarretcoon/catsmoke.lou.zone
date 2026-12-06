import * as THREE from 'three';

/**
 * Clear-coat on car paint: a thin glossy layer over the colour, like the lacquer on a real car. The colour underneath is the one the
 * paint always had; the coat adds the sharp reflection of the sky, the sun and the street lamps along the roof, the bonnet and the doors,
 * so a car looks lacquered instead of flat. No mesh and no draw call is added (the coat is a second lobe in the paint's own shader);
 * the cost is a little more work per car pixel. One place for the two numbers, so every car's coat matches.
 */
export const CLEARCOAT = 0.7;
export const CLEARCOAT_ROUGHNESS = 0.09;

/** A paint material with the coat on: the full cars (vehicles.ts), the instanced lot and road cars and the baked car paint. */
export function carPaintMaterial(params: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ ...params, clearcoat: CLEARCOAT, clearcoatRoughness: CLEARCOAT_ROUGHNESS });
}
