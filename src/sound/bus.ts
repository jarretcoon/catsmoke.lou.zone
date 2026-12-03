/**
 * The game's one audio engine. Before, three pieces (SoundFX, Ambience, the airport's jets) each opened their own
 * AudioContext with their own volume; now there is one context and a few buses in front of the speakers:
 *
 *   effects voices ─┐
 *   ambience beds  ─┼─ channel gain (Effects slider) ─┐
 *                                                     ├─ master (Volume slider, Sound on/off) ─ speakers
 *
 * The context is created on the first touch, click or key (browsers, and iPhones above all, refuse sound before
 * that) and resumed by every later gesture if the browser suspended it. Nothing is built, fetched or decoded before
 * then, so the sound costs the page's load time nothing. All of it is procedural: no audio files.
 */
import { getEffectsGain, getVolumeGain, isSoundOn, onVolumeChange } from '../audioPrefs';

export type Channel = 'sfx' | 'amb';

export interface PlayOpts {
  channel?: Channel;
  gain?: number;
  rate?: number;
  pan?: number;
  /** seconds from now */
  delay?: number;
}

/** No more than this many one-shot voices at once; the rest are dropped (a steps-and-clicks storm cannot pile up). */
const MAX_VOICES = 16;

type WithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };

class AudioBus {
  private ctx_: AudioContext | null = null;
  private master: GainNode | null = null;
  private chan: Record<Channel, GainNode> | null = null;
  private waiting: Array<(ctx: AudioContext) => void> = [];
  private buffers = new Map<string, AudioBuffer>();
  private noises = new Map<string, AudioBuffer>();
  private live = 0;
  /** True once the page has had a gesture and the context was created (it may still be resuming). */
  unlocked = false;

  constructor() {
    if (typeof window === 'undefined') return;
    const gesture = () => this.unlock();
    // Mouse: pointerdown / mousedown. Touch: touchend (and click). Keyboard: keydown. All of them count as a gesture.
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const) window.addEventListener(ev, gesture, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      const c = this.ctx_;
      if (!c || c.state === 'closed') return;
      void (document.hidden ? c.suspend() : c.resume()).catch(() => undefined);
    });
    onVolumeChange(() => this.applyGains(false));
  }

  /** The AudioContext, once a gesture has made it (else null). */
  get ctx(): AudioContext | null {
    return this.ctx_;
  }

  /** Can sound be heard right now: a running context, and the player has not muted the game. */
  get audible(): boolean {
    return !!this.ctx_ && this.ctx_.state === 'running' && isSoundOn();
  }

  /** Run `cb` when the context exists (at once if it already does). Used by beds that start with the first touch. */
  whenReady(cb: (ctx: AudioContext) => void): void {
    if (this.ctx_) cb(this.ctx_);
    else this.waiting.push(cb);
  }

  /** The input node of a channel: connect a source here. Null before the first gesture. */
  out(channel: Channel): AudioNode | null {
    return this.chan ? this.chan[channel] : null;
  }

  /** The first gesture creates the context; every later one resumes it if the browser stopped it. */
  unlock(): void {
    const existing = this.ctx_;
    if (existing) {
      if (existing.state !== 'running' && existing.state !== 'closed' && !document.hidden) void existing.resume().catch(() => undefined);
      return;
    }
    const Ctor = window.AudioContext ?? (window as WithWebkit).webkitAudioContext;
    if (!Ctor) return;
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return;
    }
    this.ctx_ = ctx;
    this.unlocked = true;
    const master = ctx.createGain();
    master.connect(ctx.destination);
    this.master = master;
    const sfx = ctx.createGain();
    const amb = ctx.createGain();
    sfx.connect(master);
    amb.connect(master);
    this.chan = { sfx, amb };
    this.applyGains(true);
    void ctx.resume().catch(() => undefined);
    const todo = this.waiting.splice(0);
    for (const cb of todo) {
      try {
        cb(ctx);
      } catch (e) {
        console.warn('sound: a bed failed to start', e);
      }
    }
  }

  private applyGains(instant: boolean): void {
    const ctx = this.ctx_;
    if (!ctx || !this.master || !this.chan) return;
    const t = ctx.currentTime;
    const k = instant ? 0.001 : 0.03;
    this.master.gain.setTargetAtTime(isSoundOn() ? getVolumeGain() : 0, t, k);
    const fx = getEffectsGain();
    this.chan.sfx.gain.setTargetAtTime(fx, t, k);
    this.chan.amb.gain.setTargetAtTime(fx, t, k);
  }

  /** A cached AudioBuffer drawn from `make(sampleRate)` the first time it is asked for. */
  buffer(key: string, make: (sampleRate: number) => Float32Array): AudioBuffer | null {
    const ctx = this.ctx_;
    if (!ctx) return null;
    let b = this.buffers.get(key);
    if (!b) {
      const data = make(ctx.sampleRate);
      b = ctx.createBuffer(1, data.length, ctx.sampleRate);
      b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
      this.buffers.set(key, b);
    }
    return b;
  }

  /** `seconds` of looping noise ('white' or 'brown'), cached. Beds start each loop at a different point. */
  noise(kind: 'white' | 'brown', seconds = 2): AudioBuffer | null {
    const ctx = this.ctx_;
    if (!ctx) return null;
    const key = `${kind}:${seconds}`;
    let b = this.noises.get(key);
    if (!b) {
      const n = Math.floor(ctx.sampleRate * seconds);
      b = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = b.getChannelData(0);
      if (kind === 'white') {
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      } else {
        let last = 0;
        let peak = 0;
        for (let i = 0; i < n; i++) {
          last = 0.985 * last + (Math.random() * 2 - 1) * 0.15;
          d[i] = last;
          peak = Math.max(peak, Math.abs(last));
        }
        for (let i = 0; i < n; i++) d[i] /= peak || 1;
        // make the loop seamless: cross-fade the last 100 ms into the first
        const f = Math.min(n >> 2, Math.floor(ctx.sampleRate * 0.1));
        for (let i = 0; i < f; i++) {
          const k = i / f;
          d[i] = d[i] * k + d[n - f + i] * (1 - k);
        }
      }
      this.noises.set(key, b);
    }
    return b;
  }

  /** Play a buffer once. Returns the source, or null when it was dropped (muted, not running, or too many voices). */
  play(buf: AudioBuffer | null, o: PlayOpts = {}): AudioBufferSourceNode | null {
    const ctx = this.ctx_;
    if (!buf || !ctx || !this.audible || this.live >= MAX_VOICES) return null;
    const dest = this.out(o.channel ?? 'sfx');
    if (!dest) return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (o.rate && o.rate !== 1) src.playbackRate.value = o.rate;
    const g = ctx.createGain();
    g.gain.value = o.gain ?? 1;
    src.connect(g);
    let tail: AudioNode = g;
    let pan: StereoPannerNode | null = null;
    if (o.pan) {
      pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-1, Math.min(1, o.pan));
      g.connect(pan);
      tail = pan;
    }
    tail.connect(dest);
    this.live++;
    src.onended = () => {
      this.live--;
      src.disconnect();
      g.disconnect();
      pan?.disconnect();
    };
    src.start(ctx.currentTime + (o.delay ?? 0));
    return src;
  }
}

export const bus = new AudioBus();
