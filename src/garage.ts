/**
 * The cars Lou owns, the rules of it: what a dealer sells, paying for one at once or with a loan, what it is worth later, and where each one stands.
 * The bank's side is bank.ts. Putting them in the street is realMap/ownCars.ts. Nothing here knows about the page or three.js: the tests run this file in Node.
 */
import { borrow, offer, owedOn, pay, purse, settle, type Bank, type Offer } from './bank.ts';

export type OwnKind = 'sedan' | 'suv' | 'sport' | 'van' | 'pickup' | 'moto' | 'limo' | 'cobra' | 'gt40' | 'gt500' | 'roadster';
export interface Model {
  id: string;
  kind: OwnKind;
  name: string;
  price: number;
  say: string;
  colors: readonly number[];
}
const PLAIN = [0xe8eaed, 0x16171b, 0x7b828c, 0xa8242c, 0x244e86, 0x3b6e52] as const;
/** What Las Vegas sells, by price (what cars like these really go for at the end of 2026). */
export const MODELS: readonly Model[] = [
  { id: 'beater', kind: 'sedan', name: 'Old Sedan, 212,000 miles', price: 1800, say: 'It runs. The radio gets one station, and it is a good one.', colors: [0xc9b48a, 0x6b7a5e, 0x8a6a5a] },
  { id: 'bike', kind: 'moto', name: 'Motorcycle', price: 8900, say: 'Two wheels, no roof, bugs in the whiskers.', colors: [0x16171b, 0xa8242c, 0x244e86] },
  { id: 'sedan', kind: 'sedan', name: 'Sedan, two years old', price: 21500, say: 'One owner. Smells of nothing yet.', colors: PLAIN },
  { id: 'van', kind: 'van', name: 'Van', price: 31000, say: 'Room for a scratching post in the back.', colors: PLAIN },
  { id: 'pickup', kind: 'pickup', name: 'Pickup', price: 43000, say: 'A bed to nap in, out in the sun.', colors: PLAIN },
  { id: 'suv', kind: 'suv', name: 'SUV', price: 47500, say: 'High up, like the top of a fridge.', colors: PLAIN },
  { id: 'limo', kind: 'limo', name: 'Stretch Limo', price: 68000, say: 'Eight seats, one cat.', colors: [0x16171b, 0xe8eaed] },
  { id: 'sport', kind: 'sport', name: 'Sports Car', price: 89000, say: 'Low, loud and not good over curbs.', colors: [0xa8242c, 0xd8a828, 0xe8eaed, 0x16171b, 0x244e86] },
  { id: 'cobra', kind: 'cobra', name: 'Cobra', price: 135000, say: 'No roof and no doors to speak of. A lot of engine.', colors: [0x1c3f94, 0xa8242c, 0x16171b] },
  { id: 'gt500', kind: 'gt500', name: 'GT500', price: 189000, say: 'Built five miles from here, stripes and all.', colors: [0x1c3f94, 0x16171b, 0xe8eaed] },
  { id: 'roadster', kind: 'roadster', name: 'Tesla Roadster', price: 200000, say: 'Nought to sixty before he can blink. And it flies.', colors: [0xeef0f2, 0x16171b, 0x9c1218, 0xb9bec6] },
  { id: 'gt40', kind: 'gt40', name: 'GT40', price: 295000, say: 'Forty inches high. He fits, just.', colors: [0x7fb7d6, 0xa8242c, 0xe8eaed] },
];
export const modelOf = (id: string): Model | undefined => MODELS.find((m) => m.id === id);
/** How many he can have at once. */
export const MOST = 8;

export interface OwnedCar {
  id: string;
  model: string;
  color: number;
  /** Where he left it: x, y, z and the way it points. null: still with the dealer or the valet, until he calls it. */
  at: [number, number, number, number] | null;
  /** 0 as new, 100 a wreck. */
  damage: number;
  /** Miles he has put on it. */
  miles: number;
}

/** A new one, with the number after the highest he has. */
function newCar(cars: readonly OwnedCar[], m: Model, color: number): OwnedCar {
  const n = 1 + Math.max(0, ...cars.map((c) => Number(c.id.slice(3)) || 0));
  return { id: `car${n}`, model: m.id, color: m.colors.includes(color) ? color : m.colors[0], at: null, damage: 0, miles: 0 };
}

