import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Flamingo's Strip frontage (north-b, slice 5): the walk-up counters on the podium and
 * the Wine & Spirits at the Vanderpump seam. Each opens in the shared shop dialog (abcShop.ts) and pays
 * out through the same economy (shopFx.ts). Prices are rounded 2026 Strip prices; effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, degen }, tag);

const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });

export const FLAMINGO_CATALOGS: Record<string, ShopCatalog> = {
  'havana-1957': cat('Havana 1957', 'Cuban kitchen and mojito bar • Flamingo, on the Strip', 'Bienvenido! The band is warming up and the mojitos are muddled to order.', 'Hasta luego', [
    food('hv-ropa', 'Ropa Vieja', 'Shredded flank steak in a sofrito stew, rice and black beans. Tips ×1.35 for 3 min.', 26, 1.35, 1, 180, '🍛', 'LOU’S PICK'),
    food('hv-cubano', 'Cubano Sandwich', 'Roast pork, ham, Swiss and pickles, pressed flat. Sprint +15% for 2 min.', 18, 1, 1.15, 120, '🥪'),
    food('hv-plantain', 'Tostones with Mojo', 'Twice-fried plantain coins. Lou eats the garlic dip with his paw. Sprint +10% for 90 s.', 10, 1, 1.1, 90, '🍌'),
    item('hv-tres', 'Dessert', 'Tres Leches', 'Soaked in three milks. Lou approves of all three. Tips ×1.15 for 90 s.', 11, { tip: 1.15, secs: 90, icon: '🍰' }),
    drink('hv-mojito', 'Classic Mojito', 'Mint, lime, rum, cracked ice. 🍹 for 2 min.', 15, 120, 'SIGNATURE'),
    drink('hv-daiquiri', 'Frozen Daiquiri (Strawberry)', 'Pink as the building. 🍹 for 2 min.', 14, 120),
  ]),
  cortadito: cat('Cortadito Coffee House', 'Cuban coffee, pastelitos and a window • Flamingo', 'Hola! One cortadito, ready in forty seconds. Lou is already shaking.', 'Gracias, amigo', [
    item('co-cortadito', 'Coffee', 'Cortadito', 'A tiny espresso cut with steamed milk and sugar. Sprint +30% for 90 s.', 4, { speed: 1.3, secs: 90, icon: '☕' }, 'LOU’S PICK'),
    item('co-cafecito', 'Coffee', 'Cafecito Colada (to share)', 'Four little cups of sweet Cuban espresso. Sprint +40% for 60 s.', 5, { speed: 1.4, secs: 60, icon: '☕' }),
    food('co-pastelito', 'Guava & Cheese Pastelito', 'Flaky, sticky, gone in two bites. Sprint +15% for 90 s.', 4, 1, 1.15, 90, '🥐'),
    food('co-medianoche', 'Medianoche Sandwich', 'Sweet bread, pork, Swiss. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🥪'),
  ]),
  'bonannos-pizzeria': cat('Bonanno’s New York Pizzeria', 'Slices by the foot • Flamingo, on the Strip', 'Yo! Slice or a whole pie? Folded, not forked.', 'Fuhgeddaboudit', [
    food('bn-cheese', 'Cheese Slice (Giant)', 'A foot of pizza on a paper plate. Tips ×1.25 for 2 min.', 7, 1.25, 1, 120, '🍕', 'LOU’S PICK'),
    food('bn-pepperoni', 'Pepperoni Slice', 'The grease collects in the fold. Sprint +15% for 2 min.', 8, 1, 1.15, 120, '🍕'),
    food('bn-knots', 'Garlic Knots (6)', 'Warm, buttered, aggressive. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🥨'),
    drink('bn-soda', 'Cold Can of Soda', 'Out of the ice bin. No buzz, just fizz.', 3, 0),
  ]),
  'pan-asian-express': cat('Pan Asian Express', 'Wok-fried plates and noodle boxes • Flamingo', 'Welcome! Pick a combo, we box it hot. Chopsticks in the bag.', 'Enjoy, thank you', [
    food('pa-orange', 'Orange Chicken Combo', 'Crisp chicken in a sticky glaze over fried rice. Tips ×1.25 for 2 min.', 14, 1.25, 1, 120, '🍊', 'LOU’S PICK'),
    food('pa-lomein', 'Chicken Lo Mein Box', 'Noodles, cabbage, a bit of wok smoke. Sprint +15% for 2 min.', 13, 1, 1.15, 120, '🍜'),
    food('pa-rolls', 'Spring Rolls (4)', 'Crisp and hot. Lou dips each one twice. Sprint +10% for 90 s.', 7, 1, 1.1, 90, '🥟'),
    drink('pa-tea', 'Iced Jasmine Tea', 'Cold, lightly sweet. No buzz, just calm.', 4, 0),
  ]),
  'la-subs-salads': cat('La Subs & Salads', 'Hot and cold subs, big salads • Flamingo', 'Hey there! Six-inch or footlong? Everything is built to order.', 'Have a good one', [
    food('ls-italian', 'Italian Footlong', 'Salami, capicola, provolone, hot peppers. Tips ×1.25 for 3 min.', 14, 1.25, 1, 180, '🥖', 'LOU’S PICK'),
    food('ls-turkey', 'Turkey Club Sub', 'Bacon, lettuce, tomato, mayo. Tips ×1.15 for 2 min.', 12, 1.15, 1, 120, '🥪'),
    food('ls-salad', 'Chopped Chicken Salad', 'Crunchy and, for a salad, quite satisfying. Sprint +10% for 90 s.', 12, 1, 1.1, 90, '🥗'),
    drink('ls-lemonade', 'Fresh Lemonade', 'Tart, cold, in a tall cup. No buzz.', 4, 0),
  ]),
  'coltan-electronics': cat('Coltan Electronics', 'Chargers, earbuds and cases • Flamingo Strip level', 'Dead phone? We have every cable, every case, every charger. Five minutes, five dollars.', 'Stay charged', [
    keep('ce-charger', 'Chargers', 'Fast Wall Charger', 'A tiny brick that saves the night. Lou chews the cord at once. Collectible.', 29, [8, 'Gadget Cat']),
    keep('ce-buds', 'Audio', 'Wireless Earbuds', 'They fit a human. Lou has them on his whiskers. Collectible.', 49, [10, 'Gadget Cat'], 'LOU’S PICK'),
    keep('ce-case', 'Cases', 'Pink Flamingo Phone Case', 'Shock-proof. Pink. Very Flamingo. Collectible.', 22, [6, 'Gadget Cat']),
    keep('ce-stick', 'Gadgets', 'Selfie Stick', 'Lou in front of the neon sign, thirty times. Collectible.', 15, [5, 'Selfie Cat']),
  ]),
  'flamingo-wine-spirits': cat('Flamingo Wine & Spirits', 'Cold drinks, spirits and souvenirs • Flamingo, Strip side', 'Come on in. Cold beer, frozen daiquiris, a wall of tequila. IDs, Lou.', 'Stay pink', [
    drink('fw-daiquiri', 'Pink Frozen Daiquiri To-Go', 'Pink slush in a flamingo cup. Walk-friendly. 🍹 for 2 min.', 14, 120, 'LOU’S PICK'),
    drink('fw-seltzer', 'Hard Seltzer (Tall Can)', 'Out of the back cooler. 🍹 for 90 s.', 6, 90),
    drink('fw-tequila', 'Mini Tequila', 'A pocket-sized pour. 🍹 for 2 min.', 9, 120),
    item('fw-cig', 'Smokes', 'Pack of Lights', 'The counter pack, behind the glass. Sprint +10% for 60 s.', 11, { speed: 1.1, secs: 60, icon: '🚬' }),
    keep('fw-shades', 'Souvenirs', 'Pink Flamingo Sunglasses', 'Heart lenses, pink frames. Swag.', 12),
  ]),
  'x-burlesque': cat('X Burlesque', 'Adult revue at the Flamingo Showroom • 18+', 'Welcome to X Burlesque. Tickets are for the house tonight; Lou sits in the aisle.', 'Enjoy the show', [
    keep('xb-ga', 'Tickets', 'General Admission Ticket', 'One seat to the revue, with a free souvenir drink. Collectible.', 65, [10, 'Showgoer']),
    keep('xb-vip', 'Tickets', 'VIP Booth Ticket', 'A booth near the stage, bottle on ice. Collectible.', 130, [16, 'Showgoer'], 'VIP'),
    keep('xb-poster', 'Souvenirs', 'Show Poster', 'Pink, glossy, a little much for the bedroom wall. Collectible.', 20, [6, 'Showgoer']),
  ]),
};

Object.assign(CATALOGS, FLAMINGO_CATALOGS);
