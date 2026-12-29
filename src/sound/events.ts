/**
 * The one-off sounds that sit on top of the place beds: a murmur of voices, a plate, the airport's chime, a bubble,
 * a tyre squeak, a splash. Drawn once into sample arrays (see dsp.ts), played at random by places.ts. Each is
 * peak-normalised; how loud it plays is decided where it is played.
 */
import { biquad, envelope, fadeTail, mixInto, normalise, ring, rng, whiteNoise } from './dsp';

export type EventKind = 'murmur' | 'clink' | 'clatter' | 'splash' | 'chime' | 'ding' | 'bubble' | 'squeak' | 'plunge' | 'starUp' | 'escaped' | 'ride' | 'cheer' | 'cough' | 'transit' | 'tuning' | 'newsman';

export const MURMUR_VARIANTS = 4;

const N = (sr: number, seconds: number) => Math.max(8, Math.floor(sr * seconds));

/** A few syllables of "people talking" a long way off: short bursts of noise through a wandering vowel band. */
export function renderMurmur(variant: number, sr: number): Float32Array {
  const r = rng(4001 + variant * 313);
  const dur = 0.6 + r() * 0.55;
  const out = new Float32Array(N(sr, dur + 0.1));
  let t = 0.02;
  while (t < dur - 0.08) {
    const len = 0.07 + r() * 0.1;
    const n = N(sr, len);
    const burst = biquad(whiteNoise(n, r), 'bandpass', 280 + r() * 560, 3.2, sr);
    for (let i = 0; i < n; i++) burst[i] *= Math.sin((Math.PI * i) / n) ** 1.5;
    mixInto(out, burst, sr, t, 0.6 + r() * 0.5);
    t += len + 0.02 + r() * 0.07;
  }
  return fadeTail(normalise(biquad(out, 'lowpass', 2600, 0.7, sr), 0.9), sr, 0.02);
}

/** A glass or a plate set down: two bright rings and a tick. */
function renderClink(variant: number, sr: number): Float32Array {
  const r = rng(4101 + variant * 17);
  const n = N(sr, 0.3);
  const f = 2900 + r() * 900;
  const out = ring(n, sr, f, 0.045, 0.7);
  mixInto(out, ring(n, sr, f * 1.51, 0.03, 0.4), sr);
  mixInto(out, envelope(biquad(whiteNoise(n, r), 'highpass', 4000, 0.7, sr), sr, 0.0002, 0.003, 0.4), sr);
  return fadeTail(normalise(out, 0.9), sr);
}

/** A pan on a hob, two or three knocks. */
function renderClatter(variant: number, sr: number): Float32Array {
  const r = rng(4201 + variant * 29);
  const out = new Float32Array(N(sr, 0.5));
  let at = 0;
  for (let k = 0; k < 2 + (variant % 2); k++) {
    const n = N(sr, 0.12);
    const knock = envelope(biquad(whiteNoise(n, r), 'bandpass', 1500 + r() * 800, 1.4, sr), sr, 0.0005, 0.02);
    mixInto(knock, ring(n, sr, 700 + r() * 300, 0.03, 0.5), sr);
    mixInto(out, knock, sr, at, 0.6 + r() * 0.4);
    at += 0.08 + r() * 0.12;
  }
  return fadeTail(normalise(out, 0.9), sr);
}

/** Somebody jumps in at the pool: a rush of water, then droplets. */
function renderSplash(variant: number, sr: number): Float32Array {
  const r = rng(4301 + variant * 41);
  const n = N(sr, 0.9);
  const rush = envelope(biquad(whiteNoise(n, r), 'bandpass', 1500 + variant * 250, 0.5, sr), sr, 0.006, 0.14);
  mixInto(rush, envelope(biquad(whiteNoise(n, r), 'lowpass', 500, 0.7, sr), sr, 0.01, 0.2, 0.8), sr);
  for (let d = 0; d < 5; d++) mixInto(rush, ring(N(sr, 0.12), sr, 1500 + r() * 1700, 0.018, 1, 0, 0.0003), sr, 0.08 + r() * 0.55, 0.12 + r() * 0.1);
  return fadeTail(normalise(rush, 0.9), sr);
}

