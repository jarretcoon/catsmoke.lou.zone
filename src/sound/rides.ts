/**
 * The sound of a rideshare: a blip when a ride is booked, a chime when the car pulls up (a soft two-tone for a Waymo,
 * two quick pings for an Uber), the car door as Lou hops in and out, the hum of the cabin while he rides (a Waymo's
 * electric whine, an Uber's engine at idle, road noise under both) and a falling chime when a Waymo ride ends (an
 * Uber's end is the cash sound the ride already plays). A low double blip says there is no ride.
 *
 * It hears the ride through the `catsmoke:ride-status` window event the rideshare code already sends the phone, so
 * nothing in rideshare.ts or main.ts knows about audio. The hum plays only while Lou is really in the car (the
 * soundscape's mode is 'seat'), is held while the game is paused and silenced by Sound Off; it rides the Effects slider.
 */
import { SoundFX } from '../audio';
import { bus } from './bus';
import type { Loop } from './bus';
import type { CueName } from './captions';
import type { LoopKind } from './loops';
import { eventBuffer } from './warm';

type Service = 'waymo' | 'uber';

/** What hums in each car: the loop and how loud (a share of the loop's own level). */
const CABIN: Record<Service, Array<[LoopKind, number]>> = {
  waymo: [['cabin', 0.1], ['whine', 0.07]],
  uber: [['cabin', 0.12], ['idle', 0.1]],
};

/** The variants of the 'ride' event sound (events.ts). */
const WAYMO_ARRIVES = 0;
const UBER_ARRIVES = 1;
const WAYMO_DONE = 2;
const BOOKED = 3;
const NOPE = 4;

/** How long after the ride starts Lou may take to be seated before the ride is forgotten (seconds). */
const SEAT_GRACE = 3;

interface RideDetail {
  kind?: string;
  state?: string;
}

export class Rides {
  private last = '';
  private riding: Service | null = null;
  private seated = false;
  private wait = 0;
  private voices: Array<{ loop: Loop; level: number }> = [];
  private up = false;
  private nopeAt = 0;

  constructor() {
    window.addEventListener('catsmoke:ride-status', (e) => this.status((e as CustomEvent<RideDetail>).detail));
  }

  private chime(variant: number, cue: CueName, gain: number, delay = 0): void {
    bus.play(eventBuffer('ride', variant), { channel: 'sfx', gain, delay, cue });
  }

  private status(d: RideDetail | undefined): void {
    const service: Service = d?.kind === 'uber' || d?.kind === 'cab' ? 'uber' : 'waymo';
    const state = d?.state ?? '';
    if (state === 'unavailable' || state === 'cancelled') {
      this.riding = null;
      const now = performance.now();
      if (now - this.nopeAt > 1200) {
        this.nopeAt = now;
        this.chime(NOPE, 'rideNope', 0.4);
      }
      this.last = state;
      return;
    }
    if (state === this.last) return; // the rideshare code reports the same step again when the phone asks: nothing new
    this.last = state;
    if (state === 'requested') this.chime(BOOKED, 'rideBooked', 0.35);
    else if (state === 'arrived') this.chime(service === 'waymo' ? WAYMO_ARRIVES : UBER_ARRIVES, 'rideArrived', 0.5);
    else if (state === 'riding') {
      this.riding = service;
      this.seated = false;
      this.wait = 0;
      SoundFX.current?.playCarDoor(0.05);
    } else if (state === 'done') {
      this.riding = null;
      SoundFX.current?.playCarDoor(0.05);
      if (service === 'waymo') this.chime(WAYMO_DONE, 'rideDone', 0.4, 0.2);
    }
  }

  /** Every frame the game is running: `mode` is the soundscape's motion mode ('seat' while Lou sits in a car). */
  frame(dt: number, mode: string): void {
    if (this.riding) {
      // the ride is forgotten if Lou is taken out of it (busted, teleported) or never sits down: a bench must not hum
      if (mode === 'seat') this.seated = true;
      else if (this.seated || (this.wait += dt) > SEAT_GRACE) {
        this.riding = null;
        this.seated = false;
      }
    }
    if (!this.riding || mode !== 'seat' || !bus.audible) {
      if (this.voices.length) this.stopAll();
      return;
    }
    if (!this.voices.length) {
      const kinds = CABIN[this.riding];
      const bufs = kinds.map(([kind]) => bus.loopBuffer(kind));
      if (bufs.some((b) => !b)) return; // still being drawn: next frame
      for (let i = 0; i < kinds.length; i++) {
        const loop = bus.loop(bufs[i], { channel: 'sfx' });
        if (loop) this.voices.push({ loop, level: kinds[i][1] });
      }
      this.up = false;
      bus.cue('rideHum');
    }
    if (!this.up) {
      this.up = true;
      for (const v of this.voices) v.loop.set(v.level, 0.6);
    }
  }

  /** The menu is open or the game has not begun: the hum goes quiet (it comes back with the next frame). */
  hold(): void {
    if (!this.up) return;
    this.up = false;
    for (const v of this.voices) v.loop.set(0, 0.04);
  }

  private stopAll(): void {
    for (const v of this.voices) v.loop.stop(0.8);
    this.voices = [];
    this.up = false;
  }

  /** How many hum loops are running (for the tests). */
  get humming(): number {
    return this.voices.length;
  }
}
