import { isSoundOn, setSoundOn } from './audioPrefs';
import type { EngineVoice, HornVoice } from './driveModel';
import { bus } from './sound/bus';
import { cues } from './sound/cues';
import { renderCarDoor } from './sound/voices';

/** How each kind of engine sounds: the two oscillators' waves, the pitch and filter and volume against a car, the second one's pitch against the first, and the chug (a slow wobble of the volume: a diesel's beat, a track's clank). */
const ENGINE: Record<EngineVoice, { t1: OscillatorType; t2: OscillatorType; pitch: number; sub: number; lp: number; gain: number; chug: number; chugHz: number; chugRpm: number }> = {
  car: { t1: 'sawtooth', t2: 'square', pitch: 1, sub: 0.5, lp: 1, gain: 1, chug: 0, chugHz: 0, chugRpm: 0 },
  sport: { t1: 'sawtooth', t2: 'sawtooth', pitch: 1.32, sub: 0.5, lp: 1.4, gain: 1.1, chug: 0, chugHz: 0, chugRpm: 0 },
  diesel: { t1: 'sawtooth', t2: 'square', pitch: 0.62, sub: 0.5, lp: 0.62, gain: 1.3, chug: 0.4, chugHz: 7, chugRpm: 12 },
  electric: { t1: 'sine', t2: 'triangle', pitch: 3.4, sub: 1.5, lp: 1.8, gain: 0.55, chug: 0, chugHz: 0, chugRpm: 0 },
  tracked: { t1: 'sawtooth', t2: 'square', pitch: 0.42, sub: 0.5, lp: 0.5, gain: 1.5, chug: 0.7, chugHz: 3.5, chugRpm: 6 },
};

/** Each horn: its notes, the wave, how long it sounds, the volume, a low-pass, an optional sweep (the police whoop), how many times it sounds, and the caption it raises. */
const HORN: Record<HornVoice, { f: number[]; type: OscillatorType; dur: number; gain: number; lp?: number; sweep?: [number, number]; times?: number; cue: 'horn' | 'truckHorn' | 'cartBeep' }> = {
  car: { f: [392, 494], type: 'square', dur: 0.4, gain: 0.06, cue: 'horn' },
  sport: { f: [440, 554], type: 'square', dur: 0.3, gain: 0.055, cue: 'horn' },
  air: { f: [138, 185, 233], type: 'sawtooth', dur: 0.95, gain: 0.07, lp: 900, cue: 'truckHorn' },
  bus: { f: [311, 392], type: 'sawtooth', dur: 0.55, gain: 0.06, lp: 1400, cue: 'truckHorn' },
  beep: { f: [1175], type: 'sine', dur: 0.1, gain: 0.07, times: 2, cue: 'cartBeep' },
  police: { f: [700], type: 'sawtooth', dur: 0.55, gain: 0.05, lp: 2400, sweep: [560, 1250], cue: 'horn' },
  deep: { f: [98, 110], type: 'square', dur: 0.4, gain: 0.07, lp: 500, cue: 'truckHorn' },
};

export class SoundFX {
  /** The game's one SoundFX, for world ambience (the Sphere's storm) that can't be handed the instance. */
  static current: SoundFX | null = null;
  /** The game's one AudioContext (sound/bus.ts); null until the first touch, click or key. */
  private get ctx(): AudioContext | null {
    return bus.ctx;
  }

  /** The menu's Sound switch. Off is a real mute: the whole game goes quiet, not only this class. */
  public get enabled(): boolean {
    return isSoundOn();
  }

  public set enabled(on: boolean) {
    setSoundOn(on);
  }

  constructor() {
    SoundFX.current = this;
  }

  /** Where every effect goes: the shared Effects channel, then the player's volume, in front of the speakers. */
  private out(_ctx: AudioContext): AudioNode {
    return bus.out('sfx') ?? _ctx.destination;
  }

