import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Durango (durangoInterior.ts, and the bar by the pool of metro/places/durango.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'dur-oasis': {
    title: 'Oasis',
    sub: 'The bar in the middle of the desert • Durango',
    greeting: 'You found water. We also have other things.',
    bye: 'It was not a mirage. The bill is real too',
    items: [
      drink('dur-paloma', 'Agave Paloma', 'Grapefruit, salt, one curious sneeze. 🍹 for 2 min.', 14, 120, {}, 'LOU’S PICK'),
      drink('dur-dusk', 'Desert at Dusk', 'Three colors that refuse to mix. 🍹 for 2 min.', 15, 120),
      drink('dur-lager', 'Cold Lager', 'So cold that the glass has fur too. 🍹 for 75 s.', 8, 75),
      drink('dur-milk', 'Milk on a Big Rock (no booze)', 'One cube, no regrets. 🍹 for 30 s.', 5, 30),
      food('dur-nuts', 'Hot Nuts', 'Batted off the bar one by one. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🥜'),
    ],
  },
  'dur-stn': {
    title: 'STN Sports Bar',
    sub: 'Under the round screen, no bad seat',
    greeting: 'Every game is on. Pick a stool, pick a side.',
    bye: 'Same time next kickoff',
    items: [
      drink('dur-draft', 'Tall Draft', 'Taller than you are, sitting down. 🍹 for 90 s.', 9, 90),
      drink('dur-bloody', 'Loaded Bloody Mary', 'There is a slider on top. And a shrimp. 🍹 for 2 min.', 16, 120, {}, 'LOU’S PICK'),
      food('dur-wings', 'Hot Wings', 'Twelve, with bones to argue about. Tips ×1.2 for 2 min.', 15, 1.2, 1, 120, '🍗'),
      food('dur-nachos', 'Nachos for the Table', 'You are the table. Speed ×1.1 for 2 min.', 14, 1.1, 1.1, 120, '🧀'),
      food('dur-pretzel', 'Big Soft Pretzel', 'Fits round a cat like a collar. Tips ×1.1 for 2 min.', 9, 1.1, 1, 120, '🥨'),
    ],
  },
  'dur-burger': {
    title: 'Irv’s Burgers',
    sub: 'Just for you • Eat Your Heart Out',
    greeting: 'What’s your name, sweetie? I draw it on the plate.',
    bye: 'She drew you with a very long tail',
    items: [
      food('dur-irv', 'The Just-for-You Burger', 'Two patties, your face on the paper plate. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🍔', 'LOU’S PICK'),
      food('dur-patty', 'Patty, Plain, No Bun', 'Eaten under the table. Speed ×1.2 for 2 min.', 7, 1, 1.2, 120, '🥩'),
      food('dur-fries', 'Shoestring Fries', 'Hunted, one at a time. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🍟'),
      drink('dur-shake', 'Vanilla Shake (no booze)', 'The straw is a trap. 🍹 for 30 s.', 8, 30),
    ],
  },
  'dur-pizza': {
    title: 'Prince Street Pizza',
    sub: 'Squares only • Eat Your Heart Out',
    greeting: 'Square or square?',
    bye: 'Careful, the pepperoni cups are full of lava',
    items: [
      food('dur-spicy', 'Spicy Square', 'Forty little cups of pepperoni. Tips ×1.3 for 2 min.', 7, 1.3, 1, 120, '🍕', 'LOU’S PICK'),
      food('dur-marg', 'Margherita Square', 'The corner piece. You hissed for it. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🍕'),
      food('dur-knot', 'Garlic Knots', 'Not yarn. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🧄'),
      drink('dur-cola', 'Fountain Cola (no booze)', 'Bubbles up the nose. Speed ×1.2 for 60 s.', 4, 10, { speed: 1.2, secs: 60 }),
    ],
  },
  'dur-noodle': {
    title: 'Shang Artisan Noodle',
    sub: 'Pulled by hand, all day • Eat Your Heart Out',
    greeting: 'Thin, wide, or very wide? Do not jump for them.',
    bye: 'He pulled one the length of the hall for you',
    items: [
      food('dur-beef', 'Beef Noodle Soup', 'One noodle, nine feet of it. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🍜', 'LOU’S PICK'),
      food('dur-dandan', 'Dan Dan Noodles', 'Red, loud, over too soon. Speed ×1.2 for 2 min.', 13, 1.1, 1.2, 120, '🌶️'),
      food('dur-pancake', 'Beef Pancake', 'Crisp enough to wake the pit boss. Tips ×1.2 for 2 min.', 10, 1.2, 1, 120, '🥟'),
      drink('dur-oolong', 'Oolong Tea (no booze)', 'In a cup with no handle and no mercy. 🍹 for 20 s.', 4, 20),
    ],
  },
  'dur-coffee': {
    title: 'Vesta Coffee',
    sub: 'Roasted downtown • Eat Your Heart Out',
    greeting: 'Name for the cup?',
    bye: 'It says “Lou”, spelled right for once',
    items: [
      drink('dur-espresso', 'Double Espresso (no booze)', 'Speed ×1.35 for 90 s.', 5, 10, { speed: 1.35, secs: 90 }, 'LOU’S PICK'),
      drink('dur-latte', 'Oat Latte (no booze)', 'There is a cat drawn in it. Speed ×1.2 for 90 s.', 6, 10, { speed: 1.2, secs: 90 }),
      food('dur-croissant', 'Almond Croissant', 'Leaves a trail anybody could follow. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🥐'),
      food('dur-toast', 'Avocado Toast', 'You ate the egg off it and left. Tips ×1.15 for 2 min.', 12, 1.15, 1, 120, '🥑'),
    ],
  },
  'dur-oyster': {
    title: 'Oyster Bar',
    sub: 'Pan roasts, open late • Durango',
    greeting: 'There is always a line. You walked under it.',
    bye: 'He gave you the last shrimp. Do not tell the line',
    items: [
      food('dur-roast', 'Combo Pan Roast', 'Crab, shrimp, lobster, silence. Tips ×1.4 for 3 min.', 32, 1.4, 1, 180, '🦞', 'LOU’S PICK'),
      food('dur-half', 'Six on the Half Shell', 'On ice. Cold paws. Tips ×1.3 for 2 min.', 21, 1.3, 1, 120, '🦪'),
      food('dur-gumbo', 'Gumbo', 'Something in it moved. It was the steam. Speed ×1.2 for 2 min.', 17, 1.1, 1.2, 120, '🍲'),
      drink('dur-stout', 'Oyster Stout', 'It is not made of cats. You asked. 🍹 for 90 s.', 9, 90),
    ],
  },
  'dur-shop': {
    title: 'Agave & Co.',
    sub: 'Gifts of the desert • Durango',
    greeting: 'The cactus is real. Please don’t.',
    bye: 'You did, didn’t you',
    items: [
      keep('dur-cactus', 'Very Small Cactus', 'In a pot. It wins every fight.', 14, [1, 'Hugged a cactus']),
      keep('dur-block', 'White Breeze Block', 'One of nine thousand from the big sign, small size.', 22),
      keep('dur-heart', 'Eat Your Heart Out Magnet', 'Yellow, orange, holds up one parking ticket.', 9),
      keep('dur-robe', 'Bel-Aire Robe', 'For a much longer cat.', 68, [2, 'Wore a hotel robe to the slots']),
      keep('dur-chip', 'Opening Night Chip', 'December 5, 2023. Worth five dollars and a story.', 25),
    ],
  },
  'dur-pool': {
    title: 'Bel-Aire Backyard',
    sub: 'The bar by the pool • Durango',
    greeting: 'Shade is free. So is staring at the water.',
    bye: 'You did not go in. Nobody saw you slip',
    items: [
      drink('dur-frozen', 'Frozen Watermelon Thing', 'Brain freeze in nine lives. 🍹 for 2 min.', 15, 120, {}, 'LOU’S PICK'),
      drink('dur-coconut', 'Whole Coconut (no booze)', 'It rolled away twice. 🍹 for 30 s.', 12, 30),
      food('dur-taco', 'Fish Tacos', 'Three. The fish went first. Tips ×1.25 for 2 min.', 16, 1.25, 1, 120, '🌮'),
      food('dur-melon', 'Cold Melon', 'Pushed into the pool, piece by piece. Speed ×1.15 for 2 min.', 9, 1, 1.15, 120, '🍈'),
      keep('dur-towel', 'Backyard Towel', 'White, soft, already covered in fur.', 24),
    ],
  },
});
