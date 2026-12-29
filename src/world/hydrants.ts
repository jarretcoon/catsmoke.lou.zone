import type { PlatformBox } from './builder';

/** A fire hydrant on a street that is loaded (world metres). The street blocks put them in the list (districts/hydrantKit.ts); src/gushers.ts knocks them off. */
export interface Hydrant {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Knocked off its flange. */
  off: boolean;
  /** Takes it out of the picture, or puts it back. */
  show(on: boolean): void;
  /** What Lou and a slow car bump into. */
  box: PlatformBox;
}
export const hydrants = new Set<readonly Hydrant[]>();
