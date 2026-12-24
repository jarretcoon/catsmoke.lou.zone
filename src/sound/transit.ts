/**
 * The sounds of the Strip's public transport: the air brakes of a Deuce bus as it comes to rest at a stop (a pssht, and
 * a shorter tsst as the brakes come off and it pulls away) and the bell of the Mandalay Bay tram (a quick ding-ding as
 * the doors close and it leaves, one softer ding as it pulls in). They are one-shots, nothing loops.
 *
 * It watches the buses and trams through `cues` (main.ts hands over the world's own lists), so no world code knows
 * about audio. A bus is heard coming to rest when it was really moving and stops for a moment, so a bus Lou drives
 * brakes the same way as one on its timetable. Each sound is placed where it happened (louder close, panned to its side,
 * a beat late with distance), is part of the background (it goes quiet with the Background switch) and rides the
 * Effects slider; nothing plays with Sound Off or while the game is paused.
 */
import { bus } from './bus';
import type { CueName } from './captions';
import { cues } from './cues';
import type { TransitPoint } from './cues';
import { eventBuffer } from './warm';

/** The variants of the 'transit' event sound (events.ts). Two takes of the stop, so a row of buses is not one sample. */
const BRAKE_STOP = [0, 1];
const BRAKE_RELEASE = 2;
const TRAM_DEPART = 3;
const TRAM_ARRIVE = 4;

/** How far each can be heard (metres) and how loud it plays up close (the sounds are peak-normalised). */
const BRAKE_RANGE = 40;
const TRAM_RANGE = 60;
const LEVEL = { stop: 0.45, release: 0.28, depart: 0.5, arrive: 0.38 };

/** A bus moving faster than this (m/s) is under way; slower than REST is at rest; in between it is creeping (no change). */
const MOVING = 1.5;
const REST = 0.25;
/** A bus must have reached this speed since its last stop for its stop to hiss (a crawl in a queue does not), and must have stood this long before pulling away for the release to. */
const HISS_SPEED = 3;
const STOOD = 2;
/** A bus that moved further than this in one frame was put somewhere (a respawn), not driven: no sound. */
const JUMP = 30;
/** The shortest gap between two of these sounds, so a depot full of buses cannot machine-gun (seconds). */
const GAP = 0.3;
/** The speed of sound (metres a second): a far sound arrives a beat late. */
const SOUND_SPEED = 343;

interface BusTrack {
  x: number;
  z: number;
  moving: boolean;
  peak: number;
  still: number;
}

/** How loud a source is at `d` metres: its level up close, fading smoothly to nothing at its range. */
export function transitGain(level: number, range: number, d: number): number {
  const t = Math.min(1, Math.max(0, (d - 3) / (range - 3)));
  return level * (1 - t) ** 1.5;
}

export class Transit {
  // weak: a train that left with its district must not be remembered here, or the whole district stays in memory
  private buses = new WeakMap<object, BusTrack>();
  private trams = new WeakMap<object, boolean>();
  private point: TransitPoint = {
    x: 0,
    y: 0,
    z: 0,
    set(x: number, y: number, z: number) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    },
  };
  private lastAt = -1e9;

  /** Call every frame the game runs, with where Lou is, which way the camera faces (x, z) and whether he is indoors. */
  frame(dt: number, lx: number, lz: number, fx: number, fz: number, indoors: boolean): void {
    if (dt <= 0 || !bus.background) return;
    for (const b of cues.transitBuses) this.watchBus(b, dt, lx, lz, fx, fz, indoors);
    for (const r of cues.transitRides) if (r.kind === 'tram' || r.kind === 'monorail') this.watchTram(r, lx, lz, fx, fz, indoors);
  }

  private watchBus(b: object & { mesh: { position: { x: number; z: number } } }, dt: number, lx: number, lz: number, fx: number, fz: number, indoors: boolean): void {
    const x = b.mesh.position.x;
    const z = b.mesh.position.z;
    const t = this.buses.get(b);
    if (!t) {
      this.buses.set(b, { x, z, moving: false, peak: 0, still: 0 });
      return;
    }
    const step = Math.hypot(x - t.x, z - t.z);
    t.x = x;
    t.z = z;
    if (step > JUMP) {
      t.moving = false;
      t.peak = 0;
      t.still = 0;
      return;
    }
    const v = step / dt;
    if (v > MOVING) {
      if (!t.moving) {
        if (t.still >= STOOD) this.sound(BRAKE_RELEASE, 'airBrake', LEVEL.release, BRAKE_RANGE, x, z, lx, lz, fx, fz, indoors);
        t.moving = true;
      }
      t.peak = Math.max(t.peak, v);
      t.still = 0;
    } else if (v < REST) {
      t.still += dt;
      if (t.moving && t.still >= 0.25) {
        t.moving = false;
        if (t.peak >= HISS_SPEED) this.sound(BRAKE_STOP[Math.floor(Math.random() * BRAKE_STOP.length)], 'airBrake', LEVEL.stop, BRAKE_RANGE, x, z, lx, lz, fx, fz, indoors);
        t.peak = 0;
      }
    }
  }

  private watchTram(r: { canBoard?(): { ok: boolean }; boardPoint(out: TransitPoint): unknown }, lx: number, lz: number, fx: number, fz: number, indoors: boolean): void {
    const open = r.canBoard?.().ok ?? false;
    const was = this.trams.get(r);
    this.trams.set(r, open);
    if (was === undefined || was === open) return;
    r.boardPoint(this.point);
    this.sound(open ? TRAM_ARRIVE : TRAM_DEPART, 'tramBell', open ? LEVEL.arrive : LEVEL.depart, TRAM_RANGE, this.point.x, this.point.z, lx, lz, fx, fz, indoors);
  }

  /** Play `variant` where (x, z) is, as heard from Lou at (lx, lz) facing (fx, fz). */
  private sound(variant: number, cue: CueName, level: number, range: number, x: number, z: number, lx: number, lz: number, fx: number, fz: number, indoors: boolean): void {
    const now = performance.now();
    if (now - this.lastAt < GAP * 1000) return;
    const dx = x - lx;
    const dz = z - lz;
    const d = Math.hypot(dx, dz);
    const gain = transitGain(level, range, d) * (indoors ? 0.4 : 1);
    if (gain < 0.015) return;
    const len = Math.hypot(fx, fz) || 1;
    const side = d > 0.5 ? (dx * (-fz / len) + dz * (fx / len)) / d : 0; // -1 on his left .. 1 on his right
    this.lastAt = now;
    bus.play(eventBuffer('transit', variant), { channel: 'sfx', gain, pan: 0.7 * Math.max(-1, Math.min(1, side)), delay: Math.min(0.2, d / SOUND_SPEED), cue });
  }
}
