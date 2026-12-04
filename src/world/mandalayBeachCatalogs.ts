import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the four Mandalay Bay beach-side venues (mandalayBeach.ts): Tailgate Beach Club, RM Seafood and the
 * Four Seasons' Charlie Palmer Steak and Veranda. They open in the shared shop dialog like the other Strip bars and
 * restaurants, so they pay out through the same economy.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'mb-tailgate': {
    title: 'Tailgate Beach Club',
    sub: 'Beer • burgers • every game on the sand • Mandalay Bay Beach',
    greeting: 'Kickoff is in five. Pitchers are cold, wings are hot.',
    bye: 'Go team',
    items: [
      drink('tg-pitcher', 'Domestic Pitcher', 'Enough for the whole bachelor party, or one cat. 🍹 for 2.5 min.', 24, 150, {}, 'GAME DAY'),
      drink('tg-draft', 'Draft Beer', 'Ice cold on the sand. 🍹 for 90 s.', 9, 90),
      drink('tg-marg', 'Frozen Margarita', 'Slushy, salty and gone in a minute. 🍹 for 2 min.', 15, 120, { degen: [5, 'Beach Cat'] }),
      food('tg-burger', 'Tailgate Burger', 'A half-pound, with the works. Tips ×1.3 for 2.5 min.', 18, 1.3, 1, 150, '🍔'),
      food('tg-wings', 'Wing Basket', 'Ten wings and a bucket of napkins. Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🍗'),
      food('tg-nachos', 'Loaded Nachos', 'A little faster for 90 s.', 16, 1.0, 1.1, 90, '🧀'),
      item('tg-finger', 'Souvenirs', 'Foam Finger', 'Number one, as far as Lou is concerned. Collectible.', 12, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
  'mb-rm-seafood': {
    title: 'RM Seafood',
    sub: 'Sustainable seafood • raw bar • Mandalay Bay Beach',
    greeting: 'Today’s catch is on the board. The oysters just came in.',
    bye: 'Thank you, come again',
    items: [
      food('rm-oysters', 'Raw Bar Oysters (half dozen)', 'On crushed ice with a little mignonette. Tips ×1.3 for 2.5 min.', 24, 1.3, 1, 150, '🦪'),
      food('rm-lobster', 'Lobster Roll', 'Butter, brioche and a lot of lobster. Tips ×1.4 for 2.5 min.', 32, 1.4, 1, 150, '🦞', 'HOUSE FAVOURITE'),
      food('rm-chowder', 'Clam Chowder Cup', 'A little faster for 90 s.', 11, 1.0, 1.1, 90, '🥣'),
      food('rm-tacos', 'Fish Tacos', 'Line-caught and a little spicy. Tips ×1.25 for 2 min.', 19, 1.25, 1, 120, '🌮'),
      drink('rm-sauv', 'Crisp Sauvignon Blanc', 'By the glass, very cold. 🍹 for 2 min.', 16, 120),
      drink('rm-spritz', 'Lemon Spritz', '🍹 for 60 s.', 13, 60),
    ],
  },
  'mb-charlie-palmer': {
    title: 'Charlie Palmer Steak',
    sub: 'Prime steakhouse • Four Seasons Hotel Las Vegas',
    greeting: 'Good evening. May I take your coat? You do not have a coat. May I take your cat?',
    bye: 'A pleasure',
    items: [
      food('cp-filet', 'Filet Mignon', 'Eight ounces, cooked exactly as ordered. Tips ×1.5 for 3 min.', 68, 1.5, 1, 180, '🥩', 'PRIME'),
      food('cp-ribeye', 'Dry-Aged Ribeye', 'Thirty days in the cooler. Tips ×1.6 for 3 min.', 82, 1.6, 1, 180, '🥩'),
      food('cp-wedge', 'Wedge Salad', 'Bacon, blue cheese and a big wedge of lettuce. A little faster for 90 s.', 16, 1.0, 1.1, 90, '🥗'),
      food('cp-marrow', 'Bone Marrow Toast', 'Rich, small and gone in two bites. Tips ×1.2 for 2 min.', 22, 1.2, 1, 120, '🍞'),
      drink('cp-oldfashioned', 'Old Fashioned', 'Stirred, not shaken, never rushed. 🍹 for 2 min.', 19, 120, { degen: [6, 'Steakhouse Cat'] }),
      drink('cp-cab', 'Napa Cabernet', 'By the glass, from a list as long as Lou’s tail. 🍹 for 2.5 min.', 24, 150),
    ],
  },
  'mb-veranda': {
    title: 'Veranda • Four Seasons',
    sub: 'Breakfast • lunch • dinner • Four Seasons Hotel Las Vegas',
    greeting: 'Good morning, good afternoon or good evening. Whatever the clock says, the kitchen is open.',
    bye: 'Enjoy the rest of your day',
    items: [
      food('vr-avocado', 'Avocado Toast & Eggs', 'Breakfast, any hour. Tips ×1.2 for 2 min.', 22, 1.2, 1, 120, '🥑'),
      food('vr-parfait', 'Yogurt & Granola Parfait', 'A little faster for 90 s.', 14, 1.0, 1.1, 90, '🥣'),
      food('vr-club', 'Veranda Club Sandwich', 'Triple-decker with a flag in it. Tips ×1.25 for 2 min.', 24, 1.25, 1, 120, '🥪'),
      food('vr-salmon', 'Pan-Roasted Salmon', 'Dinner on the terrace. Tips ×1.4 for 2.5 min.', 38, 1.4, 1, 150, '🐟'),
      drink('vr-cappuccino', 'Cappuccino', 'A heart in the foam. 🍹 for 45 s.', 7, 45),
      drink('vr-mimosa', 'Mimosa', 'Orange juice and a splash of something. 🍹 for 90 s.', 16, 90),
    ],
  },
});
