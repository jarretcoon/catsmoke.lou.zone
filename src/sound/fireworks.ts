/** The sounds of fireworks (world/fireworks.ts): the boom of a shell in the sky, the crackle of one that twinkles, and the thump of the mortar. Drawn once each, like every little sound (dsp.ts). */
import { biquad, brownNoise, rng, whiteNoise } from './dsp.ts';

const peak = (x: Float32Array, to: number): Float32Array => {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= to / m;
  return x;
};

/** A shell opening high over the street: the crack, the thump in the chest, and the roll of it off the towers. */
export function renderBoom(sr: number, variant: number): Float32Array {
  const n = Math.floor(sr * 1.9), r = rng(7001 + variant * 17), low = biquad(brownNoise(n, r), 'lowpass', 130 + variant * 25, 0.8, sr), crack = biquad(whiteNoise(n, r), 'lowpass', 1500, 0.6, sr), out = new Float32Array(n);
  const echo = Math.floor(sr * (0.19 + variant * 0.05)), again = Math.floor(sr * (0.47 + variant * 0.07));
  const at = (i: number): number => (i < 0 ? 0 : (() => { const t = i / sr; return low[i] * Math.min(1, t / 0.006) * Math.exp(-t / 0.33) * 2.4 + Math.sin(2 * Math.PI * (58 - 14 * Math.min(1, t * 3)) * t) * Math.exp(-t / 0.16) * 0.8 + crack[i] * Math.exp(-t / 0.028) * 0.7; })());
  for (let i = 0; i < n; i++) out[i] = (at(i) + 0.34 * at(i - echo) + 0.2 * at(i - again)) * Math.min(1, (n - i) / (sr * 0.2));
  return peak(out, 0.92);
}

/** Hundreds of little bangs, thinning out. */
export function renderCrackle(sr: number): Float32Array {
  const n = Math.floor(sr * 1.7), r = rng(9107), out = new Float32Array(n);
  for (let k = 0; k < 190; k++) {
    const at = Math.floor(n * 0.92 * r() ** 1.5), long = Math.floor(sr * (0.004 + r() * 0.007)), loud = (0.25 + 0.75 * r()) * (1 - at / n);
    for (let i = 0; i < long && at + i < n; i++) out[at + i] += (r() * 2 - 1) * loud * Math.exp((-4 * i) / long);
  }
  return peak(biquad(out, 'highpass', 900, 0.7, sr), 0.8);
}
