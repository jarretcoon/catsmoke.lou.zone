import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus and shelves for the Convention Center Dr strip row on the Encore self-park's Strip wall (convFront.ts):
 * Tacos El Gordo, Strip Liquor, Tacos El Pastor, Luna Lounge and the Siegel Suites office.
 * Prices are rounded 2026 Strip prices; the effects are cat logic (collectibles pay out degen points).
 */

Object.assign(CATALOGS, {
  'cv-tacos-el-gordo': {
    title: 'Tacos El Gordo',
    sub: 'Las Vegas Blvd S • Tijuana-style tacos • The line is the review',
    greeting: '¡Pásale! The line moves faster than it looks. Order the adobada.',
    bye: 'Buen provecho',
    items: [
      food('eg-adobada', 'Adobada Taco', 'Marinated pork shaved off the trompo, pineapple on top. Tips ×1.3 for 2 min.', 4.5, 1.3, 1, 120, '🌮', 'LOU’S PICK'),
      food('eg-asada', 'Carne Asada Taco', 'Grilled steak, onion and cilantro on two tortillas. Tips ×1.25 for 2 min.', 4.5, 1.25, 1, 120, '🌮'),
      food('eg-mulita', 'Mulita', 'Two tortillas, melted cheese and asada, griddled. Sprint +15% for 2 min.', 6.5, 1, 1.15, 120, '🧀'),
      food('eg-quesadilla', 'Quesadilla Gordo', 'A cheese pie the size of the plate. Tips ×1.3 for 2 min.', 10, 1.3, 1, 120, '🫓'),
      drink('eg-horchata', 'Horchata', 'Cold rice milk with cinnamon, from the big jar. 🍹 for 2 min.', 4, 120),
      drink('eg-jamaica', 'Agua de Jamaica', 'Hibiscus, sweet and tart. Sprint +10% for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '🌺' }),
    ],
  },
  'cv-strip-liquor': {
    title: 'Strip Liquor',
    sub: 'Las Vegas Blvd S • Beer • Wine • Spirits • Lottery • Open late',
    greeting: 'Cold ones are in the back. No, the cat can’t have the lottery.',
    bye: 'Drink responsibly',
    items: [
      drink('sl-tallboy', 'Tallboy Lager', 'A silver can, ice cold. 🍹 for 2 min.', 4, 120),
      drink('sl-mini', 'Mini Whiskey (Pocket)', 'A shooter-size bottle for the walk to the hotel. 🍹 for 3 min.', 7, 180, {}, 'ROAD PACK'),
      drink('sl-water', 'Ice-Cold Water', 'The cheapest thing in the store. Sprint +10% for 90 s.', 2, 0, { speed: 1.1, secs: 90, icon: '💧' }),
      item('sl-chips', 'Snacks', 'Hot Chips Bag', 'Red dust everywhere. Collectible.', 4, { collect: true, degen: [2, 'Red Fingers'] }),
      item('sl-lotto', 'Merch', 'Quick-Pick Lottery Ticket', 'Lou is certain it is the one. Collectible.', 2, { collect: true, degen: [4, 'Quick Pick Lou'] }, 'LUCKY'),
      item('sl-lighter', 'Merch', 'Souvenir Lighter', 'A flame and a skyline. Collectible.', 3, { collect: true, degen: [2, 'Strip Lighter'] }),
    ],
  },
  'cv-tacos-el-pastor': {
    title: 'Tacos El Pastor',
    sub: 'Las Vegas Blvd S • Al pastor off the spit • Open until 3 a.m.',
    greeting: 'Hola. The pineapple is on the spit. Take two.',
    bye: 'Gracias, amigo',
    items: [
      food('ep-pastor', 'Al Pastor Taco', 'Pork off the trompo with a slice of pineapple. Tips ×1.3 for 2 min.', 4, 1.3, 1, 120, '🌮', 'HOUSE'),
      food('ep-burrito', 'Burrito Pastor', 'A foil-wrapped brick with rice and beans. Tips ×1.35 for 2 min.', 12, 1.35, 1, 120, '🌯'),
      food('ep-torta', 'Torta Asada', 'Steak, avocado and a telera roll. Sprint +15% for 2 min.', 11, 1, 1.15, 120, '🥪'),
      drink('ep-limonada', 'Limonada', 'Fresh lime and a lot of ice. Sprint +10% for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '🍋' }),
    ],
  },
  'cv-luna-lounge': {
    title: 'Luna Lounge',
    sub: 'Las Vegas Blvd S • Dive bar • Cold beer • Video poker • Karaoke at ten',
    greeting: 'Sit anywhere. The jukebox is mostly Fleetwood Mac. The bartender is mostly asleep.',
    bye: 'Last call is never',
    items: [
      drink('lu-draft', 'Pint of Draft', 'Whatever the tap says. 🍹 for 2 min.', 6, 120, {}, 'HOUSE'),
      drink('lu-shot', 'Well Shot', 'The cheapest bad decision on the block. 🍹 for 3 min.', 5, 180),
      drink('lu-bloody', 'Bloody Mary', 'Pepperoncini garnish and a straw. 🍹 for 3 min.', 9, 180),
      food('lu-wings', 'Basket of Wings', 'Buffalo, ranch on the side. Tips ×1.25 for 2 min.', 12, 1.25, 1, 120, '🍗'),
      item('lu-coaster', 'Merch', 'Luna Lounge Coaster', 'A crescent moon in felt-tip. Collectible.', 0, { collect: true, degen: [2, 'Moon Cat'] }, 'FREE'),
    ],
  },
  'cv-siegel-suites': {
    title: 'Siegel Suites',
    sub: 'Las Vegas Blvd S • Extended-stay suites • Weekly rates • Rita Suites next door',
    greeting: 'Front desk. Weekly or monthly? Pets are fine if they’re quiet. Lou is not quiet.',
    bye: 'Check-out is at eleven',
    items: [
      item('ss-key', 'Merch', 'Room Key (Plastic)', 'Number 214. The 4 is missing off the door. Collectible.', 0, { collect: true, degen: [3, 'Key Collector'] }, 'FREE'),
      item('ss-soap', 'Merch', 'Tiny Soap Bar', 'Smells like a different century. Collectible.', 1, { collect: true, degen: [2, 'Squeaky Clean'] }),
      item('ss-map', 'Merch', 'Laminated Strip Map', 'Someone circled a buffet. Collectible.', 1, { collect: true, degen: [2, 'Map Reader'] }),
      drink('ss-coffee', 'Lobby Coffee', 'It has been on since the morning. Sprint +10% for 90 s.', 0, 0, { speed: 1.1, secs: 90, icon: '☕' }, 'FREE'),
    ],
  },
});
