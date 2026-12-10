/**
 * Lou's shell fur is desktop-only for now: phones and tablets get the Low fur level (no shells, the baked fur normal map only)
 * whatever the graphics level is. Shells on a phone GPU are unmeasured, and the touch path must stay as it was until an S25
 * measurement says otherwise. Pure on purpose (no three.js): checks/unit/furgate.test.mjs reads it under plain node.
 */
export type FurDevice = 'desktop' | 'tablet' | 'phone';
export type FurLevel = 'low' | 'medium' | 'high' | 'ultra';

export function furQualityFor(quality: FurLevel, device: FurDevice): FurLevel {
  return device === 'desktop' ? quality : 'low';
}
