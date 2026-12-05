import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the four Park MGM restaurants that had a name on the Strip's directory board and no door: Best Friend
 * and La La Noodle (serving windows on the casino's south wall, facing The Park) and Toscana Ristorante & Bar and
 * La Pizza e La Pasta (the two Eataly Las Vegas restaurants, on Eataly's west face). Names and cuisines from the
 * Park MGM dining list (parkmgm.mgmresorts.com, checked 12-05). Same shop dialog and economy as the other Strip
 * shops; prices are rounded 2026 Strip prices, the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'pmgm-best-friend': {
    title: 'Best Friend',
    sub: 'Park MGM • Roy Choi’s Korean-American restaurant: tacos, rice and barbecue',
    greeting: 'Welcome in, friend. The short rib is the move. Lou is already staring at the grill.',
    bye: 'See you, best friend',
    items: [
      food('bf-tacos', 'Tacos', 'Kogi Short Rib Tacos', 'Three small tacos, kimchi slaw, salsa roja. Tips ×1.2 for 2 min.', 18, 1.2, 1, 120, '🌮', 'ROY CHOI'),
      food('bf-shrimp', 'Plates', 'Slippery Shrimp', 'Fried shrimp in a sweet, spicy glaze. Tips ×1.3 for 3 min.', 24, 1.3, 1, 180, '🍤'),
      food('bf-kimchi', 'Plates', 'Kimchi Fried Rice', 'Crispy rice, a fried egg on top. Sprint +10% for 90 s.', 17, 1, 1.1, 90, '🍚'),
      food('bf-bbq', 'Grill', 'Korean BBQ Short Rib', 'Grilled and cut at the table with scissors. Tips ×1.5 for 4 min.', 48, 1.5, 0.95, 240, '🥩'),
      drink('bf-soju', 'Soju Cocktail', 'Soju, yuzu, a little fizz. 🍹 for 2 min.', 15, 120),
    ],
  },
  'pmgm-la-la-noodle': {
    title: 'La La Noodle',
    sub: 'Park MGM • noodles, dumplings and soup, pulled and served fast',
    greeting: 'Noodles? Noodles. Pick one and sit anywhere.',
    bye: 'Slurp responsibly',
    items: [
      food('ln-dandan', 'Noodles', 'Dan Dan Noodles', 'Chili oil, minced pork, a hum of Sichuan pepper. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍜', 'HOUSE FAVORITE'),
      food('ln-garlic', 'Noodles', 'Garlic Noodles', 'Buttery, garlicky, gone in a minute. Sprint +10% for 90 s.', 15, 1, 1.1, 90, '🍝'),
      food('ln-beef', 'Soup', 'Braised Beef Noodle Soup', 'Slow-braised beef, a deep broth, a long noodle. Tips ×1.3 for 3 min.', 19, 1.3, 1, 180, '🍲'),
      food('ln-dumplings', 'Dumplings', 'Pork & Chive Dumplings', 'Six, pan-fried, with a dipping sauce. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🥟'),
      item('ln-tea', 'Drinks', 'Iced Jasmine Tea', 'Cold and floral. A little faster for 60 s.', 5, { speed: 1.1, secs: 60, icon: '🍵' }),
    ],
  },
  'pmgm-la-pizza': {
    title: 'La Pizza e La Pasta',
    sub: 'Eataly Las Vegas • wood-fired Neapolitan pizza and fresh pasta, rolled in-house',
    greeting: 'Buonasera. The pizza comes out of the oven in ninety seconds. Lou can wait that long.',
    bye: 'Buon appetito',
    items: [
      food('lp-margherita', 'Pizza', 'Pizza Margherita', 'San Marzano tomato, fior di latte, basil. Tips ×1.2 for 2 min.', 20, 1.2, 1, 120, '🍕', 'WOOD-FIRED'),
      food('lp-diavola', 'Pizza', 'Pizza Diavola', 'Spicy salame, chili, mozzarella. Tips ×1.3 for 3 min.', 23, 1.3, 1, 180, '🍕'),
      food('lp-carbonara', 'Pasta', 'Spaghetti alla Carbonara', 'Guanciale, egg yolk, a lot of pepper. Tips ×1.3 for 3 min.', 26, 1.3, 1, 180, '🍝'),
      food('lp-tiramisu', 'Dessert', 'Tiramisù', 'Espresso, mascarpone, cocoa. Sprint +10% for 90 s.', 12, 1, 1.1, 90, '🍰'),
      drink('lp-spritz', 'Aperol Spritz', 'Bitter orange and a slice of orange. 🍹 for 2 min.', 14, 120),
    ],
  },
  'pmgm-toscana': {
    title: 'Toscana Ristorante & Bar',
    sub: 'Eataly Las Vegas • Tuscan cooking, Florentine steak and a wine list to match',
    greeting: 'Benvenuti. The steak is Florentine, the wine is Chianti, and Lou may sit on the chair.',
    bye: 'A presto',
    items: [
      food('ts-bistecca', 'Secondi', 'Bistecca alla Fiorentina', 'A thick T-bone grilled rare, rosemary and sea salt. Tips ×1.5 for 4 min.', 92, 1.5, 0.95, 240, '🥩', 'THE ONE'),
      food('ts-pappardelle', 'Pasta', 'Pappardelle al Ragù', 'Wide ribbons, slow-cooked wild boar ragù. Tips ×1.3 for 3 min.', 29, 1.3, 1, 180, '🍝'),
      food('ts-ribollita', 'Antipasti', 'Ribollita', 'Tuscan bean and bread soup, warm and thick. Sprint +10% for 90 s.', 14, 1, 1.1, 90, '🍲'),
      food('ts-pannacotta', 'Dolci', 'Panna Cotta', 'Vanilla cream with berries. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🍮'),
      drink('ts-chianti', 'Chianti Classico', 'A glass of Sangiovese from the hills. 🍹 for 3 min.', 16, 180),
    ],
  },
});
