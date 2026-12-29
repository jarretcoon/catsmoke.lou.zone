/**
 * The music: a quiet bed that is made as it plays, in code (no files to download) and that follows where Lou is.
 *
 * Three moods: a lounge by day on the Strip (A minor, 88 bpm: warm pad, electric piano, a soft kick and a brush),
 * a synth pulse after dark (D minor, 112 bpm: four on the floor, a plucked arpeggio, a throbbing bass) and a smoky jazz
 * trio inside the casinos, shops and lobbies (F major, 76 bpm, swung: walking bass, piano chords, a few vibraphone
 * notes). The notes of the melody are picked at random inside the chord, so it never loops the same way twice.
 *
 * Each place has its own level (full on the street, half in the desert, none in a nightclub or an arena, where that
 * place has its own sound). Nothing is heard, or even run, while Sound is Off, the Music slider is down, the tab is hidden
 * or the browser has not had its first touch yet. It softens by itself while Lou is in a shop dialog or on the phone
 * and while a show (the Bellagio fountains, the Sphere) is on: the duck in bus.ts. The Menu does not duck it, so
 * the Music slider can be heard.
 */
import { getMusic } from '../audioPrefs';
import { bus } from './bus';
import { cues } from './cues';
import { PLACE_KINDS } from './places';
import type { Places, PlaceKind } from './places';

export type Mood = 'day' | 'night' | 'inside';
export const MOODS: readonly Mood[] = ['day', 'night', 'inside'];
/** What the band can play: the three moods, and what is only on a car's radio (src/radio.ts). */
export type Style = Mood | 'country' | 'lowrider' | 'fiesta' | 'rock' | 'surf';

interface Chord {
  /** The bass note (MIDI). */
  root: number;
  /** The notes the piano plays (MIDI). */
  keys: number[];
  /** The notes of the pad (MIDI). */
  pad: number[];
}

/** One bass note: [step in the bar, semitones above the chord's root, loudness, length in steps]. */
type BassNote = [number, number, number, number];

interface MoodSpec {
  bpm: number;
  /** How late the off-beat eighths fall, as a fraction of a step (0 = straight). */
  swing: number;
  chords: Chord[];
  /** The notes the melody (or the vibraphone) walks through, low to high (MIDI). */
  scale: number[];
  kick: number[];
  hat: number[];
  clap: number[];
  bass: BassNote[];
  keys: number[];
  arp: number[];
  /** The steps where a melody note may fall, and the chance that one does. */
  tune: number[];
  tuneChance: number;
  padWave: OscillatorType;
  /** The pad's low-pass cutoff (Hz). */
  padCut: number;
  bassWave: OscillatorType;
  kickLevel: number;
  /** What the chords are played on, when it is not the electric piano, and the melody, when it is not the bell. */
  chordOn?: 'guitar' | 'squeezebox' | 'fuzz';
  leadOn?: 'twang' | 'whine' | 'squeezebox' | 'fuzz';
}

