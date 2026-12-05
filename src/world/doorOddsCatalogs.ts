import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the last painted doors that answered nothing: the South Strip shop rows (the wedding chapel, the slot parlor, the
 * coffee shop) and the Giant Gift Shop's annex (streetShops.ts), the MGM Grand Garden Arena's box office windows (mgmArena.ts)
 * and the black door of Park MGM's On The Record club (parkMgmInterior.ts). Prices are rounded to what a window like this asks;
 * the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}) => item(id, 'Drinks', name, desc, price, { buzz, ...extra });

export interface DoorShop {
  id: string;
  label: string;
  hint: string;
}

const DEFS: Array<DoorShop & { title: string; sub: string; greeting: string; bye: string; items: AbcItem[] }> = [
  {
    id: 'do-chapel',
    label: 'Strip Wedding Chapel',
    hint: 'a drive-up chapel, an Elvis and a very small bouquet',
    title: 'Strip Wedding Chapel',
    sub: 'South Strip • weddings by the hour, an Elvis on staff',
    greeting: 'Dearly beloved! Walk-ins welcome, cats included. Lou has not said yes, but he has not said no.',
    bye: 'Congratulations',
    items: [
      gear('do-chapel-cert', 'Chapel', 'Marriage Certificate (Cat)', 'Signed by an Elvis and a very small pawprint. Collectible.', 35, [6, 'Just Married']),
      gear('do-chapel-bouquet', 'Chapel', 'Bouquet Toss', 'A very small bouquet, thrown straight at a cat. Collectible.', 20),
      wear('do-chapel-bow', 'Chapel', 'Wedding Bow Tie', 'Wearable • +1 Swag. White, a little crooked, ready for the photo.', 45, 'bowtie'),
    ],
  },
  {
    id: 'do-slots',
    label: 'Slot Parlor',
    hint: 'a window of machines, a bucket of quarters',
    title: 'Slot Parlor',
    sub: 'South Strip Souvenir Row • a window of machines and a bucket of quarters',
    greeting: 'The machines in the window are for looking. The bucket of quarters is for sale. Lou has been told twice.',
    bye: 'Good luck out there',
    items: [
      gear('do-slots-bucket', 'Souvenirs', 'Bucket of Quarters', 'A plastic bucket and no machine attached. Collectible.', 12, [3, 'Quarter Hoarder']),
      gear('do-slots-seven', 'Souvenirs', 'Lucky 7 Keychain', 'Three red sevens in a row, on a ring. Collectible.', 8),
      gear('do-slots-handle', 'Souvenirs', 'Slot Handle Pen', 'Pull it down for ink. Lou pulls it down for fun. Collectible.', 6),
    ],
  },
  {
    id: 'do-coffee',
    label: 'South Strip Coffee',
    hint: 'drip coffee, a muffin and an iced latte',
    title: 'South Strip Coffee',
    sub: 'South Strip Shops • the first cup of the day, any time of day',
    greeting: 'Morning, or whatever it is. The coffee is hot and the muffins are big. Lou is the sort who takes both.',
    bye: 'Have a good one',
    items: [
      drink('do-coffee-drip', 'Drip Coffee', 'Black, hot and a little too strong. Sprint +15% for 60 s.', 3, 0, { speed: 1.15, secs: 60, icon: '☕' }),
      food('do-coffee-muffin', 'Blueberry Muffin', 'A muffin the size of a fist. Tips ×1.2 for 2 min.', 4, 1.2, 1, 120, '🧁'),
      drink('do-coffee-latte', 'Iced Latte', 'Cold, creamy and gone in three sips. 🍹 for 45 s.', 6, 45),
    ],
  },
  {
    id: 'do-trinkets',
    label: 'Trinket Corner',
    hint: 'magnets, snow globes and shot glasses',
    title: 'Trinket Corner',
    sub: 'Giant Gift Shop annex • magnets, snow globes and a wall of shot glasses',
    greeting: 'Everything says Las Vegas on it. If it does not, it has a dice on it. Lou found the dice.',
    bye: 'Thanks, hon',
    items: [
      gear('do-trinkets-magnet', 'Souvenirs', 'Welcome Sign Magnet', 'The sign, in magnet form. It sticks to the fridge and to Lou. Collectible.', 5),
      gear('do-trinkets-globe', 'Souvenirs', 'Strip Snow Globe', 'It snows on the Strip. It does not snow on the Strip. Collectible.', 18),
      gear('do-trinkets-glass', 'Souvenirs', 'Shot Glass', 'Small, thick and printed with a pair of dice. Collectible.', 9, [3, 'Souvenir Hoarder']),
    ],
  },
  {
    id: 'do-mgm-box',
    label: 'MGM Grand Garden Arena Box Office',
    hint: 'tonight’s seats, a poster',
    title: 'MGM Grand Garden Arena Box Office',
    sub: 'MGM Grand Garden Arena • fight night, the big tours',
    greeting: 'One for the fight? Lou has the cat-sized seat, upper bowl, the one with the view of the rafters.',
    bye: 'Enjoy the fight',
    items: [
      gear('do-mgm-box-ticket', 'Tickets', 'Fight Night Ticket (Upper Bowl)', 'A long way from the ring, a very good view of the rafters. Collectible.', 75, [8, 'Ringside Feline']),
      gear('do-mgm-box-poster', 'Merch', 'Fight Poster', 'Signed by nobody in particular. Collectible.', 20, [3, 'Poster Child']),
      gear('do-mgm-box-glove', 'Merch', 'Mini Boxing Glove', 'Red, laced up, a very small left hook. Collectible.', 18),
    ],
  },
  {
    id: 'do-otr',
    label: 'On The Record',
    hint: 'a black door, a neon sign and a rope',
    title: 'On The Record',
    sub: 'Park MGM • a black door, a neon sign and a very patient bouncer',
    greeting: 'ID? Name on the list? Lou has a collar, which is almost a dress code. Stand by the rope.',
    bye: 'See you inside',
    items: [
      gear('do-otr-band', 'Club', 'Guest List Wristband', 'A neon wristband that says you were there. Collectible.', 40, [6, 'On The List']),
      gear('do-otr-sleeve', 'Club', 'Record Sleeve Poster', 'A black sleeve with the club’s name on it. Collectible.', 25),
      drink('do-otr-spritz', 'Vinyl Spritz', 'Orange, bubbly, served in a small glass. 🍹 for 90 s.', 16, 90),
    ],
  },
];

export const DOOR_SHOPS: Record<string, DoorShop> = {};
for (const d of DEFS) {
  CATALOGS[d.id] = { title: d.title, sub: d.sub, greeting: d.greeting, bye: d.bye, items: d.items };
  DOOR_SHOPS[d.id] = { id: d.id, label: d.label, hint: d.hint };
}
