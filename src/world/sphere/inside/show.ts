/**
 * The show in the bowl. The hall rests with its lights up until Lou takes a seat; then the lights go down and "Nine Lives" runs from the start. Getting up
 * does not stop it: the rest of the crowd is still watching. At the end the lights come up, and if he is still in his seat it starts again.
 */
import * as THREE from 'three';
import { SoundFX } from '../../../audio';
import { bus } from '../../../sound/bus';
import { eventBuffer } from '../../../sound/warm';
import { lit } from './light.ts';
import type { Screen } from './screen.ts';
import { BOLTS, SCENES, SHOW_LEN, SHOW_NAME, sceneAt } from './scenes.ts';

/** Lights down (s), the wipe between scenes (s), and the pause after the last scene before it can start again (s). */
const DOWN = 5;
const WIPE = 1.8;
const AFTER = 16;

export interface Show {
  /** Lou sat down, or got up. */
  seat(on: boolean): void;
  update(dt: number, time: number, inBowl: boolean): void;
  /** What the line under the picture says while he sits. */
  status(): string;
  /** The light of the screen right now (linear). */
  readonly light: THREE.Color;
  readonly shake: number;
  dispose(): void;
}

/** A small orchestra: four pairs of soft voices on a chord, a low one under them, and a drum. Made of oscillators, nothing is fetched. */
class Score {
  private readonly ctx: AudioContext;
  private readonly out: GainNode;
  private readonly tone: BiquadFilterNode;
  private readonly voices: OscillatorNode[][] = [];
  private readonly bass: OscillatorNode;
  private nextBeat = 0;
  private beatNo = 0;

  constructor(ctx: AudioContext, to: AudioNode) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 500;
    this.tone.Q.value = 0.4;
    this.tone.connect(this.out);
    this.out.connect(to);
    for (let i = 0; i < 4; i++) {
      const g = ctx.createGain();
      g.gain.value = 0.05;
      g.connect(this.tone);
      this.voices.push([-5, 5].map((cents) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.detune.value = cents + i;
        o.connect(g);
        o.start();
        return o;
      }));
    }
    const bg = ctx.createGain();
    bg.gain.value = 0.16;
    bg.connect(this.out);
    this.bass = ctx.createOscillator();
    this.bass.type = 'sine';
    this.bass.connect(bg);
    this.bass.start();
  }

  set(chord: readonly number[], gain: number, bright: number): void {
    const now = this.ctx.currentTime;
    const hz = (semi: number): number => 110 * 2 ** (semi / 12);
    this.voices.forEach((pair, i) => pair.forEach((o) => o.frequency.setTargetAtTime(hz(chord[i]), now, 0.35)));
    this.bass.frequency.setTargetAtTime(hz(chord[0]) / 2, now, 0.3);
    this.out.gain.setTargetAtTime(gain * 0.5, now, 0.8);
    this.tone.frequency.setTargetAtTime(350 + 2600 * bright, now, 0.6);
  }

  /** Keeps the drum half a second ahead of the clock. */
  drum(bpm: number, level: number): void {
    const now = this.ctx.currentTime;
    if (!bpm || level <= 0) {
      this.nextBeat = 0;
      return;
    }
    if (this.nextBeat < now) {
      this.nextBeat = now + 0.05;
      this.beatNo = 0;
    }
    while (this.nextBeat < now + 0.4) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const t = this.nextBeat;
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.5 * level, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g);
      g.connect(this.out);
      o.start(t);
      o.stop(t + 0.35);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
      this.nextBeat += 60 / bpm;
      this.beatNo++;
    }
  }

  stop(): void {
    const now = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, 0.3);
    for (const o of [...this.voices.flat(), this.bass]) o.stop(now + 1.6);
    this.bass.onended = () => this.out.disconnect();
  }
}

