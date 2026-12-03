/**
 * Motion and flashing the player has asked to tone down (the CSS side of this is in style.css).
 *
 * `prefers-reduced-motion` is read live, since it can change while the game runs. Emergency lights never flash faster than
 * 2 Hz (the web accessibility guideline allows three flashes a second), and with reduced motion they hold steady.
 */
const query = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

export const reducedMotion = (): boolean => !!query?.matches;

/** Colours of the red and the blue light bar at time `t` (seconds): they swap twice a second, or both stay on. */
export function sirenColors(t: number): [number, number] {
  if (reducedMotion()) return [0xb01818, 0x2848d0];
  return Math.floor(t * 4) % 2 === 0 ? [0xff2020, 0x050a33] : [0x330505, 0x2050ff];
}

/** The colour of a chasing guard's flashlight beam at time `t`: red and blue swap twice a second, or one steady violet. */
export function chaseBeamColor(t: number): number {
  if (reducedMotion()) return 0xa048ff;
  return Math.floor(t * 4) % 2 === 0 ? 0xff3030 : 0x3060ff;
}
