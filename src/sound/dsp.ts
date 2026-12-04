/**
 * Tiny sample-domain synthesis helpers. The game's little one-shot sounds (footsteps, thuds, clicks) are drawn into
 * AudioBuffers once, with these, instead of being rebuilt out of oscillators and filters for every step: a footstep
 * then costs one buffer source. No audio files; nothing here touches the Web Audio graph, so it also runs in Node
 * (the sound tests render every voice and check its level).
 */

/** A small deterministic random generator (mulberry32): the same seed gives the same sound on every device. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function whiteNoise(n: number, rand: () => number): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rand() * 2 - 1;
  return out;
}

/** Brown (random-walk) noise: the low rumble of wind, traffic and water. Peak-normalised to 1. */
export function brownNoise(n: number, rand: () => number): Float32Array {
  const out = new Float32Array(n);
  let b = 0;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    b = 0.985 * b + (rand() * 2 - 1) * 0.15;
    out[i] = b;
    peak = Math.max(peak, Math.abs(b));
  }
  if (peak > 0) for (let i = 0; i < n; i++) out[i] /= peak;
  return out;
}

type Kind = 'lowpass' | 'highpass' | 'bandpass';

/** One biquad (RBJ cookbook) over a whole array, returning a new array. */
export function biquad(x: Float32Array, kind: Kind, freq: number, q: number, sampleRate: number): Float32Array {
  const w0 = (2 * Math.PI * Math.min(freq, sampleRate * 0.45)) / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  let b0: number;
  let b1: number;
  let b2: number;
  if (kind === 'lowpass') {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = (1 - cos) / 2;
  } else if (kind === 'highpass') {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = (1 + cos) / 2;
  } else {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  }
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  const out = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** Multiply by an envelope: a short linear attack (seconds) and an exponential decay with time constant `tau`. */
export function envelope(x: Float32Array, sampleRate: number, attack: number, tau: number, gain = 1): Float32Array {
  const out = new Float32Array(x.length);
  const a = Math.max(1, Math.floor(attack * sampleRate));
  for (let i = 0; i < x.length; i++) {
    const t = i / sampleRate;
    out[i] = x[i] * gain * Math.exp(-t / tau) * (i < a ? i / a : 1);
  }
  return out;
}

/** Add `src` into `dst` starting at `offset` (seconds). */
export function mixInto(dst: Float32Array, src: Float32Array, sampleRate: number, offset = 0, gain = 1): void {
  const o = Math.floor(offset * sampleRate);
  for (let i = 0; i < src.length && o + i < dst.length; i++) dst[o + i] += src[i] * gain;
}

/** A decaying sine (a ring): `freq` Hz, `tau` seconds, optional pitch fall (a thud drops, a bell does not). */
export function ring(n: number, sampleRate: number, freq: number, tau: number, gain = 1, fall = 0, attack = 0.0005): Float32Array {
  const out = new Float32Array(n);
  let phase = 0;
  const a = Math.max(1, Math.floor(attack * sampleRate));
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const f = freq * (1 - fall * Math.min(1, t / (tau * 2)));
    phase += (2 * Math.PI * f) / sampleRate;
    out[i] = Math.sin(phase) * Math.exp(-t / tau) * gain * (i < a ? i / a : 1);
  }
  return out;
}

/** Scale so the loudest sample is exactly `peak`. */
export function normalise(x: Float32Array, peak: number): Float32Array {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) {
    const k = peak / m;
    for (let i = 0; i < x.length; i++) x[i] *= k;
  }
  return x;
}

/** Fade the last 4 ms to silence, so no buffer ends on a click. */
export function fadeTail(x: Float32Array, sampleRate: number, seconds = 0.004): Float32Array {
  const n = Math.min(x.length, Math.floor(seconds * sampleRate));
  for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n;
  return x;
}

/** Peak and RMS of a rendered sound (used by the sound tests). */
export function level(x: Float32Array): { peak: number; rms: number } {
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    if (a > peak) peak = a;
    sum += x[i] * x[i];
  }
  return { peak, rms: Math.sqrt(sum / Math.max(1, x.length)) };
}

/**
 * Make a seamless loop of `n` samples out of `x`, which is `n + f` samples long: the last `f` samples are cross-faded
 * into the first `f`, so the loop's end runs straight into its start with no click.
 */
export function loopFrom(x: Float32Array, n: number): Float32Array {
  const f = x.length - n;
  const out = x.slice(0, n);
  for (let i = 0; i < f && i < n; i++) {
    const k = i / f;
    out[i] = x[i] * k + x[n + i] * (1 - k);
  }
  return out;
}

/** `sin(2π · m · i / n + phase)`: a slow wobble that fits the loop exactly (m whole cycles), so it loops with no seam. */
export function wobble(i: number, n: number, m: number, phase = 0): number {
  return Math.sin((2 * Math.PI * m * i) / n + phase);
}

/** Sum of `parts[i]` scaled by `gains[i]`, into a new array. */
export function mix(parts: Float32Array[], gains: number[]): Float32Array {
  const out = new Float32Array(parts[0].length);
  for (let p = 0; p < parts.length; p++) {
    const a = parts[p];
    const g = gains[p];
    for (let i = 0; i < out.length; i++) out[i] += a[i] * g;
  }
  return out;
}
