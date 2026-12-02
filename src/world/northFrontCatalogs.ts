import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the north-a storefronts (northFront.ts): the Sahara, the Fashion Show Strip level, Wynn
 * Plaza, the Convention Center Dr row and the Treasure Island village. They open in the shared shop
 * dialog (abcShop.ts) and pay out through the same economy (shopFx.ts): the buzz, timed food buffs,
 * smokes, Swag wearables, collectibles and degen points. Prices are rounded 2026 Strip prices; the
 * effects are cat logic.
 */

export const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
export const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
export const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  // ================================================================ Sahara
  'chickies-pete': {
    title: "Chickie's & Pete's Crab House & Sports Bar",
    sub: 'SAHARA Las Vegas, on Sahara Ave • Crabfries • Steamed crabs • Every game on the wall',
    greeting: 'Welcome to Chickie’s! The crabfries are the point. The crab is a bonus. Lou says yes to both.',
    bye: 'Go Birds',
    items: [
      food('cp-crabfries', 'Crabfries', 'Crinkle fries under Old Bay and a cup of white cheese sauce. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🍟', 'FAMOUS'),
      food('cp-crab-roll', 'Crab Cake Sandwich', 'Jumbo lump on a roll. Lou does the claws first. Tips ×1.35 for 2 min.', 22, 1.35, 1, 120, '🦀'),
      food('cp-wings', 'Old Bay Wings', 'A dozen, dry-rubbed, with the blue cheese Lou pretends not to like. Sprint +15% for 2 min.', 18, 1, 1.15, 120, '🍗'),
      food('cp-crabs', 'Steamed Blue Crabs (6)', 'A mallet, a paper tablecloth and Lou’s full attention. Tips ×1.4 for 2 min.', 48, 1.4, 1, 120, '🦀', 'LOU’S PICK'),
      drink('cp-pitcher', 'Pitcher of Lager', 'A cold one on Sahara Ave. 🍹 for 2 min.', 16, 120),
      drink('cp-shot', 'Old Bay Bloody Mary', 'Rimmed in the good stuff. 🍹 for 90 s.', 13, 90),
      item('cp-tee', 'Merch', 'Crab Logo T-Shirt', 'A red crab on a white tee. Collectible.', 28, { collect: true, degen: [4, 'Crabfry Convert'] }),
    ],
  },
  'casbar': {
    title: 'The Casbar Lounge',
    sub: 'SAHARA Las Vegas • Craft cocktails under the gold lattice • Live jazz Thursday–Saturday',
    greeting: 'Welcome to the Casbar. Sit anywhere, the stools are bolted to a 1952 floor plan.',
    bye: 'Safe travels, Sahara cat',
    items: [
      drink('cb-old-fashioned', 'Smoked Old Fashioned', 'Under a glass dome of mesquite smoke. 🍹 for 3 min.', 19, 180, {}, 'HOUSE'),
      drink('cb-sidecar', 'Sahara Sidecar', 'Cognac, orange, a sugar rim the colour of the lattice. 🍹 for 2 min.', 17, 120),
      drink('cb-martini', 'Dirty Martini', 'Three olives, Lou eats the olives. 🍹 for 2 min.', 18, 120),
      food('cb-nuts', 'Warm Marcona Almonds', 'In a little copper bowl. Tips ×1.1 for 2 min.', 9, 1.1, 1, 120, '🥜'),
    ],
  },
  'bazaar-meat': {
    title: 'Bazaar Meat by José Andrés',
    sub: 'SAHARA Las Vegas • Wood-fired • Jamón carved at the table • The best steak on the north Strip',
    greeting: 'Bienvenido. A table for one cat? The jamón is already being carved.',
    bye: 'Hasta luego',
    items: [
      food('bm-jamon', 'Jamón Ibérico (Hand-Carved)', 'Sliced paper-thin off the leg, right at the door. Tips ×1.3 for 3 min.', 46, 1.3, 1, 180, '🥓', 'LOU’S PICK'),
      food('bm-cotton-candy', 'Foie Gras Cotton Candy', 'Spun sugar around a bite of foie. Sprint +20% for 90 s.', 14, 1, 1.2, 90, '🍥'),
      food('bm-steak', 'Wagyu Strip', 'Charred over oak, finished with a sea-salt flake. Tips ×1.5 for 2 min.', 95, 1.5, 1, 120, '🥩', 'BIG SPENDER'),
      food('bm-croquetas', 'Chicken Croquetas', 'Creamy inside, crisp outside, hot enough to singe whiskers. Sprint +15% for 2 min.', 16, 1, 1.15, 120, '🍘'),
      drink('bm-sangria', 'Red Sangria', 'A pitcher with fruit Lou fishes out. 🍹 for 2 min.', 24, 120),
    ],
  },
  'beers-bets': {
    title: 'Beers & Bets',
    sub: 'SAHARA Las Vegas • Sports book bar on the Strip • Wings • Draft towers',
    greeting: 'Beers & Bets: the Strip’s north-end sports bar. The game is on. Every game is on.',
    bye: 'Good luck out there',
    items: [
      drink('bb-lager', 'Draft Tower (96 oz)', 'A table-top tower with a tap. 🍹 for 3 min.', 38, 180, {}, 'TOWER'),
      drink('bb-seltzer', 'Hard Seltzer', 'Cold and quick. 🍹 for 90 s.', 9, 90),
      food('bb-wings', 'Wings (12)', 'Buffalo with a blue cheese dunk. Sprint +15% for 2 min.', 19, 1, 1.15, 120, '🍗'),
      food('bb-nachos', 'Sportsbook Nachos', 'A tray the size of the race-book odds board. Tips ×1.25 for 2 min.', 17, 1.25, 1, 120, '🧀'),
    ],
  },
  '800-degrees': {
    title: '800° Woodfired Kitchen',
    sub: 'SAHARA Las Vegas • Neapolitan pizza in 90 seconds • Build your own',
    greeting: '800 degrees, ninety seconds. You pick the toppings, Lou picks the cheese.',
    bye: 'Buon appetito',
    items: [
      food('800-margherita', 'Margherita Pizza', 'Fresh mozzarella, basil, a blistered crust. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🍕', 'FAST'),
      food('800-pepperoni', 'Pepperoni Pizza', 'Cup-and-char pepperoni, honey drizzle. Sprint +15% for 2 min.', 15, 1, 1.15, 120, '🍕'),
      food('800-salad', 'Arugula Salad', 'Lou eats the parmesan and leaves the leaves. Tips ×1.1 for 90 s.', 9, 1.1, 1, 90, '🥗'),
      drink('800-soda', 'Italian Soda', 'Blood orange, fizzy. Sprint +10% for 2 min.', 5, 0, { speed: 1.1, secs: 120, icon: '🥤' }),
    ],
  },
});
