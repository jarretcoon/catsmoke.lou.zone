// Skipping a ride on `?map=real`: the drives are as long as the real ones, so [C] cuts to the end of one. The picture goes dark, the ride ends as if it had
// arrived, and the light comes back once the streets and the buildings where Lou gets out are there. Pure, for the tests: main.ts moves Lou and draws the dark.

export interface SkipTarget {
  name: string;
  x: number;
  z: number;
  /** He is put on this very spot, in the room of this district, once that is there; without it, on the pavement nearest to it. */
  room?: string;
}

/**
 * Where he stands after getting out at the curb point (x, z) of a lane that points along `yaw`: on the pavement at its right, the nearest spot `clear` says
 * has nothing in it, up to a few car lengths along; the one straight beside the car when none has.
 */
export function dropSpot(c: { x: number; z: number; yaw: number }, clear: (x: number, z: number) => boolean): { x: number; z: number } {
  const s = Math.sin(c.yaw);
  const k = Math.cos(c.yaw);
  const at = (side: number, on: number): { x: number; z: number } => ({ x: c.x - k * side + s * on, z: c.z + s * side + k * on });
  for (let on = 0; on <= 14; on += 2)
    for (const side of [3.4, 4, 4.6, 5.2])
      for (const dir of on ? [1, -1] : [1]) {
        const p = at(side, on * dir);
        if (clear(p.x, p.z)) return p;
      }
  return at(2.7, 0);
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