/** The airport's two-note chime before an announcement: a falling third. */
function renderChime(sr: number): Float32Array {
  const n = N(sr, 2.2);
  const out = new Float32Array(n);
  mixInto(out, ring(n, sr, 659.25, 0.45, 0.6, 0, 0.004), sr);
  mixInto(out, ring(n, sr, 1318.5, 0.25, 0.14, 0, 0.004), sr);
  mixInto(out, ring(n, sr, 523.25, 0.8, 0.6, 0, 0.004), sr, 0.5);
  mixInto(out, ring(n, sr, 1046.5, 0.4, 0.14, 0, 0.004), sr, 0.5);
  return fadeTail(normalise(out, 0.9), sr, 0.05);
}

/** An elevator's ding. */
function renderDing(sr: number): Float32Array {
  const n = N(sr, 1.3);
  const out = ring(n, sr, 1046.5, 0.5, 0.7, 0, 0.002);
  mixInto(out, ring(n, sr, 2093, 0.25, 0.25, 0, 0.002), sr);
  mixInto(out, ring(n, sr, 3135.9, 0.12, 0.1, 0, 0.002), sr);
  return fadeTail(normalise(out, 0.9), sr, 0.04);
}

/** A bubble rising in a tank: a short sine that slides up. */
function renderBubble(variant: number, sr: number): Float32Array {
  const r = rng(4401 + variant * 53);
  const n = N(sr, 0.22);
  const out = new Float32Array(n);
  const f0 = 420 + r() * 700;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    phase += (2 * Math.PI * f0 * (1 + 1.6 * Math.min(1, t / 0.06))) / sr;
    out[i] = Math.sin(phase) * Math.exp(-t / 0.035) * Math.min(1, i / (0.002 * sr));
  }
  return fadeTail(normalise(out, 0.9), sr);
}

/** A tyre squealing on a garage's painted floor, a long way off. */
function renderSqueak(variant: number, sr: number): Float32Array {
  const r = rng(4501 + variant * 61);
  const n = N(sr, 0.45 + r() * 0.2);
  const out = new Float32Array(n);
  const f0 = 1500 + r() * 500;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f = f0 * (1 + 0.5 * t) * (1 + 0.02 * Math.sin(2 * Math.PI * 38 * (i / sr)));
    phase += (2 * Math.PI * f) / sr;
    out[i] = (Math.sin(phase) + 0.45 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase)) * Math.sin(Math.PI * t) ** 1.2;
  }
  return fadeTail(normalise(out, 0.9), sr);
}

/** Lou's splash: a plunge (a low thump of displaced water), a rush, a scatter of droplets. */
function renderPlunge(sr: number): Float32Array {
  const r = rng(4601);
  const n = N(sr, 1.1);
  const out = ring(n, sr, 170, 0.07, 0.9, 0.5, 0.001);
  mixInto(out, envelope(biquad(whiteNoise(n, r), 'bandpass', 1300, 0.5, sr), sr, 0.003, 0.16, 1), sr);
  mixInto(out, envelope(biquad(whiteNoise(n, r), 'lowpass', 600, 0.7, sr), sr, 0.004, 0.22, 0.8), sr);
  for (let d = 0; d < 9; d++) mixInto(out, ring(N(sr, 0.12), sr, 1200 + r() * 2200, 0.02, 1, 0, 0.0003), sr, 0.05 + r() * 0.7, 0.15 + r() * 0.15);
  return fadeTail(normalise(out, 0.9), sr, 0.03);
}

/** The pitches of a star-up run, in semitones above 740 Hz (a minor-pentatonic climb). */
const RISE = [0, 3, 5, 7, 10, 12];

/** A star goes up: a run of bright radio blips, one more for each star, ending higher each time, with an alarm thump under three or more. */
function renderStarUp(variant: number, sr: number): Float32Array {
  const notes = Math.min(RISE.length, variant + 2);
  const step = 0.085;
  const out = new Float32Array(N(sr, step * notes + 0.55));
  for (let k = 0; k < notes; k++) {
    const f = 740 * 2 ** (RISE[k] / 12);
    const last = k === notes - 1;
    const len = N(sr, last ? 0.5 : 0.18);
    const tau = last ? 0.16 : 0.05;
    const tone = ring(len, sr, f, tau, 0.7, 0, 0.001);
    mixInto(tone, ring(len, sr, f * 2.01, tau * 0.6, 0.25, 0, 0.001), sr);
    mixInto(tone, ring(len, sr, f * 3.02, tau * 0.35, 0.1, 0, 0.001), sr);
    mixInto(out, tone, sr, k * step);
  }
  if (variant >= 2) mixInto(out, ring(N(sr, 0.4), sr, 96, 0.12, 0.5, 0.002), sr, 0, 0.5 + 0.1 * variant);
  return fadeTail(normalise(out, 0.9), sr, 0.03);
}

