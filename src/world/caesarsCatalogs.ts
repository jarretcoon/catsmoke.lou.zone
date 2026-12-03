import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for Caesars Palace's Strip side (north-b, slice 4): the forecourt cafe, the colonnade bays and the
 * Forum Shops' Strip windows. Each opens in the shared shop dialog (abcShop.ts) and pays out through the
 * same economy (shopFx.ts). Prices are rounded 2026 Strip prices; effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, degen }, tag);

const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });

export const CAESARS_CATALOGS: Record<string, ShopCatalog> = {
  'cafe-americano': cat('Cafe Americano', 'Italian coffee, gelato and panini • Terraza upstairs • Caesars Palace', 'Buongiorno! The espresso machine is older than Lou. Terraza is upstairs, with the best view of the fountains.', 'Ciao ciao', [
    item('ca-espresso', 'Coffee', 'Double Espresso', 'Dark, thick, gone in two sips. Sprint +35% for 90 s.', 5, { speed: 1.35, secs: 90, icon: '☕' }, 'LOU’S PICK'),
    item('ca-cappuccino', 'Coffee', 'Cappuccino', 'A cloud of foam and a cocoa heart. Tips ×1.15 for 90 s.', 7, { tip: 1.15, secs: 90, icon: '☕' }),
    food('ca-panino', 'Prosciutto Panino', 'Pressed, warm, salty. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🥪'),
    item('ca-gelato', 'Dessert', 'Gelato (Two Scoops)', 'Pistachio and stracciatella. Sprint +20% for 90 s.', 8, { speed: 1.2, secs: 90, icon: '🍨' }),
    drink('ca-spritz', 'Aperol Spritz (Terraza)', 'Orange, bubbly, over the fountain view. 🍹 for 2 min.', 16, 120),
  ]),
  'brioche-guy-savoy': cat('Brioche by Guy Savoy', 'Fresh pastry and coffee • Caesars Palace', 'Bonjour! The croissants come out of the oven at the top of every hour.', 'Au revoir', [
    food('br-croissant', 'Butter Croissant', 'A hundred layers, still warm. Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🥐', 'LOU’S PICK'),
    food('br-brioche', 'Brioche Toast with Jam', 'Thick, golden, sticky. Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🍞'),
    item('br-eclair', 'Pastry', 'Chocolate Éclair', 'Glossy and gone before Lou finishes licking. Sprint +20% for 60 s.', 7, { speed: 1.2, secs: 60, icon: '🍫' }),
    item('br-latte', 'Coffee', 'Café au Lait', 'Tips ×1.1 for 90 s.', 6, { tip: 1.1, secs: 90, icon: '☕' }),
  ]),
  'cleopatras-barge': cat('Cleopatra’s Barge', 'The floating lounge • Caesars Palace', 'Welcome aboard. The gold barge floats; Lou does not like that part.', 'Safe harbor', [
    drink('cb-nile', 'Queen of the Nile', 'Gin, cucumber, gold dust. 🍹 for 2 min.', 20, 120, 'SIGNATURE'),
    drink('cb-negroni', 'Negroni', 'Bitter and bright. 🍹 for 2 min.', 18, 120),
    drink('cb-champagne', 'Glass of Champagne', 'Bubbles, a gold-rimmed flute. 🍹 for 3 min.', 24, 180),
    food('cb-snack', 'Marinated Olives & Nuts', 'Something to stand on. Sprint +10% for 90 s.', 9, 1, 1.1, 90, '🫒'),
  ]),
  'caesars-sportsbook': cat('Caesars Palace Race & Sports Book', 'Every game, every screen • Caesars Palace', 'Place your bets. The wall of screens shows twelve games at once, Lou watches all of them.', 'Good luck', [
    keep('sb-parlay', 'Slips', 'Four-Team Parlay Ticket', 'Four games, one hopeful ticket. Lou chews the corner. Collectible.', 20, [8, 'Sharp']),
    keep('sb-moneyline', 'Slips', 'Moneyline Slip', 'A safe pick, a safe slip. Collectible.', 10, [4, 'Sharp']),
    drink('sb-beer', 'Draft Beer', 'In a plastic cup, cold. 🍹 for 90 s.', 9, 90),
    food('sb-nachos', 'Stadium Nachos', 'Cheese from a pump. Tips ×1.15 for 2 min.', 12, 1.15, 1, 120, '🧀'),
  ]),
  bucherer: cat('Bucherer 1888 TimeDome', 'Swiss watches and the TimeDome • The Forum Shops', 'Willkommen. The dome in the window keeps the time of eleven cities; Lou checks all of them.', 'Auf Wiedersehen', [
    keep('bu-watch', 'Watches', 'Swiss Chronograph', 'Steel and blue, ticking on a cushion. Collectible.', 8900, [30, 'Watch Collector'], 'ICON'),
    keep('bu-strap', 'Watches', 'Leather Watch Strap', 'Lou wraps it around his tail. Collectible.', 190, [8, 'Watch Collector']),
    keep('bu-box', 'Gifts', 'Watch Winder Box', 'Slowly turns for nobody. Collectible.', 640, [14, 'Watch Collector']),
  ]),
  'casa-fuente': cat('Casa Fuente', 'Cigars and a humidor lounge • The Forum Shops', 'Buenas! The humidor is kept at seventy degrees. Do not blow smoke at the wood.', 'Hasta pronto', [
    item('cf-cigar', 'Smokes', 'Hand-Rolled Churchill', 'A long, slow smoke with a gold band. Sprint +10% for 90 s.', 32, { speed: 1.1, secs: 90, icon: '🚬' }, 'LOU’S PICK'),
    keep('cf-cutter', 'Gifts', 'Gold Cigar Cutter', 'A tiny guillotine. Lou is not allowed to hold it. Collectible.', 120, [10, 'Smoke Aficionado']),
    keep('cf-case', 'Gifts', 'Leather Cigar Case', 'Holds three. Lou naps on it. Collectible.', 90, [8, 'Smoke Aficionado']),
  ]),
  baccarat: cat('Baccarat Crystal', 'French crystal and chandeliers • The Forum Shops', 'Bienvenue. Everything on the shelf is crystal. Lou, please sit down.', 'Au revoir', [
    keep('bc-flute', 'Crystal', 'Harcourt Champagne Flute', 'Lead crystal, thin as a thought. Lou taps the rim; it sings. Collectible.', 195, [14, 'Glass Slayer'], 'ICON'),
    keep('bc-tumbler', 'Crystal', 'Cut-Crystal Tumbler', 'Heavy, sparkling. Collectible.', 135, [10, 'Glass Slayer']),
    keep('bc-chandelier', 'Crystal', 'Mini Chandelier', 'Tinkles when Lou breathes. Collectible.', 2400, [24, 'Glass Slayer']),
  ]),
};

Object.assign(CATALOGS, CAESARS_CATALOGS);
