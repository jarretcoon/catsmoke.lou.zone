// The homes Lou can buy: a condominium in each of six real towers, at its own height, with its window through the tower's real wall. They are rooms like the hotels' (hotelRooms.ts:
// the same space taken out of the tower, the same elevator, stay.ts), but the door is his for good, and the bank will lend him the most of it (bank.ts). The furniture is world/condo.ts.
//
// Pure data and rules (node reads it in checks/unit/homes.test.mjs).
import { borrow, offer, owedOn, pay, purse, settle, type Bank, type Offer } from './bank.ts';
import type { HotelRoom } from './hotelRooms.ts';

export interface Home extends HotelRoom {
  /** What it costs, dollars. */
  buy: number;
  /** Square feet, as the listing has it. */
  feet: number;
  /** The label of the desk in the tower's own lobby that sells it; without one a machine by the door does (`kiosk`). */
  front?: string;
  /** A house with a door in the street: no elevator, he walks in. */
  walkIn?: boolean;
}
/** Whose door it is, for the doors in the map that open to him alone (main.ts says who owns what). */
export const doorKeys = { has: (_id: string): boolean => false };

export const HOMES: readonly Home[] = [
  {
    id: 'home-jockey', hotel: 'Jockey Club', name: 'One bedroom, 10th floor', say: 'The fountains out front, for a tenth of what the neighbors pay. The elevator is from 1974.', price: 0, buy: 129000, feet: 780, front: 'Jockey Club Front Desk', out: [-240, 505, Math.PI],
    at: [-190, 512.75], looks: 2, floor: 30.95, w: 6, d: 12, look: { accent: 0x6e5a3c, wall: 0xf0e8d8, carpet: '#7a6448', weave: '#c89a50', runner: 0xc8642c, wood: 0x7a5230, metal: 0xc0a060 },
  },
  {
    id: 'home-platinum', hotel: 'The Platinum', name: 'Corner suite, 14th floor', say: 'A block and a half off the Strip and no casino in the lobby. Quiet, for here.', price: 0, buy: 265000, feet: 910, front: 'The Platinum Front Desk', out: [875.3, 70, Math.PI],
    at: [854.25, 92.3], looks: 3, floor: 44.86, w: 6, d: 12, look: { accent: 0x3a5268, wall: 0xf2f1ec, carpet: '#8a9098', weave: '#dfe4e8', runner: 0x3a7a9a, wood: 0xb8a48a, metal: 0xb8bec4 },
  },
  {
    id: 'home-ogden', hotel: 'The Ogden', name: 'Loft, 13th floor', say: 'Container Park and Fremont East right below, and the whole valley behind them.', price: 0, buy: 345000, feet: 1040, front: 'The Ogden Front Desk', out: [2990.6, -6123.5, Math.PI],
    at: [2976, -6079], looks: 0, floor: 62.2, w: 6.6, d: 12.5, look: { accent: 0x8a3b2c, wall: 0xe9e4da, carpet: '#4a4440', weave: '#d8742c', runner: 0xd8742c, wood: 0x6a4a34, metal: 0x3c4046 },
  },
  {
    id: 'home-newport', hotel: 'Newport Lofts', name: 'Loft, 14th floor', say: 'Concrete, tall glass and the Strat in the middle of it, in the Arts District’s back yard.', price: 0, buy: 398000, feet: 1160, front: 'Newport Lofts Front Desk', out: [2059, -5147, 0],
    at: [2062, -5150.1], looks: 0, floor: 73.8, w: 6.6, d: 12.5, look: { accent: 0x2e3238, wall: 0xdedcd8, carpet: '#c4bcae', weave: '#4a5058', runner: 0x4f8a6a, wood: 0x9a7a54, metal: 0x2a2c30 },
  },
  {
    id: 'home-veer', hotel: 'Veer Towers', name: 'One bedroom, 27th floor', say: 'The tower leans. The floor does not. He has checked with a marble.', price: 0, buy: 565000, feet: 1210, front: 'Veer Towers', out: [-140, 861, 0],
    at: [-145.1, 840], looks: 1, floor: 105.8, w: 6.6, d: 12.5, look: { accent: 0xd8b02c, wall: 0xf4f3ee, carpet: '#d8d2c4', weave: '#e0b838', runner: 0xe0b838, wood: 0x4a3c30, metal: 0xc2c6cc },
  },
  {
    id: 'home-waldorf', hotel: 'Waldorf Astoria', name: 'Residence, 45th floor', say: 'Somebody carries the bags. Somebody else carries Lou.', price: 0, buy: 1650000, feet: 1980, kiosk: [-103.85, 985.5, Math.PI / 2], out: [-102.4, 987.2, Math.PI / 2],
    at: [-103.1, 988.8], looks: 1, floor: 150.5, w: 8.4, d: 13, look: { accent: 0x1e3040, wall: 0xf0ece2, carpet: '#b8ac98', weave: '#8a7a5c', runner: 0x2c4a60, wood: 0x3a2a20, metal: 0xc9a86a },
  },
  {
    id: 'home-paradise-palms', hotel: 'Paradise Palms', name: 'The house on Ottawa Drive', say: 'Built in 1962, two miles from the Strip and a wall away from the golf course. Beams, a fireplace, a pool like a kidney bean.', price: 0, buy: 485000, feet: 1560, front: 'Paradise Palms Open House', walkIn: true, out: [3930, -913.6, 0],
    at: [3934.3, -916], looks: 0, floor: 0.08, w: 13, d: 11.4, look: { accent: 0x19a39a, wall: 0xf2eee4, carpet: '#c8b89a', weave: '#e07b39', runner: 0xe07b39, wood: 0x7a4c2c, metal: 0xc9a14a },
  },
];
export const homeOf = (id: string): Home | undefined => HOMES.find((h) => h.id === id);

