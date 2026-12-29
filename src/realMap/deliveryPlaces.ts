// The numbers of the delivery job (src/deliveries.ts): which order comes next, what is in the bag, how long it stays hot, and what the customer thinks of it.
// Pure, for checks/unit/deliveries.test.mjs: the places come in as they stand in data/street/deliveries.json (scripts/deliveries.mjs).
import { type FareStop, roadMetres } from './fares.ts';

export interface DeliveryFile {
  /** Name, the spot at the curb, how far from it the building stands, what they cook. */
  readonly picks: ReadonlyArray<readonly [name: string, x: number, z: number, dx: number, dz: number, cuisine: string]>;
  readonly streets: readonly string[];
  readonly drops: ReadonlyArray<readonly [street: number, x: number, z: number, dx: number, dz: number]>;
}
export interface Spot extends FareStop {
  /** Which way the door is from there. */
  readonly dx: number;
  readonly dz: number;
}
export interface Order {
  readonly shop: Spot;
  readonly to: Spot;
  readonly who: string;
  readonly food: string;
  /** From the shop to the customer, by road. */
  readonly metres: number;
  /** Seconds until it is cold. */
  readonly hot: number;
}

const MILE = 1609.344;
/** What is in the bag, by the name over the door or by what they cook. The first that fits. */
const FOOD: ReadonlyArray<readonly [RegExp, readonly string[]]> = [
  [/in-n-out/i, ['two Double-Doubles, animal style', 'a 4x4 and a pink lemonade', 'four cheeseburgers and well-done fries']],
  [/coffee|starbucks|dunkin|dutch bros|donut|cafe|bean/i, ['four iced lattes and no lids', 'a dozen donuts, count them', 'one very complicated coffee']],
  [/pizza|domino|papa john|little caesar/i, ['two large pepperonis', 'one half-and-half, keep it level', 'a deep dish and garlic knots']],
  [/sushi|japanese|poke/i, ['a salmon platter. Salmon, Lou', 'forty dollars of raw tuna', 'three rainbow rolls']],
  [/fish|seafood|lobster|crab|captain|long john/i, ['fried shrimp for two. Eyes on the road', 'the catch of the day', 'fish and chips']],
  [/chicken|kfc|popeyes|wing|cane|chick/i, ['a bucket of chicken', 'twenty wings, extra hot', 'chicken tenders and six sauces']],
  [/taco|mexican|burrito|chipotle|roberto|del taco/i, ['six street tacos', 'a burrito the size of Lou', 'nachos, and they will know']],
  [/pho|ramen|soup|noodle|vietnam|thai/i, ['two hot soups. In a car. Good luck', 'noodles for three', 'one pho, very full']],
  [/chinese|panda|wok|china/i, ['orange chicken for the whole office', 'dumplings and a fortune cookie']],
  [/burger|mcdonald|jack in the box|carl|wendy|sonic|five guys|freddy/i, ['three burgers and a shake', 'two combo meals, one toy', 'fries, and they counted them']],
  [/ice cream|dairy|dq|frozen|gelato|yogurt/i, ['ice cream. It is the desert. Go', 'two sundaes and a prayer']],
  [/pancake|ihop|denny|waffle|egg|breakfast/i, ['pancakes for four', 'eggs any way they arrive']],
  [/steak|bbq|barbecue|outback|grill/i, ['a rack of ribs', 'one steak, medium, not chewed']],
];
const ANY = ['dinner for two', 'a family meal', 'the special, whatever it is'];
export const foodOf = (name: string, cuisine: string, rnd: number): string => {
  const list = FOOD.find(([re]) => re.test(name))?.[1] ?? FOOD.find(([re]) => re.test(cuisine))?.[1] ?? ANY;
  return list[Math.min(list.length - 1, Math.floor(rnd * list.length))];
};
export const WHO = ['Dale', 'Marge', 'Big Tony', 'Priscilla', 'Uncle Ray', 'Chantal', 'Pit Boss Phil', 'Destiny', 'Gus', 'Mrs. Alvarez', 'DJ Kyle', 'Lorraine', 'Elvis (one of them)', 'Bev', 'Hector', 'Tammy from Accounting', 'Stan', 'Yolanda'] as const;

const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const spot = (name: string, x: number, z: number, dx: number, dz: number): Spot => ({ name, x, z, dx, dz });