const SPECS: Record<Style, MoodSpec> = {
  day: {
    bpm: 88,
    swing: 0.12,
    chords: [
      { root: 45, keys: [60, 64, 67, 71], pad: [57, 64, 67, 71] }, // Am9
      { root: 41, keys: [57, 60, 64, 67], pad: [53, 60, 64, 67] }, // Fmaj9
      { root: 38, keys: [53, 57, 60, 64], pad: [50, 57, 60, 64] }, // Dm9
      { root: 40, keys: [55, 59, 62, 67], pad: [52, 59, 62, 67] }, // Em7
    ],
    scale: [69, 72, 74, 76, 79, 81],
    kick: [0, 10],
    hat: [2, 6, 10, 14],
    clap: [8],
    bass: [
      [0, 0, 1, 5],
      [6, 7, 0.6, 3],
      [10, 12, 0.7, 4],
    ],
    keys: [0, 6, 10],
    arp: [],
    tune: [0, 3, 6, 8, 10, 12, 14],
    tuneChance: 0.3,
    padWave: 'sawtooth',
    padCut: 700,
    bassWave: 'sine',
    kickLevel: 0.55,
  },
  night: {
    bpm: 112,
    swing: 0,
    chords: [
      { root: 38, keys: [57, 60, 62, 65], pad: [57, 60, 62, 65] }, // Dm7
      { root: 46, keys: [58, 62, 65, 69], pad: [58, 62, 65, 69] }, // Bbmaj7
      { root: 41, keys: [57, 60, 64, 65], pad: [57, 60, 64, 65] }, // Fmaj7
      { root: 36, keys: [55, 60, 64, 69], pad: [55, 60, 64, 69] }, // C6
    ],
    scale: [74, 77, 79, 81, 84],
    kick: [0, 4, 8, 12],
    hat: [2, 6, 10, 14],
    clap: [4, 12],
    bass: [
      [0, 0, 1, 2],
      [2, 0, 0.8, 2],
      [4, 0, 0.9, 2],
      [6, 12, 0.7, 2],
      [8, 0, 1, 2],
      [10, 7, 0.7, 2],
      [12, 0, 0.9, 2],
      [14, 12, 0.7, 2],
    ],
    keys: [],
    arp: [0, 2, 3, 6, 8, 10, 11, 14],
    tune: [],
    tuneChance: 0,
    padWave: 'sawtooth',
    padCut: 1200,
    bassWave: 'sawtooth',
    kickLevel: 0.8,
  },
  inside: {
    bpm: 76,
    swing: 0.22,
    chords: [
      { root: 41, keys: [57, 60, 64, 69], pad: [53, 57, 60, 64] }, // Fmaj7
      { root: 38, keys: [53, 57, 60, 64], pad: [50, 57, 60, 65] }, // Dm9
      { root: 43, keys: [58, 62, 65, 67], pad: [55, 58, 62, 65] }, // Gm7
      { root: 36, keys: [55, 58, 64, 67], pad: [48, 55, 58, 64] }, // C7
    ],
    scale: [72, 74, 77, 79, 81],
    kick: [0],
    hat: [2, 6, 10, 14],
    clap: [],
    bass: [
      [0, 0, 1, 3],
      [4, 7, 0.8, 3],
      [8, 12, 0.85, 3],
      [12, 7, 0.8, 3],
    ],
    keys: [3, 8, 14],
    arp: [],
    tune: [0, 3, 6, 8, 11, 14],
    tuneChance: 0.25,
    padWave: 'triangle',
    padCut: 900,
    bassWave: 'sine',
    kickLevel: 0.35,
  },
  // a train beat, a bass that walks from the root to the fifth, a strummed guitar and a twangy one on top
  country: {
    bpm: 104,
    swing: 0.1,
    chords: [
      { root: 43, keys: [55, 59, 62, 67], pad: [55, 59, 62] }, // G
      { root: 48, keys: [55, 60, 64, 67], pad: [55, 60, 64] }, // C
      { root: 43, keys: [55, 59, 62, 67], pad: [55, 59, 62] }, // G
      { root: 38, keys: [54, 57, 62, 66], pad: [54, 57, 62] }, // D
    ],
    scale: [67, 69, 71, 74, 76, 79, 81],
    kick: [0, 8],
    hat: [2, 3, 6, 10, 11, 14],
    clap: [4, 12],
    bass: [
      [0, 0, 1, 5],
      [8, 7, 0.9, 5],
      [14, 9, 0.5, 2],
    ],
    keys: [4, 7, 12, 14],
    arp: [],
    tune: [0, 2, 4, 6, 8, 10, 12, 14],
    tuneChance: 0.5,
    padWave: 'triangle',
    padCut: 420,
    bassWave: 'sine',
    kickLevel: 0.4,
    chordOn: 'guitar',
    leadOn: 'twang',
  },
  // slow and low: a syncopated synth bass and that high whine
  lowrider: {
    bpm: 92,
    swing: 0.08,
    chords: [
      { root: 43, keys: [58, 62, 65, 69], pad: [58, 62, 65] }, // Gm9
      { root: 39, keys: [58, 62, 63, 67], pad: [55, 58, 63] }, // Ebmaj7
      { root: 36, keys: [58, 60, 63, 67], pad: [55, 58, 63] }, // Cm7
      { root: 38, keys: [57, 60, 63, 66], pad: [54, 57, 60] }, // D7b9
    ],
    scale: [79, 82, 84, 86, 89, 91],
    kick: [0, 7, 10],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    clap: [4, 12],
    bass: [
      [0, 0, 1, 3],
      [3, 0, 0.7, 2],
      [6, 12, 0.6, 1],
      [7, 0, 0.9, 3],
      [10, 10, 0.7, 2],
      [13, 7, 0.7, 2],
    ],
    keys: [2, 10],
    arp: [],
    tune: [0, 3, 6, 8, 11, 14],
    tuneChance: 0.36,
    padWave: 'sawtooth',
    padCut: 520,
    bassWave: 'sawtooth',
    kickLevel: 0.85,
    leadOn: 'whine',
  },
  // the bass on the beat, the squeezebox after it
  fiesta: {
    bpm: 118,
    swing: 0,
    chords: [
      { root: 48, keys: [60, 64, 67, 72], pad: [60, 64, 67] }, // C
      { root: 43, keys: [59, 62, 65, 67], pad: [59, 62, 65] }, // G7
      { root: 41, keys: [57, 60, 65, 69], pad: [57, 60, 65] }, // F
      { root: 43, keys: [59, 62, 65, 67], pad: [59, 62, 65] }, // G7
    ],
    scale: [72, 74, 76, 77, 79, 81, 83, 84],
    kick: [0, 8],
    hat: [2, 6, 10, 14],
    clap: [4, 12],
    bass: [
      [0, 0, 1, 3],
      [4, 7, 0.8, 3],
      [8, 0, 1, 3],
      [12, 7, 0.8, 3],
    ],
    keys: [2, 6, 10, 14],
    arp: [],
    tune: [0, 1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14],
    tuneChance: 0.55,
    padWave: 'triangle',
    padCut: 300,
    bassWave: 'triangle',
    kickLevel: 0.45,
    chordOn: 'squeezebox',
    leadOn: 'squeezebox',
  },
  // three chords, a drummer who means it
  rock: {
    bpm: 134,
    swing: 0,
    chords: [
      { root: 40, keys: [52, 59, 64], pad: [52, 59] }, // E5
      { root: 43, keys: [55, 62, 67], pad: [55, 62] }, // G5
      { root: 45, keys: [57, 64, 69], pad: [57, 64] }, // A5
      { root: 38, keys: [50, 57, 62], pad: [50, 57] }, // D5
    ],
    scale: [64, 67, 69, 71, 74, 76, 79],
    kick: [0, 6, 8, 11],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    clap: [4, 12],
    bass: [0, 2, 4, 6, 8, 10, 12, 14].map((s): BassNote => [s, 0, s % 4 ? 0.7 : 1, 2]),
    keys: [0, 3, 6, 8, 11, 14],
    arp: [],
    tune: [0, 2, 4, 6, 8, 10, 12, 14],
    tuneChance: 0.3,
    padWave: 'sawtooth',
    padCut: 260,
    bassWave: 'sawtooth',
    kickLevel: 0.9,
    chordOn: 'fuzz',
    leadOn: 'fuzz',
  },
  // the drive-in's: a fast twang over a galloping drum
  surf: {
    bpm: 152,
    swing: 0,
    chords: [
      { root: 45, keys: [57, 60, 64, 69], pad: [57, 60, 64] }, // Am
      { root: 43, keys: [55, 59, 62, 67], pad: [55, 59, 62] }, // G
      { root: 41, keys: [53, 57, 60, 65], pad: [53, 57, 60] }, // F
      { root: 40, keys: [52, 56, 59, 64], pad: [52, 56, 59] }, // E
    ],
    scale: [57, 59, 60, 62, 64, 65, 68, 69],
    kick: [0, 6, 8],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    clap: [4, 10, 12],
    bass: [
      [0, 0, 1, 2],
      [4, 0, 0.8, 2],
      [6, 7, 0.7, 2],
      [8, 12, 0.9, 2],
      [12, 7, 0.8, 2],
    ],
    keys: [4, 12],
    arp: [],
    tune: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    tuneChance: 0.7,
    padWave: 'triangle',
    padCut: 300,
    bassWave: 'triangle',
    kickLevel: 0.55,
    chordOn: 'guitar',
    leadOn: 'twang',
  },
};
/** A song on the radio is this many bars; the next one is in another key, a little faster or slower. */
const SONG_BARS = 40;

