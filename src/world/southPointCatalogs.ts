import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of South Point (southPointInterior.ts, and the bar by the pool of metro/places/southPoint.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'spt-tile': {
    title: 'The Tile Roof Bar',
    sub: 'Clay tiles indoors, because why not • South Point',
    greeting: 'Rain or shine, you’re covered in here.',
    bye: 'Mind the step. There isn’t one',
    items: [
      drink('spt-lager', 'Dollar-Forty Lager', 'Prices stop at the freeway. He moved here for this. 🍹 for 60 s.', 2, 60, {}, 'LOU’S PICK'),
      drink('spt-rye', 'Rye and Ginger', 'The man next to him has had the same one since noon. 🍹 for 90 s.', 6, 90),
      drink('spt-marg', 'House Margarita', 'Salt on three sides, whiskers on the fourth. 🍹 for 2 min.', 7, 120),
      drink('spt-milk', 'Glass of Milk (no booze)', 'The bartender does not blink. 🍹 for 30 s.', 2, 30),
      food('spt-nuts', 'Bar Nuts', 'Mostly salt. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥜'),
    ],
  },
  'spt-rail': {
    title: 'The Rail Bar',
    sub: 'First drink before the first post',
    greeting: 'Who do you like in the sixth, champ?',
    bye: 'They’re off',
    items: [
      drink('spr-julep', 'Mint Julep', 'He eats the mint first. 🍹 for 2 min.', 8, 120, {}, 'RACE DAY'),
      drink('spr-boiler', 'Shot and a Beer', 'Two glasses, one paw each. 🍹 for 2 min.', 6, 120),
      drink('spr-bloody', 'Bloody Mary', 'With a shrimp on it. The shrimp goes first. 🍹 for 90 s.', 7, 90),
      drink('spr-soda', 'Club Soda (no booze)', 'For the designated cat. 🍹 for 30 s.', 1, 30),
      keep('spr-coaster', 'Horse-Head Coaster', 'It looks at him from every side.', 4),
    ],
  },
  'spt-oyster': {
    title: 'The Oyster Counter',
    sub: 'Steam kettles, ten stools, always a line',
    greeting: 'Pan roast? There’s a wait. For you there isn’t.',
    bye: 'Take a bib',
    items: [
      food('spo-pan', 'Combination Pan Roast', 'Shrimp, crab, cream, and he is under the counter with it. Tips ×1.5 for 4 min.', 22, 1.5, 1, 240, '🍲', 'LOU’S PICK'),
      food('spo-half', 'Half Dozen on the Half Shell', 'Six, then five, then none. Tips ×1.35 for 3 min.', 17, 1.35, 1, 180, '🦪'),
      food('spo-chowder', 'Clam Chowder', 'White, thick, gone. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🥣'),
      food('spo-crackers', 'Oyster Crackers', 'No oysters in them. He checked every one. Sprint +10% for 60 s.', 2, 1, 1.1, 60, '🧂'),
    ],
  },
  'spt-coffee': {
    title: 'The Corner Coffee Cart',
    sub: 'Open when the bingo is',
    greeting: 'Large? You look like a large.',
    bye: 'Careful, it’s hot and you have fur',
    items: [
      food('spc-drip', 'Large Drip', 'Black as his left ear. Sprint +20% for 90 s.', 3, 1, 1.2, 90, '☕', 'POPULAR'),
      food('spc-roll', 'Cinnamon Roll', 'Bigger than his head. He measured. Tips ×1.2 for 2 min.', 5, 1.2, 1, 120, '🥐'),
      food('spc-egg', 'Egg on a Biscuit', 'He leaves the biscuit. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🍳'),
      drink('spc-cream', 'Cup of Cream (no booze)', 'Not on the board. He pointed. 🍹 for 30 s.', 2, 30),
    ],
  },
  'spt-deli': {
    title: 'The Post Time Deli',
    sub: 'Hot dogs and pastrami between races',
    greeting: 'Order fast, hon. Two minutes to post.',
    bye: 'Napkins by the window',
    items: [
      food('spd-dog', 'Hot Dog, Everything', 'Under two dollars since anybody can remember. Tips ×1.15 for 2 min.', 2, 1.15, 1, 120, '🌭', 'LOU’S PICK'),
      food('spd-pastrami', 'Pastrami on Rye', 'He carries it to the good chair in his teeth. Tips ×1.35 for 3 min.', 11, 1.35, 1, 180, '🥪'),
      food('spd-tuna', 'Tuna Melt', 'The bread is a plate. Tips ×1.3 for 3 min.', 9, 1.3, 1, 180, '🐟'),
      food('spd-pickle', 'Pickle', 'He bats it off the counter and buys another. Sprint +15% for 60 s.', 1, 1, 1.15, 60, '🥒'),
      keep('spd-form', 'Yesterday’s Racing Form', 'With somebody’s circles on it. All of them lost.', 1, [3, 'Tomorrow’s Winners']),
    ],
  },
  'spt-pool': {
    title: 'The Pool Bar',
    sub: 'Under the round roof, towels not required',
    greeting: 'No fur in the water. Everything else is fine.',
    bye: 'Sunscreen the nose',
    items: [
      drink('spp-lager', 'Bottle in a Bucket of Ice', 'He wants the ice. 🍹 for 60 s.', 5, 60),
      drink('spp-pina', 'Piña Colada', 'Mostly cream, with rum around it. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('spp-lemon', 'Frozen Lemonade (no booze)', 'He makes the face. Then more. 🍹 for 30 s.', 5, 30),
      food('spp-taco', 'Two Fish Tacos', 'He opens them, takes what he came for, and closes them. Tips ×1.3 for 3 min.', 12, 1.3, 1, 180, '🌮'),
    ],
  },
  'spt-gift': {
    title: 'The Tack Room',
    sub: 'Boots, belts, and cards by the yard',
    greeting: 'We have hats down to a size four. Try it.',
    bye: 'Happy trails',
    items: [
      keep('spg-hat', 'Very Small Cowboy Hat', 'There are holes for the ears. Somebody thought about this.', 24, [5, 'Rodeo Cat']),
      keep('spg-buckle', 'Belt Buckle', 'A bronc, a rider, and a gap between them.', 32),
      keep('spg-shoe', 'Horseshoe, Used', 'It worked for the horse.', 9),
      food('spg-jerky', 'Beef Jerky', 'He guards it. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🥩'),
      keep('spg-deck', 'Deck From the Tables', 'One corner cut. Real hands lost with it.', 3),
    ],
  },
});
