// Being hurt on the real-size map. A cat takes a good deal: what hurts him heals again, or a medic sees to it. When it is too much he is out cold and comes to at the Paradise
// Pet Hospital (vetFacts.ts), one of his nine lives gone, in a plastic cone, with a bill at the front desk. Pure, for the tests: main.ts moves him and says things.
import { HALL, VET_AT } from './vetFacts.ts';

/** Seconds he lies there before it goes dark. */
export const DOWN_S = 4.5;
/** Seconds the cone stays on. */
export const CONE_S = 150;
/** What people give a cat in a cone, times this. */
export const CONE_TIPS = 1.5;
/** All of it heals in this many seconds, once he has been left alone for `REST_S`. */
const HEALS_S = 150;
const REST_S = 8;
/** So far from the building (m) he has left without paying. */
const GONE_M = 26;

/** What a visit costs: more for every life that is gone, and never enough to ruin him. */
export const billFor = (lives: number): number => Math.min(900, 160 + 45 * lives);

/** What is said about his lives, the last one named by its number. */
export const livesLeft = (used: number): string => (used < 9 ? `${9 - used} of his nine lives left` : used === 9 ? 'that was the ninth, and he is still here' : `that was number ${used} of nine. They have stopped counting`);

export type VetEvent = 'dark' | 'coneOff' | 'left';

export class Vet {
  /** `down`: out cold where it happened. `taken`: the picture is dark until the room is there. `in`: at the hospital. */
  phase: 'free' | 'down' | 'taken' | 'in' = 'free';
  /** 0 to 1. */
  hurt = 0;
  bill = 0;
  /** Seconds the cone stays on yet. */
  cone = 0;
  private rest = 0;
  private down = 0;

  /** Something hit him: true when he is out cold. */
  hit(by: number): boolean {
    if (this.phase === 'down' || this.phase === 'taken') return false;
    this.hurt = Math.min(1, this.hurt + by);
    this.rest = REST_S;
    if (this.hurt < 1) return false;
    this.phase = 'down';
    this.down = DOWN_S;
    return true;
  }

  /** A medic or a night's sleep. */
  mend(): void {
    this.hurt = 0;
  }

  /** It has gone dark. `lives`: how many are gone, this one with them. */
  take(lives: number): void {
    this.phase = 'taken';
    this.bill += billFor(lives);
  }

  /** He is in the bed at the back. */
  wake(): void {
    if (this.phase !== 'taken') return;
    this.phase = 'in';
    this.hurt = 0;
    this.cone = CONE_S;
  }

  /** A new game, or he is somewhere else altogether. */
  end(): void {
    this.phase = 'free';
    this.hurt = this.cone = 0;
  }

  /** Pays: what it came to. Null when nothing is owed, false when `purse` is too small. */
  pay(purse: number): number | null | false {
    if (this.bill <= 0) return null;
    if (purse < this.bill) return false;
    const n = this.bill;
    this.bill = 0;
    return n;
  }

  update(dt: number, at: { x: number; z: number }): VetEvent | null {
    if (this.phase === 'down') {
      this.down -= dt;
      return this.down <= 0 ? 'dark' : null;
    }
    if (this.phase === 'taken') return null;
    this.rest = Math.max(0, this.rest - dt);
    if (!this.rest) this.hurt = Math.max(0, this.hurt - dt / HEALS_S);
    if (this.phase === 'in' && Math.max(Math.abs(at.x - VET_AT[0]) - HALL.x1, Math.abs(at.z - VET_AT[1]) - HALL.z1) > GONE_M) {
      this.phase = 'free';
      if (this.bill > 0) return 'left';
    }
    if (this.cone > 0) {
      this.cone -= dt;
      if (this.cone <= 0) {
        this.cone = 0;
        return 'coneOff';
      }
    }
    return null;
  }
}
/** The one there is; the front desk and his chart in the room read it. */
export const vet = new Vet();
/** How many of his lives are gone, for the chart over his bed. */
export const chart = { lives: 0 };
/** What the front desk does when he comes up to it: main.ts pays. */
export const frontDesk: { say: () => string } = { say: () => '' };
