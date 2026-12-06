import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the four restaurants on Harmon Corner's upper floors (harmonUpstairs.ts): Rainforest Cafe, Bubba Gump Shrimp Co.,
 * Sugar Factory and Nacho Daddy. Their dishes are the ones on the restaurants' own 2026 menus; prices are rounded 2026 Strip
 * prices, the effects are cat logic. Same shop dialog and economy as the other Strip shops.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'harmon-rainforest-cafe': {
    title: 'Rainforest Cafe',
    sub: 'Harmon Corner, upstairs • waterfalls, thunderstorms and the Volcano',
    greeting: 'Welcome to the Rainforest. The thunderstorm comes on by itself and the gorillas are not for hire.',
    bye: 'Come back soon, explorer',
    items: [
      food('hcu-rf-chilaquiles', 'Breakfast', 'Chilaquiles', 'Red or green salsa, crisp chips, cheese and two eggs your way. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍳'),
      food('hcu-rf-waffles', 'Breakfast', 'Hot Honey Chicken & Waffles', 'Belgian-style waffles, strawberries, jalapeños and maple syrup. Tips ×1.3 for 3 min.', 18, 1.3, 1, 180, '🧇', 'BREAKFAST DAILY'),
      food('hcu-rf-rasta', 'Mains', 'Rasta Pasta', 'Chicken and shrimp in a spicy cream sauce. Tips ×1.3 for 3 min.', 28, 1.3, 1, 180, '🍝'),
      food('hcu-rf-bones', 'Mains', 'Mojo Bones', 'A rack of ribs, glazed and sticky. Tips ×1.5 for 4 min.', 34, 1.5, 0.95, 240, '🍖'),
      food('hcu-rf-volcano', 'Dessert', 'The Volcano', 'Brownie, ice cream and fudge that erupts at the table. Tips ×1.4 for 3 min.', 24, 1.4, 1, 180, '🌋', 'VOLCANO'),
      drink('hcu-rf-tropical', 'Frozen Tropical Cocktail', 'A paper umbrella and a lot of fruit. 🍹 for 3 min.', 15, 180),
      gear('hcu-rf-plush', 'Retail Village', 'Cha! Cha! the Monkey Plush', 'The rainforest’s mascot, cuddle size. Collectible.', 30, [5, 'Jungle Collector']),
    ],
  },
  'harmon-bubba-gump': {
    title: 'Bubba Gump Shrimp Co.',
    sub: 'Harmon Corner, upstairs • shrimp every way you can think of',
    greeting: 'Welcome to Bubba Gump. Shrimp is the fruit of the sea, and the menu proves it.',
    bye: 'Run, Forrest, run',
    items: [
      food('hcu-bg-heaven', 'Shrimp', 'Shrimper’s Heaven', 'Fried shrimp, coconut shrimp, hush puppies and slaw on one tray. Tips ×1.4 for 3 min.', 29, 1.4, 1, 180, '🍤', 'HOUSE FAVORITE'),
      food('hcu-bg-bang', 'Shrimp', 'Bang Bang Shrimp', 'Crispy shrimp in a sweet-hot sauce. Tips ×1.2 for 2 min.', 18, 1.2, 1, 120, '🍤'),
      food('hcu-bg-coconut', 'Shrimp', 'Dumb Luck Coconut Shrimp', 'Crunchy coconut jackets, a pineapple dip. Tips ×1.3 for 3 min.', 27, 1.3, 1, 180, '🍤'),
      food('hcu-bg-gumbo', 'Starters', 'Mama Blue’s Shrimp Gumbo', 'A cup of it, with rice. Sprint +10% for 90 s.', 8, 1, 1.1, 90, '🥣'),
      food('hcu-bg-boil', 'Mains', 'Southern Seafood Boil', 'Shrimp, sausage, corn and potatoes in a bag. Tips ×1.5 for 4 min.', 40, 1.5, 0.95, 240, '🦐'),
      food('hcu-bg-pie', 'Dessert', 'Key Lime Pie', 'Tart, cold and a graham crust. Sprint +10% for 90 s.', 11, 1, 1.1, 90, '🥧'),
      item('hcu-bg-lemonade', 'Drinks', 'Jenny’s Pink Lemonade', 'Pink, cold, a straw. A little faster for 60 s.', 6, { speed: 1.1, secs: 60, icon: '🥤' }),
      drink('hcu-bg-rum', 'Rum Forrest Rum', 'A rum punch with a pun in it. 🍹 for 3 min.', 14, 180),
    ],
  },
  'harmon-sugar-factory': {
    title: 'Sugar Factory American Brasserie',
    sub: 'Harmon Corner, upstairs • Insane Milkshakes, candy and goblets',
    greeting: 'Welcome to Sugar Factory. Nothing here is a normal size and the candy is on the house. (It is not.)',
    bye: 'Stay sweet',
    items: [
      food('hcu-sf-pancakes', 'Brunch', 'Insane Double Stack Rainbow Pancakes', 'Rainbow batter, whipped cream and candy on top. Tips ×1.3 for 3 min.', 22, 1.3, 1, 180, '🥞'),
      food('hcu-sf-burger', 'Mains', 'The Big Cheesy Burger', 'Two patties and a lot of melted cheese. Tips ×1.3 for 3 min.', 22, 1.3, 1, 180, '🍔'),
      food('hcu-sf-alfredo', 'Mains', 'Fettuccine Alfredo', 'Creamy, garlicky and quite a lot of it. Tips ×1.2 for 2 min.', 21, 1.2, 1, 120, '🍝'),
      food('hcu-sf-shake', 'Sweets', 'Insane Milkshake', 'A shake with a whole dessert balanced on top. Sprint +10% for 90 s.', 19, 1, 1.1, 90, '🥤', 'INSANE'),
      food('hcu-sf-kong', 'Sweets', 'King Kong Sundae', 'A bucket of ice cream and toppings for the whole table. Tips ×1.5 for 4 min.', 65, 1.5, 0.95, 240, '🍨'),
      drink('hcu-sf-goblet', 'Signature Goblet', 'A goblet of fruit punch with a lot of drama. 🍹 for 4 min.', 38, 240),
      gear('hcu-sf-pop', 'Candy', 'Couture Pop', 'A lollipop wrapped in crystals. Collectible.', 8, [3, 'Sugar Cat']),
    ],
  },
  'harmon-nacho-daddy': {
    title: 'Nacho Daddy',
    sub: 'Miracle Mile Shops, at the Harmon Ave corner • gourmet nachos and margaritas',
    greeting: 'Welcome to Nacho Daddy. Chips are the plate, the plate is the dinner.',
    bye: 'Nacho average night',
    items: [
      food('hcu-nd-carne', 'Nachos', 'Carne Asada Nachos', 'Steak over chips with queso, pico, guac and crema. Tips ×1.4 for 3 min.', 20, 1.4, 1, 180, '🧀', 'THE DADDY'),
      food('hcu-nd-buffalo', 'Nachos', 'Buffalo Chicken Nachos', 'Hot sauce, ranch and a lot of chicken. Tips ×1.3 for 3 min.', 19, 1.3, 1, 180, '🍗'),
      food('hcu-nd-vegan', 'Nachos', 'Vegan Nachos', 'Beans, pico and a queso with no cheese in it. Sprint +10% for 90 s.', 17, 1, 1.1, 90, '🌶️'),
      drink('hcu-nd-marg', 'Daddy’s Margarita', 'Strip-sized, a salted rim. 🍹 for 4 min.', 18, 240),
      drink('hcu-nd-scorpion', 'Scorpion Shot', 'A shot with a sense of humor. 🍹 for 90 s.', 12, 90),
    ],
  },
});
