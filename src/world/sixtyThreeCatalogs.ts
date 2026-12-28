import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The counters of "63" on Harmon Avenue (districts/heroSixtyThree.district.ts): the menus are made up, the effects are cat logic. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'arte-museum': {
    title: 'Arte Museum Las Vegas',
    sub: 'Level two of 63 • light, sound and one ashtray outside',
    greeting: 'Please do not swat the waves.',
    bye: 'Follow the lanterns out',
    items: [
      keep('art-ticket', 'Souvenirs', 'Ticket Stub, Eternal Nature', 'It still glows a little.', 50, [12, 'Patron of the Arts']),
      keep('art-lantern', 'Souvenirs', 'Paper Lantern', 'Folds flat. Lou has slept on it already.', 22),
      keep('art-card', 'Souvenirs', 'Postcard of a Wave', 'The wave moves if you do.', 5),
      food('art-tea', 'Tea That Blooms', 'A flower opens in the cup. Lou drinks round it. Tips ×1.25 for 3 min.', 14, 1.25, 1, 180, '🌸', 'LOU’S PICK'),
    ],
  },
  'aldeans-bar': {
    title: 'Jason Aldean’s Kitchen + Bar',
    sub: 'Off the terrace at 63 • a band, a tractor somewhere, whiskey',
    greeting: 'Boots optional, partner.',
    bye: 'Y’all come back',
    items: [
      food('ald-chicken', 'Fried Chicken Plate', 'Three pieces, mashed potatoes, a biscuit. Tips ×1.35 for 3 min.', 27, 1.35, 1, 180, '🍗', 'LOU’S PICK'),
      food('ald-brisket', 'Brisket Sandwich', 'It fell off the bread. So did he. Sprint +20% for 2 min.', 24, 1, 1.2, 120, '🥪'),
      food('ald-mac', 'Skillet Mac and Cheese', 'Tips ×1.2 for 3 min.', 17, 1.2, 1, 180, '🧀'),
      drink('ald-whiskey', 'Tennessee Whiskey', 'Neat, in a glass he cannot tip over. He tries. 🍹 for 2 min.', 16, 120),
      drink('ald-beer', 'Longneck', 'Cold enough. 🍹 for 1 min.', 9, 60),
    ],
  },
  'ocean-prime': {
    title: 'Ocean Prime',
    sub: 'Host stand • the terrace over the Boulevard is one lift up',
    greeting: 'A table for one, and… no smoking at the bar, sir.',
    bye: 'Mind the lobster tank',
    items: [
      food('opr-sea-bass', 'Chilean Sea Bass', 'Champagne truffle sauce. Lou has never been so quiet. Tips ×1.5 for 4 min.', 62, 1.5, 1, 240, '🐟', 'LOU’S PICK'),
      food('opr-shrimp', 'Shrimp Saute', 'In a hot pan, with bread for the rest of it. Sprint +20% for 3 min.', 26, 1, 1.2, 180, '🍤'),
      food('opr-cake', 'Ten Layer Carrot Cake', 'He counted nine. Tips ×1.25 for 3 min.', 17, 1.25, 1, 180, '🍰'),
      drink('opr-berries', 'Berries and Bubbles', 'It smokes. Lou approves. 🍹 for 3 min.', 21, 180),
    ],
  },
});