/** Lou shook the heat: four rising notes that settle (D G B D), and a long soft breath out under them. */
function renderEscaped(sr: number): Float32Array {
  const r = rng(4701);
  const out = new Float32Array(N(sr, 1.7));
  [587.33, 783.99, 987.77, 1174.66].forEach((f, k) => {
    const len = N(sr, 1.3);
    const tone = ring(len, sr, f, 0.22 + 0.04 * k, 0.6, 0, 0.003);
    mixInto(tone, ring(len, sr, f * 2, 0.14, 0.18, 0, 0.003), sr);
    mixInto(out, tone, sr, k * 0.09);
  });
  mixInto(out, envelope(biquad(whiteNoise(out.length, r), 'bandpass', 1100, 0.5, sr), sr, 0.12, 0.3, 0.45), sr, 0.04);
  return fadeTail(normalise(out, 0.9), sr, 0.05);
}

/** A whoop: a voice that glides up and eases off, with a little vibrato (a tourist who liked the cloud). */
function whoop(sr: number, f0: number): Float32Array {
  const n = N(sr, 0.55);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const glide = 1 + 0.6 * Math.min(1, t / 0.16) - 0.18 * Math.max(0, (t - 0.28) / 0.25);
    phase += (2 * Math.PI * f0 * glide * (1 + 0.015 * Math.sin(2 * Math.PI * 6 * t))) / sr;
    let s = 0;
    for (let h = 1; h <= 8; h++) s += Math.sin(h * phase) / h;
    out[i] = s * Math.min(1, t / 0.025) * Math.exp(-Math.max(0, t - 0.2) / 0.16);
  }
  return biquad(out, 'lowpass', 2600, 0.7, sr);
}

/** One hand clap: a burst of noise through a band, snapped off. */
function clap(sr: number, r: () => number): Float32Array {
  return envelope(biquad(whiteNoise(N(sr, 0.06), r), 'bandpass', 1400 + r() * 1800, 0.8, sr), sr, 0.0004, 0.011);
}

/** `count` claps scattered between `from` and `to` seconds, thickest in the middle (a crowd taking a moment to start and stop). */
function claps(out: Float32Array, sr: number, r: () => number, from: number, to: number, count: number): void {
  for (let k = 0; k < count; k++) mixInto(out, clap(sr, r), sr, from + (to - from) * (0.5 + 0.5 * (r() + r() - 1)), 0.35 + 0.65 * r());
}

/**
 * Tourists cheering. variant = level * 2 + take: level 0 is one whoop and a few claps, 1 is two whoops and a patter of
 * claps, 2 is three whoops and applause that swells and dies away over two seconds.
 */
function renderCheer(variant: number, sr: number): Float32Array {
  const level = Math.floor(variant / 2);
  const r = rng(4800 + variant * 37);
  const out = new Float32Array(N(sr, level === 2 ? 2.7 : level === 1 ? 1.7 : 1.1));
  const f = (a: number) => a * (0.94 + 0.12 * r());
  mixInto(out, whoop(sr, f(340)), sr, 0);
  if (level >= 1) mixInto(out, whoop(sr, f(430)), sr, 0.12, 0.8);
  if (level >= 2) mixInto(out, whoop(sr, f(500)), sr, 0.22, 0.7);
  claps(out, sr, r, 0.1, level === 2 ? 2.4 : level === 1 ? 1.4 : 0.8, level === 2 ? 46 : level === 1 ? 14 : 4);
  return fadeTail(normalise(out, 0.9), sr, 0.05);
}

/** A tourist coughing at the smoke: two or three short, rough bursts with a little voice in them. */
function renderCough(variant: number, sr: number): Float32Array {
  const r = rng(4900 + variant * 29);
  const out = new Float32Array(N(sr, 0.6));
  let t = 0;
  for (let k = 0; k < 2 + (variant % 2); k++) {
    const len = 0.1 - k * 0.015;
    const n = N(sr, len);
    const rough = envelope(biquad(whiteNoise(n, r), 'bandpass', 700 + r() * 350, 1.1, sr), sr, 0.004, 0.035);
    mixInto(rough, ring(n, sr, 170 + r() * 50, 0.05, 0.5, 0.25, 0.003), sr);
    mixInto(out, rough, sr, t, 1 - k * 0.15);
    t += 0.15 + r() * 0.06;
  }
  return fadeTail(normalise(out, 0.9), sr, 0.03);
}

