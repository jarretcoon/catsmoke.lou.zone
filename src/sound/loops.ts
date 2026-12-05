/**
 * The looping beds: water, the sound of a place (a mall's hush, a kitchen, the airport hall, wind) and the chase (a
 * cruiser's siren, a van's warble, the helicopter's rotor). Each is drawn
 * once, in code, into a few seconds of seamless sound at a low sample rate (24 kHz: water and rooms have nothing above
 * 10 kHz worth keeping, and it halves the work), then looped by the engine. No audio files. Nothing here touches the
 * Web Audio graph, so the sound tests render every loop in Node and check its level and its seam.
 */
import { biquad, brownNoise, envelope, loopFrom, ring, rng, whiteNoise, wobble } from './dsp';

export type LoopKind =
  | 'lap' // lakes, ponds, pools: slow lapping
  | 'flow' // canals and the lazy river: a steady run of water
  | 'fountain' // jets splashing back down
  | 'fall' // a waterfall's roar
  | 'wave' // the wave pool: a surge every eight seconds
  | 'hush' // a mall, a lobby: air handling and a far murmur
  | 'food' // a kitchen, a food court: sizzle under the murmur
  | 'deck' // a pool deck: murmur and slosh
  | 'airport' // a terminal hall
  | 'aquarium' // a hum and bubbling behind glass
  | 'hall' // an arena crowd
  | 'garage' // a car park's hollow drone
  | 'wind' // open desert, a rooftop
  | 'neon' // the Strip's electrical buzz after dark
  | 'club' // a nightclub through a wall
  | 'rain' // a steady rain on streets and awnings (the weather system)
  | 'siren' // a Metro cruiser's wail
  | 'chirp' // an Animal Control van's two-tone warble
  | 'rotor' // the helicopter's blades
  | 'cabin' // inside a car on the road: tyres and air
  | 'whine' // a Waymo's electric motor
  | 'idle'; // an Uber's engine at idle, heard from inside

export const LOOP_KINDS: LoopKind[] = ['lap', 'flow', 'fountain', 'fall', 'wave', 'hush', 'food', 'deck', 'airport', 'aquarium', 'hall', 'garage', 'wind', 'neon', 'club', 'rain', 'siren', 'chirp', 'rotor', 'cabin', 'whine', 'idle'];

/** Loops are drawn at this rate whatever the device runs at; the browser resamples them on playback. */
export const LOOP_RATE = 24000;
/** Every loop is scaled to this level (RMS), so a gain of 1 means "the same loudness" for every kind. */
export const LOOP_RMS = 0.1;
/** Seconds of cross-fade that make a loop seamless. */
const SEAM = 0.3;

function rmsOf(x: Float32Array): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, x.length));
}

/** `x` scaled so its RMS is `rms`; the building block of every recipe, so a mix reads as shares of loudness. */
function part(x: Float32Array, rms: number): Float32Array {
  const k = rms / (rmsOf(x) || 1);
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] * k;
  return out;
}

function sum(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts[0].length);
  for (const p of parts) for (let i = 0; i < out.length; i++) out[i] += p[i];
  return out;
}

/** Multiply `x` by a function of the position in the loop (0..1), including the cross-fade tail. */
function shaped(x: Float32Array, _n: number, f: (i: number) => number): Float32Array {
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] * f(i);
  return out;
}

/** Slowly wandering random gain around 1 (`depth` 0..1), at about `hz` changes a second: grains, flutter, breath. */
function flutter(len: number, hz: number, depth: number, sr: number, r: () => number): Float32Array {
  const g = biquad(whiteNoise(len, r), 'lowpass', hz, 0.7, sr);
  let m = 0;
  for (let i = 0; i < g.length; i++) m = Math.max(m, Math.abs(g[i]));
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) out[i] = 1 + depth * (g[i] / (m || 1));
  return out;
}

interface Recipe {
  seconds: number;
  /** `len` = loop samples + seam samples; the loop length `n` is what the wobbles must fit. */
  make(n: number, len: number, sr: number, r: () => number): Float32Array;
}

