/** What the Sphere's bars sell: the lines on a bar's board (signs.ts) are the lines on its menu. */
import type { AbcItem } from '../../../abcShop';
import { CATALOGS } from '../../../shopCatalogs.ts';

const drink = (id: string, name: string, desc: string, price: number, buzz: number): AbcItem => ({ id: `sph-${id}`, cat: 'Drinks', name, desc, price, fx: { buzz } });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string): AbcItem => ({ id: `sph-${id}`, cat: 'Food', name, desc, price, fx: { tip, speed, secs, icon } });

export const MENU: Record<string, AbcItem> = {
  'Iced tea': food('tea', 'Iced Tea', 'Cold and brown. Speed ×1.05 for 90 s.', 7, 1, 1.05, 90, '🧊'),
  Lemonade: food('lemonade', 'Lemonade', 'In a cup with a dome for a lid. Speed ×1.1 for 60 s.', 8, 1, 1.1, 60, '🍋'),
  'Agua fresca': food('agua', 'Agua Fresca', 'Watermelon tonight. Speed ×1.1 for 90 s.', 9, 1, 1.1, 90, '🍉'),
  'Soft drinks': food('soda', 'Soft Drink', 'The bubbles go up his nose. Speed ×1.1 for 60 s.', 7, 1, 1.1, 60, '🥤'),
  'Blue Dome': drink('blue', 'Blue Dome', 'It glows a little. 🍹 for 4 min.', 19, 240),
  'Zero Gravity': drink('zero', 'Zero Gravity', 'Served in a cup that will not tip over. 🍹 for 3 min.', 18, 180),
  'Draft beer': drink('draft', 'Draft Beer', 'Cold, with a lid for the stairs. 🍹 for 90 s.', 16, 90),
  Pretzel: food('pretzel', 'Pretzel', 'As big as Lou, with cheese. Tips ×1.1 for 90 s.', 11, 1.1, 1, 90, '🥨'),
  Popcorn: food('popcorn', 'Popcorn', 'The big tub. Tips ×1.1 for 2 min.', 13, 1.1, 1, 120, '🍿'),
  'Hot dog': food('dog', 'Hot Dog', 'He takes the sausage and leaves the bun. Tips ×1.15 for 2 min.', 14, 1.15, 1, 120, '🌭'),
  Nachos: food('nachos', 'Nachos', 'With everything. Tips ×1.15 for 2 min.', 15, 1.15, 1, 120, '🧀'),
  'Chicken tenders': food('tenders', 'Chicken Tenders', 'Four of them. Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🍗'),
  Fries: food('fries', 'Fries', 'Hot, and salted for a crowd. Tips ×1.1 for 90 s.', 10, 1.1, 1, 90, '🍟'),
  'Cheese slice': food('cheese', 'Cheese Slice', 'Wider than its plate. Tips ×1.15 for 2 min.', 13, 1.15, 1, 120, '🍕'),
  'Pepperoni slice': food('pepperoni', 'Pepperoni Slice', 'He counts the pepperoni first. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🍕'),
  Tacos: food('tacos', 'Two Tacos', 'Carne asada, no onions for the cat. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🌮'),
  Churros: food('churros', 'Churros', 'Warm, in a paper cone. Speed ×1.1 for 90 s.', 11, 1, 1.1, 90, '🍩'),
};

export function barCatalog(id: string, title: string, list: readonly string[]): string {
  const key = `sphere-${id}`;
  CATALOGS[key] ??= {
    title,
    sub: 'The Sphere • take it to your seat',
    greeting: 'What can I get you? The show starts when you sit down.',
    bye: 'Enjoy the show',
    items: list.map((n) => {
      if (!MENU[n]) throw new Error(`Sphere: no ${n} on the menu`);
      return MENU[n];
    }),
  };
  return key;
}
