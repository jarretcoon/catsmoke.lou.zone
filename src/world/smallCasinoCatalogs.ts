import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the small casinos off the Strip: the OYO, the Mardi Gras, the Stage Door, the Gold Spike, Dotty's, the Wynn's Cabana Bar. Same dialog and
 * economy as every other shop; the prices of the Stage Door are what its signs say. */

export const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
export const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
export const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
export const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

export const bet = (id: string, name: string, desc: string, price: number, chance: number, win: number, winMsg: string, loseMsg: string): AbcItem => item(id, 'Games', name, desc, price, { gamble: { chance, win, winMsg, loseMsg } });

Object.assign(CATALOGS, {
  'oyo-bar': {
    title: 'The Casino Bar',
    sub: 'In the middle of the floor • OYO Las Vegas',
    greeting: 'Hotel guest, or just a guest?',
    bye: 'Tables are behind you',
    items: [
      drink('oyb-draft', 'Tall Draft', 'Cold, and nobody rushes him. 🍹 for 60 s.', 7, 60),
      drink('oyb-marg', 'House Margarita', 'More salt than tequila. 🍹 for 2 min.', 12, 120, {}, 'NEW'),
      drink('oyb-red', 'The Red Tower', 'Vodka, cranberry, the colour of the sign. 🍹 for 2 min.', 13, 120),
      drink('oyb-soda', 'Lime Soda (no booze)', 'Fizz up the nose. 🍹 for 30 s.', 4, 30),
      food('oyb-wings', 'Six Wings, Out of Habit', 'The building remembers. Tips ×1.2 for 3 min.', 12, 1.2, 1, 180, '🍗'),
    ],
  },
  'oyo-steak': {
    title: 'Steak ’n Shake',
    sub: 'Steakburgers, fries, milkshakes, red chairs',
    greeting: 'Sit anywhere. The chairs spin.',
    bye: 'Spin again soon',
    items: [
      food('oys-single', 'Single Steakburger', 'Thin, crisp at the edges, gone in three bites. Tips ×1.2 for 3 min.', 7, 1.2, 1, 180, '🍔'),
      food('oys-double', 'Double Steakburger ’n Cheese', 'He licks the paper too. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🍔', 'LOU’S PICK'),
      food('oys-fries', 'Shoestring Fries', 'They are very easy to bat. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🍟'),
      food('oys-shake', 'Vanilla Milkshake', 'Whipped cream to the ears. Tips ×1.15 and +10% speed for 90 s.', 6, 1.15, 1.1, 90, '🥤', 'NEW'),
      food('oys-chili', 'Bowl of Chili', 'He steps back from it twice. Sprint +25% for 60 s.', 6, 1, 1.25, 60, '🌶️'),
    ],
  },
  'oyo-taj': {
    title: 'Taj Palace',
    sub: 'Indian Kitchen & Bar • on the Tropicana side of the drive',
    greeting: 'Table by the window. Mild, medium, or cat?',
    bye: 'Take some fennel seeds',
    items: [
      food('oyt-chicken', 'Butter Chicken', 'He goes in with both paws. Tips ×1.35 for 4 min.', 18, 1.35, 1, 240, '🍛', 'LOU’S PICK'),
      food('oyt-tandoori', 'Tandoori Fish', 'Red, smoky, still a fish. Tips ×1.3 for 3 min.', 21, 1.3, 1, 180, '🐟'),
      food('oyt-naan', 'Garlic Naan', 'Warm. He sleeps on it before he eats it. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🫓'),
      food('oyt-vindaloo', 'Vindaloo', 'He was told. Sprint +35% for 60 s.', 17, 1, 1.35, 60, '🌶️'),
      drink('oyt-lassi', 'Mango Lassi', 'Yellow whiskers. 🍹 for 45 s.', 6, 45),
    ],
  },
  'oyo-shop': {
    title: 'OYO Gift Shop',
    sub: 'Sunscreen, socks, and a shelf of the old days',
    greeting: 'Everything with an owl on it is half price.',
    bye: 'No refunds on socks',
    items: [
      keep('oyg-owl', 'A Plastic Owl', 'From the building’s last name but one. He does not trust it.', 9, [60, 'Owl Owner']),
      keep('oyg-magnet', 'Red OYO Magnet', 'Reads the same from both ends.', 6),
      keep('oyg-chip', 'San Rémo Dollar Chip', 'From the name before that one.', 14),
      drink('oyg-water', 'Cold Water', 'Two of them. It is a long drive back. 🍹 for 20 s.', 3, 20),
      food('oyg-jerky', 'Teriyaki Jerky', 'A chew for the road. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🥩'),
    ],
  },
  'mg-bar': {
    title: 'Hurricane Alley',
    sub: 'Bar and grill • Mardi Gras Hotel & Casino',
    greeting: 'Happy hour is from four to whenever.',
    bye: 'Mind the balcony beads',
    items: [
      drink('mgb-hurricane', 'The Hurricane', 'Rum, passion fruit, a small umbrella to chew. 🍹 for 2 min.', 9, 120, {}, 'LOU’S PICK'),
      drink('mgb-beer', 'Bottle of Beer', 'Off the ice, wet paws. 🍹 for 60 s.', 4, 60),
      drink('mgb-sazerac', 'Sazerac', 'Rye and a rinse of something green. 🍹 for 2 min.', 10, 120),
      food('mgb-burger', 'Alley Burger', 'With a fried egg if he looks sad. Tips ×1.25 for 3 min.', 12, 1.25, 1, 180, '🍔'),
      food('mgb-gumbo', 'Cup of Gumbo', 'He finds the shrimp first. Tips ×1.2 for 3 min.', 8, 1.2, 1, 180, '🍲'),
      food('mgb-eggs', 'Two Eggs, Toast, Coffee', 'Served at any hour. Tips ×1.15 for 2 min.', 7, 1.15, 1, 120, '🍳'),
    ],
  },
  'sd-bar': {
    title: 'The Stage Door',
    sub: 'Open every hour since 1976',
    greeting: 'Cash. Beer is two dollars. What.',
    bye: 'Tell nobody. Well, tell a few',
    items: [
      drink('sdb-heineken', '$2 Heineken', 'What it says on the wall outside. 🍹 for 60 s.', 2, 60, {}, 'LOU’S PICK'),
      drink('sdb-modelo', '$3 Modelo', 'A lime, if he asks nicely. 🍹 for 60 s.', 3, 60),
      drink('sdb-vodka', 'Vodka Soda', 'Mostly not soda. 🍹 for 2 min.', 5, 120),
      drink('sdb-purple', 'The Purple Drink', 'Nobody will tell him what is in it. 🍹 for 3 min.', 7, 180, {}, 'HOUSE'),
      drink('sdb-water', 'Tap Water', 'She sighs, then pours it. 🍹 for 15 s.', 1, 15),
    ],
  },
  'sd-dog': {
    title: 'Hot Dogs',
    sub: 'A quarter pound • all beef • all night',
    greeting: 'Mustard is on the counter. So is your elbow.',
    bye: 'Eat it over the paper',
    items: [
      food('sdd-dog', 'Quarter-Pound Beef Hot Dog', 'He eats the dog and leaves the bun. Tips ×1.2 for 3 min.', 4, 1.2, 1, 180, '🌭', 'LOU’S PICK'),
      food('sdd-all', 'The Same, With Everything', 'Onions go to somebody else. Tips ×1.25 for 3 min.', 5, 1.25, 1, 180, '🌭'),
      food('sdd-chips', 'Bag of Chips', 'He only wants the bag. Tips ×1.1 for 2 min.', 2, 1.1, 1, 120, '🍟'),
    ],
  },
  'sd-liquor': {
    title: 'Stage Door Liquor',
    sub: 'Package liquor • a bottle and a bag',
    greeting: 'Everything behind me is colder than the Strip and half of it.',
    bye: 'Paper bag? Paper bag',
    items: [
      drink('sdl-tall', 'Tall Can in a Bag', 'A classic of the sidewalk. 🍹 for 60 s.', 3, 60),
      drink('sdl-mini', 'Tiny Bottle of Whiskey', 'The right size for a cat. 🍹 for 90 s.', 4, 90),
      food('sdl-chips', 'Gas-Station Chips', 'Loud. Tips ×1.1 for 2 min.', 2, 1.1, 1, 120, '🍟'),
      keep('sdl-sticker', 'Door Sticker', 'There is room for one more on the black door.', 5, [40, 'On the Door']),
      keep('sdl-koozie', 'Foam Koozie', 'STAGE DOOR, in yellow on red.', 6),
    ],
  },
  'dd-bar': {
    title: 'Double Down Saloon',
    sub: 'Paradise and Naples • open day and night since 1992 • no cover, ever',
    greeting: 'What’ll it be. Do not ask what is in the juice.',
    bye: 'Tip your band',
    items: [
      drink('ddb-juice', 'The Juice', 'It is dark, it is sweet, it comes in a little toilet if he pays extra. Nobody will say. 🍹 for 3 min.', 7, 180, {}, 'LOU’S PICK'),
      drink('ddb-bacon', 'Bacon Martini', 'Invented right here. He eats the garnish and leaves the glass. 🍹 for 2 min.', 9, 120, {}, 'HOUSE SPECIAL'),
      drink('ddb-can', 'Cheap Can', 'The cheapest one. They did not look which. 🍹 for 45 s.', 3, 45),
      drink('ddb-water', 'Tap Water (no booze)', 'The bartender watches him drink it. 🍹 for 30 s.', 1, 30),
      item('ddb-pack', 'Smokes', 'Pack From Behind the Bar', '+20 smokes. You can still light up in here.', 13, { smokes: 20 }),
      item('ddb-loose', 'Smokes', 'Three Loose Ones', '+3 smokes, from the bartender’s own.', 3, { smokes: 3 }),
    ],
  },
  'dd-pool': {
    title: 'Pool at the Double Down',
    sub: 'Two tables, one straight cue',
    greeting: 'Loser buys. Everybody loses.',
    bye: 'Quarters on the rail',
    items: [
      bet('ddp-eight', 'Eight-Ball for Five', '$5 on the rail.', 5, 0.45, 12, 'The eight goes in off his tail. +$12!', 'He chased the cue ball into the pocket.'),
      bet('ddp-double', 'Double Down', '$25. It says so over the door.', 25, 0.42, 60, 'Three rails and a sticker. +$60!', 'The band stopped to watch him miss.'),
      bet('ddp-chalk', 'Bat the Chalk off the Table', '$1, and it is harder than it looks.', 1, 0.6, 2, 'Clean off, no witnesses. +$2!', 'It stuck to his paw. Blue cat.'),
    ],
  },
  'dd-stage': {
    title: 'Open Mic',
    sub: 'Between the bands • the drummer stays',
    greeting: 'Name? Lou. Song? Also Lou.',
    bye: 'They were booing the lights',
    items: [
      bet('dds-one', 'One Song, Two Chords', '$10 to get on the list.', 10, 0.5, 24, 'They throw money. Folded, thank God. +$24!', 'They throw a coaster. It was a good throw.'),
      bet('dds-solo', 'Howl a Solo', '$3 to the drummer.', 3, 0.5, 7, 'A dog three blocks over joins in. +$7!', 'The amplifier howled louder.'),
    ],
  },
  'dd-juke': {
    title: 'The Jukebox',
    sub: 'Voted best in town by the people standing next to it',
    greeting: 'Three songs for a dollar.',
    bye: 'B-side next time',
    items: [
      item('ddj-fast', 'Songs', 'Two Minutes, Three Chords', 'His ears go flat and his feet go. Sprint +20% for 90 s.', 1, { speed: 1.2, secs: 90, icon: '🎵' }),
      item('ddj-surf', 'Songs', 'Surf Guitar, Far From Any Surf', 'Strangers tip a cat who nods in time. Tips ×1.15 for 2 min.', 1, { tip: 1.15, secs: 120, icon: '🎸' }),
      item('ddj-slow', 'Songs', 'The Slow One', 'Everybody looks at their drink. Tips ×1.2 for 90 s.', 1, { tip: 1.2, secs: 90, icon: '🎶' }),
    ],
  },
  'dd-merch': {
    title: 'Behind the Bar',
    sub: 'Shirts, stickers, and one kind of insurance',
    greeting: 'Everything is black. The red one is from a bad wash.',
    bye: 'Wash it cold, or never',
    items: [
      keep('ddm-tee', '“Shut Up and Drink” Shirt', 'It comes down to his ankles.', 25, [60, 'Regular']),
      keep('ddm-insure', 'Puke Insurance', 'Twenty dollars now or you hold the mop later. It is a real certificate.', 20, [40, 'Insured']),
      keep('ddm-sticker', 'Sticker', 'For the one bare spot on the wall. There is no bare spot.', 2),
    ],
  },
  'gs-bar': {
    title: 'Gold Spike',
    sub: 'The Lounge • open every hour of the day',
    greeting: 'No machines any more. Well, those ones shoot aliens.',
    bye: 'The yard is out back',
    items: [
      drink('gsb-gold', 'The Golden Spike', 'Ginger, honey, bourbon, a gold straw. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('gsb-can', 'Craft Can', 'The label is longer than the beer. 🍹 for 60 s.', 7, 60),
      drink('gsb-slush', 'Backyard Slush', 'Blue. Very blue. 🍹 for 2 min.', 11, 120),
      drink('gsb-kombucha', 'Kombucha (no booze)', 'It is alive, and so is he. 🍹 for 30 s.', 6, 30),
      food('gsb-pizza', 'A Slice, Folded', 'From the oven by the bar. Tips ×1.2 for 3 min.', 6, 1.2, 1, 180, '🍕'),
    ],
  },
  'gs-games': {
    title: 'Games at the Lounge',
    sub: 'Where the slot machines were • a quarter and up',
    greeting: 'Winner stays on. Cats play winners.',
    bye: 'Rematch any time',
    items: [
      bet('gsg-pool', 'One Game of Pool', '$5 on the rail. He plays with his paw and it is legal.', 5, 0.45, 12, 'He sinks the eight with his chin. +$12!', 'He sat on the cue ball. That is a scratch.'),
      bet('gsg-foos', 'Foosball, First to Five', '$3 a side.', 3, 0.5, 7, 'One long shot from the goalkeeper. +$7!', 'He bit the ball. Five to nothing.'),
      bet('gsg-arcade', 'Three Lives on the Dragon Game', '$1. The high score pays, somebody said.', 1, 0.25, 5, 'NEW HIGH SCORE: L O U. +$5!', 'The dragon had a second head. GAME OVER.'),
      keep('gsg-token', 'Brass Token', 'GOOD FOR ONE PLAY, 1983.', 2),
    ],
  },
  'gs-yard': {
    title: 'Yard Games',
    sub: 'Behind the Gold Spike • everything is too big',
    greeting: 'Rules are on the wall. The wall is over there.',
    bye: 'Mind the snake',
    items: [
      bet('gsy-pong', 'Giant Beer Pong', '$5. The ball is a basketball.', 5, 0.4, 13, 'He rides the ball into the last cup. +$13!', 'He is in the cup. The ball is not.'),
      bet('gsy-ping', 'Ping-Pong to Eleven', '$2. He is the net.', 2, 0.5, 5, 'Eleven to four, no hands. +$5!', 'He ran off with the ball.'),
      bet('gsy-shuffle', 'Shuffleboard', '$3. Ten is the small triangle.', 3, 0.4, 8, 'A ten, and he is lying on it. +$8!', 'TEN OFF.'),
      bet('gsy-chess', 'Garden Chess Against a Stranger', '$4. The stranger has a hat.', 4, 0.35, 12, 'He tips the king over with one paw. Mate. +$12!', 'Mate in six. The hat was a warning.'),
      bet('gsy-tower', 'Pull One From the Tower', '$1. Everybody goes quiet.', 1, 0.55, 2, 'It sways. It stands. +$2!', 'It comes down slowly, and then all at once.'),
    ],
  },
  'gs-vend': {
    title: 'Mystery Machine',
    sub: 'Five dollars. No refunds. No clues',
    greeting: 'It hums. It has always hummed.',
    bye: 'It keeps humming',
    items: [
      keep('gsv-a', 'Mystery Item A', 'It is a sock. One sock.', 5),
      keep('gsv-b', 'Mystery Item B', 'A gold rail spike, made of soap.', 5, [50, 'Spiked']),
      keep('gsv-c', 'Mystery Item C', 'A tape of somebody’s wedding, 1994.', 5),
      food('gsv-d', 'Mystery Item D', 'Freeze-dried shrimp. The machine knows. Tips ×1.25 for 3 min.', 5, 1.25, 1, 180, '🦐', 'NEW'),
    ],
  },
  'dt-bar': {
    title: 'Dotty’s',
    sub: 'Gaming & spirits, open 24 hours',
    greeting: 'Sit, hon. I will bring it over.',
    bye: 'Same chair tomorrow',
    items: [
      drink('dtb-coffee', 'Cup of Coffee', 'She fills it before it is empty. 🍹 for 30 s.', 2, 30),
      drink('dtb-beer', 'Draft Beer', 'In a glass from the freezer. 🍹 for 60 s.', 4, 60),
      drink('dtb-wine', 'Glass of House White', 'With ice. No one here will judge him. 🍹 for 90 s.', 5, 90),
      food('dtb-melt', 'Grilled Cheese', 'Cut in triangles. Tips ×1.2 for 3 min.', 6, 1.2, 1, 180, '🥪', 'LOU’S PICK'),
      food('dtb-soup', 'Soup of the Day', 'It is tomato. It is always tomato. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🥣'),
      food('dtb-pie', 'Slice of Pie', 'On a plate with a doily. Tips ×1.15 for 3 min.', 4, 1.15, 1, 180, '🥧'),
    ],
  },
  'wp-shop': {
    title: 'The Pool Shop',
    sub: 'On the way to the pools • Wynn Las Vegas',
    greeting: 'Towels are free. Everything else is not.',
    bye: 'Mind the wet floor',
    items: [
      keep('wps-hat', 'Very Wide Straw Hat', 'He is entirely under it.', 48, [90, 'In the Shade']),
      keep('wps-goggles', 'Swimming Goggles', 'For looking at the water from the side.', 22),
      keep('wps-duck', 'A Rubber Duck in Sunglasses', 'It stares back.', 15),
      drink('wps-water', 'Cold Water', 'In a bottle too good to throw away. 🍹 for 20 s.', 9, 20),
      food('wps-pop', 'Mango Ice Pop', 'He holds it with both paws. Tips ×1.1 and +5% speed for 60 s.', 8, 1.1, 1.05, 60, '🥭'),
    ],
  },
  'cb-bar': {
    title: 'Cabana Bar',
    sub: 'Between the pools • Wynn Las Vegas',
    greeting: 'Dry paws on the counter, please.',
    bye: 'Towels are to your left',
    items: [
      drink('cbb-colada', 'Frozen Piña Colada', 'In a real pineapple. He keeps the hat. 🍹 for 2 min.', 24, 120, {}, 'LOU’S PICK'),
      drink('cbb-rose', 'Glass of Rosé', 'Pink, cold, and gone before the ice is. 🍹 for 2 min.', 22, 120),
      drink('cbb-lemonade', 'Mint Lemonade (no booze)', 'Cold, sharp, gone. 🍹 for 30 s.', 11, 30),
      food('cbb-roll', 'Lobster Roll', 'He gives back the bun. Tips ×1.4 for 4 min.', 34, 1.4, 1, 240, '🦞'),
      food('cbb-fruit', 'Plate of Cut Fruit', 'He eats the melon and the toothpick. Tips ×1.15 for 2 min.', 18, 1.15, 1, 120, '🍉'),
    ],
  },
});
