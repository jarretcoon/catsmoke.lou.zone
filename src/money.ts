import { homeWay } from './homes.ts';
import type * as THREE from 'three';
import { behind, catchUp, MONTH, pay, purse, reported, surrender, tick } from './bank.ts';
import { tickMarkers } from './casinoCredit.ts';
import { booted, clearTickets, owedFor, PAY_S, tickParking, type Stands } from './parking.ts';
import { modelOf, repairPrice, type OwnedCar, type Vend } from './garage.ts';
import type { MapMarker } from './minimap';
import type { Desk, MoneyHooks, MoneyView } from './moneyUi';
import type { OwnCars } from './ownCars';
import type { RepoMan } from './realMap/repoMan';
import type { MoneySpots } from './realMap/moneySpots.ts';
import type { GameState } from './state';
import type { ShopSpot } from './world/builder';
import type { TrafficCar } from './world/strip';

/** Lou's money as the game sees it: what he can spend in a shop, the month at the bank, and his own cars. The windows (moneyUi.ts) and the cars in the street (ownCars.ts) come when they are first needed. */
export interface MoneyGame {
  state(): GameState;
  scene: THREE.Scene;
  traffic: TrafficCar[];
  cat(): THREE.Vector3;
  yaw(): number;
  driven(): TrafficCar | null;
  toast(msg: string, ms?: number): void;
  sound(kind: 'cash' | 'no' | 'tap'): void;
  /** A text from the bank, or from somebody else who wants money. */
  text(msg: string, from?: 'cage' | 'county' | 'parking'): void;
  /** Could an officer in the street see his face now? And one who did, and knows there is a warrant. */
  outdoors(): boolean;
  spotted(say: string): void;
  hud(): void;
  save(): void;
  /** The keys he has, for the wallet. */
  roomKeys(): readonly { hotel: string; until: string }[];
  /** Where doors to walk up to are kept; null on a map without the real banks. */
  doors: ShopSpot[] | null;
  /** Is there a wall or a post here? And the shaders of something new, before it is seen. */
  solid(x: number, y: number, z: number): boolean;
  ready(o: THREE.Object3D): Promise<unknown>;
}

export class Money {
  private doors: MoneySpots | null = null;
  private wayTo: ((bank: boolean, x: number, z: number) => string) | null = null;
  private sent = false;
  private own: OwnCars | null = null;
  private asked = false;
  /** Who comes for a car that is not paid for. */
  private ray: RepoMan | null = null;
  constructor(private readonly g: MoneyGame) {}

  /** What he can spend in a shop: his cash and the card he pays with. */
  purse(): number {
    const S = this.g.state();
    return purse(S.bank, S.cash);
  }
  /** A shop sets what he has left (or won): what is less is paid, card first; what is more is cash. */
  setPurse(n: number, what?: string): void {
    const S = this.g.state(), less = purse(S.bank, S.cash) - n;
    S.cash = less > 0 ? (pay(S.bank, S.cash, less, what) ?? 0) : S.cash - less;
  }

  private hooks(): MoneyHooks {
    const g = this.g;
    return {
      bank: () => g.state().bank,
      cars: () => g.state().cars,
      cash: () => g.state().cash,
      setCash: (n) => {
        g.state().cash = n;
        g.hud();
      },
      toast: (m) => g.toast(m, 4200),
      sound: g.sound,
      bring: (id) => this.bring(id),
      deliver: (id) => this.deliver(id),
      homes: () => g.state().homes,
      markers: () => g.state().markers,
      tickets: () => g.state().tickets,
      fine: (car) => this.fine(car),
      played: (house) => g.state().played[house] ?? 0,
      roomKeys: () => g.roomKeys(),
      way: (bank) => (this.wayTo ? this.wayTo(bank, g.cat().x, g.cat().z) : ''),
      homeWay: (id) => (this.wayTo ? homeWay(g.cat().x, g.cat().z, g.state().homes, id) : ''),
      mend: (id) => {
        const c = g.state().cars.find((q) => q.id === id);
        if (c) c.damage = 0;
        this.own?.mend(id);
      },
      changed: () => {
        g.hud();
        g.save();
      },
    };
  }
  open(view: MoneyView, title: string, desk?: Desk): void {
    void Promise.all([import('./moneyUi'), this.cars()]).then(([m]) => m.openMoney(view, title, this.hooks(), desk), () => this.g.toast('Closed for a moment. Try again.'));
  }
  /** The wallet on his phone. */
  wallet(el: HTMLElement): void {
    void Promise.all([import('./moneyUi'), this.cars()]).then(([m]) => el.isConnected && m.mountMoney(el, 'wallet', 'Wallet', this.hooks()), () => (el.textContent = 'No signal. Try again in a moment.'));
  }
  isOpen(): boolean {
    return !!(document.getElementById('money-dialog') as HTMLDialogElement | null)?.open;
  }

