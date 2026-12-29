import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Sam's Town (samsTownInterior.ts, and the counters outside of it in metro/places/samsTown.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const bet = (id: string, name: string, desc: string, price: number, chance: number, win: number, winMsg: string, loseMsg: string): AbcItem => item(id, 'Games', name, desc, price, { gamble: { chance, win, winMsg, loseMsg } });

Object.assign(CATALOGS, {
  'sam-bingo': {
    title: 'Daubers & Dogs',
    sub: 'Under the Bingo Parlor’s porch',
    greeting: 'Session starts on the hour. The hot dogs started yesterday.',
    bye: 'He has ink on one paw',
    items: [
      food('sam-corndog', 'Corn Dog on a Stick', 'He kept the stick. Runs ×1.12, tips ×1.2 for 4 min.', 6, 1.2, 1.12, 240, '🌭', 'LOU’S PICK'),
      food('sam-kettle', 'Kettle Corn, Large', 'It fits over his head. It is on his head. Tips ×1.3 for 3 min.', 7, 1.3, 1, 180, '🍿'),
      drink('sam-tin', 'Coffee in a Tin Cup (no booze)', 'The cup burns, the coffee does not. Runs ×1.15 for 2 min.', 3, 0, { speed: 1.15, secs: 120, icon: '☕' }),
      keep('sam-dauber', 'Lucky Dauber, Purple', 'It has dotted three winners and one sofa.', 5),
      bet('sam-pull', 'Pull Tab', 'Five tabs, one horseshoe.', 2, 0.3, 5, 'Horseshoe! It opens at both ends.', 'Four cactuses and a boot.'),
    ],
  },
  'sam-depot': {
    title: 'The Depot Window',
    sub: 'Sam’s Town Depot, all trains late',
    greeting: 'Where to? It does not matter. It is not going.',
    bye: 'He waited on the platform for a minute, out of respect',
    items: [
      keep('sam-ticket', 'One Way to Tombstone', 'Punched, stamped, and good for nothing at all.', 8, [10, 'Bought a ticket for a train with no engine']),
      keep('sam-cap', 'Conductor’s Cap', 'The ears needed two holes. He made them himself.', 18),
      keep('sam-spike', 'Railroad Spike, Painted Gold', 'Heavier than a mouse, quieter too.', 12),
      food('sam-trail', 'Trail Mix in a Bandana', 'He ate the trail and left the mix. Runs ×1.2 for 4 min.', 6, 1, 1.2, 240, '🥜'),
      drink('sam-steam', 'Steam Engine', 'Hot whiskey, and it whistles. 🍹 for 2 min.', 10, 120, {}, 'LOU’S PICK'),
    ],
  },
  'sam-century': {
    title: 'Century 18 Box Office',
    sub: 'Eighteen screens, all of them full',
    greeting: 'Sold out. The popcorn is not.',
    bye: 'He saw the trailer in the poster case',
    items: [
      food('sam-popcorn', 'Popcorn, Bucket', 'Free refills if he can find the way back. Tips ×1.3 for 5 min.', 9, 1.3, 1, 300, '🍿', 'LOU’S PICK'),
      food('sam-nachos', 'Movie Nachos', 'The cheese is a color. Runs ×1.15 for 3 min.', 8, 1, 1.15, 180, '🧀'),
      drink('sam-soda', 'Soda, One Gallon (no booze)', 'With a straw as long as he is. Runs ×1.2 for 90 s.', 6, 0, { speed: 1.2, secs: 90, icon: '🥤' }),
      keep('sam-glasses', '3-D Glasses', 'The world already has three. He likes to be sure.', 4),
      keep('sam-stub', 'Ticket Stub: Nine Lives', 'He missed the first eight.', 5),
    ],
  },
  'sam-pool': {
    title: 'The Watering Hole',
    sub: 'By the pool, behind the cinema',
    greeting: 'No horseplay. Cats, use your judgment.',
    bye: 'He tested the water with one toe and declined',
    items: [
      drink('sam-cactus', 'Prickly Pear Cooler', 'Pink, cold, and it bites back. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('sam-bucket', 'Trough of Beer', 'Six in ice. The trough stays. 🍹 for 3 min.', 24, 180),
      drink('sam-slush', 'Frozen Lemonade (no booze)', 'His tongue stuck to it once. Runs ×1.15 for 2 min.', 5, 0, { speed: 1.15, secs: 120, icon: '🍋' }),
      food('sam-basket', 'Chicken Basket', 'Somebody’s chicken. Now his. Tips ×1.25 for 4 min.', 13, 1.25, 1.05, 240, '🍗'),
    ],
  },
  'sam-emporium': {
    title: 'The Western Emporium',
    sub: 'Boots, hats and what goes between',
    greeting: 'Boots come in pairs. You will want two pairs.',
    bye: 'He walks different now',
    items: [
      keep('sam-boots', 'Two Pairs of Boots', 'Ostrich. The ostrich was asked.', 180, [18, 'Bought four boots for four feet']),
      keep('sam-hat', 'Ten Gallon Hat, One Quart Size', 'He sleeps in it.', 45),
      keep('sam-buckle', 'Belt Buckle, Dinner Plate', 'No belt. The buckle is enough.', 32),
      keep('sam-star', 'Deputy’s Star', 'It gives him the right to be here.', 9),
      bet('sam-shine', 'Bootblack’s Dare', 'He can tell where you got your shoes.', 5, 0.45, 9, 'You got them on your feet. No. He has paws. Pays out.', 'You got them on your feet, on Boulder Highway.'),
    ],
  },
  'sam-stage': {
    title: 'The Stagecoach Bar',
    sub: 'Under a real coach, more or less',
    greeting: 'Whiskey, or whiskey with something in it?',
    bye: 'He tipped the horse. There is no horse',
    items: [
      drink('sam-sarsa', 'Sarsaparilla (no booze)', 'He asked for it in a dirty glass. Runs ×1.2 for 2 min.', 4, 0, { speed: 1.2, secs: 120, icon: '🥤' }),
      drink('sam-rye', 'Two Fingers of Rye', 'His fingers. It was not much. 🍹 for 2 min.', 9, 120, {}, 'LOU’S PICK'),
      drink('sam-shotgun', 'The Shotgun Seat', 'Tequila and nerve. 🍹 for 3 min.', 12, 180, { degen: [6, 'Rode shotgun on a coach that hangs from the ceiling'] }),
      drink('sam-draft', 'Mug of Draft', 'It slid down the bar on its own. 🍹 for 90 s.', 6, 90),
      food('sam-eggs', 'Pickled Egg', 'From the jar. The jar is older than the bar. Tips ×1.15 for 3 min.', 2, 1.15, 1, 180, '🥚'),
    ],
  },
  'sam-chuck': {
    title: 'The Chuck Wagon',
    sub: 'Off the casino floor, all day',
    greeting: 'Come and get it.',
    bye: 'He licked the ladle',
    items: [
      food('sam-chili', 'Bowl of Red', 'No beans. Beans are a fight here. Runs ×1.2, tips ×1.2 for 5 min.', 9, 1.2, 1.2, 300, '🌶️', 'LOU’S PICK'),
      food('sam-biscuit', 'Biscuits and Gravy', 'He slowed down. He is glad. Tips ×1.4 for 5 min.', 8, 1.4, 0.95, 300, '🍞'),
      food('sam-flapjack', 'Stack of Flapjacks', 'Taller than he is by one. Runs ×1.15 for 6 min.', 7, 1.1, 1.15, 360, '🥞'),
      drink('sam-camp', 'Campfire Coffee (no booze)', 'There is a grain of something in it. Runs ×1.25 for 2 min.', 3, 0, { speed: 1.25, secs: 120, icon: '☕' }),
    ],
  },
  'sam-tavern': {
    title: 'Mystic Falls Tavern',
    sub: 'In the trees, under the glass',
    greeting: 'The show is free. The seat costs a drink.',
    bye: 'He watched it twice from the rail',
    items: [
      drink('sam-mule', 'Mystic Mule', 'Copper cup, ginger, a kick from behind. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('sam-falls-ale', 'Falls Water', 'It is beer. He checked. 🍹 for 2 min.', 7, 120),
      drink('sam-laser', 'The Laser', 'Green, and it comes back. 🍹 for 3 min.', 13, 180),
      drink('sam-rootbeer', 'Root Beer Float (no booze)', 'Foam on both whiskers. Runs ×1.15 for 2 min.', 6, 0, { speed: 1.15, secs: 120, icon: '🍦' }),
      food('sam-wings', 'Wings, One Dozen', 'He was promised six birds. Tips ×1.3 for 4 min.', 14, 1.3, 1.05, 240, '🍗'),
    ],
  },
  'sam-store': {
    title: 'Mystic Falls General Store',
    sub: 'On the boardwalk in the park',
    greeting: 'Everything in the window is for sale but the window.',
    bye: 'He left with licorice on his chin',
    items: [
      keep('sam-wolf', 'Wolf That Howls', 'Press the paw. Do not press the paw at night.', 24),
      keep('sam-water', 'Bottle of the Falls', 'Not for drinking. He drank from the pond instead.', 7),
      keep('sam-owl', 'Carved Owl', 'It looks at him. He looks back. Nobody won.', 28),
      food('sam-licorice', 'Licorice Whip', 'A yard of it. He ate it end to end. Runs ×1.2 for 3 min.', 3, 1, 1.2, 180, '🍬', 'LOU’S PICK'),
      food('sam-fudge', 'Slab of Fudge', 'The heaviest thing he has carried today. Tips ×1.25 for 4 min.', 8, 1.25, 1, 240, '🍫'),
    ],
  },
  'sam-steak': {
    title: 'The Iron Skillet',
    sub: 'Steaks and chops by the falls',
    greeting: 'How do you like it? Loud, or quiet?',
    bye: 'The bone went with him',
    items: [
      food('sam-ribeye', 'Ribeye as Big as Lou', 'They weighed both. Runs ×1.2, tips ×1.6 for 8 min.', 42, 1.6, 1.2, 480, '🥩', 'LOU’S PICK'),
      food('sam-prime', 'Prime Rib, Boulder Highway Cut', 'It hangs off the plate on both sides. Tips ×1.5 for 7 min.', 34, 1.5, 1.1, 420, '🍖'),
      food('sam-beans', 'Cowboy Bean Pot', 'He will be heard. Runs ×1.3 for 4 min.', 11, 1.1, 1.3, 240, '🥘'),
      food('sam-pie', 'Skillet Apple Pie', 'Hot iron, cold cream. Tips ×1.3 for 5 min.', 9, 1.3, 1, 300, '🥧'),
      drink('sam-red', 'House Red', 'The house is brown. The wine is red. 🍹 for 2 min.', 12, 120),
    ],
  },
  'sam-falls': {
    title: 'The Wishing Rail',
    sub: 'Coins to the falls, wishes to follow',
    greeting: 'The falls take cash. The wolf on top is a witness.',
    bye: 'He looked after the coin for a while',
    items: [
      bet('sam-wish1', 'Toss a Dollar', 'For luck. Mostly for the fish. There are no fish.', 1, 0.34, 3, 'It skipped twice and came back with friends.', 'Plop.'),
      bet('sam-wish5', 'Toss a Five, Folded', 'Shaped like a boat. It sails for a second.', 5, 0.3, 16, 'The boat came round again, full.', 'Lost with all hands.'),
      bet('sam-wish20', 'Toss a Twenty', 'The wolf leans in.', 20, 0.22, 85, 'The wolf howls. The jets go up. It is raining twenties.', 'The wolf looks away.'),
    ],
  },
});
