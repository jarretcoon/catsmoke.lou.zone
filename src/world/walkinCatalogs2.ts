import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the build-6 walk-ins (Fontainebleau, Resorts World, Planet Hollywood, Aria, Park MGM,
 * the LINQ Hotel, the Conservatory and the Forum Shops). Same shared shop dialog as walkinCatalogs.ts:
 * buzz, timed food buffs, wearables, collectibles and degen points. Prices are rounded 2026 resort prices.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  // ---------------------------------------------------------------- Fontainebleau
  'fb-chez-bon-bon': {
    title: 'Chez Bon Bon',
    sub: 'Patisserie and coffee • open all night • Fontainebleau',
    greeting: 'Bonsoir. The macarons just came out.',
    bye: 'À bientôt',
    items: [
      food('cbb-macarons', 'Box of Macarons', 'Pistachio, raspberry, salted caramel. Tips ×1.25 for 2 min.', 22, 1.25, 1, 120, '🍬'),
      food('cbb-croissant', 'Butter Croissant', 'Still warm. A little faster for 90 s.', 9, 1.1, 1.08, 90, '🥐'),
      drink('cbb-latte', 'Lavender Latte', 'Three in the morning is a fine time. 🍹 for 45 s and a short sprint.', 8, 45, { speed: 1.12, secs: 90, icon: '☕' }),
      item('cbb-bowtie-cookie', 'Snacks', 'Bow Tie Cookie', 'Blue icing, the hotel’s mark. Tips ×1.15 for 2 min.', 7, { tip: 1.15, secs: 120, icon: '🍪' }, 'NEW'),
    ],
  },
  'fb-tavern': {
    title: 'The Tavern',
    sub: 'The round bar on the Fontainebleau casino floor',
    greeting: 'Pull up a stool. The bar is a circle; nobody is behind you.',
    bye: 'Good luck out there',
    items: [
      drink('fbt-negroni', 'Bow Tie Negroni', 'Bitter, orange, a stirred minute. 🍹 for 2 min.', 24, 120),
      drink('fbt-champagne', 'Blue Hour Spritz', 'Sparkling wine and blue curaçao over ice. 🍹 for 90 s.', 21, 90, { degen: [6, 'Five-Star Feline'] }),
      drink('fbt-espresso', 'Espresso Martini', '🍹 for 2 min and a little faster on the way out.', 22, 120, { speed: 1.1, secs: 120, icon: '☕' }),
      drink('fbt-mocktail', 'Garden Soda (no booze)', 'Cucumber, lime, mint. 🍹 for 45 s.', 12, 45),
      food('fbt-fries', 'Truffle Fries', 'Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍟'),
    ],
  },
  'fb-dons-prime': {
    title: "Don's Prime",
    sub: 'Steakhouse • the monolithic bow tie is on the wall • Fontainebleau',
    greeting: 'Good evening. A table by the window?',
    bye: 'Enjoy the evening',
    items: [
      food('dp-wagyu', 'A5 Wagyu Slice', 'One perfect bite. Tips ×1.6 for 2 min and Swag points.', 68, 1.6, 1, 120, '🥩'),
      food('dp-oyster', 'Oyster Rockefeller', 'Tips ×1.3 for 2 min.', 28, 1.3, 1, 120, '🦪'),
      drink('dp-manhattan', 'Prime Manhattan', '🍹 for 2 min and Swag points for the cherry.', 26, 120, { degen: [8, 'Five-Star Feline'] }),
      item('dp-matchbook', 'Keepsakes', 'Don’s Matchbook', 'The bow tie in gold foil. Collectible.', 12, { collect: true, degen: [6, 'Souvenir Hoarder'] }),
    ],
  },
  // ---------------------------------------------------------------- Resorts World
  'rw-lotus-shop': {
    title: 'Lotus Gift Shop',
    sub: 'Hilton Las Vegas at Resorts World • the lobby',
    greeting: 'Welcome. The lucky cats are by the register.',
    bye: 'Good fortune',
    items: [
      item('lot-cat', 'Keepsakes', 'Little Gold Lucky Cat', 'Left paw up. Collectible.', 24, { collect: true, degen: [8, 'Souvenir Hoarder'] }),
      item('lot-pin', 'Keepsakes', 'Red Lotus Pin', 'The resort’s mark in enamel. Collectible.', 12, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('lot-robe', 'Wearables', 'Red Lotus Bandana', 'Wearable • +1 Swag. Silk, a little too bright.', 18, { wear: 'bandana' }),
      drink('lot-tea', 'Jasmine Tea Bag Tin', 'A tin of eight. 🍹 for 45 s.', 14, 45),
    ],
  },
  'rw-redtail': {
    title: 'RedTail',
    sub: 'The social gaming bar • Resorts World',
    greeting: 'Grab a stool. The game is on the bar.',
    bye: 'Play nice',
    items: [
      drink('rt-redtail', 'The RedTail', 'Hibiscus, tequila and a smoky rim. 🍹 for 2 min.', 19, 120),
      drink('rt-lychee', 'Lychee Martini', 'Pale and sweet. 🍹 for 90 s.', 18, 90, { degen: [5, 'Five-Star Feline'] }),
      drink('rt-zero', 'Lotus Cooler (no booze)', 'Yuzu, ginger, soda. 🍹 for 45 s.', 11, 45),
      food('rt-bites', 'Bar Bites Basket', 'Edamame, spiced nuts, rice crackers. Tips ×1.15 for 2 min.', 14, 1.15, 1, 120, '🥜'),
    ],
  },
  'rw-zouk': {
    title: 'Zouk Nightclub',
    sub: 'The black door and the rope • Resorts World',
    greeting: 'Name? ...And the cat?',
    bye: 'Not tonight',
    items: [
      item('zk-wristband', 'Keepsakes', 'Zouk Wristband', 'You were on the list, sort of. Collectible.', 30, { collect: true, degen: [8, 'Souvenir Hoarder'] }),
      drink('zk-shot', 'Door Shot', 'One quick one, standing in line. 🍹 for 60 s.', 16, 60),
      item('zk-shades', 'Wearables', 'Midnight Shades', 'Wearable • +1 Swag. Worn indoors, as intended.', 22, { wear: 'cheap-shades' }),
    ],
  },
  'rw-hawker': {
    title: 'Hawker Stalls (Asian)',
    sub: 'Famous Foods Street Eats • Resorts World',
    greeting: 'Eat here, eat here! Chicken rice is ready.',
    bye: 'Come again',
    items: [
      food('hk-chicken-rice', 'Hainanese Chicken Rice', 'Poached chicken, ginger, chili. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🍗'),
      food('hk-claypot', 'Claypot Rice', 'Crispy bottom, Chinese sausage. Tips ×1.25 for 2 min.', 17, 1.25, 1, 120, '🍲'),
      food('hk-prata', 'Roti Prata and Curry', 'Flaky and buttery. A little faster for 90 s.', 11, 1.1, 1.1, 90, '🥞'),
      food('hk-dumplings', 'Shandong Dumplings', 'Boiled, with black vinegar. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🥟'),
      drink('hk-boba', 'Black Sugar Boba Milk', 'Tiger stripes on the cup. 🍹 for 60 s and a sprint.', 9, 60, { speed: 1.12, secs: 90, icon: '🧋' }),
    ],
  },
  'rw-western-stalls': {
    title: 'Street Eats Stalls (US)',
    sub: 'Famous Foods Street Eats • Resorts World',
    greeting: 'Fried chicken, yakitori or a mozz stick?',
    bye: 'Enjoy',
    items: [
      food('ws-streetbird', 'Streetbird Fried Chicken', 'Crisp and a little sweet. Tips ×1.3 for 2 min.', 16, 1.3, 1, 120, '🍗'),
      food('ws-yakitori', 'Yakitori Skewers', 'Charcoal, tare, a squeeze of lemon. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🍢'),
      food('ws-mozz', 'Mozzarella Stick Basket', 'Stringy. A little faster for 90 s.', 12, 1.1, 1.08, 90, '🧀'),
      food('ws-brisket', 'Texas Brisket Plate', 'Smoked for hours. Tips ×1.5 for 2 min.', 24, 1.5, 1, 120, '🥩'),
      food('ws-nori', 'Salmon Handroll', 'Seaweed still crisp. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🍣'),
    ],
  },
  'rw-center-bar': {
    title: 'Famous Foods Center Bar',
    sub: 'Sixteen stools and a self-pour beer wall • Resorts World',
    greeting: 'Sit anywhere. The bar is a circle.',
    bye: 'Cheers',
    items: [
      drink('cb-lager', 'Pint of Lager', 'Poured from the wall. 🍹 for 90 s.', 10, 90),
      drink('cb-sake', 'Cold Sake Flight', 'Three small cups. 🍹 for 2 min.', 20, 120, { degen: [5, 'Five-Star Feline'] }),
      drink('cb-highball', 'Yuzu Highball', 'Bright and fizzy. 🍹 for 60 s.', 14, 60),
      food('cb-peanuts', 'Boiled Peanuts', 'Tips ×1.1 for 90 s.', 7, 1.1, 1, 90, '🥜'),
    ],
  },
  'rw-kitty-den': {
    title: 'Here Kitty Kitty Vice Den',
    sub: 'The speakeasy behind the cat door • Resorts World',
    greeting: 'Psst. Say meow.',
    bye: 'Meow',
    items: [
      drink('kd-catnip', 'Catnip Sour', 'Gin, lemon, a little green. 🍹 for 2 min.', 21, 120, { degen: [8, 'Five-Star Feline'] }),
      drink('kd-milk', 'Saucer of Milk', 'Oat, with a whisker garnish. 🍹 for 45 s.', 9, 45),
      item('kd-matches', 'Keepsakes', 'Cat Door Matchbook', 'Pink neon on black. Collectible.', 8, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
});
