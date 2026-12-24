import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* What the Las Vegas Festival Grounds sell on a show night (heroFestival.district.ts): the grill, the sweets, the tacos and the merchandise counter. */
const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Merch', name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon });
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });

CATALOGS['fest-grill'] = {
  title: 'Hot Off the Grill',
  sub: 'Las Vegas Festival Grounds • hot dogs, corn and fries',
  greeting: 'Festival prices, buddy. The hot dog is nine dollars and the regret is free.',
  bye: 'Napkins are on the left',
  items: [
    food('fest-dog', 'Festival Hot Dog', 'Too long for the bun. Tips ×1.3 for 2.5 min.', 9, 1.3, 1, 150, '🌭'),
    food('fest-corn', 'Grilled Corn', 'Butter, salt, and most of it in his whiskers. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🌽'),
    food('fest-fries', 'Loaded Fries', 'Cheese, bacon, no plan. Sprint +10% for 2 min.', 12, 1, 1.1, 120, '🍟'),
  ],
};
CATALOGS['fest-sweets'] = {
  title: 'Sugar Shack',
  sub: 'Las Vegas Festival Grounds • funnel cake, cotton candy, lemonade',
  greeting: 'Cotton candy? It will stick to all of you.',
  bye: 'Mind the powdered sugar',
  items: [
    food('fest-funnel', 'Funnel Cake', 'Fried batter under a snowfall of sugar. Sprint +10% for 90 s.', 11, 1, 1.1, 90, '🥞'),
    food('fest-cotton', 'Cotton Candy', 'Pink, bigger than his head. Sprint +15% for 60 s.', 8, 1, 1.15, 60, '🍬'),
    drink('fest-lemonade', 'Shaken Lemonade', 'Sour, cold, and the cup is a keepsake. 🍹 for 45 s.', 9, 45),
  ],
};
CATALOGS['fest-tacos'] = {
  title: 'Taco Cat',
  sub: 'Las Vegas Festival Grounds • three tacos and a salsa warning',
  greeting: 'Taco Cat is the same both ways. So is our red salsa.',
  bye: 'You were warned about the red one',
  items: [
    food('fest-taco-asada', 'Three Carne Asada Tacos', 'Onion, cilantro, lime. Tips ×1.4 for 2.5 min.', 14, 1.4, 1, 150, '🌮'),
    food('fest-taco-fish', 'Three Fish Tacos', 'He asked twice if it was fish. Tips ×1.5 for 2 min.', 15, 1.5, 1, 120, '🐟'),
    drink('fest-horchata', 'Horchata', 'Rice, cinnamon, ice. 🍹 for 30 s.', 6, 30),
  ],
};
CATALOGS['fest-merch'] = {
  title: 'Festival Merch',
  sub: 'Las Vegas Festival Grounds • tour shirts, wristbands, posters',
  greeting: 'Shirts run big. Everything runs big next to him.',
  bye: 'Enjoy the show',
  items: [
    gear('fest-shirt', 'Tour Shirt', 'Every date on the back is Las Vegas. Collectible.', 45, [3, 'I Was There']),
    gear('fest-band', 'VIP Wristband', 'It gets him past nobody. Collectible.', 20),
    gear('fest-poster', 'Screen-Printed Poster', 'Numbered, 7 of 200, slightly chewed. Collectible.', 30),
    gear('fest-stick', 'Glow Stick', 'It moved, so he hit it. Collectible.', 5),
  ],
};
