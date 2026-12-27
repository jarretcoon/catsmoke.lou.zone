// Being arrested on the real-size map. Whoever catches Lou, he comes to in the middle cell of the Metro station (metroStationFacts.ts) and there are three
// ways out: he pays the bail, he sits it out, or, being a cat, he goes through between the bars and is wanted again. Pure, for the tests: main.ts moves him
// and says things, the room (districts/metroStationRoom.ts) slides the cell's door and has the record read out at its desk.
import { BARS, HALL, LOUS, STATION_AT } from './metroStationFacts.ts';

/** Seconds until he has served his time, and of pushing until he is through the bars. */
export const SERVE_S = 25;
export const SQUEEZE_S = 1.5;
/** The stars it costs him to leave between the bars. */
export const SQUEEZE_STARS = 2;
/** So near the bars (m) he can push at them. */
const REACH = 1;
/** So far outside the cell he is not in it any more, however he got there (the pause menu's way out, the phone, a new game). */
const SLACK = 0.7;

/** What the bail comes to: 30% of what he has, 25 dollars at least, never more than he has; a good lawyer halves it. */
export const bailFor = (cash: number, lawyer: boolean): number => Math.min(cash, Math.floor(Math.max(25, Math.floor(cash * 0.3)) * (lawyer ? 0.5 : 1)));

export type WayOut = 'served' | 'squeezed' | 'gone';

export class Arrest {
  /** `taken`: caught, the picture is dark until the station is there. `held`: in the cell. */
  phase: 'free' | 'taken' | 'held' = 'free';
  bail = 0;
  /** Seconds left to serve. */
  left = 0;
  /** Seconds he has been pushing at the bars. */
  push = 0;
  /** Seconds the officers go on looking for whoever got out between the bars. */
  alarm = 0;
  /** What the desk reads from: how often he has been brought in, and his stars now. */
  readonly record = { busts: 0, stars: 0 };

  /** The cell's door is shut only for him: with nobody to hold it stands open, so nothing can shut him in. */
  get shut(): boolean {
    return this.phase !== 'free';
  }

  take(bail: number): void {
    this.phase = 'taken';
    this.bail = bail;
    this.left = SERVE_S;
    this.push = 0;
  }

  /** He is in the cell. */
  lock(): void {
    if (this.phase === 'taken') this.phase = 'held';
  }

  end(): void {
    this.phase = 'free';
    this.push = 0;
  }

  /** Pays: what it cost him, or null when he cannot. */
  pay(cash: number): number | null {
    if (this.phase !== 'held' || this.bail <= 0 || cash < this.bail) return null;
    this.end();
    return this.bail;
  }

  /** Once a frame. `at` is where he stands, `way` where he wants to go (both in world metres); says how he got out in the frame that he does. */
  update(dt: number, at: { x: number; y: number; z: number }, way: { x: number; z: number }): WayOut | null {
    this.alarm = Math.max(0, this.alarm - dt);
    if (this.phase !== 'held') return null;
    const [x, z] = [at.x - STATION_AT[0], at.z - STATION_AT[1]];
    if (x < HALL.x0 - SLACK || x > BARS + SLACK || z < LOUS.z0 - SLACK || z > LOUS.z1 + SLACK || at.y > HALL.h) {
      this.end();
      return 'gone';
    }
    this.left -= dt;
    if (this.left <= 0) {
      this.end();
      return 'served';
    }
    this.push = x > BARS - REACH && way.x > 0.5 ? this.push + dt : 0;
    if (this.push < SQUEEZE_S) return null;
    this.end();
    this.alarm = 12;
    return 'squeezed';
  }

  /** What it says over the controls while he is held. */
  prompt(cash: number): string {
    const wait = `out in ${Math.max(1, Math.ceil(this.left))} s`;
    if (this.push > 0.2) return 'Squeezing through the bars...';
    return this.bail > 0 && cash >= this.bail ? `Press [F] to pay $${this.bail} bail, or wait: ${wait}` : `No money for bail. Sit tight: ${wait}`;
  }
}

/** The one there is. */
export const jail = new Arrest();