  private async cars(): Promise<OwnCars> {
    if (this.own) return this.own;
    const [m, street] = await Promise.all([import('./ownCars'), import('./parkingWatch')]);
    this.street = street;
    return (this.own ??= new m.OwnCars(this.g.scene, this.g.traffic, () => this.g.state().cars));
  }
  private bring(id: string): string {
    const c = this.g.state().cars.find((q) => q.id === id);
    if (!c) return '';
    if (c.damage >= 95) return 'That one is a wreck. Any dealer can fix it.';
    if (this.ray?.holds(id)) return 'Repo Ray has it on his truck.';
    if (booted(this.g.state().tickets, id)) return 'It has a boot on. The ticket comes first.';
    const cat = this.g.cat(), at = this.own?.bring(id, cat, this.g.yaw(), this.g.driven());
    if (!at) return 'He is sitting in it.';
    const yards = Math.round(Math.hypot(at.x - cat.x, at.z - cat.z) * 1.0936);
    if (at.home) return 'The valet left it under his own carport.';
    return yards < 12 ? 'It is right next to him.' : `The valet left it at the curb, ${yards} yards away.`;
  }

  /** A new car: a dealer that has a show for it does it; anywhere else the valet drives it round. */
  private deliver(id: string): { say: string; show: boolean } {
    const c = this.g.state().cars.find((q) => q.id === id), m = c && modelOf(c.model), cat = this.g.cat();
    if (!c || !m) return { say: '', show: false };
    const detail: Vend = {
      x: cat.x,
      z: cat.z,
      kind: m.kind,
      color: c.color,
      done: (x, z, yaw) => {
        if (!this.own?.put(id, x, z, yaw)) this.bring(id);
        this.g.toast(`Here it is: his own ${this.nameOf(c)}!`, 4200);
        this.g.save();
      },
    };
    window.dispatchEvent(new CustomEvent<Vend>('catsmoke:vend', { detail }));
    const ready = detail.spot;
    if (ready && this.own?.put(id, ready.x, ready.z, ready.yaw)) return { say: 'It stands right outside the door.', show: false };
    return detail.taken ? { say: 'Look up: here it comes, down the tower.', show: true } : { say: this.bring(id), show: false };
  }

  /** His record of a car, if it is his. */
  ofCar(car: TrafficCar | null | undefined): OwnedCar | undefined {
    return car?.owned ? this.own?.of(car) : undefined;
  }
  nameOf(car: OwnedCar): string {
    return modelOf(car.model)?.name.replace(/,.*/, '') ?? 'car';
  }
  fixPrice(car: OwnedCar): number {
    return repairPrice(car);
  }
  paintsOf(car: OwnedCar): readonly number[] | undefined {
    return modelOf(car.model)?.colors;
  }
  /** He flew it into something: it is a wreck, and the insurance has it towed. */
  wrecked(car: TrafficCar): void {
    const c = this.ofCar(car);
    if (!c) return;
    c.damage = 100;
    c.at = null;
    this.own?.lose(c.id);
  }
  markers(): MapMarker[] {
    const out: MapMarker[] = this.g.state().cars.filter((c) => c.at).map((c) => ({ x: c.at![0], z: c.at![2], color: '#6ef58f', shape: 'square', size: 2.8, glyph: '🔑' })), ray = this.ray?.where();
    if (ray) out.push({ x: ray.x, z: ray.z, color: '#ffa51e', shape: 'square', size: 2.8, glyph: '🪝' });
    return out;
  }

