import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Red Rock (redRockInterior.ts, and the grill by the pool of metro/places/redRock.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'rrk-lucky': {
    title: 'Lucky Bar',
    sub: 'Under 1.6 million crystals • Red Rock',
    greeting: 'Sit anywhere. Do not bat at the chandelier.',
    bye: 'You looked at it the whole time',
    items: [
      drink('rrk-martini', 'Crystal Martini', 'So cold it chimes. 🍹 for 2 min.', 16, 120, {}, 'LOU’S PICK'),
      drink('rrk-old', 'Desert Old Fashioned', 'One big cube, one small cat. 🍹 for 2 min.', 15, 120),
      drink('rrk-ipa', 'Local Hazy IPA', 'As cloudy as the canyon in January. 🍹 for 75 s.', 8, 75),
      drink('rrk-cream', 'Cream, Up (no booze)', 'In a martini glass, with a stare. 🍹 for 30 s.', 5, 30),
      food('rrk-olives', 'Warm Olives', 'Four are eaten. One is chased under a stool. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🫒'),
    ],
  },
  'rrk-noodle': {
    title: '8 Noodle Bar',
    sub: 'Open late, slurping allowed',
    greeting: 'Counter’s open. Mind your tail in the broth.',
    bye: 'Come back at 2 AM. Everyone does',
    items: [
      food('rrk-pho', 'Beef Pho', 'A bowl he could nap in. Runs ×1.12, tips ×1.15 for 4 min.', 15, 1.15, 1.12, 240, '🍜', 'LOU’S PICK'),
      food('rrk-wonton', 'Wonton Soup', 'Shrimp in little coats. Tips ×1.2 for 3 min.', 12, 1.2, 1, 180, '🥟'),
      food('rrk-duck', 'Roast Duck on Rice', 'He asked the duck’s name. Tips ×1.25 for 4 min.', 18, 1.25, 1, 240, '🦆'),
      drink('rrk-tea', 'Iced Jasmine Tea', 'Calm, in a glass. 🍹 for 30 s.', 4, 30),
    ],
  },
  'rrk-oyster': {
    title: 'The Oyster Bar',
    sub: 'Pan roasts from steam kettles',
    greeting: 'Eighteen seats, and one of them is yours.',
    bye: 'You missed a bit, on the whiskers',
    items: [
      food('rrk-pan', 'Combo Pan Roast', 'Shrimp, crab and enough cream for two cats. Runs ×1.15, tips ×1.25 for 5 min.', 24, 1.25, 1.15, 300, '🦐', 'LOU’S PICK'),
      food('rrk-half', 'Six on the Half Shell', 'Two hundred seventy miles from the sea. Tips ×1.2 for 3 min.', 19, 1.2, 1, 180, '🦪'),
      food('rrk-chowder', 'Clam Chowder', 'White, hot, gone. Tips ×1.15 for 3 min.', 10, 1.15, 1, 180, '🥣'),
    ],
  },
  'rrk-gelato': {
    title: 'Corner Gelato',
    sub: 'Small spoons, big scoops',
    greeting: 'Try one. Try nine, there’s no rule.',
    bye: 'It’s on your nose',
    items: [
      food('rrk-pist', 'Pistachio Gelato', 'The green of old carpet, in a good way. Tips ×1.15 for 3 min.', 7, 1.15, 1, 180, '🍨', 'LOU’S PICK'),
      food('rrk-straw', 'Red Rock Strawberry', 'Same color as the cliffs at six. Tips ×1.1 for 3 min.', 7, 1.1, 1, 180, '🍓'),
      drink('rrk-esp', 'Double Espresso', 'He will be fine. Everyone will be fine. 🍹 for 45 s.', 4, 45),
    ],
  },
  'rrk-shop': {
    title: 'Canyon Goods',
    sub: 'For people who drove past the canyon',
    greeting: 'Hiking today, or just the slots?',
    bye: 'Drink water',
    items: [
      keep('rrk-rock', 'A Red Rock', 'From the parking lot, honestly.', 9, [4, 'Owns a rock']),
      keep('rrk-hat', 'Sun Hat With Ear Holes', 'Somebody thought of him.', 24, [6, 'The hat fits']),
      keep('rrk-tort', 'Plush Desert Tortoise', 'Slower than he is, for once.', 18, [5, 'Beat a tortoise']),
      item('rrk-water', 'Drinks', 'Canyon Water', 'One liter. The sign says bring two.', 4, { buzz: 20 }),
    ],
  },
  'rrk-sand': {
    title: 'Sandbar',
    sub: 'By the pool, under wood and palms',
    greeting: 'Towel’s free. The rest is not.',
    bye: 'Sunscreen the ears',
    items: [
      drink('rrk-frozen', 'Sunset Slush', 'Orange on red, like the cliffs. 🍹 for 2 min.', 14, 120, {}, 'LOU’S PICK'),
      drink('rrk-bucket', 'Bucket of Light Beer', 'Five for one cat. 🍹 for 3 min.', 32, 180),
      food('rrk-taco', 'Fish Tacos', 'Two of them, not for long. Runs ×1.1, tips ×1.2 for 3 min.', 13, 1.2, 1.1, 180, '🌮'),
      food('rrk-melon', 'Watermelon Bowl', 'He only wants the fork. Tips ×1.1 for 2 min.', 9, 1.1, 1, 120, '🍉'),
    ],
  },
});
