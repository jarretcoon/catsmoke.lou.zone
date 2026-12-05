import { CATALOGS } from '../shopCatalogs';
import { drink, item } from './northFrontCatalogs';

/*
 * Menus for the two street-side shops of northStreetShops.ts: the Big Bus stop pole and the LIV Beach ticket window.
 * Big Bus: the Las Vegas hop-on hop-off line sells a 24-hour Discover ticket, a 48-hour Essential ticket and a late-night tour (about $59 for
 * roughly two hours); the prices here are rounded. LIV Beach (Fontainebleau): an adults-only dayclub, Friday to Sunday 11 AM to 6 PM in pool
 * season; a daybed starts near $500 on a Friday and a cabana near $750, before the fees. The tickets are collectibles with a degen badge.
 */

const gear = (id: string, name: string, desc: string, price: number, degen: [number, string], tag?: string) => item(id, 'Merch', name, desc, price, { collect: true, degen }, price === 0 ? 'FREE' : tag);

Object.assign(CATALOGS, {
  'bigbus-stop': {
    title: 'Big Bus Las Vegas',
    sub: 'Hop-on hop-off, open-top red buses • Strip loop • Day and night tours • Tickets at the stop',
    greeting: 'Red bus, top deck, the whole Strip. Hop on at any stop, hop off wherever the sign gets good.',
    bye: 'See you on the top deck',
    items: [
      gear('bb-discover', 'Discover Ticket (24-Hour)', 'The red loop, all day, any stop. The top deck has the best view of the signs. Collectible.', 55, [3, 'Top Deck Tourist'], 'HOP-ON'),
      gear('bb-essential', 'Essential Ticket (48-Hour)', 'Two days of the loop, plus the little blue headphones. Collectible.', 65, [4, 'Two-Day Rider']),
      gear('bb-night', 'Late Night Tour Ticket', 'About two hours after dark, under every sign on the Strip. Collectible.', 59, [4, 'Night Rider'], 'AFTER DARK'),
      gear('bb-map', 'Route Map', 'Folded in four, with the stops numbered in red. Collectible.', 0, [2, 'Map Reader']),
      gear('bb-phones', 'Commentary Headphones', 'One earbud works. The guide has opinions about the Sphere. Collectible.', 0, [2, 'Audio Guide']),
    ],
  },
  'liv-beach-window': {
    title: 'LIV Beach',
    sub: 'Fontainebleau pool deck • Adults-only dayclub • Friday to Sunday, 11 AM to 6 PM in pool season',
    greeting: 'LIV Beach tickets. Adults only, so the cat is signing for himself. A daybed or a cabana, honey?',
    bye: 'Enjoy the sun',
    items: [
      gear('lv-daybed', 'Daybed (Friday)', 'A white daybed by the water for the afternoon. From about $500 before the fees; much more on a headliner Saturday. Collectible.', 500, [6, 'Daybed Degen'], 'FROM $500'),
      gear('lv-cabana', 'Cabana', 'Your own cabana at the pool, with a host and a bucket. From about $750 before the fees. Collectible.', 750, [8, 'Cabana Cat'], 'FROM $750'),
      drink('lv-marg', 'Frozen Margarita', 'Salt rim, a lime wheel, the pool right there. 🍹 for 2 min.', 22, 120),
      drink('lv-water', 'Bottle of Water', 'Seven dollars of cold. The deck gets hot by two.', 7, 0, { speed: 1.1, secs: 90, icon: '💧' }),
      gear('lv-wrist', 'Paper Wristband', 'Tear-proof, neon, and good for one afternoon. Collectible.', 0, [2, 'Wristband Cat']),
    ],
  },
});
