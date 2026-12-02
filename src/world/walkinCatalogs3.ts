import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the third batch of walk-ins (build 6): Aria, Park MGM, the LINQ hotel. Same shared shop dialog as
 * walkinCatalogs.ts: buzz, timed food buffs, wearables, collectibles and degen points.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'aria-lobby-bar': {
    title: 'Lobby Bar',
    sub: 'An oval bar under the bronze drums • Aria',
    greeting: 'Take the quiet seat by the river.',
    bye: 'Rest well',
    items: [
      drink('ab-old', 'Smoked Old Fashioned', 'Bourbon, a bronze-colored cube, orange smoke. 🍹 for 2 min.', 20, 120, { degen: [5, 'Five-Star Feline'] }),
      drink('ab-spritz', 'Desert Spritz', 'Bitter orange, prosecco, a long twist. 🍹 for 90 s.', 17, 90),
      drink('ab-tonic', 'Cucumber Tonic (no booze)', 'Cold, clean, a little tart. 🍹 for 45 s.', 10, 45),
      food('ab-marcona', 'Marcona Almonds', 'Warm, with sea salt. Tips ×1.1 for 90 s.', 9, 1.1, 1, 90, '🥜'),
    ],
  },
  'aria-bardot': {
    title: 'Bardot Brasserie',
    sub: 'A Parisian brasserie off the casino floor • Aria',
    greeting: 'Bonsoir. A table, or the bar?',
    bye: 'Merci',
    items: [
      food('bd-frites', 'Steak Frites', 'Hanger steak, thin fries, a pot of béarnaise. Tips ×1.3 for 2 min.', 28, 1.3, 1, 120, '🥩', 'POPULAR'),
      food('bd-onion', 'French Onion Soup', 'Gruyère crust. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🧅'),
      food('bd-croque', 'Croque Madame', 'Ham, cheese, an egg on top. A little faster for 90 s.', 17, 1.1, 1.08, 90, '🥪'),
      drink('bd-kir', 'Kir Royale', 'Champagne and cassis. 🍹 for 2 min.', 18, 120),
      item('bd-beret', 'Wearables', 'Bardot Beret', 'Wearable • +1 Swag. Black wool, very French.', 24, { wear: 'fedora' }),
    ],
  },
  'aria-sports': {
    title: 'Sports Book Window',
    sub: 'Race & Sports Book • Aria',
    greeting: 'Who do you like today?',
    bye: 'Good luck',
    items: [
      food('sp-nachos', 'Stadium Nachos', 'Chips, queso, jalapeños. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🧀'),
      food('sp-wings', 'Wings (half dozen)', 'Buffalo, with celery. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🍗'),
      drink('sp-beer', 'Pint of Lager', 'Cold, in a plastic cup. 🍹 for 90 s.', 9, 90),
      item('sp-slip', 'Keepsakes', 'Winning Bet Slip', 'Framed, a little smug. Collectible.', 6, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('sp-hat', 'Wearables', 'Book Pennant Cap', 'Wearable • +1 Swag. Home team, probably.', 18, { wear: 'trucker-hat' }),
    ],
  },
  'aria-gift': {
    title: 'Aria Gift Shop',
    sub: 'Quiet things in graphite and bronze • Aria',
    greeting: 'Something small for the room?',
    bye: 'Enjoy your stay',
    items: [
      item('ag-river', 'Keepsakes', 'Silver River Pin', 'A rippling silver ribbon, 1 inch. Collectible.', 14, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('ag-shades', 'Wearables', 'Graphite Shades', 'Wearable • +1 Swag. Quiet and expensive.', 38, { wear: 'aviators' }),
      drink('ag-water', 'Mineral Water', 'Cold, in a bronze-labelled bottle. 🍹 for 30 s.', 6, 30),
    ],
  },
});
