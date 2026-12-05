/**
 * The game's one audio engine. Before, three pieces (SoundFX, Ambience, the airport's jets) each opened their own
 * AudioContext with their own volume; now there is one context and a few buses in front of the speakers:
 *
 *   effects voices ─┐
 *   ambience beds  ─┼─ channel gain (Effects slider) ────────┐
 *                                                            ├─ master (Volume slider, Sound on/off) ─ speakers
 *   music ─ channel gain (Music slider) ─ duck ─────────────┘
 *
 * The duck is a gain that dips under the music while something else has the ear (a shop, the phone, a show).
 *
 * The context is created on the first touch, click or key (browsers, and iPhones above all, refuse sound before
 * that) and resumed by every later gesture if the browser suspended it. Nothing is built, fetched or decoded before
 * then, so the sound costs the page's load time nothing. All of it is procedural: no audio files.
 */
import { getEffectsGain, getMusicGain, getVolumeGain, isBackgroundOn, isSoundOn, onVolumeChange } from '../audioPrefs';
import { LOOP_RATE, renderLoop } from './loops';
import type { LoopKind } from './loops';
import type { CueName } from './captions';

export type Channel = 'sfx' | 'amb' | 'mus';

export interface PlayOpts {
  channel?: Channel;
  gain?: number;
  rate?: number;
  pan?: number;
  /** seconds from now */
  delay?: number;
  /** What this sound is, for the captions (only said when the sound really plays). */
  cue?: CueName;
}

/** No more than this many one-shot voices at once; the rest are dropped (a steps-and-clicks storm cannot pile up). */
const MAX_VOICES = 16;
/** Time constants of the duck: it dips in about a quarter of a second and comes back over about a second and a half. */
const DUCK_ATTACK = 0.08;
const DUCK_RELEASE = 0.45;

/** A looping bed on a channel: fade it with set(), move a spatial one with at(), and let it go with stop(). */
export interface Loop {
  /** Fade to this gain (0..1+) with time constant tc seconds. */
  set(gain: number, tc?: number): void;
  /** Where the sound is in the world (only for a spatial loop): the listener's position and facing say how it pans. */
  at(x: number, y: number, z: number): void;
  /** The lowpass cutoff in Hz (only for a filtered loop): a wall between the sound and Lou muffles it. */
  cutoff(hz: number, tc?: number): void;
  /** Play faster or slower (1 = as drawn): a siren passing by drops in pitch. */
  rate(r: number, tc?: number): void;
  /** Fade out over about this many seconds, then stop and free it. */
  stop(fade?: number): void;
}

export interface LoopOpts {
  channel?: Channel;
  /** Pan and place it in the world with a panner. */
  spatial?: boolean;
  /** Put a lowpass in front, for muffling. */
  filter?: boolean;
}

type WithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };

class AudioBus {
  private ctx_: AudioContext | null = null;
  private master: GainNode | null = null;
  private chan: Record<Channel, GainNode> | null = null;
  private duckNode: GainNode | null = null;
  private ducks = new Map<string, number>();
  private duckNow = 1;
  private cueListeners = new Set<(name: CueName) => void>();
  private waiting: Array<(ctx: AudioContext) => void> = [];
  private buffers = new Map<string, AudioBuffer>();
  private noises = new Map<string, AudioBuffer>();
  private live = 0;
  private worker: Worker | null | undefined; // undefined: not tried yet; null: no worker available (draw on the main thread)
  private pending = new Set<LoopKind>();
  private idleQueue: Array<() => void> = [];
  private idleBusy = false;
  private idleStarted = false;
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

  /** Can the background (places, wind, water) be heard: the game has sound, and Background is on. */
  get background(): boolean {
    return this.audible && isBackgroundOn();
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
    const mus = ctx.createGain();
    const duck = ctx.createGain();
    duck.gain.value = this.duckNow;
    sfx.connect(master);
    amb.connect(master);
    mus.connect(duck);
    duck.connect(master);
    this.chan = { sfx, amb, mus };
    this.duckNode = duck;
    this.applyGains(true);
    void ctx.resume().catch(() => undefined);
    this.pump();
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
    this.chan.mus.gain.setTargetAtTime(getMusicGain(), t, k);
  }

