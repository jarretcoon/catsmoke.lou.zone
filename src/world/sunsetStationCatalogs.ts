import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Sunset Station (sunsetStationInterior.ts, and the bar by the pool of metro/places/sunsetStation.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'sun-gaudi': {
    title: 'Gaudi Bar',
    sub: 'Under the coloured glass • Sunset Station',
    greeting: 'Look up. Everybody does. Then tell me what you want.',
    bye: 'He licked a mosaic on the way out. It was a real one',
    items: [
      drink('sun-lizard', 'The Mosaic Lizard', 'Green, then blue, then a second one. 🍹 for 2 min.', 15, 120, {}, 'LOU’S PICK'),
      drink('sun-flame', 'Red Glass, Yellow Flame', 'Served with one of its own rays. 🍹 for 2 min.', 14, 120),
      drink('sun-cava', 'A Glass of Cava', 'Small bubbles, round ceiling. 🍹 for 90 s.', 12, 90),
      drink('sun-milk', 'Milk in a Cut Glass (no booze)', 'It throws rainbows on your chin. 🍹 for 30 s.', 6, 30),
      food('sun-olives', 'Warm Olives', 'They roll. You chase. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🫒'),
    ],
  },
  'sun-plaza': {
    title: 'The Sunset Bar',
    sub: 'It is always ten past seven here',
    greeting: 'Good evening. It has been evening since 1997.',
    bye: 'Outside it is some other time',
    items: [
      drink('sun-rise', 'Tequila Sunset', 'A sunrise poured by somebody honest. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('sun-lager', 'Village Lager', 'From the fountain, if you ask it right. 🍹 for 75 s.', 7, 75),
      drink('sun-sangria', 'Sangria', 'The fruit is a trap. 🍹 for 2 min.', 11, 120),
      food('sun-nuts', 'Salted Almonds', 'Batted under every table on the square. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🥜'),
    ],
  },
  'sun-oyster': {
    title: 'Oyster Bar',
    sub: 'Twelve stools and one very patient cat',
    greeting: 'Sit. Not on the ice.',
    bye: 'You left the shells in a perfect row',
    items: [
      food('sun-roast', 'Pan Roast for One', 'Shrimp, crab, cream, silence. Tips ×1.4 for 3 min.', 29, 1.4, 1, 180, '🦞', 'LOU’S PICK'),
      food('sun-half', 'Half a Dozen Oysters', 'Cold, grey, wonderful. Tips ×1.3 for 2 min.', 19, 1.3, 1, 120, '🦪'),
      food('sun-chowder', 'Clam Chowder', 'White. You match. Speed ×1.2 for 2 min.', 12, 1.1, 1.2, 120, '🥣'),
      drink('sun-ale', 'Pale Ale', 'It goes with everything that had a shell. 🍹 for 90 s.', 8, 90),
    ],
  },
  'sun-burger': {
    title: 'Fatburger',
    sub: 'Food court, first window',
    greeting: 'Everything on it?',
    bye: 'The onion ring is now a collar',
    items: [
      food('sun-fat', 'The Fat Burger', 'With an egg, because why not. Tips ×1.3 for 2 min.', 12, 1.3, 1, 120, '🍔', 'LOU’S PICK'),
      food('sun-rings', 'Onion Rings', 'You wore one. Everybody clapped. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🧅'),
      food('sun-chili', 'Chili Cheese Fries', 'Orange paws until Tuesday. Speed ×1.15 for 2 min.', 8, 1.1, 1.15, 120, '🍟'),
      drink('sun-shake', 'Hand-Scooped Shake (no booze)', 'It fights back. 🍹 for 30 s.', 7, 30),
    ],
  },
  'sun-pasta': {
    title: 'Pasta Cucina',
    sub: 'Food court, the window that smells of garlic',
    greeting: 'Long or short?',
    bye: 'It was string. It was warm string. Best day ever',
    items: [
      food('sun-spag', 'Spaghetti, Long', 'You pulled. It never ended. Tips ×1.3 for 2 min.', 14, 1.3, 1, 120, '🍝', 'LOU’S PICK'),
      food('sun-ball', 'One Meatball', 'As big as your head, and rounder. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🧆'),
      food('sun-bread', 'Garlic Bread', 'No vampire will pet you today. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🥖'),
      drink('sun-red', 'House Red Wine', 'The house is red. So is this. 🍹 for 2 min.', 9, 120),
    ],
  },
  'sun-taco': {
    title: 'Leticia’s Cocina',
    sub: 'Food court, follow the lime',
    greeting: 'Hola, gatito. How hot?',
    bye: 'She slipped you a second shrimp',
    items: [
      food('sun-tacos', 'Three Street Tacos', 'One for each paw you are not standing on. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🌮', 'LOU’S PICK'),
      food('sun-queso', 'Queso and Chips', 'You went in up to the whiskers. Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🧀'),
      food('sun-elote', 'Corn on a Stick', 'A toy you may eat. Speed ×1.15 for 2 min.', 6, 1.1, 1.15, 120, '🌽'),
      drink('sun-marg', 'House Margarita', 'You licked only the salt. 🍹 for 2 min.', 12, 120),
    ],
  },
  'sun-cone': {
    title: 'Scoops',
    sub: 'Food court, the cold window',
    greeting: 'You may taste three. Not all three at once.',
    bye: 'Brain freeze. All one of it',
    items: [
      food('sun-vanilla', 'Vanilla, Two Scoops', 'The top one is on the floor. Fine. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🍨', 'LOU’S PICK'),
      food('sun-cherry', 'Cherry and Chips', 'Chocolate stays with the humans; this is carob. Tips ×1.15 for 2 min.', 7, 1.15, 1, 120, '🍒'),
      food('sun-waffle', 'An Empty Waffle Cone', 'A hat. Speed ×1.1 for 2 min.', 3, 1, 1.1, 120, '🍦'),
      drink('sun-float', 'Root Beer Float (no booze)', 'It burped first. Speed ×1.2 for 60 s.', 6, 10, { speed: 1.2, secs: 60 }),
    ],
  },
  'sun-shop': {
    title: 'The Gift Station',
    sub: 'Souvenirs of a very long evening • Sunset Station',
    greeting: 'The clocks in here are all wrong on purpose.',
    bye: 'Your bag has a sun on it. So does your nose',
    items: [
      keep('sun-glass', 'A Shard of Coloured Glass', 'Smooth edges. Red one side, gold the other.', 18, [1, 'Stared at a ceiling for an hour']),
      keep('sun-tower', 'Clock Tower, Four Inches', 'Always ten past ten.', 24),
      keep('sun-magnet', 'Half-a-Sun Magnet', 'The other half is on your neighbor’s fridge.', 8),
      keep('sun-tile', 'Broken Tile Coaster', 'Broken by an artist, glued by an uncle.', 14),
      keep('sun-ticket', 'Train Ticket to Sunset', 'One way. There was never a train.', 11, [1, 'Waited for a train at a casino']),
    ],
  },
  'sun-pool': {
    title: 'Pool Bar',
    sub: 'Under the canvas, by the rocks • Sunset Station',
    greeting: 'Towels are free. The orange ones bite.',
    bye: 'You left wet paw prints all the way to the gate',
    items: [
      drink('sun-swim', 'Tequila Sunrise', 'Wrong end of the day, right end of the glass. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('sun-lemon', 'Frozen Lemonade (no booze)', 'Your left eye closed by itself. 🍹 for 30 s.', 7, 30),
      food('sun-slice', 'A Cold Slice of Pizza', 'It was hot at noon. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍕'),
      food('sun-dog', 'Hot Dog, Cut in Coins', 'Paid for in coins too. Speed ×1.15 for 2 min.', 8, 1.1, 1.15, 120, '🌭'),
      keep('sun-towel', 'Orange Pool Towel', 'Half a sun, all of your fur.', 22),
    ],
  },
});
