import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the Westgate (westgateInterior.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'wg-intl': {
    title: 'International Bar',
    sub: 'In the round • Westgate Las Vegas',
    greeting: 'A certain singer used to stand right where you are shedding.',
    bye: 'Lou has left the building',
    items: [
      drink('wi-king', 'The King’s Cape', 'Bourbon, banana, a flourish. 🍹 for 2 min.', 17, 120, {}, 'LOU’S PICK'),
      drink('wi-jumpsuit', 'White Jumpsuit', 'Vodka and cream. He gets most of it on his chin. 🍹 for 2 min.', 16, 120),
      drink('wi-old', 'Old Fashioned, 1969', 'The same recipe. Possibly the same cherry. 🍹 for 2 min.', 18, 120),
      drink('wi-milk', 'Milk, on the Rocks', 'The bartender does not ask. A small sprint.', 6, 0, { speed: 1.15, secs: 90, icon: '🥛' }),
      food('wi-nuts', 'Warm Cashews', 'He eats the salt and leaves the rest. Tips ×1.1 for 2 min.', 8, 1.1, 1, 120, '🥜'),
    ],
  },
  'wg-taps': {
    title: 'The SuperBook Bar',
    sub: 'Forty taps, one replay • Westgate SuperBook',
    greeting: 'What are we drinking to? Do not say the under.',
    bye: 'It is only the third quarter, sir',
    items: [
      drink('wt-draft', 'Tall Draft', 'So cold he puts one paw on it and thinks. 🍹 for 60 s.', 9, 60, {}, 'LOU’S PICK'),
      drink('wt-parlay', 'The Parlay', 'Four shots. All of them have to hit. 🍹 for 3 min.', 24, 180),
      drink('wt-bucket', 'Bucket of Five', 'He sits in the bucket when it is empty. 🍹 for 3 min.', 32, 180),
      drink('wt-soda', 'Soda, Free Refills', 'It is a long afternoon. 🍹 for 30 s.', 5, 30),
      food('wt-pretzel', 'Soft Pretzel', 'Salt goes first, then the pretzel, then the plate. Tips ×1.15 for 2 min.', 11, 1.15, 1, 120, '🥨'),
      keep('wt-pencil', 'A Golf Pencil', 'It has written nothing but winners. So far.', 1, [3, 'Pencil Man']),
    ],
  },
  'wg-dogs': {
    title: 'Overtime Dogs',
    sub: 'Hot dogs and more dogs • Westgate SuperBook',
    greeting: 'They are only called dogs. Relax.',
    bye: 'Wipe your whiskers, there are cameras',
    items: [
      food('wd-dog', 'The Money Line Dog', 'One dog, no spread. Tips ×1.25 for 3 min.', 9, 1.25, 1, 180, '🌭', 'LOU’S PICK'),
      food('wd-double', 'The Teaser', 'Two small dogs and a promise. Tips ×1.3 for 3 min.', 13, 1.3, 1, 180, '🌭'),
      food('wd-nachos', 'Over Nachos', 'Over four thousand calories. Bet the over. Tips ×1.2 for 4 min.', 14, 1.2, 1, 240, '🧀'),
      food('wd-wings', 'Hot Wings', 'He runs a post route. Sprint +30% for 60 s.', 16, 1.05, 1.3, 60, '🍗', 'NEW'),
      drink('wd-lemon', 'Lemonade', 'In a cup with a team on it. The team lost. 🍹 for 30 s.', 6, 30),
    ],
  },
});