/** How loud the music is in each kind of place (1 = the full bed). Clubs and arenas have their own sound. */
export const MUSIC_BY_PLACE: Record<PlaceKind, number> = {
  street: 1,
  desert: 0.5,
  casino: 0.7,
  club: 0,
  mall: 0.6,
  food: 0.5,
  lobby: 0.5,
  pool: 0.8,
  airport: 0.2,
  aquarium: 0.3,
  hall: 0,
  garage: 0.3,
};

/** Out of doors it follows the time of day, indoors it is the trio. */
export function moodFor(kind: PlaceKind, night: number): Mood {
  switch (kind) {
    case 'street':
    case 'desert':
    case 'pool':
    case 'airport':
      return night >= 0.5 ? 'night' : 'day';
    default:
      return 'inside';
  }
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** The levels of the voices (the whole band is then set by the Music slider, the place and the duck). */
const L = { pad: 0.034, keys: 0.12, bass: 0.34, kick: 0.62, hat: 0.1, clap: 0.1, arp: 0.075, bell: 0.075, send: 0.5 };
/** Each mood's overall level, so the three sound equally loud (measured: about 0.075 RMS at full level). */
const TRIM: Record<Style, number> = { day: 1.75, night: 1.75, inside: 1.35, country: 1.55, lowrider: 1.9, fiesta: 2, rock: 2.3, surf: 1.8 };
/** The most notes sounding at once; the busiest voices are the first dropped. */
const MAX_NOTES = 20;

/** A tiny seeded random number generator (mulberry32), so a test can play the same tune twice. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The band: plays one sixteenth step at a time into `dest`, at the audio-clock time it is given. It knows nothing of
 * the game: Music (below) feeds it, and a test can feed it an OfflineAudioContext.
 */
export class Band {
  mood: Style;
  /** The mood the next bar will switch to. */
  want: Style;
  /** Songs played so far: only the radio's come to an end. */
  song = 0;
  private shift = 0;
  private pace = 1;
  private fuzz: WaveShaperNode | null = null;
  /** Notes sounding now. */
  live = 0;
  private bar = 0;
  private pos = 0;
  private idx = 0;
  private pad: { stop: (t: number) => void } | null = null;
  private noise: AudioBuffer;
  private send: GainNode;
  private delay: DelayNode;
  private mix: GainNode;
  private rand: () => number;
  private last = -9;
  /** Every voice plays into this; it sets the mood's overall level. */
  private dest: AudioNode;

  constructor(
    private ctx: BaseAudioContext,
    out: AudioNode,
    seed = 1,
    mood: Style = 'day',
    private radio = false,
  ) {
    this.mood = this.want = mood;
    this.mix = ctx.createGain();
    this.mix.gain.value = TRIM[mood];
    this.mix.connect(out);
    this.dest = this.mix;
    this.rand = rng(seed);
    // one second of white noise for the hats and the clap, made once
    const n = Math.max(1, Math.floor(ctx.sampleRate));
    this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = this.rand() * 2 - 1;
    if (radio) this.tuneUp();
    // an echo for the melody and the arpeggio
    this.send = ctx.createGain();
    this.send.gain.value = 1;
    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = 0.34;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const wet = ctx.createGain();
    wet.gain.value = L.send;
    this.send.connect(this.delay);
    this.delay.connect(lp);
    lp.connect(fb);
    fb.connect(this.delay);
    lp.connect(wet);
    wet.connect(this.dest);
  }

  /** Another song: its own key and pace. */
  private tuneUp(): void {
    this.shift = Math.floor(this.rand() * 8) - 4;
    this.pace = 0.94 + this.rand() * 0.14;
  }

  /** Switch mood at the start of the next bar. */
  setMood(m: Style): void {
    this.want = m;
  }

  /** Let the pad ring out (the other notes end on their own). */
  stop(t: number): void {
    this.pad?.stop(t);
    this.pad = null;
  }

  /** Play the sixteenth step that falls at audio time `t`; returns how long this step lasts, in seconds. */
  step(t: number): number {
    if (this.pos === 0 && this.want !== this.mood) {
      this.stop(t);
      this.mood = this.want;
      this.bar = 0;
      this.delay.delayTime.setTargetAtTime(this.beat(this.mood) * 0.75, t, 0.4);
      this.mix.gain.setTargetAtTime(TRIM[this.mood], t, 0.3);
    }
    if (this.radio && this.pos === 0 && this.bar >= SONG_BARS) {
      // the end of the song: the band lets go for a bar, and starts the next one
      this.stop(t);
      this.bar = 0;
      this.song++;
      this.tuneUp();
      return this.beat(this.mood) * 4;
    }
    const spec = SPECS[this.mood];
    const stepLen = this.beat(this.mood) / 4;
    if (this.pos === 0 && this.bar % 2 === 0) {
      this.idx = (this.bar >> 1) % spec.chords.length;
      this.playPad(spec, this.inKey(spec.chords[this.idx]), t, stepLen * 32);
    }
    const chord = this.inKey(spec.chords[this.idx]);
    // off-beat eighths fall a little late: that is the swing
    const late = this.pos % 4 === 2 ? spec.swing * stepLen : 0;
    const at = t + late;
    const p = this.pos;
    if (spec.kick.includes(p)) this.kick(at, spec.kickLevel);
    if (spec.hat.includes(p)) this.hat(at + (this.rand() - 0.5) * 0.008, 0.6 + this.rand() * 0.4);
    if (spec.clap.includes(p)) this.clap(at);
    for (const [s, semi, vel, len] of spec.bass) if (s === p) this.bass(spec, chord.root + semi, at, vel, len * stepLen);
    if (spec.keys.includes(p)) this.chord(chord, at, spec.swing > 0.15 ? 0.85 : 1, spec.chordOn, stepLen);
    const k = spec.arp.indexOf(p);
    if (k >= 0) this.arp(chord, k, at);
    if (spec.tune.includes(p) && this.rand() < spec.tuneChance && at - this.last > stepLen * 2.5) {
      this.last = at;
      this.bell(spec, at);
    }
    if (++this.pos >= 16) {
      this.pos = 0;
      this.bar++;
    }
    return stepLen;
  }

  private beat(m: Style): number {
    return 60 / (SPECS[m].bpm * this.pace);
  }

  private inKey(c: Chord): Chord {
    const up = (n: number): number => n + this.shift;
    return this.shift ? { root: up(c.root), keys: c.keys.map(up), pad: c.pad.map(up) } : c;
  }

  // ---------------------------------------------------------------- the notes

  /** A tone with a quick attack and an exponential fade. Returns its oscillator. */
  private tone(type: OscillatorType, freq: number, t: number, len: number, peak: number, attack: number, dest: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(0, t + attack, len / 4);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + attack + len + 0.1);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    return o;
  }

  /** Count a note as sounding until its oscillator `o` ends, then run `after`. */
  private take(o: OscillatorNode, after?: () => void): void {
    this.live++;
    o.addEventListener(
      'ended',
      () => {
        this.live--;
        after?.();
      },
      { once: true },
    );
  }

  private busy(extra = 0): boolean {
    return this.live >= MAX_NOTES + extra;
  }

  private kick(t: number, level: number): void {
    if (this.busy(4)) return;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(L.kick * level, t + 0.004);
    g.gain.setTargetAtTime(0, t + 0.004, 0.07);
    o.connect(g);
    g.connect(this.dest);
    o.start(t);
    o.stop(t + 0.4);
    this.live++;
    o.onended = () => {
      this.live--;
      o.disconnect();
      g.disconnect();
    };
  }

  private hit(t: number, type: BiquadFilterType, freq: number, q: number, peak: number, tc: number): void {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.setTargetAtTime(0, t + 0.002, tc);
    s.connect(f);
    f.connect(g);
    g.connect(this.dest);
    s.start(t, this.rand() * 0.55);
    s.stop(t + tc * 8 + 0.02);
    this.live++;
    s.onended = () => {
      this.live--;
      s.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }

  private hat(t: number, vel: number): void {
    if (this.busy()) return;
    this.hit(t, 'highpass', 7200, 0.7, L.hat * vel, 0.016);
  }

  private clap(t: number): void {
    if (this.busy()) return;
    this.hit(t, 'bandpass', 1500, 1.1, L.clap, 0.045);
    this.hit(t + 0.011, 'bandpass', 1700, 1.1, L.clap * 0.6, 0.03);
  }

  private bass(spec: MoodSpec, midi: number, t: number, vel: number, len: number): void {
    if (this.busy(4)) return;
    const f = hz(midi);
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.frequency.value = spec.bassWave === 'sawtooth' ? 380 : 700;
    cut.connect(this.dest);
    const peak = L.bass * vel * (spec.bassWave === 'sawtooth' ? 0.5 : 1);
    const a = this.tone(spec.bassWave, f, t, len, peak, 0.008, cut);
    // a second harmonic, so small speakers (a phone's) still have something to play
    this.tone('triangle', f * 2, t, len * 0.7, peak * 0.3, 0.008, cut);
    this.take(a, () => cut.disconnect());
  }

  /** An electric-piano chord: a sine and its octave, with a short bright tine on top, spread a hair apart. */
  private chord(chord: Chord, t: number, vel: number, on?: MoodSpec['chordOn'], stepLen = 0.1): void {
    if (this.busy()) return;
    if (on === 'guitar') {
      // a strum: down the strings, a few milliseconds each
      chord.keys.forEach((m, i) => this.pluck(m, t + i * 0.014, L.keys * vel * 0.55, 0.5, 2100));
      return;
    }
    if (on === 'squeezebox') {
      for (const m of chord.keys) this.reed(m, t, stepLen * 1.3, L.keys * 0.2);
      return;
    }
    if (on === 'fuzz') {
      chord.keys.forEach((m, i) => this.driven(m, t, stepLen * 2.2, 0.16, i === 0));
      return;
    }
    chord.keys.forEach((m, i) => this.key(m, t + i * 0.011 + this.rand() * 0.006, vel * (0.85 + this.rand() * 0.3)));
  }

  /** A string: bright for a moment, then only its fundamental. */
  private pluck(midi: number, t: number, peak: number, len: number, bright: number, wet = false): void {
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.Q.value = 1.4;
    cut.frequency.setValueAtTime(bright * 1.8, t);
    cut.frequency.exponentialRampToValueAtTime(Math.max(300, bright * 0.35), t + 0.25);
    cut.connect(this.dest);
    if (wet) cut.connect(this.send);
    const a = this.tone('sawtooth', hz(midi), t, len, peak, 0.003, cut);
    this.tone('triangle', hz(midi), t, len * 1.2, peak * 0.7, 0.003, cut);
    this.take(a, () => cut.disconnect());
  }

  /** An accordion's: two reeds a hair apart, and they stop when the bellows do. */
  private reed(midi: number, t: number, len: number, peak: number): void {
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.frequency.value = 2600;
    cut.connect(this.dest);
    const a = this.tone('square', hz(midi), t, len, peak, 0.012, cut, -8);
    this.tone('sawtooth', hz(midi), t, len, peak * 0.8, 0.012, cut, 9);
    this.take(a, () => cut.disconnect());
  }

  /** Through an amplifier that is too small for it. */
  private driven(midi: number, t: number, len: number, peak: number, count = true): void {
    if (!this.fuzz) {
      const curve = new Float32Array(1025);
      for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i - 512) / 512) * 6) * 0.42;
      this.fuzz = this.ctx.createWaveShaper();
      this.fuzz.curve = curve;
      const box = this.ctx.createBiquadFilter();
      box.type = 'lowpass';
      box.frequency.value = 2900;
      const out = this.ctx.createGain();
      out.gain.value = 0.34;
      this.fuzz.connect(box);
      box.connect(out);
      out.connect(this.dest);
    }
    const a = this.tone('sawtooth', hz(midi), t, len, peak, 0.004, this.fuzz, 3);
    if (count) this.take(a);
  }

  private key(midi: number, t: number, vel: number): void {
    const f = hz(midi);
    const a = this.tone('sine', f, t, 1.0, L.keys * vel, 0.006, this.dest);
    this.tone('triangle', f * 2, t, 0.35, L.keys * vel * 0.28, 0.004, this.dest);
    this.tone('sine', f * 5.02, t, 0.07, L.keys * vel * 0.08, 0.002, this.dest);
    this.take(a);
  }

  /** The synth pluck of the night's arpeggio, in the echo. */
  private arp(chord: Chord, k: number, t: number): void {
    if (this.busy(-4)) return;
    const m = chord.keys[k % chord.keys.length] + (k % 8 >= 4 ? 12 : 0) + 12;
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.frequency.setValueAtTime(3200, t);
    cut.frequency.exponentialRampToValueAtTime(700, t + 0.2);
    cut.connect(this.dest);
    cut.connect(this.send);
    const a = this.tone('sawtooth', hz(m), t, 0.16, L.arp, 0.004, cut, -4);
    this.tone('sawtooth', hz(m), t, 0.16, L.arp, 0.004, cut, 5);
    this.take(a, () => cut.disconnect());
  }

  /** One note of the melody: a vibraphone-like bell that rings in the echo. */
  private bell(spec: MoodSpec, t: number): void {
    if (this.busy(-4)) return;
    const i = Math.min(spec.scale.length - 1, Math.max(0, this.tuneAt(spec.scale.length)));
    const f = hz(spec.scale[i] + this.shift);
    if (spec.leadOn === 'twang') return this.pluck(spec.scale[i] + this.shift, t, L.bell * 1.5, 0.7, 3000, true);
    if (spec.leadOn === 'squeezebox') return this.reed(spec.scale[i] + this.shift, t, 0.17, L.bell * 0.62);
    if (spec.leadOn === 'fuzz') return this.driven(spec.scale[i] + this.shift, t, 0.45, 0.3);
    if (spec.leadOn === 'whine') {
      // it slides up to its note
      const a = this.tone('sine', f, t, 1.1, L.bell * 0.8, 0.05, this.send);
      a.frequency.setValueAtTime(f * 0.89, t);
      a.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      this.take(a);
      return;
    }
    const out = this.ctx.createGain();
    out.connect(this.dest);
    out.connect(this.send);
    const a = this.tone('sine', f, t, 1.6, L.bell, 0.004, out);
    this.tone('sine', f * 2.01, t, 0.5, L.bell * 0.25, 0.003, out);
    this.tone('sine', f * 4.1, t, 0.12, L.bell * 0.1, 0.002, out);
    this.take(a, () => out.disconnect());
  }

  private tuneIdx = 2;
  /** The melody walks: a step or two up or down the scale from the last note. */
  private tuneAt(n: number): number {
    const r = this.rand();
    this.tuneIdx += r < 0.3 ? -2 : r < 0.55 ? -1 : r < 0.8 ? 1 : 2;
    if (this.tuneIdx < 0) this.tuneIdx = 1;
    if (this.tuneIdx >= n) this.tuneIdx = n - 2;
    return this.tuneIdx;
  }

  /** The pad: a few slightly detuned waves through a low-pass, swelling in over a second and a half. */
  private playPad(spec: MoodSpec, chord: Chord, t: number, len: number): void {
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.frequency.value = spec.padCut;
    cut.Q.value = 0.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 1.6);
    g.gain.setValueAtTime(1, t + len - 0.2);
    g.gain.linearRampToValueAtTime(0, t + len + 1.8);
    const rel = this.ctx.createGain(); // for letting it go early (a change of mood), on top of its own fade
    cut.connect(g);
    g.connect(rel);
    rel.connect(this.dest);
    const oscs: OscillatorNode[] = [];
    for (const m of chord.pad) {
      for (const d of [-7, 7]) {
        const o = this.ctx.createOscillator();
        o.type = spec.padWave;
        o.frequency.value = hz(m);
        o.detune.value = d;
        const og = this.ctx.createGain();
        og.gain.value = L.pad;
        o.connect(og);
        og.connect(cut);
        o.start(t);
        o.stop(t + len + 2);
        oscs.push(o);
        o.onended = () => {
          o.disconnect();
          og.disconnect();
        };
      }
    }
    this.take(oscs[0], () => {
      cut.disconnect();
      g.disconnect();
      rel.disconnect();
    });
    this.pad = {
      stop: (at) => {
        rel.gain.setValueAtTime(1, at);
        rel.gain.linearRampToValueAtTime(0, at + 1.2);
        for (const o of oscs) {
          try {
            o.stop(at + 1.3);
          } catch {
            /* already stopped */
          }
        }
      },
    };
  }
}

