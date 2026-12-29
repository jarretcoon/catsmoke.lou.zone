import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Topgolf's bar and its pro shop (districts/heroTopgolf.district.ts). Same dialog and economy as every other shop; the menu is in the spirit of the real
 * one, the prices are rounded, and the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Golf', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'topgolf-bar': {
    title: 'Topgolf Bar',
    sub: 'Koval and Harmon • five bars, four floors, one cat',
    greeting: 'Bay or bar? Both is fine.',
    bye: 'Fore!',
    items: [
      food('tgb-donuts', 'Injectable Donut Holes', 'Two dozen, with three syringes of filling. Lou goes straight for the cream. Tips ×1.35 for 3 min.', 16, 1.35, 1, 180, '🍩', 'LOU’S PICK'),
      food('tgb-nachos', 'Nachos for the Bay', 'A pan as long as a driver. Tips ×1.25 for 2 min.', 18, 1.25, 1, 120, '🧀'),
      food('tgb-wings', 'Wings', 'He eats the wing and leaves the celery. Sprint +15% for 2 min.', 17, 1, 1.15, 120, '🍗'),
      drink('tgb-bucket', 'Bucket of Five', 'Five cold ones in golf-ball ice. 🍹 for 3 min.', 32, 180),
      drink('tgb-tee', 'Tee Time Tea', 'Sweet tea, lemon and something stronger. 🍹 for 2 min.', 15, 120),
    ],
  },
  'topgolf-shop': {
    title: 'Topgolf Pro Shop',
    sub: 'By the front desk • caps, gloves and small clubs',
    greeting: 'We do have it in kitten.',
    bye: 'Keep your head down',
    items: [
      keep('tgs-ball', 'Ball With a Chip in It', 'It knows where it has been. Do not ask it.', 6),
      keep('tgs-glove', 'Left Glove, Four Fingers', 'The nearest thing they have to a paw.', 18),
      keep('tgs-club', 'Very Small Seven Iron', 'Eleven inches. The grip is chewed already.', 45, [15, 'Club Member']),
      food('tgs-bar', 'Golfer’s Granola Bar', 'It has been in the bag since spring. Sprint +10% for 2 min.', 4, 1, 1.1, 120, '🍫'),
    ],
  },
});