/** A bell-ish note for the ride chimes: the tone, its octave and a touch of a bright partial. */
function chimeNote(sr: number, f: number, seconds: number, tau: number, gain: number): Float32Array {
  const n = N(sr, seconds);
  const out = ring(n, sr, f, tau, gain, 0, 0.003);
  mixInto(out, ring(n, sr, f * 2, tau * 0.5, gain * 0.25, 0, 0.003), sr);
  mixInto(out, ring(n, sr, f * 3.01, tau * 0.3, gain * 0.08, 0, 0.003), sr);
  return out;
}

/**
 * The rideshare's small sounds: 0 a Waymo pulls up (a soft rising two-tone chime), 1 an Uber pulls up (two quick pings),
 * 2 a Waymo ride ends (the two tones, falling), 3 a ride is booked (a quick rising blip), 4 there is no ride (a low double blip).
 */
function renderRide(variant: number, sr: number): Float32Array {
  const out = new Float32Array(N(sr, 1));
  const at = (x: Float32Array, t: number) => mixInto(out, x, sr, t);
  switch (variant) {
    case 0:
      at(chimeNote(sr, 659.25, 0.7, 0.2, 0.7), 0);
      at(chimeNote(sr, 987.77, 0.7, 0.25, 0.7), 0.16);
      break;
    case 1:
      at(chimeNote(sr, 1318.5, 0.3, 0.05, 0.8), 0);
      at(chimeNote(sr, 1318.5, 0.3, 0.05, 0.8), 0.12);
      break;
    case 2:
      at(chimeNote(sr, 987.77, 0.7, 0.2, 0.7), 0);
      at(chimeNote(sr, 659.25, 0.8, 0.28, 0.7), 0.16);
      break;
    case 3:
      at(chimeNote(sr, 880, 0.25, 0.04, 0.7), 0);
      at(chimeNote(sr, 1318.5, 0.3, 0.05, 0.7), 0.07);
      break;
    default:
      at(ring(N(sr, 0.3), sr, 330, 0.08, 0.8, 0, 0.003), 0);
      at(ring(N(sr, 0.35), sr, 247, 0.1, 0.8, 0, 0.003), 0.11);
  }
  return fadeTail(normalise(out, 0.9), sr, 0.04);
}

/**
 * A bus's air brakes. Variants 0 and 1 are the pssht as it comes to rest (two takes: a sharp release of air that dies
 * away, a soft valve thump under it and a little sputter of air after); variant 2 is the shorter, quieter tsst as the
 * brakes come off and it pulls away.
 */
function renderAirBrake(variant: number, sr: number): Float32Array {
  const r = rng(5400 + variant);
  const release = variant === 2;
  const out = new Float32Array(N(sr, release ? 0.55 : 1.1));
  const hiss = (seconds: number, tau: number, lo: number, hi: number, gain: number, at: number): void => {
    const air = biquad(biquad(whiteNoise(N(sr, seconds), r), 'highpass', lo, 0.7, sr), 'lowpass', hi, 0.7, sr);
    mixInto(out, envelope(air, sr, 0.006, tau, gain), sr, at);
  };
  if (release) {
    hiss(0.45, 0.07, 2000, 7200, 1, 0);
    mixInto(out, ring(N(sr, 0.1), sr, 120, 0.025, 0.3, 0.3, 0.002), sr, 0);
  } else {
    hiss(1.0, 0.24 + 0.04 * variant, 1600 + 300 * variant, 6800 + 400 * variant, 1, 0);
    hiss(0.45, 0.09, 2400, 7400, 0.35, 0.42 + 0.06 * variant); // the sputter as the last of it goes
    mixInto(out, ring(N(sr, 0.14), sr, 110 + 14 * variant, 0.03, 0.35, 0.002), sr, 0, 0.7);
  }
  return fadeTail(normalise(out, 0.9), sr, 0.03);
}

/** One strike of a small tram bell at `f` Hz: the note and its inharmonic overtones, the way a bell is, ringing and dying. */
function bellStrike(sr: number, f: number, seconds: number, tau: number): Float32Array {
  const n = N(sr, seconds);
  const out = ring(n, sr, f, tau, 1, 0, 0.0008);
  for (const [ratio, gain, k] of [[2.76, 0.5, 0.6], [5.4, 0.28, 0.35]]) mixInto(out, ring(n, sr, f * ratio, tau * k, gain, 0, 0.0008), sr);
  return out;
}

