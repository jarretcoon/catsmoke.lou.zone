/**
 * New Year's Eve in the game (the show itself is newYearShow.ts, what it looks like world/fireworks.ts). On the 31st the real one goes up at midnight in Las Vegas, for everybody who plays then;
 * any other night Lou can send up a shorter one himself, from the Fireworks app on his phone. Fetched only when one is about to start.
 */
import type * as THREE from 'three';
import { bus } from '../sound/bus.ts';
import { renderBoom, renderCrackle } from '../sound/fireworks.ts';
import { Fireworks } from '../world/fireworks.ts';
import { newYear, sinceMidnight } from './newYearClock.ts';
import { bestView, fullShow, shortShow, SITES, type Show } from './newYearShow.ts';

export interface PartyHooks {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** The picture's height in pixels. */
  height(): number;
  toast(msg: string, ms?: number): void;
  /** He asked for less motion and flashing: nothing twinkles, and shells open without a flash. */
  calm(): boolean;
  /** Make it night. */
  night(): void;
  /** Turn his eyes that way (x and z a direction, `up` radians over the horizon), unless he is looking round himself. */
  look(x: number, z: number, up: number): void;
  /** Midnight struck, and he was there. */
  struck(year: number): void;
}

/** Sound takes its time: a shell a mile off is heard five seconds after it is seen. */
const SOUND = 343;
const HEARD = 2600;

export class NewYear {
  private show: Show;
  private next = 0;
  private at: number;
  private works: Fireworks | null = null;
  private booms: Array<{ at: number; gain: number; pan: number; crackle: boolean }> = [];
  private quiet = 0;
  private said = Infinity;
  /** His eyes were turned to it: two seconds before the first shell, or when he comes late. */
  private turned = false;
  private readonly real: boolean;
  private readonly year: number;
  private readonly h: PartyHooks;
  private readonly board = document.createElement('div');

  /** `real`: it follows the clock on the wall; otherwise it starts now, ten seconds from its first shell. */
  constructor(h: PartyHooks, real: boolean) {
    this.h = h;
    this.real = real;
    this.year = newYear(Date.now());
    this.show = real ? fullShow(this.year) : shortShow(Math.floor(Math.random() * 1e9));
    this.at = real ? (sinceMidnight(Date.now()) ?? 0) : -10.5;
    // whoever comes late sees what is still to come
    while (this.next < this.show.shells.length && this.show.shells[this.next].t < this.at) this.next++;
    this.board.className = 'party-count';
    this.board.setAttribute('aria-live', 'assertive');
    document.querySelector('.game-root')?.append(this.board);
  }

  /** Seconds until the first shell (below 0: since). */
  get left(): number {
    return -this.at;
  }
  private dark = false;
  /** Which way the show is from where he watches it, once it has begun. */
  toward: { x: number; z: number } | null = null;
  get over(): boolean {
    return this.at > this.show.secs + 1 && (this.works?.dark ?? true);
  }

  /** For the checks: to `t` seconds into the show; what went up before that is not seen. */
  jump(t: number): void {
    this.at = t;
    this.next = this.show.shells.findIndex((s) => s.t >= t);
    if (this.next < 0) this.next = this.show.shells.length;
  }

  private count(): void {
    const n = Math.ceil(-this.at);
    if (n === this.said) return;
    this.said = n;
    if (n === 60) this.h.toast('One minute to midnight. Find a spot and look up.', 5000);
    const text = n > 0 && n <= 10 ? String(n) : n <= 0 && n > -5 ? (this.real ? `Happy New Year ${this.year}!` : 'Look up!') : '';
    if (this.board.textContent !== text) {
      this.board.textContent = text;
      this.board.classList.toggle('is-word', n <= 0);
      this.board.classList.remove('is-new');
      void this.board.offsetWidth;
      this.board.classList.toggle('is-new', text !== '');
    }
    // (also for who starts to play when it is under way)
    if (n <= 11 && !this.dark) {
      this.dark = true;
      this.h.night();
    }
    if (n <= 2 && !this.turned) {
      this.turned = true;
      const { x, y, z } = this.h.camera.position;
      const v = bestView(x, y, z);
      if (v) this.h.look(v.x, v.z, v.up);
      this.toward = v;
    }
    if (n === 0 && this.real) this.h.struck(this.year);
  }

  tick(dt: number): void {
    if (this.real) {
      const s = sinceMidnight(Date.now());
      const frac = (Date.now() % 1000) / 1000;
      this.at = s === null ? this.show.secs + 2 : Math.max(this.at, s + frac);
    } else this.at += dt;
    this.count();
    if (this.at < -3) return;
    const { camera } = this.h;
    this.works ??= new Fireworks(this.h.scene);
    this.works.calm = this.h.calm();
    for (; this.next < this.show.shells.length && this.show.shells[this.next].t <= this.at; this.next++) {
      const s = this.show.shells[this.next];
      if (s.t < this.at - 0.6) continue; // (missed: the game was paused)
      const o = this.works.launch(s, SITES[s.site], camera.position.x, camera.position.z);
      const d = Math.hypot(o.x - camera.position.x, o.y - camera.position.y, o.z - camera.position.z);
      if (d > HEARD) continue;
      const e = camera.matrixWorld.elements;
      this.booms.push({ at: o.at + d / SOUND, gain: Math.min(0.85, (s.shape === 'salute' ? 260 : 170) / d), pan: Math.max(-0.8, Math.min(0.8, ((o.x - camera.position.x) * e[0] + (o.z - camera.position.z) * e[2]) / d)), crackle: s.strobe });
    }
    this.works.tick(dt, camera, this.h.height());
    this.quiet -= dt;
    const due = this.booms.filter((b) => b.at <= this.works!.now).sort((p, q) => q.gain - p.gain);
    if (due.length) {
      this.booms = this.booms.filter((b) => b.at > this.works!.now);
      const [b] = due;
      if (this.quiet <= 0 || b.gain > 0.4) {
        // the nearest of those that arrive together; the rest are in its roll
        const v = Math.floor(Math.random() * 3);
        bus.play(bus.buffer(`boom${v}`, (sr) => renderBoom(sr, v)), { gain: b.gain, pan: b.pan, rate: 0.85 + Math.random() * 0.3, cue: 'fireworks' });
        if (b.crackle) bus.play(bus.buffer('crackle', renderCrackle), { gain: b.gain * 0.5, pan: b.pan, rate: 0.9 + Math.random() * 0.2, delay: 0.5 });
        this.quiet = 0.11;
      }
    }
  }

  dispose(): void {
    this.works?.dispose();
    this.board.remove();
  }
}