  /** Tab hidden: silence everything (a running car engine would drone on); the next sound resumes it. */
  public setPaused(paused: boolean): void {
    if (this.ctx) void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = bus.ctx;
    if (!ctx) return null; // nothing plays before the player's first touch, click or key
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
    return ctx;
  }

  /** A car door shutting (getting in or out). */
  public playCarDoor(delay = 0): void {
    bus.play(bus.buffer('carDoor', renderCarDoor), { gain: 0.5, rate: 0.95 + Math.random() * 0.1, delay, cue: 'carDoor' });
  }

  public playMeow(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('meow');
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.38);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playPuff(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('puff');
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.out(ctx));
    noise.start(now);
  }

  public playVapeRip(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('rip');
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.55);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.out(ctx));
    noise.start(now);
  }

  public playBusBell(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('busBell');
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.11, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.25);
      osc.connect(gain);
      gain.connect(this.out(ctx));
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.26);
    });
  }

  /** Lou's phone: open / close swishes, a tap, a text ding, the camera shutter. */
  public playPhone(kind: 'open' | 'close' | 'text' | 'tap' | 'shutter'): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === 'shutter') {
      const len = Math.floor(ctx.sampleRate * 0.09);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (i < len * 0.35 ? 1 : 0.35) * Math.exp(-i / (len * 0.3));
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      gain.gain.value = 0.22;
      src.buffer = buffer;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.out(ctx));
      src.start(now);
      return;
    }
    const notes: Record<string, number[]> = { open: [520, 780], close: [700, 470], text: [1320, 1760], tap: [900] };
    notes[kind].forEach((freq, i) => {
      const t = now + i * (kind === 'text' ? 0.11 : 0.06);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(kind === 'tap' ? 0.04 : 0.07, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'text' ? 0.22 : 0.12));
      osc.connect(gain);
      gain.connect(this.out(ctx));
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playSteal(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('steal');
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playCash(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('cash');
    const now = ctx.currentTime;
    [880, 1318].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.10, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(this.out(ctx));
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  public playJackpot(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('jackpot');
    const now = ctx.currentTime;
    [523, 659, 784, 1046, 1318].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.out(ctx));
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  private engine: { osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode; filter: BiquadFilterNode; lfo: OscillatorNode; v: (typeof ENGINE)[EngineVoice] } | null = null;
  private siren: { osc: OscillatorNode; lfo: OscillatorNode; gain: GainNode } | null = null;
  private nextBeep = 0;
  private tyre: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

  public startEngine(voice: EngineVoice = 'car'): void {
    const ctx = this.ensureCtx();
    if (!ctx || this.engine) return;
    const v = ENGINE[voice];
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    osc.type = v.t1;
    osc2.type = v.t2;
    filter.type = 'lowpass';
    filter.frequency.value = 520 * v.lp;
    gain.gain.value = 0.035 * v.gain;
    lfo.frequency.value = v.chugHz || 1;
    depth.gain.value = v.chug * 0.016; // the chug: the volume beats around where it sits
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    lfo.connect(depth);
    depth.connect(gain.gain);
    gain.connect(this.out(ctx));
    osc.start();
    osc2.start();
    lfo.start();
    this.engine = { osc, osc2, gain, filter, lfo, v };
    this.setEngine(0);
  }

  public setEngine(speed: number): void {
    if (!this.engine || !this.ctx) return;
    const v = this.engine.v;
    const f = (38 + Math.abs(speed) * 3.2) * v.pitch;
    this.engine.osc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.08);
    this.engine.osc2.frequency.setTargetAtTime(f * v.sub, this.ctx.currentTime, 0.08);
    this.engine.gain.gain.setTargetAtTime(this.enabled ? (0.03 + Math.min(0.04, Math.abs(speed) * 0.0015)) * v.gain : 0, this.ctx.currentTime, 0.1);
  }

  public stopEngine(): void {
    if (this.tyre) {
      this.tyre.src.stop();
      this.tyre = null;
    }
    this.setSiren(false);
    this.nextBeep = 0;
    if (!this.engine) return;
    this.engine.osc.stop();
    this.engine.osc2.stop();
    this.engine.lfo.stop();
    this.engine = null;
  }

  /** A siren's wail: the police car Lou drives (and a beat of quiet when it stands), or whoever comes to a crash, `loud` 0 to 1 by how near: a triangle wave sweeping 620 to 1380 Hz every 3.5 s. */
  public setSiren(on: boolean, loud = 1): void {
    if (!on) {
      if (!this.siren) return;
      this.siren.osc.stop();
      this.siren.lfo.stop();
      this.siren = null;
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (!this.siren) {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const sweep = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 1000;
      lfo.frequency.value = 0.29;
      sweep.gain.value = 380;
      gain.gain.value = 0;
      lfo.connect(sweep);
      sweep.connect(osc.frequency);
      osc.connect(gain);
      gain.connect(this.out(ctx));
      osc.start();
      lfo.start();
      this.siren = { osc, lfo, gain };
      bus.cue('driveSiren');
    }
    this.siren.gain.gain.setTargetAtTime(this.enabled ? 0.03 * loud : 0, ctx.currentTime, 0.12);
  }

  /** The backup alarm of a truck, bus or tug in reverse: one short beep, called every frame it reverses and spaced by itself. */
  private backupBeep(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.currentTime < this.nextBeep) return;
    this.nextBeep = ctx.currentTime + 0.9;
    bus.cue('backup');
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 1050;
    gain.gain.setValueAtTime(this.enabled ? 0.03 : 0, now);
    gain.gain.setValueAtTime(this.enabled ? 0.03 : 0, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.34);
    osc.connect(gain);
    gain.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.36);
  }

  /**
   * The engine of a car with gears: `rpm` 0..1 inside the current gear, `load` 0..1 (coasting .. flat out), `skid`
   * 0..1 how hard the tyres are sliding (a squeal). Replaces `setEngine`'s one rising pitch.
   */
  public setDrive(speed: number, rpm: number, load: number, skid: number, reversing = false): void {
    if (!this.engine || !this.ctx) return;
    const t = this.ctx.currentTime;
    const v = this.engine.v;
    const f = (32 + rpm * 74 + Math.min(1, Math.abs(speed) / 45) * 26) * v.pitch;
    this.engine.osc.frequency.setTargetAtTime(f, t, 0.04);
    this.engine.osc2.frequency.setTargetAtTime(f * v.sub, t, 0.04);
    this.engine.filter.frequency.setTargetAtTime((380 + load * 520 + rpm * 260) * v.lp, t, 0.06);
    this.engine.gain.gain.setTargetAtTime(this.enabled ? (0.026 + load * 0.03 + rpm * 0.012) * v.gain : 0, t, 0.08);
    if (v.chug) this.engine.lfo.frequency.setTargetAtTime(v.chugHz + rpm * v.chugRpm, t, 0.1);
    if (reversing) this.backupBeep();
    else this.nextBeep = 0;
    if (!this.tyre && skid > 0.05) {
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1500;
      band.Q.value = 2.2;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(band);
      band.connect(gain);
      gain.connect(this.out(ctx));
      src.start();
      this.tyre = { src, gain };
    }
    if (this.tyre) this.tyre.gain.gain.setTargetAtTime(this.enabled ? skid * 0.075 : 0, t, 0.05);
  }

  /** A car going past close and fast: a burst of air that falls in pitch as it goes by. `strength` 0..1. */
  public playWhoosh(strength = 0.6): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(2400, now);
    band.frequency.exponentialRampToValueAtTime(420, now + 0.55);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16 * strength + 0.04, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    src.connect(band);
    band.connect(gain);
    gain.connect(this.out(ctx));
    src.start(now);
    src.stop(now + 0.6);
  }

  private lastFarHonk = 0;

  /**
   * A horn. `at` puts it in the world (another driver's): panned to where it is and quieter with the distance, silent past 120 m,
   * and no more than three a second across the whole street.
   */
  public playHonk(voice: HornVoice = 'car', at?: { x: number; z: number; dist: number }): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const h = HORN[voice];
    let dest: AudioNode = this.out(ctx);
    let level = 1;
    if (at) {
      level = Math.max(0, 1 - at.dist / 120) ** 1.6;
      if (level < 0.02 || ctx.currentTime - this.lastFarHonk < 0.33) return;
      this.lastFarHonk = ctx.currentTime;
      const panner = ctx.createPanner();
      panner.panningModel = 'equalpower';
      panner.distanceModel = 'linear';
      panner.rolloffFactor = 0; // the loudness is `level` above; the panner only places it left or right
      panner.maxDistance = 100000;
      if (panner.positionX) {
        panner.positionX.value = at.x;
        panner.positionY.value = 1;
        panner.positionZ.value = at.z;
      } else panner.setPosition(at.x, 1, at.z);
      panner.connect(dest);
      dest = panner;
      if (at.dist < 60) bus.cue(h.cue);
    } else bus.cue(h.cue);
    const now = ctx.currentTime;
    for (let n = 0; n < (h.times ?? 1); n++) {
      const at = now + n * (h.dur + 0.07);
      for (const f of h.f) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = h.type;
        osc.frequency.setValueAtTime(h.sweep ? h.sweep[0] : f, at);
        if (h.sweep) osc.frequency.exponentialRampToValueAtTime(h.sweep[1], at + h.dur);
        gain.gain.setValueAtTime(h.gain * level, at);
        gain.gain.setValueAtTime(h.gain * level, at + h.dur * 0.8);
        gain.gain.exponentialRampToValueAtTime(0.001, at + h.dur);
        osc.connect(gain);
        if (h.lp) {
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = h.lp;
          gain.connect(lp);
          lp.connect(dest);
        } else gain.connect(dest);
        osc.start(at);
        osc.stop(at + h.dur + 0.02);
      }
    }
  }

  /** An explosion, `near` 0 (far off: only the low end arrives) to 1: a thump that falls in pitch under a long roar. */
  public playBoom(near: number): void {
    const ctx = this.ensureCtx();
    if (!ctx || near <= 0.01) return;
    bus.cue('crash');
    const now = ctx.currentTime, loud = this.enabled ? 0.12 + 0.5 * near * near : 0;
    const len = Math.floor(ctx.sampleRate * 2.2), buffer = ctx.createBuffer(1, len, ctx.sampleRate), data = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < len; i++) {
      low += ((Math.random() * 2 - 1) - low) * 0.12;
      data[i] = low * 3.2 * Math.min(1, i / 300) * Math.exp(-i / (len * 0.2));
    }
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220 + 2600 * near, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 1.6);
    gain.gain.value = loud;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.out(ctx));
    src.start(now);
    const thump = ctx.createOscillator(), tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(92, now);
    thump.frequency.exponentialRampToValueAtTime(28, now + 0.7);
    tg.gain.setValueAtTime(Math.max(0.0005, loud * 0.9), now);
    tg.gain.exponentialRampToValueAtTime(0.0004, now + 0.9);
    thump.connect(tg);
    tg.connect(this.out(ctx));
    thump.start(now);
    thump.stop(now + 0.95);
  }

  public playCrash(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('crash');
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.out(ctx));
    src.start(now);
  }

  private storm: { src: AudioBufferSourceNode; lp: BiquadFilterNode; whistle: BiquadFilterNode; gain: GainNode; wg: GainNode; rumble: OscillatorNode; rg: GainNode } | null = null;

  /**
   * The Sphere show's wind roar (synthesized brown noise through a moving low-pass, plus a whistling band)
   * and a sub-bass seat rumble. level 0 fades it all out and frees the nodes; call it ~10×/s.
   */
  public setStorm(level: number, wind: number, rumble = 0): void {
    cues.sphereShow = this.enabled && level > 0.001 ? 1 : 0; // the music dips for the show (sound/music.ts)
    if (!this.enabled || level <= 0.001) {
      if (this.storm && this.ctx) {
        const s = this.storm;
        this.storm = null;
        const now = this.ctx.currentTime;
        s.gain.gain.setTargetAtTime(0, now, 0.25);
        s.wg.gain.setTargetAtTime(0, now, 0.25);
        s.rg.gain.setTargetAtTime(0, now, 0.25);
        s.src.stop(now + 1.6);
        s.rumble.stop(now + 1.6);
      }
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (!this.storm) {
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let peak = 0;
      for (let i = 0; i < len; i++) {
        b0 = 0.985 * b0 + (Math.random() * 2 - 1) * 0.15;
        data[i] = b0;
        peak = Math.max(peak, Math.abs(b0));
      }
      // Seamless loop: crossfade the tail into the head
      const fade = Math.floor(ctx.sampleRate * 0.25);
      for (let i = 0; i < fade; i++) {
        const k = i / fade;
        data[i] = data[i] * k + data[len - fade + i] * (1 - k);
      }
      for (let i = 0; i < len; i++) data[i] /= peak || 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopEnd = (len - fade) / ctx.sampleRate;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 300;
      lp.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(lp);
      lp.connect(gain);
      gain.connect(this.out(ctx));
      const whistle = ctx.createBiquadFilter();
      whistle.type = 'bandpass';
      whistle.frequency.value = 700;
      whistle.Q.value = 6;
      const wg = ctx.createGain();
      wg.gain.value = 0;
      src.connect(whistle);
      whistle.connect(wg);
      wg.connect(this.out(ctx));
      const rumbleOsc = ctx.createOscillator();
      rumbleOsc.type = 'sine';
      rumbleOsc.frequency.value = 36;
      const rg = ctx.createGain();
      rg.gain.value = 0;
      rumbleOsc.connect(rg);
      rg.connect(this.out(ctx));
      src.start();
      rumbleOsc.start();
      this.storm = { src, lp, whistle, gain, wg, rumble: rumbleOsc, rg };
    }
    const s = this.storm;
    const now = ctx.currentTime;
    const gust = 0.75 + 0.25 * Math.sin(now * 0.9) * Math.sin(now * 0.37 + 1.1);
    s.gain.gain.setTargetAtTime(level * (0.05 + 0.3 * wind * gust), now, 0.2);
    s.lp.frequency.setTargetAtTime(220 + 1500 * wind * gust, now, 0.25);
    s.whistle.frequency.setTargetAtTime(520 + 900 * wind * gust, now, 0.3);
    s.wg.gain.setTargetAtTime(level * 0.05 * wind * wind * gust, now, 0.3);
    s.rg.gain.setTargetAtTime(level * rumble * 0.22, now, 0.15);
  }

  /** Thunder: a sharp crack, then a long low rumble. `delay` (s) is the light-to-sound lag. */
  public playThunder(intensity = 1, delay = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('thunder');
    const now = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * 3.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      b0 = 0.97 * b0 + (Math.random() * 2 - 1) * 0.3;
      const env = Math.exp(-t * 1.3) * (0.6 + 0.4 * Math.sin(t * 9 + Math.sin(t * 3) * 2));
      data[i] = (b0 * env + (t < 0.12 ? (Math.random() * 2 - 1) * (1 - t / 0.12) * 0.8 : 0)) * 0.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.5);
    const gain = ctx.createGain();
    gain.gain.value = 0.42 * intensity;
    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.out(ctx));
    src.start(now);
  }

  public playBusted(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    bus.cue('busted');
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.32);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.36);
  }
}
