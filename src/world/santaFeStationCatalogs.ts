import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Santa Fe Station (santaFeStationInterior.ts, and Stoney's patio and the bar by the pool of metro/places/santaFeStation.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true });

Object.assign(CATALOGS, {
  'santafe-4949': {
    title: '4949 Lounge',
    sub: 'A round bar, so nobody is at the end of it • Santa Fe Station',
    greeting: 'Pick a stool. They all have the same view of me.',
    bye: 'He walked round the bar four times and called it a tour',
    items: [
      drink('sfs-blue', 'Blue Terrazzo', 'The colour of the floor. Do not lick the floor. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('sfs-old', 'Old Fashioned', 'With an orange peel to bat about. 🍹 for 2 min.', 14, 120),
      drink('sfs-draft', 'A Draft, Big', 'The glass weighs more than you. 🍹 for 90 s.', 8, 90),
      drink('sfs-cream', 'Two Fingers of Cream (no booze)', 'You have no fingers. We measured with ours. 🍹 for 30 s.', 6, 30),
      food('sfs-pretzel', 'Warm Pretzel', 'A knot you can eat. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🥨'),
    ],
  },
  'santafe-stoneys': {
    title: 'Stoney’s North Forty',
    sub: 'The patio. The dancing is indoors, the shade is here • Santa Fe Station',
    greeting: 'Boots optional, partner. I see you have brought none.',
    bye: 'He did half a line dance. The left half',
    items: [
      drink('sfs-long', 'Longneck, Ice Cold', 'Straight out of the tub. 🍹 for 90 s.', 7, 90, {}, 'LOU’S PICK'),
      drink('sfs-rye', 'Whiskey, Neat', 'So are you. 🍹 for 2 min.', 11, 120),
      drink('sfs-tea', 'Sweet Tea in a Jar (no booze)', 'The jar is yours to sit next to. 🍹 for 20 s.', 4, 20),
      food('sfs-bun', 'Brisket Bun', 'Fourteen hours of smoke. You are at nine. Tips ×1.3 for 2 min.', 14, 1.3, 1, 120, '🥪'),
      keep('sfs-hat', 'A Very Small Cowboy Hat', 'Two holes cut for the ears.', 18),
    ],
  },
  'santafe-pool': {
    title: 'Pool Bar',
    sub: 'Under the brown roof, in front of the rocks • Santa Fe Station',
    greeting: 'The water is for swimming. The fountain is for staring at.',
    bye: 'He put one paw in, and filed a complaint',
    items: [
      drink('sfs-lemon', 'Lemonade, Frozen (no booze)', 'Your ears go numb. 🍹 for 30 s.', 7, 30, {}, 'LOU’S PICK'),
      drink('sfs-rita', 'Margarita in Plastic', 'No glass by the water. 🍹 for 2 min.', 12, 120),
      food('sfs-taco', 'Fish Taco', 'Hold the taco. Tips ×1.3 for 2 min.', 9, 1.3, 1, 120, '🌮'),
      food('sfs-pop', 'Ice Pop, Cherry', 'Red whiskers till Tuesday. Run ×1.1 for 90 s.', 4, 1, 1.1, 90, '🍒'),
    ],
  },
  'santafe-oyster': {
    title: 'The Oyster Bar',
    sub: 'Steam kettles, a short counter, a long line • Santa Fe Station',
    greeting: 'Spice from one to ten? For cats I start at minus two.',
    bye: 'He left a neat row of shells and one of them was not his',
    items: [
      food('sfs-pan', 'Pan Roast', 'Shrimp, crab, tomato, cream. Mostly cream if you ask. Tips ×1.5 for 3 min.', 25, 1.5, 1, 180, '🦐', 'LOU’S PICK'),
      food('sfs-half', 'Six on the Half Shell', 'They do not run. It is almost unfair. Tips ×1.3 for 2 min.', 21, 1.3, 1, 120, '🦪'),
      food('sfs-chow', 'Clam Chowder', 'A white soup with somebody in it. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🥣'),
      drink('sfs-pilsner', 'A Small Pilsner', 'To put the fire out. 🍹 for 60 s.', 7, 60),
    ],
  },
  'santafe-char': {
    title: 'The Charcoal Room',
    sub: 'Red booths, real coals • Santa Fe Station',
    greeting: 'A table for one, and may I take your mouse?',
    bye: 'He asked for a box, and sat in it',
    items: [
      food('sfs-ribeye', 'Ribeye Off the Coals', 'Rare. You would have taken it alive. Tips ×1.6 for 3 min.', 58, 1.6, 1, 180, '🥩', 'LOU’S PICK'),
      food('sfs-salmon', 'Cedar Plank Salmon', 'Served on a scratching post. Tips ×1.4 for 3 min.', 36, 1.4, 1, 180, '🐟'),
      food('sfs-spud', 'Loaded Potato', 'The butter is the good part. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🥔'),
      drink('sfs-cab', 'A Big Red', 'Older than you. 🍹 for 2 min.', 16, 120),
    ],
  },
  'santafe-fork': {
    title: 'The Brass Fork',
    sub: 'Open all day, and then all night • Santa Fe Station',
    greeting: 'Breakfast? It is always breakfast. That is the trouble with this place.',
    bye: 'He stole the fork. It is not brass',
    items: [
      food('sfs-hash', 'Corned Beef Hash', 'Two eggs on top, looking at you. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🍳', 'LOU’S PICK'),
      food('sfs-stack', 'Short Stack', 'Taller than it says. Tips ×1.2, run ×1.1 for 2 min.', 11, 1.2, 1.1, 120, '🥞'),
      food('sfs-club', 'Turkey Club', 'Four triangles. You want the turkey. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🥪'),
      drink('sfs-cup', 'Coffee, Again (no booze)', 'Poured before you can say no. 🍹 for 20 s.', 4, 20),
    ],
  },
  'santafe-leti': {
    title: 'Leticia’s Cocina',
    sub: 'Everything in a warm tortilla, including advice • Santa Fe Station',
    greeting: 'Red or green? I mean the sauce. The cat is orange.',
    bye: 'He is asleep in the tortilla basket. It is warm, so we left him',
    items: [
      food('sfs-carnitas', 'Carnitas Plate', 'Slow pork, quick cat. Tips ×1.4 for 2 min.', 19, 1.4, 1, 120, '🌮', 'LOU’S PICK'),
      food('sfs-enchi', 'Chicken Enchiladas', 'Three, under a blanket of cheese. Tips ×1.3 for 2 min.', 17, 1.3, 1, 120, '🫔'),
      food('sfs-chips', 'Chips and Salsa', 'Loud. Everyone will know it was you. Tips ×1.1 for 90 s.', 5, 1.1, 1, 90, '🌶️'),
      drink('sfs-horchata', 'Horchata (no booze)', 'Milk that went on holiday. 🍹 for 30 s.', 5, 30),
    ],
  },
  'santafe-custard': {
    title: 'Nielsen’s Frozen Custard',
    sub: 'Colder than a shoulder • Santa Fe Station',
    greeting: 'Cup or cone? You will get it on your nose from both.',
    bye: 'His tongue stuck to the spoon. He is pretending it did not',
    items: [
      food('sfs-van', 'Vanilla, One Scoop', 'The whole point of cows. Run ×1.1 for 2 min.', 5, 1, 1.1, 120, '🍦', 'LOU’S PICK'),
      food('sfs-thick', 'A Shake You Turn Upside Down', 'It stays in. Please stop testing it. Run ×1.2 for 2 min.', 8, 1, 1.2, 120, '🥤'),
      food('sfs-sundae', 'Hot Fudge Sundae', 'You get the cherry. Only the cherry. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🍨'),
      drink('sfs-root', 'Root Beer Float (no booze)', 'A moustache of foam. 🍹 for 20 s.', 6, 20),
    ],
  },
  'santafe-capri': {
    title: 'Capriotti’s',
    sub: 'Sandwiches by the foot. You are one and a half • Santa Fe Station',
    greeting: 'Small, medium or large? The large one is longer than you.',
    bye: 'He carried it out sideways and took two stools with him',
    items: [
      food('sfs-thanks', 'Thanksgiving in a Roll', 'Turkey, stuffing, cranberry. No uncle. Tips ×1.4 for 2 min.', 13, 1.4, 1, 120, '🦃', 'LOU’S PICK'),
      food('sfs-cheese', 'Cheese Steak', 'Drips on all four paws. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🥖'),
      food('sfs-slaw', 'A Cup of Slaw', 'It is for the sandwich. Or for the floor. Run ×1.1 for 60 s.', 3, 1, 1.1, 60, '🥬'),
      drink('sfs-cola', 'Cola (no booze)', 'It bites back. 🍹 for 20 s.', 3, 20),
    ],
  },
  'santafe-keglers': {
    title: 'Keglers Grill',
    sub: 'Fifteen yards from the foul line • Santa Fe Lanes',
    greeting: 'Order at a spare, eat at a strike.',
    bye: 'There is ketchup on ball number nine',
    items: [
      food('sfs-slider', 'Three Sliders', 'They slide. You catch. Tips ×1.3 for 2 min.', 11, 1.3, 1, 120, '🍔', 'LOU’S PICK'),
      food('sfs-dog', 'Chili Dog', 'Do not touch the felt afterwards. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🌭'),
      food('sfs-tots', 'Tater Tots', 'Small, round, batted well over sixty feet. Run ×1.1 for 2 min.', 6, 1, 1.1, 120, '🥔'),
      drink('sfs-pitch', 'A Pitcher for One', 'The handle is for other people. 🍹 for 2 min.', 15, 120),
    ],
  },
  'santafe-shoes': {
    title: 'Shoes & Lanes',
    sub: 'Any size, any number • Santa Fe Lanes',
    greeting: 'Size? Hold up a paw. So that is two pair of infant one.',
    bye: 'He walked off in them. All four squeak',
    items: [
      food('sfs-rental', 'Rental Shoes, Two Pair', 'They slide better than you. Run ×1.2 for 3 min.', 9, 1, 1.2, 180, '👟', 'LOU’S PICK'),
      keep('sfs-pin', 'A Retired Pin', 'Hit eleven thousand times. Never complained.', 16),
      keep('sfs-ball', 'A Six Pound Ball', 'Half of what you weigh. Roll it home.', 34),
    ],
  },
  'santafe-shop': {
    title: 'The Depot Gift Shop',
    sub: 'The name says Station. There has never been a train • Santa Fe Station',
    greeting: 'The next train leaves never. That gives you time to shop.',
    bye: 'He bought a feather and has not been seen since',
    items: [
      keep('sfs-feather', 'A Red Feather', 'Off the big sign, says the label. The sign says no.', 7),
      keep('sfs-sun', 'The Sun, on a Magnet', 'Holds up one bill at a time.', 6),
      keep('sfs-ticket', 'A Train Ticket to Santa Fe', 'Valid on no train, on any day.', 5),
      keep('sfs-tile', 'A Glazed Tile, Pink', 'One of nine. The wall will manage.', 11),
      food('sfs-jerky', 'A Bag of Jerky', 'Gone in the parking lot. Tips ×1.1 for 2 min.', 9, 1.1, 1, 120, '🥓'),
    ],
  },
  'santafe-coffee': {
    title: 'Starbucks',
    sub: 'They will spell it L-E-W • Santa Fe Station',
    greeting: 'Name for the cup? How are you spelling that?',
    bye: 'The cup says Lulu. He drank it anyway',
    items: [
      drink('sfs-latte', 'Iced Latte (no booze)', 'Hold the coffee. 🍹 for 30 s.', 6, 30, {}, 'LOU’S PICK'),
      food('sfs-pop-cake', 'Cake on a Stick', 'You may keep the stick. Run ×1.1 for 2 min.', 4, 1, 1.1, 120, '🍭'),
      food('sfs-espresso', 'Double Espresso', 'You can see through walls. You could before. Run ×1.3 for 60 s.', 4, 1, 1.3, 60, '☕'),
    ],
  },
});
