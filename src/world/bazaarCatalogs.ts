import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* Counters of the Grand Bazaar Shops that only the true-size map has (districts/insideBazaar.district.ts). */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'bazaar-puff': {
    title: 'Puff Vegas',
    sub: 'Grand Bazaar Shops • smoke and vape shop',
    greeting: 'Look who it is. The usual?',
    bye: 'Smoke responsibly, little man',
    items: [
      item('pv-pack', 'Smokes', 'Pack of Cigarettes', '+20 smokes. They keep his brand behind the counter.', 13, { smokes: 20 }, 'LOU’S PICK'),
      item('pv-three', 'Smokes', 'Three-Pack Deal', '+60 smokes, one rubber band.', 36, { smokes: 60 }, 'DEAL'),
      item('pv-hand', 'Smokes', 'Hand-Rolled Five', '+5 smokes. Rolled by someone with thumbs.', 7, { smokes: 5 }),
      item('pv-lighter', 'Merch', 'Patchwork Lighter', 'The bazaar’s roof on a lighter. Collectible.', 12, { collect: true, degen: [6, 'Puff Puff'] }),
      item('pv-tray', 'Merch', 'Glass Ashtray', 'Shaped like a lucky seven. Collectible.', 18, { collect: true }),
    ],
  },
  'bazaar-smelly-cat': {
    title: 'Smelly Cat Karaoke',
    sub: 'Grand Bazaar Shops • upstairs, follow the singing',
    greeting: 'We did not name it after you. Probably. What are you singing?',
    bye: 'And that was the headliner, everybody',
    items: [
      item('sc-song', 'On stage', 'One Song', 'He knows one word and holds it for three minutes. Tips ×1.4 for 3 min.', 10, { tip: 1.4, secs: 180, icon: '🎤', degen: [10, 'Headliner'] }, 'LOU’S PICK'),
      drink('sc-courage', 'Liquid Courage', 'Before the song, not after. 🍹 for 2 min.', 14, 120),
      drink('sc-encore', 'The Encore', 'After the song. 🍹 for 3 min.', 18, 180),
      item('sc-shirt', 'Merch', '“Not That Smelly Cat” Shirt', 'Collectible.', 30, { collect: true }),
    ],
  },
  'bazaar-sunglass': {
    title: 'Sunglass Hut',
    sub: 'Grand Bazaar Shops • right on the Strip',
    greeting: 'You came out of a casino at noon. We can help.',
    bye: 'Stay shady',
    items: [
      item('sgb-road', 'Eyewear', 'Road Shades', 'Wearable • +1 Swag', 25, { wear: 'cheap-shades' }),
      item('sgb-cat', 'Eyewear', 'Cat-Eye Frames', 'It says so on the tag. Collectible.', 140, { collect: true, degen: [8, 'Cat Eye'] }, 'LOU’S PICK'),
      item('sgb-case', 'Merch', 'Hard Case', 'He sleeps in the big one. Collectible.', 20, { collect: true }),
    ],
  },
  'bazaar-viva': {
    title: 'Viva Vegas Gifts',
    sub: 'Grand Bazaar Shops • shirts, snacks, one of everything',
    greeting: 'Three shirts for ten! Everything else is also three for ten!',
    bye: 'Come back for the other two',
    items: [
      item('vv-magnet', 'Souvenirs', 'Welcome Sign Magnet', 'It holds up one takeout menu. Collectible.', 6, { collect: true }),
      item('vv-dice', 'Souvenirs', 'Fuzzy Dice', 'They have been batted at. Collectible.', 12, { collect: true, degen: [4, 'Snake Eyes'] }),
      item('vv-hat', 'Souvenirs', 'Vegas Trucker Hat', 'Wearable • +1 Swag', 20, { wear: 'trucker-hat' }),
      food('vv-jerky', 'Bag of Jerky', 'Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🥩', 'LOU’S PICK'),
      food('vv-water', 'Cold Water', 'Sprint +15% for 90 s.', 3, 1, 1.15, 90, '💧'),
    ],
  },
  'bazaar-blonde': {
    title: 'Bottled Blonde',
    sub: 'Grand Bazaar Shops • beer garden under the big oval',
    greeting: 'It is always Saturday in here. Table for one?',
    bye: 'See you at brunch',
    items: [
      food('bbl-pizza', 'Slice as Big as Lou', 'He starts at the crust. Tips ×1.35 for 3 min.', 12, 1.35, 1, 180, '🍕', 'LOU’S PICK'),
      drink('bbl-stein', 'One-Liter Stein', 'He drinks it standing in it. 🍹 for 3 min.', 19, 180, {}, 'BIG'),
      drink('bbl-seltzer', 'Bucket of Seltzers', '🍹 for 4 min.', 34, 240, { degen: [6, 'Garden Party'] }),
    ],
  },
  'bazaar-istanbul': {
    title: 'Istanbul Mediterranean',
    sub: 'Grand Bazaar Shops • doner, gyro, shawarma, falafel',
    greeting: 'Welcome, my friend! You have been watching the spit for ten minutes.',
    bye: 'Afiyet olsun',
    items: [
      food('ist-doner', 'Doner Plate', 'Shaved straight onto the paw. Tips ×1.4 for 3 min.', 17, 1.4, 1, 180, '🥙', 'LOU’S PICK'),
      food('ist-falafel', 'Falafel (6)', 'He rolls the first one down the walk. Tips ×1.2 for 2 min.', 10, 1.2, 1, 120, '🧆'),
      food('ist-tea', 'Tea in a Little Glass', 'Sprint +20% for 90 s.', 4, 1, 1.2, 90, '🍵'),
    ],
  },
  'bazaar-dirt-dog': {
    title: 'Dirt Dog',
    sub: 'Grand Bazaar Shops • bacon-wrapped hot dogs from Los Angeles',
    greeting: 'Clean or dirty? Trick question.',
    bye: 'Lick your whiskers',
    items: [
      food('dd-house', 'House Dog', 'Wrapped in bacon, buried in peppers. Tips ×1.35 for 3 min.', 13, 1.35, 1, 180, '🌭', 'LOU’S PICK'),
      food('dd-corn', 'Dirty Corn', 'He eats it like a typewriter. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🌽'),
      food('dd-churro', 'Deep-Fried Churro', 'Sprint +20% for 90 s.', 7, 1, 1.2, 90, '🍩'),
    ],
  },
  'bazaar-fuel': {
    title: 'Fuel Bar',
    sub: 'Grand Bazaar Shops • the bottles go up, and mostly come down',
    greeting: 'Watch this. Watch this. Did you see it?',
    bye: 'Tip your juggler',
    items: [
      drink('fb-premium', 'Premium Unleaded', '🍹 for 3 min.', 18, 180, {}, 'LOU’S PICK'),
      drink('fb-diesel', 'The Diesel', 'Served in a gas can. 🍹 for 4 min.', 26, 240, { degen: [6, 'Full Tank'] }),
      item('fb-trick', 'On the bar', 'Learn the Bottle Flip', 'He pushes it off the bar. Everyone claps. Tips ×1.3 for 2 min.', 10, { tip: 1.3, secs: 120, icon: '🍾' }),
    ],
  },
});