const RECIPES: Record<Exclude<LoopKind, 'club'>, Recipe> = {
  cabin: {
    seconds: 6,
    make(n, len, sr, r) {
      // Inside a car on a road: the low rumble of the tyres, a soft mid hiss of road that breathes, and a little air.
      const rumble = biquad(brownNoise(len, r), 'lowpass', 240, 0.7, sr);
      const road = biquad(whiteNoise(len, r), 'bandpass', 650, 0.7, sr);
      const air = biquad(whiteNoise(len, r), 'lowpass', 2200, 0.7, sr);
      return sum(part(rumble, 0.8), part(shaped(road, n, (i) => 0.7 + 0.3 * wobble(i, n, 2, 0.5)), 0.35), part(air, 0.12));
    },
  },
  whine: {
    seconds: 6,
    make(n, len, sr) {
      // A Waymo's electric motor: a clean tone and its octaves, two copies a little apart (360 and 366 Hz, whole cycles in the
      // loop) so the hum beats softly six times a second.
      const out = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        out[i] =
          (Math.sin(2 * Math.PI * 360 * t) + 0.7 * Math.sin(2 * Math.PI * 366 * t + 1) + 0.35 * Math.sin(2 * Math.PI * 720 * t) + 0.12 * Math.sin(2 * Math.PI * 1080 * t)) *
          (0.88 + 0.12 * wobble(i, n, 1, 0));
      }
      return out;
    },
  },
  idle: {
    seconds: 6,
    make(n, len, sr) {
      // A gasoline engine at idle, heard from inside: 25 firings a second (150 in the loop), each a little different.
      const pulses = 150;
      const period = n / pulses;
      const out = new Float32Array(len);
      for (let k = 0; k * period < len; k++) {
        const r = rng(7300 + (k % pulses));
        const at = Math.round(k * period);
        const thump = ring(Math.floor(0.045 * sr), sr, 78 + r() * 6, 0.012, 0.75 + 0.5 * r(), 0.2, 0.001);
        for (let i = 0; i < thump.length && at + i < len; i++) out[at + i] += thump[i];
      }
      const low = biquad(brownNoise(len, rng(7201)), 'lowpass', 160, 0.7, sr);
      return sum(part(biquad(out, 'lowpass', 320, 0.7, sr), 0.8), part(low, 0.3));
    },
  },
  siren: {
    seconds: 6,
    make(n, len, sr) {
      // A cruiser's wail: a bright horn tone that sweeps up and down three times in the loop. The sweep adds up to whole
      // cycles, so the pitch and the phase meet exactly at the seam.
      const out = new Float32Array(len);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        phase += (2 * Math.PI * (1000 + 380 * wobble(i, n, 3, -Math.PI / 2))) / sr;
        out[i] = Math.tanh(1.2 * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.28 * Math.sin(3 * phase) + 0.12 * Math.sin(4 * phase)));
      }
      return out;
    },
  },
  chirp: {
    seconds: 6,
    make(n, len, sr) {
      // An Animal Control van's warble: a square-ish beep that hops between two notes (ten hops a loop), a little comic.
      const out = new Float32Array(len);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        phase += (2 * Math.PI * (1040 + 180 * Math.tanh(6 * wobble(i, n, 10, 0)))) / sr;
        out[i] = Math.sin(phase) + Math.sin(3 * phase) / 3 + Math.sin(5 * phase) / 5;
      }
      return out;
    },
  },
  rotor: {
    seconds: 6,
    make(n, len, sr) {
      // Blade slap eleven times a second (66 in the loop, an exact fit): a low thump and a slap of air, a turbine whine
      // above it and a rumble below. Each blade is drawn from its own seed (k mod 66), so the seam repeats it exactly.
      const pulses = 66;
      const period = n / pulses;
      const slap = new Float32Array(len);
      for (let k = 0; k * period < len; k++) {
        const r = rng(7100 + (k % pulses));
        const body = ring(Math.floor(0.11 * sr), sr, 58 + r() * 8, 0.035, 1, 0.35, 0.002);
        const air = envelope(biquad(whiteNoise(Math.floor(0.11 * sr), r), 'bandpass', 480 + r() * 160, 0.9, sr), sr, 0.002, 0.014, 0.9);
        const gain = 0.8 + 0.4 * r();
        const at = Math.round(k * period);
        for (let i = 0; i < body.length && at + i < len; i++) slap[at + i] += (body[i] + air[i]) * gain;
      }
      const whine = new Float32Array(len);
      for (let i = 0; i < len; i++) whine[i] = Math.sin((2 * Math.PI * 820 * i) / sr) + 0.4 * Math.sin((2 * Math.PI * 1640 * i) / sr);
      const rumble = biquad(brownNoise(len, rng(7001)), 'lowpass', 180, 0.7, sr);
      return sum(part(slap, 0.8), part(whine, 0.09), part(rumble, 0.3));
    },
  },
  rain: {
    seconds: 6,
    make(n, len, sr, r) {
      // a hiss of drops, a mid patter of them landing on hard ground, and the low body of a wet street; the patter flutters
      const hiss = biquad(biquad(whiteNoise(len, r), 'highpass', 1800, 0.7, sr), 'lowpass', 9000, 0.7, sr);
      const mid = biquad(whiteNoise(len, r), 'bandpass', 3200, 0.5, sr);
      const body = biquad(whiteNoise(len, r), 'lowpass', 420, 0.7, sr);
      const patter = flutter(len, 22, 0.45, sr, r);
      const swell = (i: number) => 0.92 + 0.08 * wobble(i, n, 2, 0.6);
      return sum(part(shaped(hiss, n, (i) => patter[i] * swell(i)), 0.8), part(shaped(mid, n, (i) => patter[i]), 0.45), part(body, 0.35));
    },
  },
  lap: {
    seconds: 6,
    make(n, len, sr, r) {
      const low = biquad(whiteNoise(len, r), 'lowpass', 600, 0.7, sr);
      const mid = biquad(whiteNoise(len, r), 'bandpass', 1300, 0.9, sr);
      const lapping = (i: number) => {
        const a = 0.5 + 0.5 * wobble(i, n, 2, 0.7);
        const b = 0.5 + 0.5 * wobble(i, n, 3, 2.1);
        return 0.4 + 0.6 * (0.6 * a * a + 0.4 * b);
      };
      return sum(part(shaped(low, n, lapping), 0.8), part(shaped(mid, n, (i) => lapping(i) * lapping(i)), 0.4));
    },
  },
  flow: {
    seconds: 6,
    make(n, len, sr, r) {
      const a = biquad(whiteNoise(len, r), 'bandpass', 520, 0.55, sr);
      const b = biquad(whiteNoise(len, r), 'bandpass', 1500, 0.6, sr);
      const rip = flutter(len, 7, 0.35, sr, r);
      const slow = (i: number) => 0.85 + 0.15 * wobble(i, n, 1, 0.3);
      return sum(part(shaped(a, n, (i) => rip[i] * slow(i)), 0.7), part(shaped(b, n, (i) => rip[i] * slow(i)), 0.5));
    },
  },
  fountain: {
    seconds: 6,
    make(n, len, sr, r) {
      const hi = biquad(whiteNoise(len, r), 'highpass', 1600, 0.7, sr);
      const band = biquad(whiteNoise(len, r), 'bandpass', 3800, 0.6, sr);
      const low = biquad(whiteNoise(len, r), 'lowpass', 320, 0.7, sr);
      const grains = biquad(whiteNoise(len, r), 'lowpass', 38, 0.7, sr);
      let m = 0;
      for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(grains[i]));
      const patter = (i: number) => 0.6 + 0.9 * (grains[i] / (m || 1)) ** 2;
      return sum(part(shaped(hi, n, patter), 0.7), part(shaped(band, n, patter), 0.4), part(low, 0.45));
    },
  },
  fall: {
    seconds: 6,
    make(n, len, sr, r) {
      const roar = biquad(biquad(whiteNoise(len, r), 'lowpass', 4200, 0.7, sr), 'highpass', 130, 0.7, sr);
      const rumble = biquad(whiteNoise(len, r), 'lowpass', 260, 0.7, sr);
      const breath = (i: number) => 0.9 + 0.1 * wobble(i, n, 2, 1.2);
      return sum(part(shaped(roar, n, breath), 0.9), part(rumble, 0.5));
    },
  },
  wave: {
    seconds: 8,
    make(n, len, sr, r) {
      const surge = (i: number) => 0.5 + 0.5 * wobble(i, n, 1, -Math.PI / 2);
      const low = biquad(whiteNoise(len, r), 'lowpass', 900, 0.7, sr);
      const hiss = biquad(whiteNoise(len, r), 'bandpass', 2600, 0.6, sr);
      return sum(part(shaped(low, n, (i) => 0.3 + 0.7 * surge(i) ** 1.5), 0.8), part(shaped(hiss, n, (i) => surge(i) ** 2.5), 0.4));
    },
  },
  hush: {
    seconds: 6,
    make(n, len, sr, r) {
      const air = biquad(whiteNoise(len, r), 'lowpass', 240, 0.7, sr);
      const a = biquad(whiteNoise(len, r), 'bandpass', 350, 0.8, sr);
      const b = biquad(whiteNoise(len, r), 'bandpass', 720, 1.0, sr);
      return sum(part(air, 0.55), part(shaped(a, n, (i) => 0.6 + 0.4 * wobble(i, n, 1, 0.5)), 0.4), part(shaped(b, n, (i) => 0.5 + 0.5 * wobble(i, n, 3, 2.2)), 0.25));
    },
  },
  food: {
    seconds: 6,
    make(n, len, sr, r) {
      const sizzle = biquad(whiteNoise(len, r), 'highpass', 3500, 0.7, sr);
      const crackle = flutter(len, 60, 1.6, sr, r);
      const hum = biquad(whiteNoise(len, r), 'lowpass', 220, 0.7, sr);
      const talk = biquad(whiteNoise(len, r), 'bandpass', 480, 0.8, sr);
      return sum(part(shaped(sizzle, n, (i) => Math.max(0.1, crackle[i]) ** 2), 0.4), part(hum, 0.4), part(shaped(talk, n, (i) => 0.6 + 0.4 * wobble(i, n, 2, 1)), 0.4));
    },
  },
  deck: {
    seconds: 6,
    make(n, len, sr, r) {
      const talk = biquad(whiteNoise(len, r), 'bandpass', 520, 0.7, sr);
      const slosh = biquad(whiteNoise(len, r), 'lowpass', 700, 0.7, sr);
      const spray = biquad(whiteNoise(len, r), 'highpass', 2800, 0.7, sr);
      return sum(part(shaped(talk, n, (i) => 0.6 + 0.4 * wobble(i, n, 2, 0.4)), 0.5), part(shaped(slosh, n, (i) => 0.5 + 0.5 * wobble(i, n, 3, 1.4) ** 2), 0.5), part(shaped(spray, n, (i) => 0.4 + 0.3 * wobble(i, n, 5, 0)), 0.15));
    },
  },
  airport: {
    seconds: 6,
    make(n, len, sr, r) {
      const hall = biquad(whiteNoise(len, r), 'lowpass', 650, 0.7, sr);
      const talk = biquad(whiteNoise(len, r), 'bandpass', 450, 0.8, sr);
      const tone = new Float32Array(len);
      for (let i = 0; i < len; i++) tone[i] = Math.sin((2 * Math.PI * 54 * i) / sr) + 0.5 * Math.sin((2 * Math.PI * 108 * i) / sr);
      return sum(part(hall, 0.6), part(shaped(talk, n, (i) => 0.6 + 0.4 * wobble(i, n, 2, 0)), 0.35), part(tone, 0.18));
    },
  },
  aquarium: {
    seconds: 6,
    make(n, len, sr, r) {
      const hum = biquad(whiteNoise(len, r), 'lowpass', 170, 0.7, sr);
      const bub = biquad(whiteNoise(len, r), 'bandpass', 900, 1.4, sr);
      const tone = new Float32Array(len);
      for (let i = 0; i < len; i++) tone[i] = Math.sin((2 * Math.PI * 62 * i) / sr);
      return sum(part(shaped(hum, n, (i) => 0.8 + 0.2 * wobble(i, n, 1, 0)), 0.55), part(shaped(bub, n, (i) => 0.3 + 0.7 * (0.5 + 0.5 * wobble(i, n, 4, 1)) ** 2), 0.25), part(tone, 0.14));
    },
  },
  hall: {
    seconds: 6,
    make(n, len, sr, r) {
      const a = biquad(whiteNoise(len, r), 'bandpass', 380, 0.7, sr);
      const b = biquad(whiteNoise(len, r), 'bandpass', 900, 0.9, sr);
      const c = biquad(whiteNoise(len, r), 'bandpass', 2000, 1.1, sr);
      const swell = (i: number) => 0.55 + 0.45 * wobble(i, n, 1, 0.8);
      return sum(part(shaped(a, n, swell), 0.6), part(shaped(b, n, (i) => swell(i) * (0.7 + 0.3 * wobble(i, n, 3, 0.2))), 0.45), part(shaped(c, n, (i) => swell(i) ** 2), 0.18));
    },
  },
  garage: {
    seconds: 6,
    make(n, len, sr, r) {
      const rumble = biquad(whiteNoise(len, r), 'lowpass', 115, 0.7, sr);
      const hiss = biquad(whiteNoise(len, r), 'bandpass', 1800, 1.2, sr);
      const beat = new Float32Array(len);
      for (let i = 0; i < len; i++) beat[i] = Math.sin((2 * Math.PI * 48 * i) / sr) + Math.sin((2 * Math.PI * 49.5 * i) / sr);
      return sum(part(rumble, 0.5), part(beat, 0.22), part(shaped(hiss, n, (i) => 0.5 + 0.5 * wobble(i, n, 2, 0.6)), 0.1));
    },
  },
  wind: {
    seconds: 8,
    make(n, len, sr, r) {
      const low = biquad(brownNoise(len, r), 'lowpass', 420, 0.7, sr);
      const mid = biquad(whiteNoise(len, r), 'bandpass', 800, 1.6, sr);
      const gust = (i: number) => {
        const a = 0.5 + 0.5 * wobble(i, n, 1, 0.4);
        const b = 0.5 + 0.5 * wobble(i, n, 3, 1.7);
        return 0.25 + 0.75 * (0.65 * a * a + 0.35 * b * b);
      };
      return sum(part(shaped(low, n, gust), 0.8), part(shaped(mid, n, (i) => gust(i) ** 2), 0.35));
    },
  },
  neon: {
    seconds: 6,
    make(n, len, sr, r) {
      // 120 Hz mains hum and its harmonics: whole cycles in the loop, so the sines loop exactly.
      const hum = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        hum[i] = Math.sin(2 * Math.PI * 120 * t) + 0.5 * Math.sin(2 * Math.PI * 240 * t + 1) + 0.28 * Math.sin(2 * Math.PI * 360 * t + 2) + 0.14 * Math.sin(2 * Math.PI * 480 * t);
      }
      const buzz = biquad(whiteNoise(len, r), 'bandpass', 2400, 2.2, sr);
      const spark = flutter(len, 20, 1.3, sr, r);
      return sum(part(shaped(hum, n, (i) => 0.9 + 0.1 * wobble(i, n, 4, 0)), 0.5), part(shaped(buzz, n, (i) => Math.max(0.05, spark[i]) ** 3), 0.12));
    },
  },
};

