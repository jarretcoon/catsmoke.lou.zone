/**
 * The short sounds of the game, drawn into sample arrays once (see dsp.ts): footsteps for every surface, jump and land,
 * doors, the car door, and the menu's clicks. Pure functions of (kind, variant, sample rate): the same sound on every
 * device, and `scripts/sound-check.mjs`-style tests can render and measure every one of them without a browser.
 * Each voice is peak-normalised; how loud it plays is decided where it is played (steps.ts, ui.ts).
 */
import { biquad, envelope, fadeTail, mixInto, normalise, rng, ring, whiteNoise } from './dsp';

export type Surface = 'sidewalk' | 'asphalt' | 'carpet' | 'tile' | 'grass' | 'metal' | 'gravel';
export const SURFACES: readonly Surface[] = ['sidewalk', 'asphalt', 'carpet', 'tile', 'grass', 'metal', 'gravel'];
export const STEP_VARIANTS = 4;

/** How loud each surface is next to the others (a paw on carpet is nearly silent; on tile or metal it clicks). */
export const SURFACE_LOUDNESS: Record<Surface, number> = {
  sidewalk: 0.85,
  asphalt: 0.7,
  carpet: 0.32,
  tile: 1,
  grass: 0.5,
  metal: 0.8,
  gravel: 0.8,
};

const N = (sr: number, seconds: number) => Math.max(8, Math.floor(sr * seconds));

/** One paw touching down on `surface`. Variants differ in tone and timing so no two steps in a row are alike. */
export function renderStep(surface: Surface, variant: number, sr: number): Float32Array {
  const r = rng(7919 * (SURFACES.indexOf(surface) + 1) + variant * 104729);
  const v = variant / (STEP_VARIANTS - 1); // 0..1 across the variants
  let out: Float32Array;
  switch (surface) {
    case 'sidewalk': {
      const n = N(sr, 0.09);
      out = envelope(biquad(whiteNoise(n, r), 'bandpass', 1900 + v * 700, 0.9, sr), sr, 0.0008, 0.011);
      mixInto(out, envelope(biquad(whiteNoise(n, r), 'highpass', 4500, 0.7, sr), sr, 0.0003, 0.0025, 0.35), sr);
      mixInto(out, ring(n, sr, 150 - v * 25, 0.018, 0.5, 0.35), sr);
      break;
    }
    case 'asphalt': {
      const n = N(sr, 0.1);
      out = envelope(biquad(whiteNoise(n, r), 'bandpass', 1300 + v * 500, 0.8, sr), sr, 0.001, 0.014);
      mixInto(out, envelope(biquad(whiteNoise(n, r), 'lowpass', 600, 0.7, sr), sr, 0.001, 0.03, 0.6), sr);
      mixInto(out, ring(n, sr, 118 - v * 18, 0.022, 0.55, 0.3), sr);
      break;
    }
    case 'carpet': {
      const n = N(sr, 0.11);
      out = envelope(biquad(whiteNoise(n, r), 'lowpass', 820 + v * 260, 0.7, sr), sr, 0.007, 0.024);
      mixInto(out, ring(n, sr, 88, 0.03, 0.35, 0.25, 0.004), sr);
      break;
    }
    case 'tile': {
      const n = N(sr, 0.2);
      out = envelope(biquad(whiteNoise(n, r), 'bandpass', 3100 + v * 600, 1.2, sr), sr, 0.0004, 0.0055);
      mixInto(out, ring(n, sr, 2250 + v * 220, 0.028, 0.22), sr, 0.0008);
      mixInto(out, ring(n, sr, 1130 + v * 90, 0.05, 0.18), sr, 0.0008);
      mixInto(out, envelope(biquad(whiteNoise(n, r), 'lowpass', 2000, 0.7, sr), sr, 0.002, 0.06, 0.07), sr, 0.01);
      mixInto(out, ring(n, sr, 140, 0.015, 0.25, 0.3), sr);
      break;
    }
    case 'grass': {
      const n = N(sr, 0.15);
      const rustle = biquad(whiteNoise(n, r), 'bandpass', 3800 + v * 900, 0.7, sr);
      out = envelope(rustle, sr, 0.022, 0.045);
      mixInto(out, ring(n, sr, 96, 0.025, 0.28, 0.2, 0.004), sr);
      break;
    }
    case 'metal': {
      const n = N(sr, 0.26);
      out = envelope(biquad(whiteNoise(n, r), 'bandpass', 2600, 1, sr), sr, 0.0004, 0.005, 0.8);
      const partials: Array<[number, number, number]> = [
        [430 + v * 30, 0.09, 0.5],
        [887 + v * 40, 0.07, 0.34],
        [1393, 0.05, 0.2],
        [2210, 0.035, 0.12],
      ];
      for (const [f, tau, g] of partials) mixInto(out, ring(n, sr, f, tau, g), sr);
      break;
    }
    default: {
      // gravel: four or five tiny grains in a row
      const n = N(sr, 0.13);
      out = new Float32Array(n);
      const grains = 4 + (variant % 2);
      for (let i = 0; i < grains; i++) {
        const at = r() * 0.06;
        const g = envelope(biquad(whiteNoise(N(sr, 0.04), r), 'bandpass', 2400 + r() * 1800, 0.8, sr), sr, 0.0004, 0.007, 0.5 + r() * 0.5);
        mixInto(out, g, sr, at);
      }
      mixInto(out, ring(n, sr, 110, 0.02, 0.45, 0.3), sr);
    }
  }
  return fadeTail(normalise(out, 0.9), sr);
}