  /** Three payments missed on a car: somebody comes for it where there are real streets; anywhere else it is just gone. */
  private repo(id: string): void {
    const S = this.g.state(), c = S.cars.find((q) => q.id === id), need = behind(S.bank, id);
    if (!c?.at || !this.g.doors) return this.took(id, false);
    this.g.text(`Three payments missed on the ${this.nameOf(c)}. Repo Ray is out to get it. $${need.toLocaleString('en-US')} settles it: catch up in the wallet, or pay Ray.`);
    void Promise.all([import('./realMap/repoMan'), this.cars()]).then(([m, own]) => {
      this.ray ??= new m.RepoMan({
        scene: this.g.scene, cars: this.g.traffic, spots: this.g.doors!, lou: this.g.cat(), own,
        driven: () => this.g.driven(),
        solid: this.g.solid,
        ready: this.g.ready,
        record: (q) => this.g.state().cars.find((r) => r.id === q),
        behind: (q) => behind(this.g.state().bank, q),
        pay: (q, fee) => {
          const T = this.g.state(), left = pay(T.bank, T.cash, behind(T.bank, q) + fee, 'Repo Ray');
          if (left === null) return false;
          T.cash = left;
          catchUp(T.bank, q, 'cash');
          this.g.sound('cash');
          this.g.hud();
          this.g.save();
          return true;
        },
        took: (q, seen) => this.took(q, seen),
        told: (q) => {
          reported(this.g.state().bank, -30);
          this.g.text(`We heard about the truck. The car is still ours to fetch: $${behind(this.g.state().bank, q).toLocaleString('en-US')} by next month, or Ray comes back.`);
          this.g.save();
        },
        toast: this.g.toast,
        text: this.g.text,
      });
      this.ray.come(id);
    }, () => this.took(id, false));
  }
  private took(id: string, seen: boolean): void {
    const S = this.g.state(), c = S.cars.find((q) => q.id === id);
    surrender(S.bank, id);
    S.cars = S.cars.filter((q) => q.id !== id);
    if (c) this.g.text(seen ? `Ray has the ${this.nameOf(c)} in the yard. That loan is closed, and so is the door.` : `Three payments missed. Ray found the ${this.nameOf(c)} and took it back.`);
    this.g.hud();
    this.g.save();
  }

  /** What it takes to get the boot off this car, or 0 when it has none. */
  bootOn(car: OwnedCar): number {
    const all = this.g.state().tickets;
    return booted(all, car.id) ? owedFor(all, car.id) : 0;
  }
  /** He pays all the tickets of a car: what there is to say, and whether it went through. */
  fine(car: string): { ok: boolean; say: string } {
    const S = this.g.state(), n = owedFor(S.tickets, car), boot = booted(S.tickets, car), left = pay(S.bank, S.cash, n, 'Parking tickets');
    if (left === null) return { ok: false, say: `That is $${n.toLocaleString('en-US')} and he has $${purse(S.bank, S.cash).toLocaleString('en-US')}.` };
    S.cash = left;
    clearTickets(S.tickets, (q) => q === car);
    this.g.hud();
    this.g.save();
    return { ok: true, say: boot ? 'Paid. The boot comes off.' : 'Paid. All is forgiven.' };
  }
  private readonly stands: Stands = new Map();
  private street: typeof import('./parkingWatch') | null = null;
  /** His cars where they stand, and who walks past with the ticket book. */
  private parking(dt: number): void {
    const S = this.g.state(), own = this.own;
    if (S.tickets.length) clearTickets(S.tickets, (q) => !S.cars.some((c) => c.id === q));
    if (!own || !this.street || !S.cars.length) return;
    const driven = this.g.driven(), events = tickParking(S.tickets, this.stands, this.street.parkedCars(S.cars, own, this.g.cat(), driven), dt);
    this.street.dress(S.cars, own, S.tickets, driven);
    for (const e of events) {
      const c = S.cars.find((q) => q.id === e.car)!, n = `$${e.n.toLocaleString('en-US')}`;
      if (e.kind === 'boot') this.g.text(`The ${this.nameOf(c)} has a boot on. ${n} takes it off: at the car, or from your wallet.`, 'parking');
      else this.g.text(`Ticket for the ${this.nameOf(c)}: ${e.why === 'hydrant' ? 'less than 15 feet from a fire hydrant' : 'left standing in a traffic lane'}. ${n}, and twice that after ${PAY_S / 60} minutes.`, 'parking');
    }
    if (events.length) this.g.save();
  }

