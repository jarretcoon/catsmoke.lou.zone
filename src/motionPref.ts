/**
 * Motion and flashing the player has asked to tone down (the CSS side of this is in style.css).
 *
 * Whether motion is reduced is access.ts's `reduceMotion()` (the device's setting or the Accessibility option), read live. Emergency lights never flash faster than
 * 2 Hz (the web accessibility guideline allows three flashes a second), and with reduced motion they hold steady.
 */
import { reduceMotion } from './access';

/** Colours of the red and the blue light bar at time `t` (seconds): they swap twice a second, or both stay on. */
export function sirenColors(t: number): [number, number] {
  if (reduceMotion()) return [0xb01818, 0x2848d0];
  return Math.floor(t * 4) % 2 === 0 ? [0xff2020, 0x050a33] : [0x330505, 0x2050ff];
}

/** The colour of a chasing guard's flashlight beam at time `t`: red and blue swap twice a second, or one steady violet. */
export function chaseBeamColor(t: number): number {
  if (reduceMotion()) return 0xa048ff;
  return Math.floor(t * 4) % 2 === 0 ? 0xff3030 : 0x3060ff;
}