/** A landing's body: the low thud under the paws (played with a slowed-down step on top). */
export function renderThud(sr: number): Float32Array {
  const n = N(sr, 0.3);
  const r = rng(424242);
  const out = ring(n, sr, 78, 0.075, 1, 0.5, 0.002);
  mixInto(out, envelope(biquad(whiteNoise(n, r), 'lowpass', 320, 0.7, sr), sr, 0.001, 0.04, 0.5), sr);
  return fadeTail(normalise(out, 0.9), sr);
}

/** Take-off: a soft airy "hup" (a short bandpassed breath that rises). */
export function renderJump(sr: number): Float32Array {
  const n = N(sr, 0.16);
  const r = rng(31337);
  const a = biquad(whiteNoise(n, r), 'bandpass', 900, 0.8, sr);
  const b = biquad(whiteNoise(n, r), 'bandpass', 2200, 0.8, sr);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / n; // 0..1: the low band fades out as the high band comes in
    const w = Math.sin(Math.PI * Math.min(1, t * 1.25));
    out[i] = (a[i] * (1 - t) + b[i] * t * 0.7) * w;
  }
  return fadeTail(normalise(out, 0.9), sr);
}

/** A door and the change of air: someone walks from the street into a casino, or back out. */
export function renderDoor(kind: 'in' | 'out', sr: number): Float32Array {
  const n = N(sr, 0.7);
  const r = rng(kind === 'in' ? 5150 : 5151);
  const air = biquad(whiteNoise(n, r), 'bandpass', kind === 'in' ? 520 : 760, 0.55, sr);
  const out = new Float32Array(n);
  const peakAt = kind === 'in' ? 0.1 : 0.06;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const up = Math.min(1, t / peakAt);
    out[i] = air[i] * up * Math.exp(-Math.max(0, t - peakAt) / 0.16);
  }
  mixInto(out, ring(n, sr, 105, 0.05, 0.55, 0.3, 0.003), sr, 0.07); // the door's soft thunk
  mixInto(out, envelope(biquad(whiteNoise(N(sr, 0.03), r), 'bandpass', 2600, 1.1, sr), sr, 0.0003, 0.004, 0.3), sr, 0.065); // the latch
  return fadeTail(normalise(out, 0.9), sr, 0.02);
}

