import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* Chinatown Plaza on Spring Mountain Road (metro/places/chinatown.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });

Object.assign(CATALOGS, {
  'ct-tea': {
    title: 'Upstairs Tea House',
    sub: 'Milk Tea • Boba • Open Very Late',
    greeting: 'A gold cat by the till waves at Lou. Lou waves back. This goes on for a while.',
    bye: 'Back to the walk',
    items: [
      item('ct-boba', 'Tea', 'Brown Sugar Boba', 'Chewy, sweet and faster than it looks. Runs ×1.35 for 4 min.', 7, { speed: 1.35, secs: 240, icon: '🧋' }, 'LOU’S PICK'),
      item('ct-taro', 'Tea', 'Taro Milk Tea', 'Purple. Tips ×1.25 for 4 min because everybody asks what it is.', 7, { tip: 1.25, secs: 240, icon: '🧋' }),
      item('ct-oolong', 'Tea', 'Pot of Oolong', 'Calms a cat right down. Metro loses interest too.', 5, { heat: -1 }),
      item('ct-tart', 'Sweets', 'Egg Tart', 'Still warm. Runs ×1.2 for 3 min.', 3, { speed: 1.2, secs: 180, icon: '🥧' }),
      item('ct-shave', 'Sweets', 'Mango Shaved Ice', 'As big as Lou. Tips ×1.3 for 3 min.', 11, { tip: 1.3, secs: 180, icon: '🥭' }),
    ],
  },
  'ct-noodle': {
    title: 'Spring Mountain Noodle House',
    sub: 'Hand-Pulled Noodles • Dumplings • Roast Duck',
    greeting: 'There are ducks in the window. Lou has to be spoken to about the window.',
    bye: 'Back to the plaza',
    items: [
      item('ct-beefnoodle', 'Kitchen', 'Beef Noodle Soup', 'A bowl Lou could bathe in. Runs ×1.3 for 6 min.', 15, { speed: 1.3, secs: 360, icon: '🍜' }, 'HOUSE SPECIAL'),
      item('ct-dumplings', 'Kitchen', 'Soup Dumplings', 'Hot inside. He has been told. Tips ×1.3 for 5 min.', 12, { tip: 1.3, secs: 300, icon: '🥟' }),
      item('ct-duck', 'Kitchen', 'Half a Roast Duck', 'From the window, at last. Runs ×1.4 for 5 min.', 22, { speed: 1.4, secs: 300, icon: '🦆' }),
      item('ct-chili', 'Kitchen', 'Sichuan Chili Fish', 'Two kinds of hot. Runs ×1.5 for 2 min, mostly to the water.', 19, { speed: 1.5, secs: 120, icon: '🌶️' }),
      item('ct-beer', 'Bar', 'Cold Tsingtao', 'A green bottle and a small glass.', 6, { buzz: 10 }),
    ],
  },
  'ct-gifts': {
    title: 'Plaza Gifts & Jade',
    sub: 'Lucky Cats • Lanterns • Tea • Lighters',
    greeting: 'Forty gold cats on one shelf, all waving. Lou takes it as a welcome.',
    bye: 'Back to the plaza',
    items: [
      item('ct-luckycat', 'Luck', 'Waving Cat Figurine', 'Gold all over. It waves, he waves back. Collectible.', 18, { collect: true, degen: [10, 'Bought a Lucky Cat'] }, 'LOU’S PICK'),
      item('ct-envelope', 'Luck', 'Red Envelope', 'Empty when bought. Tips ×1.4 for 5 min, so it does not stay empty.', 12, { tip: 1.4, secs: 300, icon: '🧧' }),
      item('ct-lantern', 'Gifts', 'Paper Lantern', 'Red, with a gold tassel to bat at. Collectible.', 14, { collect: true }),
      item('ct-jade', 'Gifts', 'Jade Charm', 'It is green and he likes it. Collectible.', 45, { collect: true }),
      item('ct-lighter', 'Counter', 'Dragon Lighter', 'The flame comes out of the mouth. Collectible.', 9, { collect: true }),
      item('ct-smokes', 'Counter', 'Double Happiness Pack', '+20 smokes in a red box.', 13, { smokes: 20 }),
    ],
  },
  'ct-market': {
    title: '99 Ranch Market',
    sub: 'Live Seafood • Produce • Bakery',
    greeting: 'There is a wall of tanks with live fish in it. Nobody has seen Lou this quiet.',
    bye: 'Back to the plaza',
    items: [
      item('ct-tilapia', 'Seafood', 'Whole Tilapia', 'Picked out by Lou, personally, through the glass. Runs ×1.4 for 5 min.', 9, { speed: 1.4, secs: 300, icon: '🐟' }, 'LOU’S PICK'),
      item('ct-shrimp', 'Seafood', 'Dried Shrimp, One Pound', 'Treats, as far as he can tell. Runs ×1.25 for 8 min.', 16, { speed: 1.25, secs: 480, icon: '🦐' }),
      item('ct-bun', 'Bakery', 'Pork Bun', 'Bigger than his head. Tips ×1.2 for 4 min.', 3, { tip: 1.2, secs: 240, icon: '🥯' }),
      item('ct-bag', 'Aisles', 'Shopping Bag, Large', 'Bought to sit in. Collectible.', 1, { collect: true }),
      item('ct-chips', 'Aisles', 'Shrimp Chips', 'Loud. Tips ×1.15 for 4 min.', 4, { tip: 1.15, secs: 240, icon: '🍤' }),
    ],
  },
});
