// Washing a car and having it fixed, the rules: what it costs, when it counts, what Animal Control makes of it, and what a brush does to a cat on foot. main.ts lends the car, the
// purse and the toast. No three.js, no DOM.
import { fixers, inTunnel, washes, type FixSpot, type WashSpot } from './world/carCareSpots.ts';

export const WASH_PRICE = 14;
/** Seconds between the brushes before it counts as washed. */
export const WASH_S = 3.5;
/** A tunnel does not charge the same car twice in this many seconds. */
const AGAIN_S = 60;
const PAINT = 60;
/** So fast (m/s) a car counts as standing. */
const STILL = 2.5;
/** What people see of a wet cat: they feel for him this long (s), and tip this much better. */
export const WET_S = 90;
export const WET_TIPS = 1.25;

export interface CareCar {
  /** 0 as new, 1 a wreck. */
  damage: number;
  /** m/s. */
  speed: number;
  /** Fits in a bay: no fire engine, no bus, nothing that is on fire. */
  fits: boolean;
  /** Has a colour of its own that can change (no taxi, no police car). */
  paints: boolean;
  /** His own car: what the dents of this one cost. */
  price?: number;
}
export interface CareGame {
  purse: () => number;
  pay: (n: number, what: string) => void;
  toast: (msg: string, ms?: number) => void;
  /** Stars he has, and what takes one or all of them off him. */
  stars: () => number;
  coolOff: (stars: number) => void;
  /** Somebody who is after him sees him. */
  seen: () => boolean;
  /** The car out of the bay: whole again, in another colour. */
  renew: (paint: boolean) => void;
  washed: () => void;
  /** A brush got him: which way it throws him. */
  brushed: (dx: number, dz: number) => void;
}

/** What making it as new costs, and a new colour with it when it takes one. */
export const fixPrice = (c: CareCar): number => (c.price ?? Math.round((c.damage * 420) / 5) * 5) + (c.paints ? PAINT : 0);

export class CarCare {
  private at: WashSpot | null = null;
  private inside = 0;
  /** Which way he came in. */
  private from = 0;
  private paid: boolean | null = null;
  private last: { spot: WashSpot; left: number } | null = null;
  private hop = 0;
  /** Seconds he is wet yet. */
  wet = 0;

  private readonly g: CareGame;

  constructor(g: CareGame) {
    this.g = g;
  }

  get tips(): number {
    return this.wet > 0 ? WET_TIPS : 1;
  }

  private bay(x: number, z: number): FixSpot | null {
    for (const list of fixers) for (const f of list) if (Math.hypot(f.x - x, f.z - z) < f.r) return f;
    return null;
  }

  /** What [F] does at the wheel here, or null. */
  prompt(at: { x: number; z: number }, car: CareCar): string | null {
    const f = this.bay(at.x, at.z);
    if (!f) return null;
    if (!car.fits) return `${f.name}: this one does not go on the lift`;
    if (car.speed > STILL) return `${f.name}: stop in the bay`;
    const n = fixPrice(car);
    return n ? `Press [F] — ${f.name}: ${car.damage > 0.02 ? 'dents out' : 'nothing broken'}${car.paints ? ', new color' : ''}, $${n}` : `${f.name}: as good as new already`;
  }

  /** [F] at the wheel: true when a shop took it. */
  use(at: { x: number; z: number }, car: CareCar): boolean {
    const f = this.bay(at.x, at.z);
    if (!f || !car.fits || car.speed > STILL) return !!f;
    const n = fixPrice(car);
    if (!n) {
      this.g.toast('The mechanic walks round it once. “Nothing to fix. Nice car. Yours?”', 3600);
      return true;
    }
    if (this.g.purse() < n) {
      this.g.toast(`The mechanic: “$${n}. You have $${Math.floor(this.g.purse())}. The dent stays.”`, 3800);
      return true;
    }
    this.g.pay(n, f.name);
    const [stars, seen] = [this.g.stars(), this.g.seen()];
    this.g.renew(car.paints);
    if (stars && car.paints && !seen) {
      this.g.coolOff(stars);
      this.g.toast(`$${n}. As new, and another color. Animal Control is looking for a car that is not there anymore.`, 5200);
    } else if (stars && car.paints) this.g.toast(`$${n}. As new, and another color. Animal Control watched him have it done.`, 5200);
    else this.g.toast(`$${n}. As new${car.paints ? ', and another color' : ''}. The mechanic: “I did not see a cat.”`, 4600);
    return true;
  }

  /** Once a frame. `car` is null when he is on foot. */
  step(dt: number, at: { x: number; z: number }, car: CareCar | null): void {
    this.wet = Math.max(0, this.wet - dt);
    this.hop = Math.max(0, this.hop - dt);
    if (this.last && (this.last.left -= dt) <= 0) this.last = null;
    let here: WashSpot | null = null;
    let [along, across] = [0, 0];
    for (const list of washes) for (const s of list) {
      const [a, c] = inTunnel(s, at.x, at.z);
      const within = Math.abs(a) < s.half + (s.on ? 5 : 2.5) && Math.abs(c) < s.wide;
      s.on = within;
      if (within) [here, along, across] = [s, a, c];
    }
    if (here !== this.at) {
      // out of it: at the other end from where he came in, after long enough between the brushes
      if (this.at && car && this.paid !== null && this.inside >= WASH_S) {
        const [a] = inTunnel(this.at, at.x, at.z);
        if (Math.sign(a) !== this.from) {
          this.last = { spot: this.at, left: AGAIN_S };
          this.g.washed();
          const stars = this.g.stars();
          if (stars) this.g.coolOff(1);
          this.g.toast(stars ? 'Squeaky clean, and nobody can read a plate through foam. One star less.' : this.paid ? 'Squeaky clean. The car, not the cat. The smell stays.' : 'Squeaky clean, on the house. The man with the sponge has a cat at home.', 4200);
        }
      }
      this.at = here;
      this.inside = 0;
      this.paid = null;
      this.from = here ? Math.sign(along) || 1 : 0;
    }
    if (!here) return;
    if (car) {
      if (Math.abs(along) > here.half || this.last?.spot === here) return;
      this.inside += dt;
      if (this.paid === null) {
        this.paid = this.g.purse() >= WASH_PRICE;
        if (this.paid) this.g.pay(WASH_PRICE, here.name);
        this.g.toast(this.paid ? `${here.name}: The Works, $${WASH_PRICE}. Slowly, straight through.` : `${here.name}: he does not have the $${WASH_PRICE}. They wave him through.`, 3400);
      }
      return;
    }
    if (this.hop) return;
    for (const [a, c, r] of here.brushes) if (Math.hypot(a - along, c - across) < r + 0.25) {
      this.hop = 2;
      this.wet = WET_S;
      const out = Math.sign(along - a) || 1;
      const [si, co] = [Math.sin(here.yaw), Math.cos(here.yaw)];
      this.g.brushed(si * out, co * out);
      return;
    }
  }
}