/** How long a check of the game's state (shop dialog, phone) may wait: it is a DOM query, so not every tick. */
const WATCH_EVERY = 3;
/** The music is scheduled this far ahead of the sound card, so a slow frame does not make a hole in it. */
const AHEAD = 0.7;

export interface MusicState {
  playing: boolean;
  mood: Style;
  /** Songs the car's radio has played through since it was tuned in. */
  song: number;
  /** The place-and-slider level the music is fading to, 0..1. */
  level: number;
  ducked: number;
  notes: number;
}

export class Music {
  private band: Band | null = null;
  private out: GainNode | null = null;
  private timer = 0;
  private next = 0;
  private started = false;
  private level = 0;
  private applied = -1;
  private mood: Mood = 'day';
  private moodSince = 0;
  private quiet = 0;
  private tickNo = 0;
  private told: Style | null = null;
  private station: Style | 'off' | null = null;
  private fountains = false;
  private sphere = false;

  constructor() {
    if (typeof window === 'undefined') return;
    this.timer = window.setInterval(() => this.tick(), 100);
  }

  /** Called every frame by the soundscape: where Lou is and whether the game has begun. */
  feed(started: boolean, night: number, places: Places): void {
    this.started = started;
    let level = 0;
    for (const k of PLACE_KINDS) level += places.mix[k] * MUSIC_BY_PLACE[k];
    this.level = level;
    const m = moodFor(places.kind, night);
    if (m !== this.mood) {
      this.mood = m;
      this.moodSince = performance.now();
    }
  }

