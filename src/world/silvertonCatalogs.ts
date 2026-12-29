import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the Silverton (silvertonInterior.ts, the bar by the pool and the bait counter of metro/places/silverton.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const bet = (id: string, name: string, desc: string, price: number, chance: number, win: number, winMsg: string, loseMsg: string): AbcItem => item(id, 'Games', name, desc, price, { gamble: { chance, win, winMsg, loseMsg } });

Object.assign(CATALOGS, {
  'sil-mermaid': {
    title: 'Mermaid Lounge',
    sub: 'Across from the big tank • Silverton',
    greeting: 'Eyes up here, sir. Not on the fish.',
    bye: 'He left nose prints on the glass',
    items: [
      drink('sil-tide', 'Blue Tide', 'Vodka, blue curaçao, a gummy shark he saved. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('sil-rusty', 'Rusty Anchor', 'Dark rum and ginger. It holds. 🍹 for 2 min.', 12, 120),
      drink('sil-foam', 'Pint of Sea Foam', 'Wheat beer with half a head. 🍹 for 75 s.', 7, 75),
      drink('sil-pearl', 'The Pearl (no booze)', 'Cold cream with one round ice cube. He chased it. 🍹 for 30 s.', 5, 30),
      drink('sil-tea', 'Deckhand Iced Tea (no booze)', 'For whoever drives. Runs ×1.15 for 2 min.', 4, 0, { speed: 1.15, secs: 120, icon: '🧊' }),
    ],
  },
  'sil-flare': {
    title: 'Flare Bar',
    sub: 'In the middle of the floor, open all night',
    greeting: 'Nothing here is on fire. It is only a name.',
    bye: 'He tipped with a chip he found',
    items: [
      drink('sil-flare1', 'Purple Flare', 'It matches the ceiling. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('sil-bourbon', 'Bourbon, One Rock', 'The rock is ice. He checked. 🍹 for 2 min.', 10, 120),
      drink('sil-draft', 'Draft in a Cold Mug', 'Heavier than he is. 🍹 for 75 s.', 6, 75),
      drink('sil-coffee', 'Four in the Morning Coffee (no booze)', 'Black, like the cat it served before him. Runs ×1.15 for 2 min.', 3, 0, { speed: 1.15, secs: 120, icon: '☕' }),
    ],
  },
  'sil-shady': {
    title: 'Shady Grove Lounge',
    sub: 'Under the bare trees, out of the trailer window',
    greeting: 'Pull up a stump.',
    bye: 'He slept in the trailer for eleven minutes',
    items: [
      food('sil-dog', 'Campfire Chili Dog', 'He ate the dog. The chili ate him. Runs ×1.12, tips ×1.25 for 5 min.', 11, 1.25, 1.12, 300, '🌭', 'LOU’S PICK'),
      food('sil-trout', 'Trout Tacos', 'Two fish in blankets. Tips ×1.35 for 4 min.', 16, 1.35, 1, 240, '🌮'),
      food('sil-smore', 'S’more in a Skillet', 'Marshmallow does not come out of whiskers. Runs ×1.18 for 3 min.', 9, 1, 1.18, 180, '🍫'),
      drink('sil-moon', 'Moonshine Lemonade', 'From a jar, for a reason. 🍹 for 2 min.', 10, 120),
      drink('sil-root', 'Root Beer Float (no booze)', 'He is here for the ice cream. 🍹 for 30 s.', 7, 30),
    ],
  },
  'sil-outpost': {
    title: 'The Outpost',
    sub: 'A corner of the big store, for guests in a hurry',
    greeting: 'Everything the outdoors forgot.',
    bye: 'He bought a lure. He is the fish',
    items: [
      keep('sil-lure', 'Feather Lure, No Hook', 'Sold for trout. Bought by a cat.', 6, [15, 'Took the bait']),
      keep('sil-cap', 'Camouflage Cap', 'Nobody could see him. The ears gave it away.', 22),
      keep('sil-cup', 'Tin Cup With Three Firs', 'For soup, coffee, and one small paw.', 14),
      keep('sil-bear', 'Carved Bear, Four Inches', 'It holds a sign that says WELCOME. It does not mean it.', 28),
      item('sil-bar', 'Food', 'Trail Bar', 'Nuts, honey, no trail. Runs ×1.12 for 3 min.', 4, { speed: 1.12, secs: 180, icon: '🥜' }),
    ],
  },
  'sil-pool': {
    title: 'The Swimmin’ Hole',
    sub: 'Pool bar under the big screen • Silverton',
    greeting: 'Paws dry? Paws on the bar.',
    bye: 'He did not swim. He supervised',
    items: [
      drink('sil-huck', 'Frozen Huckleberry Lemonade', 'Purple tongue until Tuesday. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('sil-bucket', 'Bucket on Ice', 'Five bottles, one cat, no plan. 🍹 for 3 min.', 28, 180),
      food('sil-catfish', 'Catfish Basket', 'He read the name twice and ate it anyway. Tips ×1.3 for 4 min.', 15, 1.3, 1, 240, '🐟'),
      drink('sil-water', 'Cold Water (no booze)', 'The pool is not for drinking. He asked. Runs ×1.1 for 90 s.', 3, 0, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },
  'sil-bait': {
    title: 'Bait & Snacks',
    sub: 'On the porch by the bridge',
    greeting: 'The left tray is bait. The left one.',
    bye: 'He took from the left tray',
    items: [
      food('sil-worms', 'Cup of Nightcrawlers', 'For fishing. He used a fork. Tips ×1.2 for 4 min.', 5, 1.2, 1, 240, '🪱', 'LOU’S PICK'),
      food('sil-fudge', 'Huckleberry Fudge', 'A quarter pound, gone before the bridge. Runs ×1.18 for 3 min.', 8, 1, 1.18, 180, '🍬'),
      food('sil-jerky', 'Smoked Jerky', 'He chewed it for a mile. Runs ×1.12, tips ×1.2 for 5 min.', 9, 1.2, 1.12, 300, '🥩'),
      drink('sil-sars', 'Sarsaparilla (no booze)', 'Bubbles up the nose. Runs ×1.1 for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '🥤' }),
    ],
  },
  'sil-games': {
    title: 'Games at the Shady Grove',
    sub: 'Log tables, house rules',
    greeting: 'Winner buys. Cats never buy.',
    bye: 'He pocketed the chalk',
    items: [
      bet('silg-pool', 'One Game on the Log Table', '$5 on the rail. The rail has bark on it.', 5, 0.45, 12, 'Eight ball, corner pocket, off a pine knot. +$12!', 'The cue ball rolled under the trailer. He did not go after it.'),
      bet('silg-foos', 'Foosball, First to Five', '$3 a side.', 3, 0.5, 7, 'A goal from the wrong end of the table. +$7!', 'He held the ball in his mouth. That is a foul in most states.'),
      keep('silg-chalk', 'Cube of Blue Chalk', 'Half used. So is he.', 1),
    ],
  },
  'sil-sundance': {
    title: 'Sundance Grill',
    sub: 'Breakfast all day, dinner at any hour',
    greeting: 'Booth, counter, or on the counter?',
    bye: 'Plate clean enough to put back',
    items: [
      food('sil-steak', 'Steak and Eggs', 'He left the eggs a note. Runs ×1.12, tips ×1.3 for 5 min.', 18, 1.3, 1.12, 300, '🥩', 'LOU’S PICK'),
      food('sil-cakes', 'Lumberjack Pancakes', 'Taller than he is, for a minute. Runs ×1.18 for 3 min.', 13, 1, 1.18, 180, '🥞'),
      food('sil-chowder', 'Bowl of Chowder', 'He found every clam. Tips ×1.3 for 4 min.', 10, 1.3, 1, 240, '🥣'),
      food('sil-gravy', 'Biscuits and Gravy', 'One biscuit. Three paws of gravy. Tips ×1.2 for 4 min.', 9, 1.2, 1, 240, '🥯'),
      drink('sil-joe', 'Bottomless Coffee (no booze)', 'He looked for the bottom. Runs ×1.15 for 2 min.', 3, 0, { speed: 1.15, secs: 120, icon: '☕' }),
    ],
  },
});
