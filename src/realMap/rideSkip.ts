// Skipping a ride on `?map=real`: the drives are as long as the real ones, so [C] cuts to the end of one. The picture goes dark, the ride ends as if it had
// arrived, and the light comes back once the streets and the buildings where Lou gets out are there. Pure, for the tests: main.ts moves Lou and draws the dark.

export interface SkipTarget {
  name: string;
  x: number;
  z: number;
}

const DARKEN_S = 0.35;
const LIGHTEN_S = 0.5;
/** Dark at least this long, and at most: a slow download is not a black screen for good. */
const LEAST_S = 0.5;
const MOST_S = 10;

export interface RideSkip {
  /** From the key to the first light: the keys do nothing meanwhile, and Lou stays where he is put. */
  readonly busy: boolean;
  /** Where he is held in the dark, or null. */
  readonly at: SkipTarget | null;
  /** How dark it is, 0 to 1. */
  readonly dark: number;
  start(to: SkipTarget): void;
  /**
   * Once a frame. `still` says whether he is still on that ride (it may have ended by itself while it got dark), `leave` ends it, `ready` whether the place
   * is there, and `land` puts him down.
   */
  update(dt: number, h: { still(): boolean; leave(to: SkipTarget): void; ready(to: SkipTarget): boolean; land(to: SkipTarget): void }): void;
}

export function createRideSkip(): RideSkip {
  let phase: 'off' | 'darken' | 'hold' | 'lighten' = 'off';
  let to: SkipTarget | null = null;
  let t = 0;
  let dark = 0;
  return {
    get busy() {
      return phase === 'darken' || phase === 'hold';
    },
    get at() {
      return phase === 'hold' ? to : null;
    },
    get dark() {
      return dark;
    },
    start(target) {
      if (phase === 'darken' || phase === 'hold') return;
      to = target;
      phase = 'darken';
      t = 0;
    },
    update(dt, h) {
      if (phase === 'off' || !to) return;
      t += dt;
      if (phase === 'darken') {
        dark = Math.min(1, dark + dt / DARKEN_S);
        if (!h.still()) phase = 'lighten';
        else if (dark >= 1) {
          h.leave(to);
          phase = 'hold';
          t = 0;
        }
      } else if (phase === 'hold') {
        if (t < LEAST_S || (t < MOST_S && !h.ready(to))) return;
        h.land(to);
        phase = 'lighten';
      } else {
        dark = Math.max(0, dark - dt / LIGHTEN_S);
        if (dark <= 0) {
          phase = 'off';
          to = null;
        }
      }
    },
  };
}
