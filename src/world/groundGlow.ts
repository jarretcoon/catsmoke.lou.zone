// What the street lamps, the signs and the lit hotels throw on the ground at night, all of it together: the ground shows its own colour a little, in warm light.
// Hundreds of lamps cannot each be a light; without this a side street or a parking lot away from the neon is black.
import * as THREE from 'three';

/** How much of its colour the ground gives back at night, for `b.nightGlow`. */
export const GROUND_NIGHT = 0.22;
const LAMPS = new THREE.Color(0xffdcb8);

/** Makes a ground material ready for it: register the result with `b.nightGlow(m, 0, GROUND_NIGHT)`. */
export function lampLit<T extends THREE.MeshStandardMaterial>(m: T, color?: number): T {
  m.emissive.copy(color === undefined ? m.color : new THREE.Color(color)).multiply(LAMPS);
  m.emissiveMap = m.map;
  m.emissiveIntensity = 0;
  m.userData.lampLit = true; // (black at night until it is registered: checks/unit/lamplit.test.mjs)
  return m;
}

/** Both at once, for a place's own paving or gravel in one picture or one colour. */
export function lampGround(b: { nightGlow(m: THREE.MeshStandardMaterial, day: number, night: number): THREE.MeshStandardMaterial }, m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  return b.nightGlow(lampLit(m), 0, GROUND_NIGHT);
}
