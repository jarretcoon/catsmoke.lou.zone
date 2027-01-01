import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the Suncoast (suncoastInterior.ts, and the bar by the pool of metro/places/suncoast.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true });

Object.assign(CATALOGS, {
  'coast-west': {
    title: 'West Bar',
    sub: 'Twenty four screens, one of them is the weather • Suncoast',
    greeting: 'Orange stool, cold glass. You pick the game, I pick the peanuts.',
    bye: 'He walked the whole bar top and spilled nothing',
    items: [
      drink('coast-draft', 'A Cold Draft', 'As tall as you. 🍹 for 90 s.', 8, 90, {}, 'LOU’S PICK'),
      drink('coast-old', 'Old Fashioned', 'One big ice cube. You will bat it. 🍹 for 2 min.', 14, 120),
      drink('coast-rita', 'Margarita, Salt on Half', 'The other half is for licking too. 🍹 for 2 min.', 13, 120),
      drink('coast-water', 'Water With a Lime (no booze)', 'You have to walk home over Alta. 🍹 for 20 s.', 2, 20),
      food('coast-nuts', 'Bar Nuts', 'Every one is a toy first. Tips ×1.1 for 90 s.', 4, 1.1, 1, 90, '🥜'),
    ],
  },
  'coast-sc': {
    title: 'Bar SC',
    sub: 'Under the lamp of glass • Suncoast',
    greeting: 'Red or white? You are orange. I will think of something.',
    bye: 'He chased the light of the lamp round the bar twice',
    items: [
      drink('coast-red', 'A Glass of Red Wine', 'Dark, slow, leaves a moustache. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('coast-spritz', 'Orange Spritz', 'The colour of your tail. 🍹 for 90 s.', 12, 90),
      drink('coast-martini', 'Martini, Two Olives', 'One to eat, one to lose under the bar. 🍹 for 2 min.', 15, 120),
      drink('coast-cream', 'Cream in a Coupe (no booze)', 'Served as if it were champagne. 🍹 for 30 s.', 6, 30),
      food('coast-cheese', 'Cheese on a Board', 'Four kinds. The board is not one. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🧀'),
    ],
  },
  'coast-pool': {
    title: 'Pool Bar',
    sub: 'Between the hotel and the ninth green • Suncoast',
    greeting: 'No glass by the water. No diving. No fishing for golf balls.',
    bye: 'He found a golf ball. It is his now',
    items: [
      drink('coast-lemon', 'Frozen Lemonade (no booze)', 'Your whole head goes cold. 🍹 for 30 s.', 7, 30, {}, 'LOU’S PICK'),
      drink('coast-coco', 'Coconut and Rum', 'In the coconut. Good to roll after. 🍹 for 2 min.', 15, 120),
      food('coast-dog', 'Hot Dog, Plain', 'Hold the bun, hold the mustard, hold still. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🌭'),
      food('coast-melon', 'Watermelon on a Stick', 'Mostly water. Run ×1.1 for 90 s.', 6, 1, 1.1, 90, '🍉'),
    ],
  },
  'coast-pie': {
    title: 'Du-par’s Bakery',
    sub: 'Pie, pancakes, and then pie • Suncoast',
    greeting: 'The pies are under glass for a reason, and the reason just walked in.',
    bye: 'He has meringue on his ears and will not say why',
    items: [
      food('coast-boysen', 'Boysenberry Pie', 'Purple paws for a week. Tips ×1.3 for 2 min.', 9, 1.3, 1, 120, '🥧', 'LOU’S PICK'),
      food('coast-cakes', 'Buttermilk Pancakes', 'A stack as high as your chin. Tips ×1.2, run ×1.1 for 2 min.', 13, 1.2, 1.1, 120, '🥞'),
      food('coast-pot', 'Chicken Pot Pie', 'A roof you may break. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🥧'),
      food('coast-lemonpie', 'Lemon Meringue Pie', 'It is a cloud. Do not sit on it. Run ×1.2 for 90 s.', 9, 1, 1.2, 90, '🍋'),
      drink('coast-cup', 'Coffee, Bottomless (no booze)', 'You looked. It has a bottom. 🍹 for 20 s.', 4, 20),
    ],
  },
  'coast-shake': {
    title: 'Steak ’n Shake',
    sub: 'Thin edges, thick straws • Suncoast',
    greeting: 'One steakburger, one shake, no shaking the counter.',
    bye: 'The straw was longer than he is',
    items: [
      food('coast-burger', 'Double Steak Burger', 'Lace round the edge. Tips ×1.3 for 2 min.', 9, 1.3, 1, 120, '🍔', 'LOU’S PICK'),
      food('coast-fries', 'Thin Fries', 'They run from you on the tray. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🍟'),
      food('coast-malt', 'Strawberry Shake', 'You need the whole face for it. Run ×1.1 for 2 min.', 6, 1, 1.1, 120, '🍓'),
      drink('coast-float', 'Root Beer Float (no booze)', 'Foam on the nose. 🍹 for 20 s.', 5, 20),
    ],
  },
  'coast-tender': {
    title: 'Huey Magoo’s',
    sub: 'Tenders by the box • Suncoast',
    greeting: 'Three, five or eight tenders? You have four paws. Say eight.',
    bye: 'He buried one in the carpet. The orange flower, second from the left',
    items: [
      food('coast-three', 'Three Tenders', 'Gone before the sauce. Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🍗', 'LOU’S PICK'),
      food('coast-eight', 'Eight Tenders', 'A plan for the whole evening. Tips ×1.4 for 3 min.', 18, 1.4, 1, 180, '🍗'),
      food('coast-toast', 'Garlic Toast', 'Vampires and pigeons keep away. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🍞'),
      drink('coast-tea', 'Sweet Tea (no booze)', 'It is mostly the sweet. 🍹 for 20 s.', 4, 20),
    ],
  },
  'coast-noodle': {
    title: 'Noodle Exchange',
    sub: 'Give one, take one • Suncoast',
    greeting: 'The noodles are long. Please do not bring them back to the slots.',
    bye: 'He left with one noodle. It is eleven feet long',
    items: [
      food('coast-ramen', 'Pork Ramen', 'A bowl you could bathe in. Do not. Tips ×1.3 for 2 min.', 14, 1.3, 1, 120, '🍜', 'LOU’S PICK'),
      food('coast-shrimp', 'Shrimp Dumplings', 'Four, warm, wrapped like presents. Tips ×1.2 for 2 min.', 10, 1.2, 1, 120, '🥟'),
      food('coast-duck', 'Roast Duck on Rice', 'It hung in the window. You saw it first. Tips ×1.4 for 2 min.', 17, 1.4, 1, 120, '🦆'),
      drink('coast-jas', 'Jasmine Tea (no booze)', 'Smells like a garden with nobody in it. 🍹 for 20 s.', 4, 20),
    ],
  },
  'coast-coffee': {
    title: 'Quick Bites',
    sub: 'Coffee under the ferns • Suncoast',
    greeting: 'The plants are real. Please stop testing them.',
    bye: 'One fern is now shorter',
    items: [
      drink('coast-latte', 'Iced Latte (no booze)', 'Half of it is milk. The good half. 🍹 for 30 s.', 6, 30, {}, 'LOU’S PICK'),
      food('coast-muffin', 'Blueberry Muffin', 'You only eat the top. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🧁'),
      food('coast-lox', 'Bagel With Salmon', 'Hold the bagel. Tips ×1.3 for 2 min.', 11, 1.3, 1, 120, '🥯'),
      food('coast-shot', 'A Double Espresso', 'You can hear colours. Run ×1.3 for 60 s.', 4, 1, 1.3, 60, '☕'),
    ],
  },
  'coast-shop': {
    title: 'The Sundry Coast',
    sub: 'There is no coast. There are magnets • Suncoast',
    greeting: 'Sun cream, playing cards, a very small dome.',
    bye: 'He wore the visor out of the shop, backwards',
    items: [
      keep('coast-dome', 'A Red Dome, Four Inches', 'It fits on your head. We checked.', 14),
      keep('coast-tile', 'A Roof Tile', 'Clay, one, from nobody’s roof in particular.', 9),
      keep('coast-swatch', 'A Square of the Carpet', 'One orange flower, trimmed by hand.', 12),
      keep('coast-card', 'A Postcard of the Red Dome', 'Wish you were here. There is pie.', 3),
      food('coast-mint', 'A Tin of Mints', 'Your breath was fish. Run ×1.1 for 60 s.', 2, 1, 1.1, 60, '🍬'),
    ],
  },
});