  /** The casinos he owes. */
  private cages(dt: number): void {
    const S = this.g.state();
    if (!S.markers.length) return;
    const events = tickMarkers(S.bank, S.markers, dt, this.g.outdoors());
    for (const e of events) {
      const n = `$${e.n.toLocaleString('en-US')}`;
      if (e.kind === 'call') this.g.text(`${e.house} here, the cage. A friendly reminder: your ${n} marker is due in 5 minutes. After that we cash the check.`, 'cage');
      if (e.kind === 'cashed') this.g.text(`${e.house} cashed your marker: ${n} out of checking. ${S.bank.checking.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} left.`);
      if (e.kind === 'bounced') this.g.text(`Your ${n} check to ${e.house} came back. No more tables there until it is paid, at the cage or from your wallet. In ten minutes it goes to the county.`, 'cage');
      if (e.kind === 'warrant') this.g.text(`CLARK COUNTY DISTRICT ATTORNEY, Bad Check Unit. Re: one (1) cat. There is a warrant. ${n} to ${e.house} clears it. Our share is included.`, 'county');
      if (e.kind === 'known') this.g.spotted(`An officer knows that face: the bad check at ${e.house}. ${n} from his wallet makes it go away.`);
    }
    if (!events.length) return;
    this.g.hud();
    this.g.save();
  }

  /** Every frame he plays. */
  tick(dt: number): void {
    const S = this.g.state();
    if (S.cars.length && !this.own && !this.asked) {
      this.asked = true;
      void this.cars().catch(() => (this.asked = false));
    }
    this.own?.tick(this.g.cat(), this.g.driven());
    this.ray?.update(dt);
    if (this.g.doors && !this.sent) {
      this.sent = true;
      const shops = this.g.doors;
      void import('./realMap/moneySpots.ts').then((m) => {
        this.doors = new m.MoneySpots(this.g.scene, shops);
        this.wayTo = m.wayTo;
      }, () => setTimeout(() => (this.sent = false), 20000));
    }
    this.doors?.tick(dt, this.g.cat());
    this.cages(dt);
    this.parking(dt);
    const events = tick(S.bank, dt);
    if (!events.length) return;
    const usd = (n: number): string => `$${n.toLocaleString('en-US')}`, paid = events.filter((e) => e.kind === 'paid' || e.kind === 'card');
    if (paid.length) this.g.text(`Paid this month: ${paid.map((e) => `${e.name} ${usd(e.n)}`).join(', ')}. ${usd(S.bank.checking)} left in checking.`);
    for (const e of events) {
      if (e.kind === 'cleared') this.g.text(`${e.name} is paid off. It is all yours now.`);
      if (e.kind === 'missed' || e.kind === 'cardMissed') this.g.text(`We could not take ${usd(e.n)} for ${e.name}: checking has ${usd(S.bank.checking)}. ${e.kind === 'missed' ? 'Three in a row and somebody comes for it. ' : ''}Next try in ${Math.round(MONTH / 60)} minutes.`);
      if (e.kind === 'taken') {
        if (!S.homes.includes(e.id)) {
          this.repo(e.id);
          continue;
        }
        S.homes = S.homes.filter((id) => id !== e.id);
        this.g.text(`Three payments missed. We changed the locks: ${e.name} is the bank’s now.`);
      }
    }
    this.g.hud();
    this.g.save();
  }
}