  /** The car's radio: what it plays, 'off', or null once he is out of the car (then it is the place's own music again). */
  tune(to: Style | 'off' | null): void {
    if (to === this.station) return;
    this.station = to;
    this.halt();
  }

  /** What is playing (for the tests and the captions). */
  get state(): MusicState {
    return { playing: !!this.band, mood: this.band?.mood ?? this.mood, song: this.band?.song ?? 0, level: this.level, ducked: bus.ducked, notes: this.band?.live ?? 0 };
  }

  private tick(): void {
    try {
      this.run();
    } catch (e) {
      console.warn('sound: the music hit a problem and stopped', e);
      this.halt();
    }
  }

  private run(): void {
    const ctx = bus.ctx;
    const mus = bus.out('mus');
    const radio = this.station !== 'off' && this.station;
    const level = radio ? 1 : this.station ? 0 : this.level;
    const wanted = getMusic() > 0.01 && level > 0.02;
    if (!ctx || !mus || !bus.audible || !this.started || !wanted) {
      // nothing to hear: stop after a moment (a club's own sound, a muted game, a hidden tab), and cost nothing
      if (this.band && (!bus.audible || !this.started || (this.quiet += 0.1) > 2.5)) this.halt();
      return;
    }
    this.quiet = 0;
    if (!this.band || !this.out) {
      const out = ctx.createGain();
      out.gain.value = 0;
      out.connect(mus);
      this.out = out;
      this.band = new Band(ctx, out, (Math.random() * 1e9) | 0, radio || this.mood, !!radio);
      this.next = ctx.currentTime + 0.12;
      this.applied = -1;
    }
    const band = this.band;
    if (band.mood !== this.told) {
      this.told = band.mood;
      bus.cue(radio ? 'music:radio' : band.mood === 'day' ? 'music:day' : band.mood === 'night' ? 'music:night' : 'music:inside');
    }
    // follow the mood once it has held for a couple of seconds (a doorway does not change the tune)
    if (!radio && this.mood !== band.want && performance.now() - this.moodSince > 1500) band.setMood(this.mood);
    if (Math.abs(level - this.applied) > 0.01) {
      this.out.gain.setTargetAtTime(level, ctx.currentTime, radio ? 0.15 : this.applied < 0 ? 1.4 : 0.8); // the first time: a slow fade in
      this.applied = level;
    }
    if (this.tickNo++ % WATCH_EVERY === 0) this.watch();
    // the notes, a little ahead of the clock
    if (this.next < ctx.currentTime - 0.05) this.next = ctx.currentTime + 0.05; // the page stalled: carry on from now
    const horizon = ctx.currentTime + AHEAD;
    while (this.next < horizon) this.next += band.step(this.next);
  }