export function createShow(screen: Screen, debug: { at: number }): Show {
  /** Seconds into the show; below 0 the lights are going down, null the hall rests. */
  let at: number | null = null;
  let after = 0;
  let seated = false;
  let house = 1;
  let cheer = 0;
  let cheerFor = 0;
  let score: Score | null = null;
  let quiet = 0;
  let storm = false;
  let last = -1;
  const light = new THREE.Color(...SCENES[0].from);
  const want = new THREE.Color();
  let shake = 0;

  const clap = (level: number, s: number): void => {
    cheerFor = Math.max(cheerFor, s);
    cheer = Math.max(cheer, level);
  };
  let heard = false;
  const roar = (gain: number): void => {
    if (!heard) return;
    for (let i = 0; i < 3; i++) bus.play(eventBuffer('cheer', 4 + (i % 2)), { channel: 'sfx', gain: gain * (1 - 0.2 * i), rate: 0.86 + 0.09 * i, pan: [0, -0.6, 0.6][i], delay: i * 0.35, cue: i ? undefined : 'applause' });
  };
  const hush = (): void => {
    score?.stop();
    score = null;
    bus.duck('sphere-show', 0);
    if (storm) SoundFX.current?.setStorm(0, 0, 0);
    storm = false;
  };

  const show: Show = {
    light,
    get shake() {
      return shake;
    },
    seat(on) {
      seated = on;
      if (on && at === null) {
        at = -DOWN;
        after = 0;
        clap(0.7, 2.5);
        heard = true;
        roar(0.35);
      }
    },
    status() {
      if (at === null) return after > 0 ? `The lights are up. The next show starts in ${Math.ceil(after)} s` : `${SHOW_NAME}: tonight's show`;
      if (at < 0) return 'The lights are going down';
      const [i] = sceneAt(at);
      const left = Math.max(0, Math.ceil(SHOW_LEN - at));
      return `${SHOW_NAME}, part ${i} of ${SCENES.length - 1}: ${SCENES[i].name} • ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
    },
    update(dt, time, inBowl) {
      heard = inBowl;
      if (debug.at >= 0) at = Math.min(debug.at, SHOW_LEN - 0.01);
      else if (at !== null) {
        at += dt;
        if (at >= SHOW_LEN) {
          at = null;
          after = AFTER;
          clap(1, 9);
          roar(0.8);
        }
      } else if (after > 0) {
        after -= dt;
        if (after <= 0 && seated) {
          at = -DOWN;
          clap(0.6, 2);
          roar(0.3);
        }
      }

      const run = at !== null && at >= 0;
      const [id, t] = run ? sceneAt(at as number) : [0, time];
      if (id !== last) {
        if (last > 0 && id > 1) {
          clap(0.55, 2.2);
          roar(0.22);
        }
        last = id;
      }
      // the change of scene: the old one runs on under the wipe
      const into = run ? t : at === null ? AFTER - after : 1e9;
      const before = run ? id - 1 : SCENES.length - 1;
      if (into < WIPE && (run || after > 0)) screen.set(before, before === 0 ? time : SCENES[before].len + into, id, t, into / WIPE);
      else screen.set(id, t, id, t, 1);

      // lightning
      let bolt = 0;
      if (id === 4 && run)
        for (const [when, where] of BOLTS) {
          const d = t - when;
          if (d < 0 || d > 0.7) continue;
          bolt = Math.exp(-d * 7) * (0.6 + 0.4 * Math.cos(d * 70));
          screen.bolt.set(bolt, where, when * 3.7);
          if (d <= dt && heard) SoundFX.current?.playThunder(0.9 - 0.3 * Math.abs(where), 0.15 + 0.5 * Math.abs(where));
        }
      if (!bolt) screen.bolt.x = 0;

      const s = SCENES[id];
      const k = s.len ? t / s.len : 0;
      want.setRGB(s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k, s.from[2] + (s.to[2] - s.from[2]) * k);
      if (id === 9) want.multiplyScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 2.3) * Math.sin(t * 3.7)));
      const fade = 1 - Math.exp(-dt * 2.5);
      if (debug.at >= 0) light.copy(want);
      else light.lerp(want, fade);
      const up = at === null ? 1 : 0;
      house = debug.at >= 0 ? up : house + Math.min(Math.abs(up - house), dt / (up ? 3 : DOWN * 0.8)) * Math.sign(up - house);
      screen.level.value = at !== null && at < 0 ? Math.max(0.04, -at / DOWN - 0.15) : 1;
      if (at !== null && at < 0) light.multiplyScalar(screen.level.value);
      lit.uScreen.value.copy(light);
      lit.uFlash.value = bolt;
      lit.uHouse.value = house;
      shake = run ? s.rumble * 0.6 + bolt : 0;

      // the crowd
      if (id === 6 || id === 9) clap(id === 9 ? 0.75 : 0.45, 0.5);
      cheerFor -= dt;
      if (cheerFor <= 0) cheer = Math.max(0, cheer - dt * 0.8);
      const c = lit.uCheer;
      c.value += (cheer - c.value) * (1 - Math.exp(-dt * 3));

      // the sound, only in the hall
      const ctx = bus.ctx;
      const dest = bus.out('sfx');
      const on = inBowl && at !== null && bus.audible;
      if (on && !score && ctx && dest) {
        score = new Score(ctx, dest);
        bus.duck('sphere-show', 1); // the game's own music rests while the hall plays
      }
      if (!on && (score || storm)) hush();
      if (on && score) {
        quiet -= dt;
        if (quiet <= 0) {
          quiet = 0.15;
          const g = run ? s.gain : 0.12;
          score.set(s.chord, g, run ? 0.2 + 0.6 * k : 0.05);
          SoundFX.current?.setStorm(1, run ? s.wind : 0, run ? s.rumble : 0.1);
          storm = true;
        }
        score.drum(run ? s.beat : 0, run ? Math.min(1, t / 3) : 0);
      }
    },
    dispose() {
      hush();
    },
  };
  return show;
}