/** The nightclub through a wall: four beats at 125 bpm (a kick, an off-beat tick, a bass note), muffled. */
function renderClub(sr: number): Float32Array {
  const beat = 0.48;
  const n = Math.round(beat * 4 * sr);
  const out = new Float32Array(n);
  const r = rng(77);
  for (let b = 0; b < 4; b++) {
    const at = Math.round(b * beat * sr);
    const kick = ring(Math.floor(0.3 * sr), sr, 118, 0.07, 1, 0.6);
    for (let i = 0; i < kick.length && at + i < n; i++) out[at + i] += kick[i];
    // an off-beat tick
    const tk = Math.round((b + 0.5) * beat * sr);
    const tick = biquad(whiteNoise(Math.floor(0.05 * sr), r), 'highpass', 5000, 0.7, sr);
    for (let i = 0; i < tick.length && tk + i < n; i++) out[tk + i] += tick[i] * Math.exp(-i / (0.012 * sr)) * 0.25;
  }
  // bass: one note a bar, swelling in and out so the loop has no click
  const root = 55;
  for (let i = 0; i < n; i++) out[i] += 0.5 * Math.sin((2 * Math.PI * root * i) / sr) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  return biquad(biquad(out, 'lowpass', 700, 0.7, sr), 'lowpass', 700, 0.7, sr);
}

/** Draw loop `kind` at `LOOP_RATE`. Deterministic: the same kind gives the same samples on every device. */
export function renderLoop(kind: LoopKind, sr = LOOP_RATE): Float32Array {
  let out: Float32Array;
  if (kind === 'club') {
    out = renderClub(sr);
  } else {
    const recipe = RECIPES[kind];
    const n = Math.round(recipe.seconds * sr);
    const len = n + Math.round(SEAM * sr);
    out = loopFrom(recipe.make(n, len, sr, rng(1000 + LOOP_KINDS.indexOf(kind) * 31)), n);
  }
  // Every loop at the same loudness; a hard limit keeps any stray peak off the ceiling.
  const k = LOOP_RMS / (rmsOf(out) || 1);
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * k);
  return out;
}
