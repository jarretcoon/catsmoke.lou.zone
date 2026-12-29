import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Boulder Station (boulderStationInterior.ts, boulderStationRailhead.ts, and the counters outside of it in metro/places/boulderStation.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const bet = (id: string, name: string, desc: string, price: number, chance: number, win: number, winMsg: string, loseMsg: string): AbcItem => item(id, 'Games', name, desc, price, { gamble: { chance, win, winMsg, loseMsg } });

Object.assign(CATALOGS, {
  'bou-bags': {
    title: 'The Baggage Room',
    sub: 'Left, lost and found, in that order',
    greeting: 'Ticket? No ticket. Then it is probably yours.',
    bye: 'He left lighter than he came, somehow',
    items: [
      bet('bou-unclaimed', 'Unclaimed Suitcase, Unopened', 'It has been here since 1994. It hums a little.', 25, 0.3, 90, 'Somebody packed only money. He asks no questions.', 'Eleven left shoes.'),
      keep('bou-porter', 'Porter’s Cap', 'Now everybody hands him their bags. He sits on them.', 16),
      keep('bou-tag', 'Luggage Tag: DO NOT BEND CAT', 'He bent anyway.', 6),
      food('bou-peanuts', 'Peanuts for the Journey', 'The journey is eleven steps long. Runs ×1.15 for 4 min.', 4, 1.1, 1.15, 240, '🥜', 'LOU’S PICK'),
      drink('bou-thermos', 'Somebody’s Thermos (no booze)', 'Still warm. Better not to ask. Runs ×1.2 for 90 s.', 3, 0, { speed: 1.2, secs: 90, icon: '☕' }),
    ],
  },
  'bou-cinema': {
    title: 'Cinemas 11 Box Office',
    sub: 'Eleven screens, one film about trains',
    greeting: 'It started. It is always just started.',
    bye: 'He watched the poster to the end',
    items: [
      food('bou-popcorn', 'Popcorn by the Bucket', 'He put his head in. The bucket won. Tips ×1.3 for 5 min.', 9, 1.3, 1, 300, '🍿', 'LOU’S PICK'),
      food('bou-licorice', 'Licorice, One Yard', 'He started at both ends. Runs ×1.2 for 3 min.', 5, 1, 1.2, 180, '🍬'),
      drink('bou-cola', 'Cola With Too Much Ice (no booze)', 'Mostly weather. Runs ×1.15 for 2 min.', 6, 0, { speed: 1.15, secs: 120, icon: '🥤' }),
      keep('bou-rowz', 'Ticket for Row Z', 'The view is of row Y.', 11),
      keep('bou-reel', 'Last Reel of The Slow Mail', 'Nobody knows how it ends. It might not.', 19),
    ],
  },
  'bou-pool': {
    title: 'The Water Tower',
    sub: 'By the pool, for hot engines',
    greeting: 'Do you need water, or something with a flag in it?',
    bye: 'He let off some steam',
    items: [
      drink('bou-frozen', 'Frozen Something, Blue', 'The machine has turned since noon. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('bou-bucket', 'Bucket of Bottles', 'Six in ice, and he guards the ice. 🍹 for 3 min.', 24, 180),
      drink('bou-hose', 'Lemonade From the Hose (no booze)', 'Not that hose. Runs ×1.2 for 2 min.', 5, 0, { speed: 1.2, secs: 120, icon: '🍋' }),
      food('bou-fruit', 'Half a Watermelon', 'He is inside it now. Tips ×1.2 for 4 min.', 8, 1.2, 1, 240, '🍉'),
      keep('bou-goggles', 'Engineer’s Goggles', 'Waterproof, soot proof, proof.', 14),
    ],
  },
  'bou-fork': {
    title: 'The Brass Fork',
    sub: 'Breakfast at any hour, on time at none',
    greeting: 'Sit anywhere. The coffee will find you.',
    bye: 'He licked the plate, and the next plate',
    items: [
      food('bou-eggs', 'Steak and Eggs, 3 A.M. Price', 'It is always 3 A.M. somewhere in here. Runs ×1.2, tips ×1.5 for 7 min.', 12, 1.5, 1.2, 420, '🍳', 'LOU’S PICK'),
      food('bou-stack', 'A Stack Called the Freight Train', 'Eleven pancakes, one caboose of butter. Runs ×1.3 for 4 min.', 11, 1.1, 1.3, 240, '🥞'),
      food('bou-soup', 'Oyster Stew From the Kettle', 'The kettle tips. So does everybody. Tips ×1.4 for 6 min.', 18, 1.4, 1.1, 360, '🍲'),
      food('bou-cherry', 'Cherry Pie, Corner Table', 'He was only going to look at it. Tips ×1.3 for 4 min.', 7, 1.3, 1, 240, '🥧'),
      drink('bou-coffee', 'Coffee, Bottomless (no booze)', 'He found the bottom. Runs ×1.25 for 2 min.', 4, 0, { speed: 1.25, secs: 120, icon: '☕' }),
    ],
  },
  'bou-club': {
    title: 'The Club Car',
    sub: 'First class for anybody with a stool',
    greeting: 'We leave at nine. We have never left.',
    bye: 'He swayed with the train. There is no train',
    items: [
      drink('bou-boiler', 'Boilermaker', 'A shot, a beer and a short whistle. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('bou-sidecar', 'Sidecar, First Class', 'With a sugar rim and no seat belt. 🍹 for 3 min.', 14, 180),
      drink('bou-orient', 'Orient Express Martini', 'Everybody at the bar did it. 🍹 for 3 min.', 16, 180),
      drink('bou-cream', 'Cream, Neat (no booze)', 'The bartender polished the saucer twice. Runs ×1.2 for 2 min.', 6, 0, { speed: 1.2, secs: 120, icon: '🥛' }),
      food('bou-nuts', 'Bar Nuts, Window Seat', 'He is after the cashews. Tips ×1.1 for 3 min.', 5, 1.1, 1, 180, '🥜'),
    ],
  },
  'bou-rail': {
    title: 'The Railhead Bar',
    sub: 'Loud side of the tracks',
    greeting: 'WHAT? ... One of those? ... WHAT?',
    bye: 'His ears rang the whole way out',
    items: [
      drink('bou-longneck', 'Longneck', 'It has a neck. He has a neck. They get along. 🍹 for 2 min.', 7, 120, {}, 'LOU’S PICK'),
      drink('bou-whiskey', 'Whiskey, Third Rail', 'Do not touch it with a wet nose. 🍹 for 3 min.', 13, 180),
      drink('bou-soda', 'Club Soda, Extra Loud (no booze)', 'It fizzes in 4/4. Runs ×1.2 for 90 s.', 4, 0, { speed: 1.2, secs: 90, icon: '🫧' }),
      keep('bou-shirt', 'Tour Shirt: Lou and the Late Trains', 'One town, one night, no refunds.', 28),
      keep('bou-pick', 'Guitar Pick, Chewed', 'By him. He says it was like that.', 5),
    ],
  },
  'bou-gifts': {
    title: 'Lost & Found',
    sub: 'Gifts, sundries, other people’s umbrellas',
    greeting: 'If you lost it, it is half price.',
    bye: 'He found something. He is not saying what',
    items: [
      keep('bou-engine', 'Tin Locomotive No. 9', 'It runs in a circle. So did he, for a while.', 34),
      keep('bou-lantern', 'Brakeman’s Lantern', 'Red for stop, green for tuna.', 22),
      keep('bou-watch', 'Pocket Watch, Eleven Minutes Slow', 'Now he is never late.', 30, [8, 'Bought a watch that is wrong on purpose']),
      keep('bou-umbrella', 'Umbrella, Not His', 'It rains four times a year. He is ready for one of them.', 12),
      food('bou-mints', 'Dining Car Mints', 'He took the whole bowl. Runs ×1.1 for 3 min.', 3, 1.1, 1.1, 180, '🍬', 'LOU’S PICK'),
    ],
  },
});
