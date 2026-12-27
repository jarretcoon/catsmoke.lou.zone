import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of AREA15 (heroAreaFifteen.district.ts, area15Interior.ts). The grocery is this game's own, and so is everything on its shelves. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Household', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'a15-box': {
    title: 'Boxed Lunch',
    sub: 'A window in a steel box • AREA15',
    greeting: 'It comes in a box. So do we.',
    bye: 'Box goes in the bin',
    items: [
      food('a15b-dog', 'Hot Dog in a Box', 'He keeps the box. Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🌭'),
      food('a15b-rice', 'Tuna and Rice', 'Mostly tuna, if he asks nicely. Tips ×1.25 for 3 min.', 13, 1.25, 1, 180, '🍱', 'LOU’S PICK'),
      drink('a15b-glow', 'Lemonade That Glows', 'Under the right light, so does he. A quick sprint.', 8, 0, { speed: 1.2, secs: 90, icon: '🍋' }),
      drink('a15b-beer', 'Can of Beer', 'Cold can, warm car park. 🍹 for 60 s.', 8, 60),
    ],
  },
  'a15-tree': {
    title: 'The Tree Bar',
    sub: 'Under the big lit maple • the Spine',
    greeting: 'Nobody climbs the tree. We say it to everybody. We mean you.',
    bye: 'Watch the roots',
    items: [
      drink('a15t-leaf', 'Turning Leaf', 'It changes colour while he looks at it. 🍹 for 2 min.', 18, 120, {}, 'NEW'),
      drink('a15t-black', 'Black Light Tonic', 'Gin. The tonic does the glowing. 🍹 for 2 min.', 17, 120),
      drink('a15t-sap', 'Hot Maple Whiskey', 'From a tree. Not this one. 🍹 for 2 min.', 16, 120),
      drink('a15t-water', 'Water with a Leaf in It', 'The leaf is plastic. 🍹 for 15 s.', 4, 15),
      food('a15t-jerky', 'Bark', 'It is jerky. They just call it that. Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🥓'),
    ],
  },
  'a15-noodles': {
    title: 'Midnight Noodles',
    sub: 'Open at noon',
    greeting: 'Slurp. It is allowed here.',
    bye: 'Good night. It is two in the afternoon',
    items: [
      food('a15n-dark', 'Squid Ink Noodles', 'Black on black. He eats by feel. Tips ×1.3 for 3 min.', 18, 1.3, 1, 180, '🍜', 'LOU’S PICK'),
      food('a15n-bun', 'Two Steamed Buns', 'One for each cheek. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🥟'),
      food('a15n-broth', 'Broth, Just the Broth', 'He laps it. Nobody says a thing. Tips ×1.15 for 2 min.', 8, 1.15, 1, 120, '🥣'),
      drink('a15n-tea', 'Cold Tea', 'Sprint +20% for 90 s.', 5, 0, { speed: 1.2, secs: 90, icon: '🍵' }),
    ],
  },
  'a15-maybe': {
    title: 'Maybe Mart',
    sub: 'Everything you need. Maybe',
    greeting: 'Did you find everything you were not looking for?',
    bye: 'No returns. We tried',
    items: [
      food('a15m-tuna', 'Next Week’s Tuna', 'Caught on a Thursday that has not happened. Tips ×1.35 for 3 min.', 11, 1.35, 1, 180, '🐟', 'LOU’S PICK'),
      food('a15m-left', 'Somebody Else’s Leftovers', 'The name on the lid is still wet. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🥡'),
      item('a15m-meow', 'Food', 'Concentrated Meow, 2 oz', 'One drop per conversation. He takes the bottle. Sprint +30% for 90 s.', 9, { speed: 1.3, secs: 90, icon: '📢' }),
      drink('a15m-monday', 'Instant Monday', 'Pour over a weekend. 🍹 for 2 min.', 7, 120),
      drink('a15m-fog', 'Bottled Fog, Lightly Used', 'Some of it is still in there. 🍹 for 45 s.', 5, 45),
      keep('a15m-gravity', 'Decaf Gravity', 'Things still fall. They just take it easy.', 19, [6, 'Falls Slowly']),
      keep('a15m-clap', 'Canned Applause', 'Shake well. Somebody claps.', 12),
      keep('a15m-shadow', 'Spare Shadow, Small', 'His own has been looking tired.', 24, [8, 'Two Shadows']),
      keep('a15m-socks', 'A Dozen Left Socks', 'The right ones are on order. They were on order last year.', 13),
      keep('a15m-box', 'Box, Empty', 'The best-selling cat product of all time. No instructions.', 15, [10, 'Fits, Sits']),
    ],
  },
});
