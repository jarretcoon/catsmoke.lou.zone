import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* Atomic Golf's bar and its shop (districts/heroAtomicGolf.district.ts): the menus are made up, the effects are cat logic. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Golf', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'atomic-golf-bar': {
    title: 'Fusion Bar • Atomic Golf',
    sub: 'Four floors up from the desert, one tower away from the Strat',
    greeting: 'Glowing or not glowing? The drink, I mean.',
    bye: 'Mind the net',
    items: [
      food('agb-wings', 'Meltdown Wings', 'Three alarms. Lou blames the ashtray. Tips ×1.3 for 2 min.', 18, 1.3, 1, 120, '🍗', 'LOU’S PICK'),
      food('agb-pretzel', 'Orbit Pretzel', 'As big as a steering wheel, with cheese in the middle. Sprint +15% for 2 min.', 15, 1, 1.15, 120, '🥨'),
      food('agb-sliders', 'Half-Life Sliders', 'Four of them. Then two. Then one. Tips ×1.2 for 3 min.', 19, 1.2, 1, 180, '🍔'),
      drink('agb-glow', 'Glow Stick Margarita', 'It is only a glow stick. 🍹 for 2 min.', 17, 120),
      drink('agb-bucket', 'Bucket of Five', 'Cold cans in crushed ice. 🍹 for 3 min.', 34, 180),
    ],
  },
  'atomic-golf-shop': {
    title: 'Atomic Golf Shop',
    sub: 'By the check-in desk • gloves, caps, strange balls',
    greeting: 'First time? You will want the glove.',
    bye: 'Swing easy',
    items: [
      keep('ags-ball', 'Ball That Hums', 'Quietly, and only at night.', 7),
      keep('ags-planet', 'Tiny Planet Bollard', 'One of the thirteen out front, small enough to knock off a shelf.', 14, [6, 'Souvenir Hoarder']),
      keep('ags-glove', 'Left Glove, Four Fingers', 'Purple. The nearest thing they have to a paw.', 19),
      food('ags-bar', 'Isotope Bar', 'Chocolate, oats, no isotopes. Sprint +10% for 2 min.', 4, 1, 1.1, 120, '🍫'),
    ],
  },
});
