import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus and shelves for the Fashion Show mall's walk-in floor (fashionShowMall.ts): a handful of tenants and the
 * food court counters. Prices are rounded 2026 mall prices; the effects are cat logic (collectibles pay out degen points).
 */

Object.assign(CATALOGS, {
  'fm-sephora': {
    title: 'Sephora',
    sub: 'Fashion Show • Beauty • Perfume • Testers on every shelf',
    greeting: 'Welcome in! Testers are for trying, Lou, not for licking.',
    bye: 'See you soon',
    items: [
      item('sp-lip', 'Beauty', 'Rose Lip Gloss', 'Sticky, shiny, smells like a candy store. Collectible.', 24, { collect: true, degen: [4, 'Glossy Lou'] }),
      item('sp-perfume', 'Fragrance', 'Mini Perfume Set', 'Five tiny bottles and a very confused cat. Collectible.', 48, { collect: true, degen: [6, 'Fragrant Lou'] }, 'GIFT SET'),
      item('sp-mask', 'Beauty', 'Overnight Face Mask', 'Lou naps in it anyway. Collectible.', 32, { collect: true, degen: [4, 'Beauty Sleep'] }),
    ],
  },
  'fm-apple': {
    title: 'Apple',
    sub: 'Fashion Show • Genius Bar • Tables of devices nobody is allowed to lick',
    greeting: 'Hi! The cat can look at the cases, not the iPads.',
    bye: 'Have a great day',
    items: [
      item('ap-case', 'Accessories', 'Silicone Phone Case', 'Soft-touch, midnight blue. Collectible.', 49, { collect: true, degen: [5, 'Case Closed'] }),
      item('ap-cable', 'Accessories', 'Charging Cable', 'A white cable, the right length for chewing. Collectible.', 19, { collect: true, degen: [3, 'Fully Charged'] }),
      item('ap-earbuds', 'Audio', 'Wireless Earbuds', 'Lou hears the can opener from one room away. Collectible.', 129, { collect: true, degen: [8, 'Pod Cat'] }, 'ICON'),
    ],
  },
  'fm-nike': {
    title: 'Nike',
    sub: 'Fashion Show • Running shoes, jerseys and a wall of colorways',
    greeting: 'Just try them on. Four paws, four sizes.',
    bye: 'Run safe',
    items: [
      item('nk-sneak', 'Shoes', 'Cushioned Runners', 'A bright pair, one for every paw. Collectible.', 130, { collect: true, degen: [8, 'Sneaker Cat'] }),
      item('nk-socks', 'Apparel', 'Crew Sock 3-Pack', 'Lou only wears the left one. Collectible.', 18, { collect: true, degen: [3, 'Sock Cat'] }),
      item('nk-bottle', 'Merch', 'Swoosh Water Bottle', 'Insulated and slightly too big. Sprint +10% for 90 s.', 28, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },
  'fm-sunglass': {
    title: 'Sunglass Hut',
    sub: 'Fashion Show • Mall kiosk • Shades for every kind of sunburn',
    greeting: 'Try the aviators. Everyone looks like a movie star in the mirror.',
    bye: 'Stay shady',
    items: [
      item('sg-avi', 'Eyewear', 'Aviator Shades', 'Gold frame, green lens. Collectible.', 165, { collect: true, degen: [8, 'Top Gun Cat'] }, 'ICON'),
      item('sg-wayfarer', 'Eyewear', 'Black Wayfarers', 'The ones every tourist buys at the airport. Collectible.', 145, { collect: true, degen: [6, 'Shady Lou'] }),
      item('sg-cloth', 'Merch', 'Lens Cloth', 'Free with any pair. Collectible.', 0, { collect: true, degen: [2, 'Clean Sweep'] }, 'FREE'),
    ],
  },
  'fm-panda': {
    title: 'Panda Express',
    sub: 'Fashion Show food court • Orange chicken, chow mein, a fortune cookie',
    greeting: 'Hi! One entrée or two? The orange chicken is hot.',
    bye: 'Enjoy',
    items: [
      food('pe-orange', 'Orange Chicken Bowl', 'Sticky, sweet, a little tangy. Tips ×1.3 for 2 min.', 12, 1.3, 1, 120, '🍊', 'LOU’S PICK'),
      food('pe-chowmein', 'Chow Mein Plate', 'Noodles and cabbage with a side of rice. Sprint +15% for 2 min.', 11, 1, 1.15, 120, '🍜'),
      item('pe-cookie', 'Snacks', 'Fortune Cookie', 'It says: you will find a cigarette soon. Collectible.', 0, { collect: true, degen: [2, 'Fortune Cat'] }, 'FREE'),
    ],
  },
  'fm-sbarro': {
    title: 'Sbarro',
    sub: 'Fashion Show food court • New York–style slices, always warm',
    greeting: 'What can I get you? A slice is the size of your head.',
    bye: 'Buon appetito',
    items: [
      food('sb2-pepperoni', 'Pepperoni Slice', 'A big triangle with orange grease on the tip. Tips ×1.25 for 2 min.', 7, 1.25, 1, 120, '🍕', 'HOUSE'),
      food('sb2-stromboli', 'Stromboli', 'Folded, baked, filled to the edge. Tips ×1.3 for 2 min.', 11, 1.3, 1, 120, '🥟'),
      drink('sb2-soda', 'Fountain Soda', 'A big cup, the free refills are on the honor system. Sprint +10% for 90 s.', 3, 0, { speed: 1.1, secs: 90, icon: '🥤' }),
    ],
  },
  'fm-cinnabon': {
    title: 'Cinnabon',
    sub: 'Fashion Show food court • Warm cinnamon rolls, the smell reaches the Strip',
    greeting: 'Hi, sweet cat! The rolls just came out.',
    bye: 'Take two napkins',
    items: [
      food('cn-classic', 'Classic Roll', 'A fist of warm dough and frosting. Sprint +20% for 2 min.', 7, 1, 1.2, 120, '🥐', 'HOUSE'),
      food('cn-bites', 'BonBites', 'A bag of little cinnamon bites. Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🍥'),
      drink('cn-coffee', 'Hot Coffee', 'Large, black, and a little weak. Sprint +10% for 2 min.', 3, 0, { speed: 1.1, secs: 120, icon: '☕' }),
    ],
  },
  'fm-aunties': {
    title: 'Auntie Anne’s',
    sub: 'Fashion Show food court • Hand-rolled pretzels, salted and buttery',
    greeting: 'Hi! Salt, cinnamon or both?',
    bye: 'Bye now',
    items: [
      food('aa-pretzel', 'Original Pretzel', 'Warm, buttered, salted. Tips ×1.2 for 2 min.', 5, 1.2, 1, 120, '🥨', 'HOUSE'),
      food('aa-nuggets', 'Pretzel Nuggets', 'A bucket of bite-size ones. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🧂'),
      drink('aa-lemonade', 'Frozen Lemonade', 'An ice-cold brain freeze. Sprint +10% for 90 s.', 5, 0, { speed: 1.1, secs: 90, icon: '🍋' }),
    ],
  },
});