  /**
   * Make room under the music: `source` ("dialog", "phone", "show") asks for the music to dip by `depth` (0 = not at all,
   * 0.6 = to 40%). Several sources multiply; 0 withdraws the request. It dips quickly and comes back slowly.
   */
  duck(source: string, depth: number): void {
    const d = Math.round(Math.min(0.95, Math.max(0, depth)) * 50) / 50;
    if (d < 0.02) {
      if (!this.ducks.delete(source)) return;
    } else if (this.ducks.get(source) === d) return;
    else this.ducks.set(source, d);
    let g = 1;
    for (const v of this.ducks.values()) g *= 1 - v;
    const node = this.duckNode;
    const ctx = this.ctx_;
    if (node && ctx) node.gain.setTargetAtTime(g, ctx.currentTime, g < this.duckNow ? DUCK_ATTACK : DUCK_RELEASE);
    this.duckNow = g;
  }

  /** Be told of each sound that really plays (the captions). Returns an unsubscribe function. */
  onCue(fn: (name: CueName) => void): () => void {
    this.cueListeners.add(fn);
    return () => this.cueListeners.delete(fn);
  }

  /** Say that a sound with this name is playing now. Silent when nothing can be heard (Sound Off, no context, hidden tab). */
  cue(name: CueName): void {
    if (!this.audible) return;
    for (const fn of this.cueListeners) fn(name);
  }

  /** How much of the music is let through right now (1 = all of it): for the tests and the captions. */
  get ducked(): number {
    return this.duckNow;
  }

