// His players card: every dollar he bets in a casino counts there, won or lost, and the house gives some of it back: a towel, a dinner, a night upstairs. Each house keeps its own count.
// Pure (checks/unit/comps.test.mjs); main.ts hands out what it says.
import { HOTEL_ROOMS } from './hotelRooms.ts';

export interface Comp {
  /** Dollars bet in this house. */
  at: number;
  /** What the card says is next. */
  next: string;
  /** Cash back, a night in the hotel's own room (its id), and what the host says. */
  cash: number;
  room: string | null;
  say: string;
}
const roomAt = (house: string): string | null => HOTEL_ROOMS.find((r) => r.hotel === house)?.id ?? null;
/** The top of the ladder comes round again every so many dollars. */
export const AGAIN = 5000;

function rung(at: number, house: string): Comp {
  const room = at === 1500 ? roomAt(house) : null;
  if (at === 100) return { at, next: 'a saucer of water and a warm towel', cash: 5, room: null, say: 'A server brings a saucer of water, a warm towel and a $5 chip. The players card has his picture on it.' };
  if (at === 500) return { at, next: 'dinner on the house', cash: 20, room: null, say: 'A host comes over: dinner is on the house. He takes the $20 and the shrimp.' };
  if (at === 1500 && room) return { at, next: 'a free night upstairs', cash: 0, room, say: `A host in a very good suit: tonight's room at ${house} is comped. The key works at the front desk.` };
  if (at === 1500) return { at, next: '$60 in free play', cash: 60, room: null, say: 'The host slides over $60 in free play. "We like how he sits."' };
  return { at, next: '$150 from the host', cash: 150, room: null, say: 'The host knows his name, his drink and his favorite chair. $150, with compliments.' };
}
const LADDER = [100, 500, 1500, AGAIN];
/** Every step up to and beyond `played`, the next one last. */
function step(played: number): number {
  return LADDER.find((n) => n > played) ?? (Math.floor(played / AGAIN) + 1) * AGAIN;
}

/** He bet `bet` dollars at a house where he had played `before`: what he is given for it now. */
export function compsFor(house: string, before: number, bet: number): Comp[] {
  const out: Comp[] = [];
  if (!house || !(bet > 0)) return out;
  for (let at = step(before); at <= before + bet && out.length < 6; at = step(at)) out.push(rung(at, house));
  return out;
}
/** The line on the card, under the game. */
export function cardLine(house: string, played: number): string {
  if (!house) return '';
  const next = rung(step(played), house);
  const left = (n: number): string => `$${Math.ceil(n).toLocaleString('en-US')}`;
  return played > 0 ? `Players card: ${left(played)} played here. ${left(next.at - played)} more for ${next.next}.` : `Players card: play ${left(next.at)} here for ${next.next}.`;
}
