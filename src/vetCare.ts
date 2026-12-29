// Lou's nine lives in the game: what a hit does to him, the dark, the bed at the Paradise Pet Hospital, the cone and the bill. The rules are in realMap/vet.ts; main.ts lends
// its hands (the toast, the purse, the dark of a skipped ride).
import type { GameState } from './state';
import type { SkipTarget } from './realMap/rideSkip.ts';
import { CONE_TIPS, chart, frontDesk, livesLeft, vet } from './realMap/vet.ts';
import { BED, VET_AT, VET_ID, WALK } from './realMap/vetFacts.ts';

export interface CareHands {
  state: () => GameState;
  purse: () => number;
  setPurse: (n: number, what: string) => void;
  /** The bank hears of a bill he ran from. */
  mark: (by: number) => void;
  toast: (msg: string, ms?: number) => void;
  /** The dark, as when a ride is skipped. */
  skip: (to: SkipTarget) => void;
  /** 'loaded', 'failed' or something else. */
  room: () => string | undefined;
  /** Out of whatever he is in, and there. */
  fetch: (x: number, z: number) => void;
  put: (x: number, z: number, yaw: number) => void;
  lieDown: () => void;
  cone: (on: boolean) => void;
  clearWanted: () => void;
  cash: () => void;
  changed: () => void;
}

const HOSPITAL: SkipTarget = { name: 'the Paradise Pet Hospital', x: VET_AT[0] + BED.x, z: VET_AT[1] + BED.z, room: VET_ID };
/** Before its door, for when the room does not come. */
const OUTSIDE = [VET_AT[0] + WALK.x, VET_AT[1] + WALK.z] as const;
/** What a bill he walked away from does to his credit score. */
const UNPAID = -25;

export class VetCare {
  private line = '';
  private lineIn = 0;
  private wore = false;

  constructor(private readonly g: CareHands) {
    frontDesk.say = () => this.desk();
  }

  /** Something hurt him this much (0 to 1). What it says is `up` when he gets up from it, `out` when he does not. */
  hurt(by: number, up: string, out: string, ms = 4200): void {
    const cold = vet.hit(by);
    if (cold) this.g.clearWanted();
    this.g.toast(cold ? out : up, ms);
  }

  get down(): boolean {
    return vet.phase === 'down';
  }

  get taken(): boolean {
    return vet.phase === 'taken';
  }

  /** For the checks. */
  debug(): Record<string, number | string> {
    return { phase: vet.phase, hurt: +vet.hurt.toFixed(2), bill: vet.bill, cone: Math.round(vet.cone) };
  }

  /** What the panel says he is. */
  get status(): string | null {
    return vet.phase === 'down' ? 'Out cold' : vet.hurt > 0.45 ? 'Limping' : null;
  }

  get tips(): number {
    return vet.cone > 0 ? CONE_TIPS : 1;
  }

  /** Where a game saved now goes on: before the hospital, when he is on his way there. */
  outside(): readonly [number, number] | null {
    return this.taken ? OUTSIDE : null;
  }

  /** The room will not come: he wakes before its door. */
  gone(): boolean {
    return this.g.room() === 'failed';
  }

  /** The medic has seen to him. */
  treated(): string {
    vet.mend();
    const used = this.g.state().stats.lives;
    return `The medic: “${used ? `${used} gone already? ` : 'All nine still there. '}Maybe let somebody else drive.”`;
  }

  /** A night's sleep heals what hurts. */
  rested(): void {
    vet.mend();
  }

  /** A new game or another save. */
  reset(): void {
    vet.end();
    vet.bill = Math.max(0, this.g.state().stats.vetOwed);
    this.line = '';
  }

  step(dt: number, at: { x: number; z: number }): void {
    const S = this.g.state();
    chart.lives = S.stats.lives;
    const what = vet.update(dt, at);
    if (what === 'dark') {
      S.stats.lives += 1;
      chart.lives = S.stats.lives;
      vet.take(S.stats.lives);
      S.stats.vetOwed = vet.bill;
      this.line = `He comes to in a soft round bed. ${cap(livesLeft(S.stats.lives))}.`;
      this.g.clearWanted();
      this.g.skip(HOSPITAL);
      this.g.changed();
    } else if (what === 'left') {
      this.g.mark(UNPAID);
      this.g.toast(`Out of the door without paying the $${vet.bill}. His credit score hears about it. The bill stays at the front desk.`, 5200);
    } else if (what === 'coneOff') this.g.toast('The cone comes off. The world has edges again.', 3600);
    // (a moment after the light is back: the line that names the place comes first)
    if (this.line && vet.phase === 'in' && (this.lineIn -= dt) <= 0) {
      this.g.toast(`${this.line} He is wearing the cone. The front desk has a bill for $${vet.bill}.`, 6800);
      this.line = '';
    }
    const wears = vet.cone > 0;
    if (wears !== this.wore) this.g.cone((this.wore = wears));
  }

  /** The dark's own steps (rideSkip.update). */
  readonly skip = {
    still: (): boolean => true,
    leave: (to: SkipTarget): void => this.g.fetch(to.x, to.z),
    land: (to: SkipTarget): void => {
      vet.wake();
      this.lineIn = 1.6;
      if (this.g.room() === 'loaded') {
        this.g.put(to.x, to.z, BED.yaw);
        this.g.lieDown();
      } else this.g.put(OUTSIDE[0], OUTSIDE[1], 0);
      this.g.changed();
    },
  };

  private desk(): string {
    const S = this.g.state();
    const n = vet.pay(this.g.purse());
    if (n === null) return S.stats.lives ? `Front desk: “All paid. By our books, ${livesLeft(S.stats.lives)}.”` : 'Front desk: “Lou? We have a file. It is empty. Keep it that way.”';
    if (n === false) return `Front desk: “That is $${vet.bill}. You have $${Math.floor(this.g.purse())}. It will still be here when you have it.”`;
    this.g.setPurse(this.g.purse() - n, 'Paradise Pet Hospital');
    S.stats.vetOwed = 0;
    this.g.cash();
    this.g.changed();
    return `Paid $${n}. Front desk: “Thank you, Lou. By our books, ${livesLeft(S.stats.lives)}.”`;
  }
}
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);