  /** A cached AudioBuffer drawn from `make(sampleRate)` the first time it is asked for. */
  buffer(key: string, make: (sampleRate: number) => Float32Array, rate?: number): AudioBuffer | null {
    const ctx = this.ctx_;
    if (!ctx) return null;
    let b = this.buffers.get(key);
    if (!b) {
      const sr = rate ?? ctx.sampleRate; // beds are drawn at a low rate of their own (loops.ts)
      const data = make(sr);
      b = ctx.createBuffer(1, data.length, sr);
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

  /**
   * Run a task at leisure: once the engine exists, one queued task about every 45 ms (the first after a second), never
   * while the tab is hidden. Sounds that are costly to draw are drawn here (warm.ts), so no frame pays for them.
   */
  idle(task: () => void): void {
    this.idleQueue.push(task);
    this.pump();
  }

  private pump(): void {
    if (this.idleBusy || !this.ctx_ || this.idleQueue.length === 0) return;
    this.idleBusy = true;
    const wait = this.idleStarted ? 45 : 1000;
    this.idleStarted = true;
    setTimeout(() => {
      this.idleBusy = false;
      if (!document.hidden) {
        try {
          this.idleQueue.shift()?.();
        } catch (e) {
          console.warn('sound: a task failed', e);
        }
      }
      this.pump();
    }, wait);
  }

  /** Is this buffer already drawn? */
  has(key: string): boolean {
    return this.buffers.has(key);
  }

  /**
   * The looping buffer for a bed, or null while it is still being drawn (ask again next frame). A loop takes 20 to
   * 60 ms to draw, so it is drawn in a worker (loopWorker.ts): walking through a door never costs a frame.
   */
  loopBuffer(kind: LoopKind): AudioBuffer | null {
    const have = this.buffers.get('loop:' + kind);
    if (have) return have;
    if (!this.ctx_ || this.pending.has(kind)) return null;
    this.pending.add(kind);
    this.draw(kind);
    return null;
  }

  private drawn(kind: LoopKind, data: Float32Array): void {
    this.pending.delete(kind);
    const ctx = this.ctx_;
    if (!ctx) return;
    const b = ctx.createBuffer(1, data.length, LOOP_RATE);
    b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.buffers.set('loop:' + kind, b);
  }

  private draw(kind: LoopKind): void {
    if (this.worker === undefined) {
      try {
        const w = new Worker(new URL('./loopWorker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<{ kind: LoopKind; data: Float32Array }>) => this.drawn(e.data.kind, e.data.data);
        w.onerror = () => {
          // the worker could not start: draw what is waiting here instead, one loop at a time
          this.worker = null;
          w.terminate();
          let i = 0;
          for (const k of this.pending) setTimeout(() => this.drawn(k, renderLoop(k, LOOP_RATE)), 40 * i++);
        };
        this.worker = w;
      } catch {
        this.worker = null;
      }
    }
    if (this.worker) this.worker.postMessage(kind);
    else setTimeout(() => this.drawn(kind, renderLoop(kind, LOOP_RATE)), 0);
  }

  /** Where Lou is and which way the camera faces (x, z of the forward direction): the panner of a spatial loop reads this. */
  listen(x: number, y: number, z: number, fx: number, fz: number): void {
    const l = this.ctx_?.listener;
    if (!l) return;
    const len = Math.hypot(fx, fz) || 1;
    if (l.positionX) {
      l.positionX.value = x;
      l.positionY.value = y;
      l.positionZ.value = z;
      l.forwardX.value = fx / len;
      l.forwardY.value = 0;
      l.forwardZ.value = fz / len;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    } else {
      // older Safari: no AudioParams on the listener
      l.setPosition(x, y, z);
      l.setOrientation(fx / len, 0, fz / len, 0, 1, 0);
    }
  }

  /** Start a looping bed from a buffer (silent until set()); null before the first gesture or without a buffer. */
  loop(buf: AudioBuffer | null, o: LoopOpts = {}): Loop | null {
    const ctx = this.ctx_;
    const dest = this.out(o.channel ?? 'amb');
    if (!buf || !ctx || !dest) return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const nodes: AudioNode[] = [src];
    let filter: BiquadFilterNode | null = null;
    if (o.filter) {
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 20000;
      nodes.push(filter);
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    nodes.push(gain);
    let panner: PannerNode | null = null;
    if (o.spatial) {
      panner = ctx.createPanner();
      panner.panningModel = 'equalpower';
      panner.distanceModel = 'linear';
      panner.rolloffFactor = 0; // loudness is decided in code (water.ts); the panner only places the sound left or right
      panner.maxDistance = 100000;
      nodes.push(panner);
    }
    for (let i = 0; i + 1 < nodes.length; i++) nodes[i].connect(nodes[i + 1]);
    nodes[nodes.length - 1].connect(dest);
    src.start(0, Math.random() * buf.duration); // each starts at a different point, so two of a kind never phase together
    let done = false;
    const p = panner;
    return {
      set: (g, tc = 0.2) => {
        if (!done) gain.gain.setTargetAtTime(g, ctx.currentTime, tc);
      },
      at: (x, y, z) => {
        if (!p || done) return;
        if (p.positionX) {
          p.positionX.value = x;
          p.positionY.value = y;
          p.positionZ.value = z;
        } else p.setPosition(x, y, z);
      },
      cutoff: (hz, tc = 0.2) => {
        if (filter && !done) filter.frequency.setTargetAtTime(hz, ctx.currentTime, tc);
      },
      rate: (r, tc = 0.25) => {
        if (!done) src.playbackRate.setTargetAtTime(r, ctx.currentTime, tc);
      },
      stop: (fade = 0.4) => {
        if (done) return;
        done = true;
        const t = ctx.currentTime;
        gain.gain.setTargetAtTime(0, t, fade / 3);
        src.stop(t + fade + 0.15);
        src.onended = () => {
          for (const n of nodes) n.disconnect();
        };
      },
    };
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
    if (o.cue) this.cue(o.cue);
    return src;
  }
}

export const bus = new AudioBus();
