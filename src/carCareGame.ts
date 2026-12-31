// Washing a car and having it fixed, the rules: what it costs, when it counts, what Animal Control makes of it, and what a brush does to a cat on foot. main.ts lends the car, the
// purse and the toast. No three.js, no DOM.
import { fixers, inTunnel, pumpRows, washes, type FixSpot, type PumpRow, type WashSpot } from './world/carCareSpots.ts';

export const WASH_PRICE = 14;
/** Seconds between the brushes before it counts as washed. */
export const WASH_S = 3.5;
/** A tunnel does not charge the same car twice in this many seconds. */
const AGAIN_S = 60;
const PAINT = 60;
/** A shop that buys cars has its yard full for so long (s) after one. */
export const FULL_S = 150;
/** What they give for one without papers, as new. */
export const NO_PAPERS: Readonly<Record<string, number>> = { taxi: 250, sedan: 350, van: 400, suv: 500, pickup: 550, moto: 250, sport: 1200, cobra: 2000, gt500: 2600, roadster: 3000, gt40: 3800 };
/** So fast (m/s) a car counts as standing. */
const STILL = 2.5;
/** What people see of a wet cat: they feel for him this long (s), and tip this much better. */
export const WET_S = 90;
export const WET_TIPS = 1.25;
/** A tank of premium, and how long (s) the car feels it. */
export const TANK_PRICE = 38;
export const TANK_S = 240;
/** So near (m) the middle of a row of pumps the hose reaches. */
const HOSE = 3.4;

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
  /** There is nothing to fill. */
  electric?: boolean;
  /** What it is, when it is one that can be sold: taken, and nobody but its street misses it. */
  hot?: string;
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
  /** The sun is down. */
  dark: () => boolean;
  /** He gets out, and it is gone. */
  sell: (n: number, where: string) => void;
  /** The car out of the bay: whole again, in another colour. */
  renew: (paint: boolean) => void;
  washed: () => void;
  /** Seconds the last tank still lasts in this car, and a full one. */
  tank: () => number;
  fill: (seconds: number) => void;
  /** A brush got him: which way it throws him. */
  brushed: (dx: number, dz: number) => void;
}

/** What making it as new costs, and a new colour with it when it takes one. */
export const fixPrice = (c: CareCar): number => (c.price ?? Math.round((c.damage * 420) / 5) * 5) + (c.paints ? PAINT : 0);

/** The next paint of a list that nobody would take for the one it has. */
export function nextPaint(list: readonly number[], had: number): number {
  const far = (a: number, b: number): number => [16, 8, 0].reduce((s, k) => s + Math.abs(((a >> k) & 255) - ((b >> k) & 255)), 0);
  const from = list.reduce((best, c, i) => (far(c, had) < far(list[best], had) ? i : best), 0);
  for (let i = 1; i < list.length; i++) {
    const c = list[(from + i) % list.length];
    if (far(c, had) > 90) return c;
  }
  return list[(from + 1) % list.length];
}

export class CarCare {
  private at: WashSpot | null = null;
  private inside = 0;
  /** Which way he came in. */
  private from = 0;
  private paid: boolean | null = null;
  private last: { spot: WashSpot; left: number } | null = null;
  private hop = 0;
  private full: { id: string; left: number } | null = null;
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

  private pumps(x: number, z: number): PumpRow | null {
    for (const list of pumpRows) for (const p of list) {
      const along = (x - p.x) * p.dx + (z - p.z) * p.dz;
      const across = (z - p.z) * p.dx - (x - p.x) * p.dz;
      if (Math.abs(along) < p.half + 1.5 && Math.abs(across) < HOSE) return p;
    }
    return null;
  }

  /** What this shop gives for this car now; 0 when it does not buy. */
  offer(f: FixSpot, car: CareCar): number {
    const as = car.hot ? (NO_PAPERS[car.hot] ?? 0) : 0;
    return f.buys && as && this.g.dark() ? Math.round((as * (1 - 0.6 * car.damage)) / 10) * 10 : 0;
  }

  /** What [F] does at the wheel here, or null. */
  prompt(at: { x: number; z: number }, car: CareCar): string | null {
    const p = this.pumps(at.x, at.z);
    if (p) {
      if (car.speed > STILL) return null; // (cars drive through)
      if (car.electric) return `${p.name}: this one runs on batteries. The pump looks hurt.`;
      return this.g.tank() > 0 ? `${p.name}: the tank is full` : `Press [F] — ${p.name}: fill up with premium, $${TANK_PRICE}`;
    }
    const f = this.bay(at.x, at.z);
    if (!f) return null;
    if (!car.fits) return `${f.name}: this one does not go on the lift`;
    if (car.speed > STILL) return `${f.name}: stop in the bay`;
    const pays = this.offer(f, car);
    if (pays) return this.full?.id === f.id ? 'The yard is full. They will take another one in a while.' : `Press [F] — after dark they buy cars here and ask nothing: $${pays.toLocaleString('en-US')} for this one`;
    const n = fixPrice(car);
    return n ? `Press [F] — ${f.name}: ${car.damage > 0.02 ? 'dents out' : 'nothing broken'}${car.paints ? ', new color' : ''}, $${n}` : `${f.name}: as good as new already`;
  }

  /** [F] at the wheel: true when a shop took it. */
  use(at: { x: number; z: number }, car: CareCar): boolean {
    const p = this.pumps(at.x, at.z);
    if (p) {
      if (car.speed > STILL) return false;
      if (car.electric || this.g.tank() > 0) return true;
      if (this.g.purse() < TANK_PRICE) this.g.toast(`The pump beeps: $${TANK_PRICE}. He has $${Math.floor(this.g.purse())}.`, 3400);
      else {
        this.g.pay(TANK_PRICE, p.name);
        this.g.fill(TANK_S);
        this.g.toast('Premium. He held the nozzle with both paws. The car runs quicker for 4 minutes.', 4200);
      }
      return true;
    }
    const f = this.bay(at.x, at.z);
    if (!f || !car.fits || car.speed > STILL) return !!f;
    const pays = this.offer(f, car);
    if (pays) {
      if (this.full?.id === f.id) this.g.toast('“Yard’s full. Come back when this one is in pieces.”', 3600);
      else if (this.g.stars() && this.g.seen()) this.g.toast('The door stays half down. “Not with them right behind you.”', 3800);
      else {
        this.full = { id: f.id, left: FULL_S };
        this.g.sell(pays, f.name);
      }
      return true;
    }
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
    if (this.full && (this.full.left -= dt) <= 0) this.full = null;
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
