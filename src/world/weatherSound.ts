import { SoundFX } from '../audio';
import { bus } from '../sound/bus';
import type { Loop } from '../sound/bus';
import type { LoopKind } from '../sound/loops';

/**
 * The weather you can hear, on the game's one audio engine (src/sound/bus.ts): a rain bed and a gust of wind in the dust
 * (two looping beds on the ambience channel, so the Sound switch, the Volume and Effects sliders and the Background
 * setting all apply), and thunder that follows each lightning flash by the time sound takes to travel (a close strike
 * cracks at once, a far one rumbles seconds later), played by SoundFX.playThunder, which raises the [Thunder] caption.
 * Nothing is built until the weather asks for it, and nothing plays before the title screen's first touch.
 */

interface Bed {
  kind: LoopKind;
  loop: Loop | null;
  /** Seconds the bed has been silent: it is let go after a few. */
  idle: number;
}
const rain: Bed = { kind: 'rain', loop: null, idle: 0 };
const wind: Bed = { kind: 'wind', loop: null, idle: 0 };

/** How loud a bed is at full weather (1 = a bed as loud as the water loops). */
const RAIN_LEVEL = 0.8;
const WIND_LEVEL = 0.6;

function drive(bed: Bed, gain: number, dt: number): void {
  if (gain < 0.006) {
    if (bed.loop && (bed.idle += dt) > 2.5) {
      bed.loop.stop(0.6);
      bed.loop = null;
    } else bed.loop?.set(0, 0.5);
    return;
  }
  bed.idle = 0;
  // the buffer is drawn the first time it is wanted (null until then): try again on the next call
  if (!bed.loop) bed.loop = bus.loop(bus.loopBuffer(bed.kind), { channel: 'amb' });
  bed.loop?.set(gain, 0.6);
}

/** Call a few times a second (`dt` seconds apart): how hard it rains and how much dust the wind carries (0..1), already faded for indoors. */
export function setWeatherSound(rainNow: number, dust: number, dt = 0.2): void {
  if (!bus.ctx) return;
  if (!bus.background) {
    drive(rain, 0, dt);
    drive(wind, 0, dt);
    return;
  }
  drive(rain, rainNow * RAIN_LEVEL, dt);
  // the desert's own wind (places.ts) is always there; this is the extra gust a dust storm brings
  drive(wind, Math.max(0, dust - 0.15) * WIND_LEVEL, dt);
}

/** One thunderclap, `delay` seconds from now, `loud` 0..1. */
export function thunder(delay: number, loud: number): void {
  SoundFX.current?.playThunder(Math.max(0.2, Math.min(1, loud)), Math.max(0, delay));
}