/** On the map of his phone: a house where he lives, a key where one is for sale. */
export const homePins = (own: readonly string[]): { x: number; z: number; color: string; shape: 'square'; size: number; glyph: string }[] =>
  HOMES.map((h) => ({ x: h.at[0], z: h.at[1], color: own.includes(h.id) ? '#ffd36a' : '#9fe0a8', shape: 'square', size: 2.6, glyph: own.includes(h.id) ? '🏠' : '🔑' }));

const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** The way to a home, or to the nearest one that is not his: "Paradise Palms, 2.3 miles east". Empty when all of them are his. */
export function homeWay(x: number, z: number, own: readonly string[], id?: string): string {
  const far = (h: Home): number => Math.hypot(h.at[0] - x, h.at[1] - z);
  const h = id ? homeOf(id) : HOMES.filter((q) => !own.includes(q.id)).sort((a, b) => far(a) - far(b))[0];
  if (!h) return '';
  const miles = far(h) / 1609.34, way = WAYS[(Math.round(Math.atan2(h.at[0] - x, z - h.at[1]) / (Math.PI / 4)) + 8) % 8];
  return `${id ? '' : `${h.hotel}, `}${miles < 0.1 ? `${Math.round(far(h) * 1.0936)} yards` : `${miles.toFixed(1)} miles`} ${way}`;
}
/** The homes a spot sells, by its label or its catalog. */
export const homesAt = (label: string, catalog = ''): Home[] => HOMES.filter((h) => (h.front ? h.front === label : `kiosk-${h.id}` === catalog));

export type Closing = { ok: true; cash: number } | { ok: false; why: string };
const usd = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;
/** All of it at once. */
export function buyHome(b: Bank, owned: string[], cash: number, h: Home): Closing {
  if (owned.includes(h.id)) return { ok: false, why: 'It is his already.' };
  const left = pay(b, cash, h.buy, h.hotel);
  if (left === null) return { ok: false, why: `It is ${usd(h.buy)} and he has ${usd(purse(b, cash))}.` };
  owned.push(h.id);
  return { ok: true, cash: left };
}
/** `down` now, the rest from the bank over `months`. */
export function mortgage(b: Bank, owned: string[], cash: number, h: Home, down: number, months: number): Closing & { offer?: Offer } {
  if (owned.includes(h.id)) return { ok: false, why: 'It is his already.' };
  const o = offer(b, 'home', h.buy, down, months);
  if (!o.ok) return { ok: false, why: o.why, offer: o };
  if (o.down >= o.price) return buyHome(b, owned, cash, h);
  const left = pay(b, cash, o.down, `Down payment: ${h.hotel}`);
  if (left === null) return { ok: false, why: `He does not have the ${usd(o.down)} down.`, offer: o };
  borrow(b, o, 'home', h.id, `Home at ${h.hotel}`);
  owned.push(h.id);
  return { ok: true, cash: left, offer: o };
}
/** What he gets for it: the price less the agent's six hundredths. */
export const homeWorth = (h: Home): number => Math.floor(h.buy * 0.94);
/** Sells it, the bank first. null when that is not enough to pay the bank. */
export function sellHome(b: Bank, owned: string[], cash: number, id: string): number | null {
  const h = homeOf(id), i = owned.indexOf(id);
  if (!h || i < 0) return null;
  const left = cash + homeWorth(h) - Math.ceil(owedOn(b, id));
  if (left < 0) return null;
  settle(b, id);
  owned.splice(i, 1);
  return left;
}
/** What a save has: each home there is, once. */
export const readHomes = (v: unknown): string[] => (Array.isArray(v) ? HOMES.map((h) => h.id).filter((id) => v.includes(id)) : []);