  /** What else has the player's ear: a shop dialog, the phone, a show. The music dips for each. */
  private watch(): void {
    let dialog = 0;
    let phone = 0;
    try {
      if (document.querySelector('dialog[open]')) dialog = 0.45;
      const el = document.getElementById('lou-phone');
      if (el) {
        try {
          if (el.matches(':popover-open')) phone = 0.4;
        } catch {
          /* an old browser without popovers */
        }
      }
    } catch {
      /* no document */
    }
    bus.duck('dialog', dialog);
    bus.duck('phone', phone);
    const fountain = 0.62 * Math.min(1, cues.showHeard / 0.3);
    const sphere = 0.7 * Math.min(1, cues.sphereShow);
    bus.duck('show', Math.max(fountain, sphere));
    const f = cues.showHeard > 0.15;
    if (f && !this.fountains) bus.cue('fountains');
    this.fountains = f;
    const sp = cues.sphereShow > 0.5;
    if (sp && !this.sphere) bus.cue('sphereShow');
    this.sphere = sp;
  }

  private halt(): void {
    const band = this.band;
    const out = this.out;
    this.band = null;
    this.out = null;
    this.told = null;
    if (!band || !out) return;
    const ctx = bus.ctx;
    if (ctx) {
      band.stop(ctx.currentTime);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    }
    setTimeout(() => out.disconnect(), 3000);
  }

  /** For the tests: stop for good. */
  dispose(): void {
    window.clearInterval(this.timer);
    this.halt();
  }
}