/** A shop's bell over the door: two notes. */
export function renderShopBell(sr: number): Float32Array {
  const n = N(sr, 0.9);
  const out = new Float32Array(n);
  mixInto(out, ring(n, sr, 1760, 0.22, 0.6), sr, 0);
  mixInto(out, ring(n, sr, 3520, 0.12, 0.2), sr, 0);
  mixInto(out, ring(n, sr, 1318.5, 0.3, 0.7), sr, 0.11);
  mixInto(out, ring(n, sr, 2637, 0.14, 0.2), sr, 0.11);
  return fadeTail(normalise(out, 0.9), sr, 0.03);
}

/** A car door shutting: thud, latch and a body rattle. */
export function renderCarDoor(sr: number): Float32Array {
  const n = N(sr, 0.4);
  const r = rng(8008);
  const out = ring(n, sr, 130, 0.055, 0.9, 0.25, 0.002);
  mixInto(out, envelope(biquad(whiteNoise(n, r), 'bandpass', 1500, 0.9, sr), sr, 0.0005, 0.016, 0.45), sr);
  mixInto(out, ring(n, sr, 420, 0.12, 0.2), sr, 0.012);
  mixInto(out, envelope(biquad(whiteNoise(N(sr, 0.03), r), 'bandpass', 3000, 1.2, sr), sr, 0.0003, 0.003, 0.35), sr, 0.085); // latch
  return fadeTail(normalise(out, 0.9), sr);
}

export type UiKind = 'click' | 'tick' | 'on' | 'off' | 'open' | 'close';
export const UI_KINDS: readonly UiKind[] = ['click', 'tick', 'on', 'off', 'open', 'close'];

/** The menu's sounds: all small, all in the same bright register so the game's UI sounds like one family. */
export function renderUi(kind: UiKind, sr: number): Float32Array {
  const r = rng(99 + UI_KINDS.indexOf(kind));
  let out: Float32Array;
  switch (kind) {
    case 'click': {
      const n = N(sr, 0.07);
      out = ring(n, sr, 1850, 0.008, 1);
      mixInto(out, ring(n, sr, 920, 0.014, 0.5), sr);
      mixInto(out, envelope(biquad(whiteNoise(n, r), 'highpass', 3500, 0.7, sr), sr, 0.0002, 0.002, 0.25), sr);
      break;
    }
    case 'tick': {
      const n = N(sr, 0.04);
      out = ring(n, sr, 2600, 0.004, 1);
      mixInto(out, ring(n, sr, 1300, 0.006, 0.4), sr);
      break;
    }
    case 'on': {
      const n = N(sr, 0.22);
      out = ring(n, sr, 740, 0.05, 0.8);
      mixInto(out, ring(n, sr, 1110, 0.07, 0.8), sr, 0.06);
      break;
    }
    case 'off': {
      const n = N(sr, 0.22);
      out = ring(n, sr, 1110, 0.05, 0.8);
      mixInto(out, ring(n, sr, 740, 0.07, 0.8), sr, 0.06);
      break;
    }
    case 'open': {
      const n = N(sr, 0.32);
      const air = biquad(whiteNoise(n, r), 'bandpass', 1800, 0.8, sr);
      out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = air[i] * Math.sin(Math.PI * Math.min(1, (i / n) * 1.6)) * 0.35;
      mixInto(out, ring(n, sr, 659, 0.06, 0.7), sr, 0.02);
      mixInto(out, ring(n, sr, 988, 0.09, 0.8), sr, 0.09);
      break;
    }
    default: {
      const n = N(sr, 0.28);
      const air = biquad(whiteNoise(n, r), 'bandpass', 1400, 0.8, sr);
      out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = air[i] * Math.sin(Math.PI * Math.min(1, (i / n) * 1.6)) * 0.3;
      mixInto(out, ring(n, sr, 988, 0.05, 0.7), sr, 0.02);
      mixInto(out, ring(n, sr, 659, 0.08, 0.8), sr, 0.08);
    }
  }
  return fadeTail(normalise(out, 0.9), sr);
}
