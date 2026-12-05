import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Greenwich Village storefronts inside New York-New York (nynyShops.ts): the eight brick fronts round
 * the walls and Greenberg's Deli at the Village Deli counter. The names are the tenants New York-New York lists
 * (newyorknewyork.mgmresorts.com, checked 12-05): Gallagher's Steakhouse, Gonzalez y Gonzalez, 48th and Crepe,
 * Greenberg's Deli, Coyote Ugly, Nathan's Hot Dogs, Stupidiotic and Swatch; Starbucks reuses the Strip's menu.
 * Same shop dialog and economy as the other Strip shops; prices are rounded 2026 Strip prices, the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'nyny-gallaghers': {
    title: "Gallagher's Steakhouse",
    sub: 'New York-New York • dry-aged beef and fresh seafood, a New York original since 1927',
    greeting: 'Good evening. The beef is aged in the glass room you walked past. Lou has been looking at it for a while.',
    bye: 'Mind the step',
    items: [
      food('ng-ribeye', 'Steaks', 'Dry-Aged Bone-In Rib Eye', 'Aged in the glass room, cooked on a hot grate. Tips ×1.5 for 4 min, but he walks like he ate a rock.', 92, 1.5, 0.95, 240, '🥩', 'SINCE 1927'),
      food('ng-shrimp', 'Starters', 'Colossal Shrimp Cocktail', 'Four shrimp the size of Lou. Tips ×1.2 for 2 min.', 28, 1.2, 1, 120, '🍤'),
      food('ng-spinach', 'Sides', 'Creamed Spinach', 'A small iron pot, still bubbling. Sprint +5% for 90 s.', 14, 1, 1.05, 90, '🥬'),
      food('ng-cheesecake', 'Dessert', 'New York Cheesecake', 'A wedge with a strawberry on it. Tips ×1.2 for 2 min.', 15, 1.2, 1, 120, '🍰'),
      drink('ng-oldfash', 'Old Fashioned', 'Bourbon, bitters, an orange peel. 🍹 for 2 min.', 19, 120),
    ],
  },
  'nyny-coyote-ugly': {
    title: 'Coyote Ugly Saloon',
    sub: 'New York-New York • the most famous bar on the planet, live on the bar from 9:30 pm',
    greeting: 'Welcome to Coyote Ugly! Sit down, drink up, and do not touch the bar tops unless you are invited.',
    bye: 'Howl at the door',
    items: [
      drink('cu-draft', 'Draft Beer', 'A pint of whatever is on the tap. 🍹 for 90 s.', 9, 90),
      drink('cu-shot', 'Tequila Shot', 'With a salt rim and a lime wedge. 🍹 for 2 min.', 12, 120),
      drink('cu-jackcoke', 'Jack & Coke', 'Tall and strong. 🍹 for 3 min.', 14, 180),
      drink('cu-bucket', 'Bucket of Beers', 'Five bottles on ice. 🍹 for 4 min, sprint −5% (the floor is sticky).', 36, 240, { speed: 0.95, secs: 240, icon: '🍺' }),
      gear('cu-tank', 'Souvenirs', 'Coyote Ugly Tank Top', 'Black, with the howling coyote. Collectible.', 28, [5, 'Souvenir Hoarder']),
    ],
  },
  'nyny-nathans': {
    title: "Nathan's Famous",
    sub: 'New York-New York • hot dogs and crinkle-cut fries, the Coney Island way',
    greeting: 'Dog? Fries? A lemonade the size of your head? Next!',
    bye: 'Enjoy the dog',
    items: [
      food('nf-dog', 'Hot Dogs', "Nathan's Famous Hot Dog", 'Snap on the first bite, mustard on the second. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🌭', 'CONEY ISLAND'),
      food('nf-cheesedog', 'Hot Dogs', 'Chili Cheese Dog', 'Chili, melted cheese, a fork you will not use. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🌭'),
      food('nf-fries', 'Sides', 'Crinkle-Cut Fries', 'A paper boat of them. Sprint +10% for 90 s.', 7, 1, 1.1, 90, '🍟'),
      food('nf-burger', 'Burgers', 'Cheeseburger', 'Griddled, American cheese, a pickle. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🍔'),
      item('nf-lemonade', 'Drinks', 'Fresh Lemonade', 'Cold, sweet, loud. A little faster for 60 s.', 5, { speed: 1.1, secs: 60, icon: '🍋' }),
    ],
  },
  'nyny-crepe': {
    title: '48th & Crepe',
    sub: 'New York-New York • sweet and savory crepes, a quick bite in the Village',
    greeting: 'Sweet or savory? The Nutella one is the answer.',
    bye: 'Bon appétit, Lou',
    items: [
      food('nc-nutella', 'Sweet', 'Nutella & Banana Crepe', 'Folded in a paper cone. Tips ×1.2 for 2 min.', 11, 1.2, 1, 120, '🥞', 'HOUSE FAVORITE'),
      food('nc-strawberry', 'Sweet', 'Strawberry Cream Crepe', 'Whipped cream and a drift of powdered sugar. Sprint +10% for 90 s.', 11, 1, 1.1, 90, '🍓'),
      food('nc-ham', 'Savory', 'Ham & Swiss Crepe', 'Hot, with a little Dijon. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🥪'),
      item('nc-coffee', 'Drinks', 'Drip Coffee', 'Hot and strong. A little faster for 60 s.', 4, { speed: 1.1, secs: 60, icon: '☕' }),
    ],
  },
  'nyny-gonzalez': {
    title: 'Gonzalez y Gonzalez',
    sub: 'New York-New York • spicy Southwestern fare and a tequila bar',
    greeting: 'Hola! Chips and salsa are on the house. The margaritas are not.',
    bye: 'Adiós, amigo',
    items: [
      food('gg-fajita', 'Plates', 'Sizzling Chicken Fajitas', 'It arrives sizzling and everyone looks. Tips ×1.3 for 3 min.', 26, 1.3, 1, 180, '🌮', 'SIZZLING'),
      food('gg-enchilada', 'Plates', 'Cheese Enchilada Plate', 'Red sauce, rice, beans. Tips ×1.2 for 2 min.', 19, 1.2, 1, 120, '🌯'),
      food('gg-chips', 'Starters', 'Chips & Guacamole', 'Lou gets his whole face in the bowl. Sprint +10% for 90 s.', 12, 1, 1.1, 90, '🥑'),
      drink('gg-marg', 'House Margarita', 'On the rocks, salt rim. 🍹 for 2 min.', 14, 120),
      drink('gg-tequila', 'Tequila Flight', 'Three small pours from the wall of bottles. 🍹 for 4 min.', 24, 240),
    ],
  },
  'nyny-stupidiotic': {
    title: 'Stupidiotic',
    sub: 'New York-New York • silly gifts, funny shirts and kitchen things you do not need',
    greeting: 'Browse all you want. Nothing here is useful and everything is funny.',
    bye: 'Come back when you need nothing',
    items: [
      gear('si-tee', 'Funny Shirts', 'Funny Slogan T-Shirt', 'Says something rude about cats. Lou approves. Collectible.', 24, [5, 'Souvenir Hoarder']),
      gear('si-mug', 'Kitchen', 'Novelty Coffee Mug', 'A mug shaped like a mug that is shaped like a boot. Collectible.', 16),
      gear('si-apron', 'Kitchen', 'Rude Apron', 'Kiss the cook, or do not. Collectible.', 22),
      gear('si-socks', 'Gifts', 'Pair of Loud Socks', 'Tacos on one, tacos on the other. Collectible.', 14),
      gear('si-sticker', 'Gifts', 'Vegas Sticker Pack', 'Twelve stickers, none of them accurate. Collectible.', 8),
    ],
  },
  'nyny-swatch': {
    title: 'Swatch',
    sub: 'New York-New York • Swiss plastic and bioceramic watches, 3790 S Las Vegas Blvd',
    greeting: 'Welcome to Swatch. All of them tell the time. Some of them tell it in colors.',
    bye: 'On time, always',
    items: [
      gear('sw-originals', 'Watches', 'Swatch Originals Gent', 'Bold case, plastic strap, a second hand. Collectible.', 85, [8, 'Souvenir Hoarder']),
      gear('sw-sistem51', 'Watches', 'Sistem51 Irony', 'Automatic, 51 parts, one screw. Collectible.', 195, [10, 'High Roller']),
      gear('sw-bioceramic', 'Watches', 'Bioceramic Mission to Mars', 'The pocket-watch-meets-planet one. Collectible.', 285, [12, 'High Roller']),
      gear('sw-strap', 'Straps', 'Spare Silicone Strap', 'Pink, because Lou wanted it. Collectible.', 30),
    ],
  },
  'nyny-greenbergs': {
    title: "Greenberg's Deli",
    sub: 'New York-New York • Village Street Eateries • breakfast, lunch and dinner, deli style',
    greeting: 'What can I get you? Pastrami is the answer, whatever the question was.',
    bye: 'Eat, eat',
    items: [
      food('gb-pastrami', 'Sandwiches', 'Pastrami on Rye', 'Hand-cut, mustard, a pickle on the side. Tips ×1.4 for 3 min.', 19, 1.4, 1, 180, '🥪', 'THE ONE'),
      food('gb-reuben', 'Sandwiches', 'Reuben', 'Corned beef, kraut, Swiss, Russian dressing. Tips ×1.3 for 3 min.', 18, 1.3, 1, 180, '🥪'),
      food('gb-lox', 'Breakfast', 'Bagel with Lox', 'Cream cheese, capers, red onion. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🥯'),
      food('gb-matzo', 'Soup', 'Matzo Ball Soup', 'A cup of golden broth and one large ball. Sprint +10% for 90 s.', 9, 1, 1.1, 90, '🍲'),
      item('gb-eggcream', 'Drinks', 'Chocolate Egg Cream', 'No egg, no cream, a glass of fizz. A little faster for 60 s.', 5, { speed: 1.1, secs: 60, icon: '🥛' }),
      food('gb-cookie', 'Dessert', 'Black & White Cookie', 'Half vanilla, half chocolate, the size of a plate. Sprint +10% for 90 s.', 5, 1, 1.1, 90, '🍪'),
    ],
  },
});