export type Deal = { ok: true; cash: number; car: OwnedCar } | { ok: false; why: string };
/** All of it at once. */
/** What a dealer that hands its cars over with a show is told (`catsmoke:vend`): where he stands, which car, and what to call when it stands ready. */
export interface Vend {
  x: number;
  z: number;
  kind: OwnKind;
  color: number;
  /** Somebody is doing it. */
  taken?: boolean;
  /** Or, without a show: the place before the door where his new car stands ready. */
  spot?: { x: number; z: number; yaw: number };
  done: (x: number, z: number, yaw: number) => void;
}
export function buy(b: Bank, cars: OwnedCar[], cash: number, m: Model, color: number): Deal {
  if (cars.length >= MOST) return { ok: false, why: `He has ${MOST} cars. Sell one first.` };
  const left = pay(b, cash, m.price, m.name);
  if (left === null) return { ok: false, why: `It is $${m.price.toLocaleString('en-US')} and he has $${purse(b, cash).toLocaleString('en-US')}.` };
  const car = newCar(cars, m, color);
  cars.push(car);
  return { ok: true, cash: left, car };
}
/** `down` now, the rest from the bank over `months`. */
export function finance(b: Bank, cars: OwnedCar[], cash: number, m: Model, color: number, down: number, months: number): Deal & { offer?: Offer } {
  if (cars.length >= MOST) return { ok: false, why: `He has ${MOST} cars. Sell one first.` };
  const o = offer(b, 'auto', m.price, down, months);
  if (!o.ok) return { ok: false, why: o.why, offer: o };
  if (o.down >= o.price) return buy(b, cars, cash, m, color);
  const left = pay(b, cash, o.down, `Down payment: ${m.name}`);
  if (left === null) return { ok: false, why: `He does not have the $${o.down.toLocaleString('en-US')} down.`, offer: o };
  const car = newCar(cars, m, color);
  borrow(b, o, 'auto', car.id, m.name);
  cars.push(car);
  return { ok: true, cash: left, car, offer: o };
}
/** What a dealer gives for it: a fifth off the moment it leaves the lot, then by its miles and its dents. */
export function worth(car: OwnedCar): number {
  const m = modelOf(car.model);
  if (!m) return 0;
  return Math.floor((m.price * 0.8 * Math.max(0.35, 1 - car.miles / 400) * (1 - Math.min(100, car.damage) * 0.007)) / 10) * 10;
}
/** Sells it, the bank first. null when what he owes is more than he would get and he cannot make up the difference. */
export function sell(b: Bank, cars: OwnedCar[], cash: number, id: string): number | null {
  const i = cars.findIndex((c) => c.id === id);
  if (i < 0) return null;
  const left = cash + worth(cars[i]) - owedOn(b, id);
  if (left < 0) return null;
  settle(b, id);
  cars.splice(i, 1);
  return left;
}
/** What making it as new costs. */
export function repairPrice(car: OwnedCar): number {
  const m = modelOf(car.model);
  return !m || car.damage < 1 ? 0 : Math.max(40, Math.round((m.price * 0.25 * car.damage) / 1000) * 10);
}

/** The cars of a save, every field checked. */
export function readCars(v: unknown): OwnedCar[] {
  const out: OwnedCar[] = [];
  if (!Array.isArray(v)) return out;
  const n = (q: unknown, lo: number, hi: number): number => (typeof q === 'number' && Number.isFinite(q) ? Math.min(hi, Math.max(lo, q)) : lo);
  for (const q of v.slice(0, MOST) as Array<Record<string, unknown> | null>) {
    const m = typeof q?.model === 'string' ? modelOf(q.model) : undefined;
    if (!q || !m || typeof q.id !== 'string' || !/^car\d{1,6}$/.test(q.id) || out.some((c) => c.id === q.id)) continue;
    const a = q.at, at = Array.isArray(a) && a.length === 4 && a.every((k) => typeof k === 'number' && Number.isFinite(k) && Math.abs(k) < 120000) ? (a as OwnedCar['at']) : null;
    out.push({ id: q.id, model: m.id, color: m.colors.includes(q.color as number) ? (q.color as number) : m.colors[0], at, damage: n(q.damage, 0, 100), miles: n(q.miles, 0, 1e6) });
  }
  return out;
}
