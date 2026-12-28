// What the desks of the Boulevard's old motels sell (src/districts/motelRow.district.ts): coffee, a key, and what a guest left behind.
import { CATALOGS } from '../shopCatalogs';
import { drink, food, item, keep } from './smallCasinoCatalogs';

const smokes = (id: string, name: string, desc: string) => item(id, 'Smokes', name, `+20 smokes. ${desc}`, 12, { smokes: 20 });

Object.assign(CATALOGS, {
  'motel-shalimar': {
    title: 'Hotel Shalimar', sub: '1401 South • the arches with the bulbs', greeting: 'Room, chapel, or both?', bye: 'The pool closes when I say so',
    items: [
      keep('msh-key', 'Shalimar Room Key', 'On a red tag, a script S on it.', 9),
      keep('msh-vow', 'A Small Wedding', 'He said nothing. That counts here.', 45, [30, 'Married on the Boulevard']),
      drink('msh-coffee', 'Lobby Coffee', 'Since six this morning. 🍹 for 25 s.', 2, 25, {}, 'LOU’S PICK'),
      smokes('msh-pack', 'Pack From the Lobby Machine', 'It still takes coins.'),
    ],
  },
  'motel-high-hat': {
    title: 'High Hat Regency', sub: '1300 South • king beds, queen beds, cable', greeting: 'Hat off inside. Not you.', bye: 'Ice is under the stairs',
    items: [
      keep('mhh-hat', 'Little White Top Hat', 'With bulbs round the brim. Two work.', 28, [20, 'Dressed for the sign']),
      keep('mhh-key', 'High Hat Key', 'Number 114, by the stairs.', 9),
      food('mhh-ice', 'Bucket of Ice', 'He watches it melt. Sprint +10% for 40 s.', 1, 1, 1.1, 40, '🧊'),
      smokes('mhh-pack', 'Pack Behind the Desk', 'The daily rate includes nothing.'),
    ],
  },
  'motel-thunderbird': {
    title: 'Thunderbird Lounge', sub: 'Retro boutique hotel • wedding chapel in back', greeting: 'Dance floor or barstool?', bye: 'Swing night is Thursday',
    items: [
      drink('mtb-martini', 'Three-Olive Martini', 'Two are for him. 🍹 for 100 s.', 13, 100, {}, 'LOU’S PICK'),
      drink('mtb-tiki', 'Something Blue With a Bird In It', 'The bird is paper. He checked. 🍹 for 120 s.', 15, 120),
      keep('mtb-shoe', 'One Swing Shoe', 'Left. The right one is still dancing.', 20),
      smokes('mtb-pack', 'Pack From the Bar', 'Smoke it out front, by the white posts.'),
    ],
  },
  'motel-super-8': {
    title: 'Super 8', sub: 'Front desk • breakfast six to ten', greeting: 'Points number?', bye: 'Checkout is at eleven',
    items: [
      food('ms8-waffle', 'Waffle, Self-Made', 'The machine beeps, he runs. Tips ×1.3 for 90 s.', 4, 1.3, 1, 90, '🧇', 'LOU’S PICK'),
      keep('ms8-card', 'Plastic Key Card', 'Dead the moment it met a phone.', 3),
      drink('ms8-juice', 'Orange-Coloured Juice', 'From the tap in the wall. 🍹 for 15 s.', 2, 15),
      smokes('ms8-pack', 'Pack From the Lost and Found', 'Twenty-five feet from the door, please.'),
    ],
  },
  'motel-desert-star': {
    title: 'Desert Star Motel', sub: '1210 South • check our weekly rates', greeting: 'Local calls are free. Got anyone to call?', bye: 'Follow the yellow arrow',
    items: [
      keep('mds-star', 'Star Off a Room Door', 'Five points, one bent.', 11),
      item('mds-call', 'Phone', 'One Free Local Call', 'He breathes at it. Somebody tips him to stop.', 1, { tip: 1.25, speed: 1, secs: 90, icon: '☎️' }),
      drink('mds-cola', 'Cola From the Machine', 'Second button. The first one lies. 🍹 for 15 s.', 2, 15, {}, 'LOU’S PICK'),
      smokes('mds-pack', 'Pack at the Desk', 'Weekly rate on request.'),
    ],
  },
  'motel-sin-city': {
    title: 'Sin City Hostel', sub: '1208 South • bunks, a kitchen, a loud map', greeting: 'Top bunk or bottom?', bye: 'Pub crawl leaves at nine',
    items: [
      keep('msc-lock', 'Locker Padlock', 'Nobody knows the number. Nobody ever did.', 5),
      drink('msc-beer', 'Beer From the Shared Fridge', 'It says LUKAS on it. 🍹 for 40 s.', 3, 40, {}, 'LOU’S PICK'),
      food('msc-noodles', 'Hostel Noodles', 'Six people, one pot. Tips ×1.2 for 2 min.', 2, 1.2, 1, 120, '🍜'),
      smokes('msc-pack', 'Pack, Split Four Ways', 'He got the whole thing. Diplomacy.'),
    ],
  },
  'motel-bungalows': {
    title: 'Bungalows Hostel', sub: '1236 South • orange blinds, a lawn', greeting: 'The hammock is free till noon.', bye: 'Shoes off on the grass',
    items: [
      item('mbg-hammock', 'Garden', 'Ten Minutes in the Hammock', 'He sleeps, it swings. Sprint +15% for 60 s after.', 2, { tip: 1, speed: 1.15, secs: 60, icon: '🌿' }, 'LOU’S PICK'),
      keep('mbg-cactus', 'Prickly Pear in a Pot', 'It is the only one that pets back.', 8),
      drink('mbg-mate', 'Somebody’s Mate', 'One gourd, one straw, everybody. 🍹 for 30 s.', 3, 30),
      smokes('mbg-pack', 'Rolled by a Guy With a Guitar', 'Wonderwall is included.'),
    ],
  },
  'motel-on-the-boulevard': {
    title: 'On The Vegas Boulevard Hotel', sub: '1150 South • ask for a room by the pool', greeting: 'Pool side or parking side?', bye: 'Mind the balcony wood',
    items: [
      keep('mob-key', 'Key on a Piece of Wood', 'So nobody walks off with it. He did.', 9),
      drink('mob-tea', 'Iced Tea by the Pool', 'With a paper umbrella for his nose. 🍹 for 25 s.', 4, 25, {}, 'LOU’S PICK'),
      keep('mob-glasses', 'Sunglasses Somebody Sat On', 'He looks better in them anyway.', 7),
      smokes('mob-pack', 'Pack at the Desk', 'The ashtrays are by the palms.'),
    ],
  },
  'motel-star': {
    title: 'Star Motel', sub: 'Same name since 1947', greeting: 'Under the blue star, hon.', bye: 'It buzzes. You get used to it.',
    items: [
      keep('mst-star', 'Blue Neon Star, Pocket Size', 'It needs a wall and a plug. It has neither.', 30, [15, 'Star quality']),
      keep('mst-card', 'Postcard From 1947', 'Wish you were here. The cars are better.', 4),
      drink('mst-coffee', 'Diner Coffee, Carried Over', 'Most of it arrived. 🍹 for 25 s.', 2, 25, {}, 'LOU’S PICK'),
      smokes('mst-pack', 'Pack at the Desk', 'The crescent has 212 bulbs. He counted 9.'),
    ],
  },
  'motel-travelers': {
    title: 'Travelers Bed & Breakfast', sub: 'Hostel • breakfast till it is gone', greeting: 'Where are you travelling from? The curb?', bye: 'Safe travels, small one',
    items: [
      food('mtr-banana', 'Breakfast', 'A banana. That is the breakfast. Tips ×1.1 for 2 min.', 1, 1.1, 1, 120, '🍌'),
      keep('mtr-map', 'Map With a Hole at Las Vegas', 'From everybody’s finger.', 5),
      drink('mtr-tea', 'Tea in Somebody’s Mug', 'WORLD’S BEST DAD. 🍹 for 20 s.', 1, 20, {}, 'LOU’S PICK'),
      smokes('mtr-pack', 'Duty-Free Pack', 'From an airport he has never seen.'),
    ],
  },
  'motel-tod': {
    title: 'Tod Motor Motel', sub: '1508 South • three pink boards since 1962', greeting: 'Studio with a kitchen, or without?', bye: 'Say hi to the hibiscus',
    items: [
      keep('mtd-letter', 'A Yellow Letter O', 'The sign says T D now. Somebody will notice.', 35, [20, 'It was loose']),
      keep('mtd-key', 'Tod Key, Pink Tag', 'Number 9, upstairs.', 9),
      drink('mtd-soda', 'Grape Soda', 'As pink as it gets in a can. 🍹 for 20 s.', 2, 20, {}, 'LOU’S PICK'),
      smokes('mtd-pack', 'Pack at the Desk', 'Weekly and monthly packs on request.'),
    ],
  },
  'motel-oasis': {
    title: 'Oasis Motel', sub: '1731 South • office and smoke shop', greeting: 'You need a room or a lighter?', bye: 'The palms are real',
    items: [
      smokes('mos-pack', 'Pack From the Smoke Shop', 'Best price past Sahara, the sign says.'),
      item('mos-carton', 'Smokes', 'A Whole Carton', '+200 smokes. He sleeps on it.', 95, { smokes: 200 }, 'LOU’S PICK'),
      keep('mos-key', 'Oasis Room Key', 'A palm on one side, a cigarette burn on the other.', 9),
      drink('mos-water', 'Oasis Water', 'Tap. But from an oasis. 🍹 for 10 s.', 1, 10),
    ],
  },
  'motel-gateway': {
    title: 'Gateway Motel', sub: '928 South • here since 1931', greeting: 'We were here before the Strip was.', bye: 'Sundays are cheapest',
    items: [
      keep('mgw-bridge', 'Postcard of a Gate', 'It leads to a parking lot. It always did.', 4),
      keep('mgw-key', 'The Oldest Key on the Boulevard', 'It opens nothing now. It is heavy, though.', 19, [15, 'History in his mouth']),
      drink('mgw-coffee', 'Office Coffee', 'The pot is from 1931 too. 🍹 for 25 s.', 2, 25, {}, 'LOU’S PICK'),
      smokes('mgw-pack', 'Pack at the Desk', 'Free HBO is in the room, not in the pack.'),
    ],
  },
});