/**
 * The next order: from a kitchen near him (not the one he was just at), to somebody a little farther the longer his streak. `hotels`: the front doors on the Boulevard, where no
 * house is. null: nothing is anywhere near.
 */
export function nextOrder(from: { x: number; z: number }, file: DeliveryFile, hotels: readonly FareStop[], streak: number, last: string, rnd: () => number): Order | null {
  const pick = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
  const shops = file.picks.map((p) => ({ p, d: far(from, { x: p[1], z: p[2] }) })).filter(({ p, d }) => d > 90 && p[0] !== last).sort((a, b) => a.d - b.d);
  // one of the nearest dozen within a mile, or simply the nearest few
  const close = shops.filter((s) => s.d < MILE).slice(0, 12);
  const some = close.length >= 3 ? close : shops.slice(0, 3);
  if (!some.length || some[0].d > 12 * MILE) return null;
  const { p } = pick(some);
  const shop = spot(p[0], p[1], p[2], p[3], p[4]);
  const reach = (0.9 + Math.min(streak, 8) * 0.25) * MILE;
  const doors = [
    ...file.drops.map((d) => spot(file.streets[d[0]], d[1], d[2], d[3], d[4])),
    ...hotels.map((h) => spot(h.name, h.x, h.z, h.x > 0 ? 9 : -9, 0)),
  ].map((s) => ({ s, d: far(shop, s) })).filter(({ d }) => d > 0.25 * MILE);
  const near = doors.filter(({ d }) => d < reach);
  const list = near.length >= 3 ? near : doors.sort((a, b) => a.d - b.d).slice(0, 3);
  if (!list.length) return null;
  const to = pick(list).s;
  const metres = roadMetres(shop, to);
  return { shop, to, who: pick(WHO), food: foodOf(p[0], p[5], rnd()), metres, hot: hotFor(metres, streak) };
}

/** Seconds until it is cold: 27 mph and half a minute to spare at first, 38 at the top of a streak. */
export const hotFor = (metres: number, streak: number): number => Math.round(34 + metres / (12 + Math.min(streak, 8) * 0.6));
/** This many times as long after the kitchen and nobody wants it any more. */
export const GIVE_UP = 2;

/** `heat`: what is left of the time it stays hot, 1 to 0 (cold) and below; `shape`: 1 as it was packed, 0 a mess. */
export function starsFor(heat: number, shape: number): 1 | 2 | 3 | 4 | 5 {
  const hot = heat > 0.35 ? 5 : heat > 0.12 ? 4 : heat > 0 ? 3 : 2;
  const whole = shape > 0.75 ? 5 : shape > 0.5 ? 4 : shape > 0.25 ? 3 : 1;
  return Math.min(hot, whole) as 1 | 2 | 3 | 4 | 5;
}
export interface Pay {
  readonly fee: number;
  readonly tip: number;
  readonly total: number;
}
/** So much an order and so much a mile, and a tip by the stars: nothing for one, all of it for five, a tenth more for every order in a row. */
export function payFor(metres: number, stars: number, streak: number): Pay {
  const miles = metres / MILE;
  const fee = Math.round(4 + miles * 5);
  const tip = Math.round((5 + miles * 6) * ((stars - 1) / 4) * (1 + Math.min(streak, 10) * 0.1));
  return { fee, tip, total: fee + tip };
}

export const REVIEWS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  5: ['“Hot, fast, and he only looked at it.” ★★★★★', '“Best driver on the app. Is a cat.” ★★★★★', '“He purred at my doorbell camera.” ★★★★★', '“Still steaming. So was his cigarette.” ★★★★★'],
  4: ['“Good. One hair. It matched the rug.” ★★★★', '“Warm enough. Would order from a cat again.” ★★★★', '“He would not stop staring at the bag.” ★★★★'],
  3: ['“Lukewarm. So was he.” ★★★', '“It arrived. That is all I will say.” ★★★', '“The food slid to one side. He pointed at the other side.” ★★★'],
  2: ['“Ice cold. I live in a desert.” ★★', '“I had already eaten. Out of spite.” ★★', '“Took so long I moved.” ★★'],
  1: ['“It looked like it had been in a car crash.” ★ (It had.)', '“I ordered dinner. I got a crime scene.” ★', '“Everything was upside down, including the driver.” ★'],
};
export const EATEN = ['“The app says delivered. The cat says nothing. He has sauce on his chin.” ★', '“He ate it. I watched him on the map. He stopped and ate it.” ★'];
