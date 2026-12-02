import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the build-6 walk-ins (Fontainebleau, Resorts World, Planet Hollywood, Aria, Park MGM,
 * the LINQ Hotel, the Conservatory and the Forum Shops). Same shared shop dialog as walkinCatalogs.ts:
 * buzz, timed food buffs, wearables, collectibles and degen points. Prices are rounded 2026 resort prices.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  // ---------------------------------------------------------------- Fontainebleau
  'fb-chez-bon-bon': {
    title: 'Chez Bon Bon',
    sub: 'Patisserie and coffee • open all night • Fontainebleau',
    greeting: 'Bonsoir. The macarons just came out.',
    bye: 'À bientôt',
    items: [
      food('cbb-macarons', 'Box of Macarons', 'Pistachio, raspberry, salted caramel. Tips ×1.25 for 2 min.', 22, 1.25, 1, 120, '🍬'),
      food('cbb-croissant', 'Butter Croissant', 'Still warm. A little faster for 90 s.', 9, 1.1, 1.08, 90, '🥐'),
      drink('cbb-latte', 'Lavender Latte', 'Three in the morning is a fine time. 🍹 for 45 s and a short sprint.', 8, 45, { speed: 1.12, secs: 90, icon: '☕' }),
      item('cbb-bowtie-cookie', 'Snacks', 'Bow Tie Cookie', 'Blue icing, the hotel’s mark. Tips ×1.15 for 2 min.', 7, { tip: 1.15, secs: 120, icon: '🍪' }, 'NEW'),
    ],
  },
  'fb-tavern': {
    title: 'The Tavern',
    sub: 'The round bar on the Fontainebleau casino floor',
    greeting: 'Pull up a stool. The bar is a circle; nobody is behind you.',
    bye: 'Good luck out there',
    items: [
      drink('fbt-negroni', 'Bow Tie Negroni', 'Bitter, orange, a stirred minute. 🍹 for 2 min.', 24, 120),
      drink('fbt-champagne', 'Blue Hour Spritz', 'Sparkling wine and blue curaçao over ice. 🍹 for 90 s.', 21, 90, { degen: [6, 'Five-Star Feline'] }),
      drink('fbt-espresso', 'Espresso Martini', '🍹 for 2 min and a little faster on the way out.', 22, 120, { speed: 1.1, secs: 120, icon: '☕' }),
      drink('fbt-mocktail', 'Garden Soda (no booze)', 'Cucumber, lime, mint. 🍹 for 45 s.', 12, 45),
      food('fbt-fries', 'Truffle Fries', 'Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍟'),
    ],
  },
  'fb-dons-prime': {
    title: "Don's Prime",
    sub: 'Steakhouse • the monolithic bow tie is on the wall • Fontainebleau',
    greeting: 'Good evening. A table by the window?',
    bye: 'Enjoy the evening',
    items: [
      food('dp-wagyu', 'A5 Wagyu Slice', 'One perfect bite. Tips ×1.6 for 2 min and Swag points.', 68, 1.6, 1, 120, '🥩'),
      food('dp-oyster', 'Oyster Rockefeller', 'Tips ×1.3 for 2 min.', 28, 1.3, 1, 120, '🦪'),
      drink('dp-manhattan', 'Prime Manhattan', '🍹 for 2 min and Swag points for the cherry.', 26, 120, { degen: [8, 'Five-Star Feline'] }),
      item('dp-matchbook', 'Keepsakes', 'Don’s Matchbook', 'The bow tie in gold foil. Collectible.', 12, { collect: true, degen: [6, 'Souvenir Hoarder'] }),
    ],
  },
});
