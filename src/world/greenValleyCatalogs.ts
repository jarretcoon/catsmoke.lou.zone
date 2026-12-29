import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Green Valley Ranch (greenValleyInterior.ts, and the grill by the pool of metro/places/greenValley.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'gvr-drop': {
    title: 'Drop Bar',
    sub: 'Brass rods, cream chairs • Green Valley Ranch',
    greeting: 'The rods are art. Please stop swatting.',
    bye: 'He left fur on the good chair',
    items: [
      drink('gvr-spritz', 'Henderson Spritz', 'Orange, fizzy, faintly suburban. 🍹 for 2 min.', 15, 120, {}, 'LOU’S PICK'),
      drink('gvr-manhattan', 'Brass Manhattan', 'Same color as the ceiling. 🍹 for 2 min.', 16, 120),
      drink('gvr-lager', 'Desert Lager', 'Cold enough to nap against. 🍹 for 75 s.', 8, 75),
      drink('gvr-milk', 'Warm Milk, Neat (no booze)', 'The bartender did not even blink. 🍹 for 30 s.', 5, 30),
      food('gvr-nuts', 'Spiced Almonds', 'Good to eat, better to roll. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🥜'),
    ],
  },
  'gvr-pizza': {
    title: 'Pizza Rock',
    sub: 'Slices the size of a cat',
    greeting: 'Hot one coming out. Whiskers back.',
    bye: 'He took the crust to go',
    items: [
      food('gvr-pep', 'Pepperoni Slice', 'Two paws needed. Runs ×1.12, tips ×1.15 for 4 min.', 9, 1.15, 1.12, 240, '🍕', 'LOU’S PICK'),
      food('gvr-white', 'White Clam Slice', 'Smells like a good day. Tips ×1.25 for 4 min.', 12, 1.25, 1, 240, '🍕'),
      food('gvr-knots', 'Garlic Knots', 'Nobody will pet him for an hour. Tips ×1.1 for 3 min.', 7, 1.1, 1, 180, '🧄'),
      drink('gvr-cola', 'Fountain Cola', 'Mostly ice. 🍹 for 30 s.', 4, 30),
    ],
  },
  'gvr-trattoria': {
    title: 'Bottiglia Kitchen & Wine',
    sub: 'Under the lemon trees',
    greeting: 'Buonasera. Inside voice, inside claws.',
    bye: 'Ciao, little lion',
    items: [
      food('gvr-ragu', 'Rigatoni al Ragù', 'It cooked all day. He slept all day. Runs ×1.12, tips ×1.25 for 5 min.', 22, 1.25, 1.12, 300, '🍝', 'LOU’S PICK'),
      food('gvr-branzino', 'Grilled Branzino', 'A whole fish, on a plate, for him. Tips ×1.35 for 4 min.', 34, 1.35, 1, 240, '🐟'),
      food('gvr-tiramisu', 'Tiramisù', 'He sneezed cocoa on the next table. Runs ×1.15 for 3 min.', 11, 1, 1.15, 180, '🍰'),
      drink('gvr-chianti', 'Glass of Chianti', 'From the wall with four hundred bottles. 🍹 for 2 min.', 13, 120),
    ],
  },
  'gvr-shop': {
    title: 'Ranch Goods',
    sub: 'There is no ranch',
    greeting: 'Looking for the cows? Everybody is.',
    bye: 'Mind the step. There is no step',
    items: [
      keep('gvr-hat', 'Straw Hat, Cat Size', 'Two slots for the ears.', 26, [6, 'Rancher without a ranch']),
      keep('gvr-tile', 'Red Roof Tile', 'It was on the roof this morning.', 14, [5, 'Took a piece of the roof']),
      keep('gvr-vine', 'Vineyard Candle', 'Smells like somebody else’s wedding.', 18),
      item('gvr-lotion', 'Souvenirs', 'Lavender Paw Balm', 'From the garden, they say. Runs ×1.08 for 3 min.', 12, { speed: 1.08, secs: 180, icon: '🧴' }),
    ],
  },
  'gvr-pool': {
    title: 'The Backyard',
    sub: 'By the long blue water',
    greeting: 'Cabana’s taken. So is that towel. Drink?',
    bye: 'Shake off outside, please',
    items: [
      drink('gvr-lemon', 'Frozen Lemonade', 'Yellow on white on blue. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('gvr-pina', 'Piña Colada', 'In a pineapple he may keep. 🍹 for 2 min.', 16, 120),
      food('gvr-slider', 'Three Sliders', 'One each for now, later and never. Runs ×1.1, tips ×1.2 for 3 min.', 14, 1.2, 1.1, 180, '🍔'),
      keep('gvr-towel', 'Blue Pool Towel', 'Warm from the sun.', 20, [4, 'Owns a towel']),
    ],
  },
});