/** The tram's bell: variant 3 is the quick ding-ding as the doors close and it leaves; variant 4 one softer, lower ding as it pulls in. */
function renderTramBell(variant: number, sr: number): Float32Array {
  if (variant === 4) return fadeTail(normalise(bellStrike(sr, 988, 1.1, 0.3), 0.9), sr, 0.04);
  const out = new Float32Array(N(sr, 1.15));
  mixInto(out, bellStrike(sr, 1320, 0.8, 0.22), sr, 0);
  mixInto(out, bellStrike(sr, 1320, 0.8, 0.22), sr, 0.2, 0.9);
  return fadeTail(normalise(out, 0.9), sr, 0.04);
}

/** A radio's knob: the hiss between two stations, and one going by. */
function renderTuning(variant: number, sr: number): Float32Array {
  const r = rng(6100 + variant * 7);
  const n = N(sr, 0.55);
  const out = envelope(biquad(whiteNoise(n, r), 'bandpass', 1900 + variant * 300, 0.6, sr), sr, 0.01, 0.3, 0.7);
  let phase = 0;
  const from = 500 + r() * 500;
  const to = 1500 + r() * 900;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    phase += (2 * Math.PI * (from + (to - from) * t)) / sr;
    // (what goes by is only there for the middle of the turn)
    out[i] = out[i] * (0.6 + 0.4 * r()) + Math.sin(phase) * 0.16 * Math.sin(Math.PI * t) ** 2;
  }
  return fadeTail(normalise(out, 0.9), sr, 0.06);
}

/** Vowels, as the two tones a mouth makes of them (Hz). */
const VOWELS = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [640, 1190]] as const;
/** A newsreader you can hear but not make out: a low voice through a small speaker, four to eight syllables, falling at the end. */
function renderNewsman(variant: number, sr: number): Float32Array {
  const r = rng(6200 + variant * 131);
  const count = 4 + Math.floor(r() * 5);
  const out = new Float32Array(N(sr, count * 0.21 + 0.2));
  let at = 0.01;
  for (let s = 0; s < count; s++) {
    const len = 0.1 + r() * 0.09;
    const n = N(sr, len);
    const tone = (128 - (s / count) * 26 + r() * 10) * (s === 0 ? 1.08 : 1);
    // the voice itself: a buzz, a little rough
    const buzz = new Float32Array(n);
    let phase = r();
    for (let i = 0; i < n; i++) {
      phase = (phase + (tone * (1 + 0.012 * Math.sin((2 * Math.PI * 5 * i) / sr))) / sr) % 1;
      buzz[i] = (1 - 2 * phase + (r() - 0.5) * 0.12) * Math.sin((Math.PI * i) / n) ** 0.55;
    }
    const [f1, f2] = VOWELS[Math.floor(r() * VOWELS.length)];
    mixInto(out, biquad(buzz, 'bandpass', f1, 5, sr), sr, at, 1);
    mixInto(out, biquad(buzz, 'bandpass', f2, 8, sr), sr, at, 0.55);
    // and a consonant before some of them
    if (r() < 0.55) mixInto(out, envelope(biquad(whiteNoise(N(sr, 0.05), r), 'highpass', 2600, 0.7, sr), sr, 0.002, 0.012, 0.16), sr, Math.max(0, at - 0.03));
    at += len + 0.015 + r() * 0.05;
  }
  return fadeTail(normalise(biquad(biquad(out, 'highpass', 320, 0.7, sr), 'lowpass', 3300, 0.7, sr), 0.85), sr, 0.03);
}

/** Draw one event sound. `variant` varies the timing and tone so no two in a row are alike. */
export function renderEvent(kind: EventKind, variant: number, sr: number): Float32Array {
  switch (kind) {
    case 'murmur':
      return renderMurmur(variant, sr);
    case 'clink':
      return renderClink(variant, sr);
    case 'clatter':
      return renderClatter(variant, sr);
    case 'splash':
      return renderSplash(variant, sr);
    case 'chime':
      return renderChime(sr);
    case 'ding':
      return renderDing(sr);
    case 'bubble':
      return renderBubble(variant, sr);
    case 'squeak':
      return renderSqueak(variant, sr);
    case 'plunge':
      return renderPlunge(sr);
    case 'starUp':
      return renderStarUp(variant, sr);
    case 'escaped':
      return renderEscaped(sr);
    case 'ride':
      return renderRide(variant, sr);
    case 'cheer':
      return renderCheer(variant, sr);
    case 'cough':
      return renderCough(variant, sr);
    case 'tuning':
      return renderTuning(variant, sr);
    case 'newsman':
      return renderNewsman(variant, sr);
    case 'transit':
      return variant >= 3 ? renderTramBell(variant, sr) : renderAirBrake(variant, sr);
  }
}
