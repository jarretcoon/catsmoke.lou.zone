// What the desks of the motels round Fremont Street sell (src/districts/motelRow.district.ts, motelTownPlan.ts).
import { CATALOGS } from '../shopCatalogs';
import { drink, food, item, keep } from './smallCasinoCatalogs';

const smokes = (id: string, name: string, desc: string) => item(id, 'Smokes', name, `+20 smokes. ${desc}`, 12, { smokes: 20 });

Object.assign(CATALOGS, {
  'motel-downtowner': {
    title: 'The Downtowner', sub: '129 North 8th • boutique hotel, cocktail lounge', greeting: 'Room, drink, or a putter?', bye: 'Mind the ninth hole',
    items: [
      drink('mdt-mule', 'Mule in a Copper Mug', 'The mug stays. Nearly. 🍹 for 90 s.', 11, 90, {}, 'LOU’S PICK'),
      keep('mdt-putter', 'Very Short Putter', 'Made for a guest his size, or for a child.', 26, [20, 'Putter’s Paradise']),
      keep('mdt-key', 'Lime Green Door Key', 'You will not walk past your door.', 9),
      smokes('mdt-pack', 'Pack From the Lounge', 'By the pool bar, under the arrow.'),
    ],
  },
  'motel-city-center': {
    title: 'City Center Motel', sub: '700 Fremont Street • one block to everything', greeting: 'Car in the court, key at the window', bye: 'Quiet after two. Three on weekends',
    items: [
      keep('mcc-key', 'City Center Key', 'Room 12, up the stair, last door.', 9),
      drink('mcc-coffee', 'Window Coffee', 'Handed through the hole in the glass. 🍹 for 25 s.', 2, 25, {}, 'LOU’S PICK'),
      food('mcc-noodles', 'Cup Noodles', 'The kettle is in the office. Tips ×1.2 for 60 s.', 3, 1.2, 1, 60, '🍜'),
      smokes('mcc-pack', 'Pack at the Window', 'Slide the money, slide the pack.'),
    ],
  },
  'motel-lucky': {
    title: 'Lucky Motel', sub: '1111 Fremont Street • air conditioned', greeting: 'You look lucky. Everybody does', bye: 'Four leaves. Count them',
    items: [
      keep('mlu-clover', 'Four-Leaf Clover in Plastic', 'One leaf is glued on.', 13, [13, 'Lucky, more or less']),
      keep('mlu-key', 'Lucky Motel Key', 'Number seven was taken. This is six and a half.', 9),
      drink('mlu-soda', 'Lime Soda', 'Green like the walls. 🍹 for 20 s.', 2, 20, {}, 'LOU’S PICK'),
      smokes('mlu-pack', 'Lucky Pack', 'All twenty are in it. That is the luck.'),
    ],
  },
  'motel-alicia': {
    title: 'Alicia Motel', sub: '1200 Fremont Street • rooms, daily, weekly', greeting: 'Daily or weekly?', bye: 'The gate sticks. Push',
    items: [
      keep('mal-key', 'Alicia Key', 'With a yellow tag, hand-written.', 8),
      keep('mal-comb', 'Pocket Comb, New', 'He has the fur for it.', 4),
      food('mal-soup', 'Bowl of Desk Soup', 'She made too much again. Tips ×1.3 for 80 s.', 4, 1.3, 1, 80, '🍲', 'LOU’S PICK'),
      smokes('mal-pack', 'Pack From the Drawer', 'Under the guest book.'),
    ],
  },
  'motel-alpine': {
    title: 'Alpine Motel Apartments', sub: '211 North 9th • by the week, by the month', greeting: 'First floor or third?', bye: 'No mountains. Everyone asks',
    items: [
      keep('map-bell', 'Little Cowbell', 'The only Alpine thing in the house.', 14, [12, 'High Country']),
      keep('map-key', 'Apartment Key', 'Two locks, one key.', 9),
      drink('map-cocoa', 'Hot Cocoa', 'In July. He insisted. 🍹 for 30 s.', 3, 30, {}, 'LOU’S PICK'),
      smokes('map-pack', 'Pack From Apartment 1', 'The manager smokes the same.'),
    ],
  },
  'motel-dragon': {
    title: 'Dragon Motel', sub: '117 North 9th • open', greeting: 'It is always open', bye: 'It says so on the door',
    items: [
      keep('mdr-dragon', 'Jade Green Dragon', 'Resin. Heavy enough to be stone.', 24, [18, 'Friend of the Dragon']),
      drink('mdr-tea', 'Jasmine Tea', 'From a thermos older than the sign. 🍹 for 40 s.', 3, 40, {}, 'LOU’S PICK'),
      keep('mdr-key', 'Dragon Key', 'Room 8. It is said to be the good one.', 9),
      smokes('mdr-pack', 'Pack Beside the Lucky Cat', 'The cat on the counter waves. He does not wave back.'),
    ],
  },
  'motel-lucky-lady': {
    title: 'Lucky Lady Motel', sub: '1308 Fremont Street • kitchenettes', greeting: 'Hello, lucky', bye: 'Open end up, or it all runs out',
    items: [
      keep('mll-shoe', 'Horseshoe', 'From a horse that came in third.', 19, [15, 'Under the horseshoe']),
      keep('mll-key', 'Lucky Lady Key', 'Red tag, white script.', 9),
      food('mll-eggs', 'Eggs on a Kitchenette', 'Two rings, one pan. Tips ×1.3 for 90 s.', 5, 1.3, 1, 90, '🍳', 'LOU’S PICK'),
      smokes('mll-pack', 'Pack From the Front Room', 'Between the dice and the matches.'),
    ],
  },
  'motel-travelers-fremont': {
    title: 'Travelers Motel', sub: '1100 Fremont Street • daily, weekly', greeting: 'Travelling far?', bye: 'Everybody comes back through here',
    items: [
      keep('mtf-map', 'Folded Road Map, 1987', 'Half the roads are houses now.', 6),
      keep('mtf-key', 'Travelers Key', 'M-O-T-E-L in five diamonds on the tag.', 9),
      drink('mtf-cola', 'Cola From the Machine', 'It gives two if he leans on it. 🍹 for 20 s.', 1, 20, {}, 'LOU’S PICK'),
      smokes('mtf-pack', 'Pack for the Road', 'The road is Fremont Street. It is short.'),
    ],
  },
  'motel-gables': {
    title: 'The Gables Motel', sub: '1301 Fremont Street • nice rooms, TV, phone', greeting: 'Nice rooms. Read the sign', bye: 'The palms were here first',
    items: [
      keep('mga-key', 'Yellow Gables Key', 'The same yellow as the door.', 9),
      keep('mga-phone', 'Room Telephone', 'It has a phone. It has always had a phone.', 17, [10, 'Nice Rooms']),
      drink('mga-tea', 'Iced Tea by the Palms', 'In the shade there are eleven of him. 🍹 for 30 s.', 3, 30, {}, 'LOU’S PICK'),
      smokes('mga-pack', 'Pack From the Front Gable', 'The other gable is a broom cupboard.'),
    ],
  },
  'motel-villa-inn': {
    title: 'Villa Inn', sub: '225 Las Vegas Boulevard South • parking in rear', greeting: 'Park in the rear', bye: 'Around the back. No, the back',
    items: [
      keep('mvi-star', 'Red Star Off a Pole', 'It fell in the wind. They have more.', 21, [16, 'Villa Star']),
      keep('mvi-key', 'Villa Inn Key', 'Green tag, room at the back.', 9),
      food('mvi-taco', 'Taco From the Truck Next Door', 'They send it over. Tips ×1.4 for 90 s.', 4, 1.4, 1, 90, '🌮', 'LOU’S PICK'),
      smokes('mvi-pack', 'Pack From the Villa', 'It is a villa if you squint.'),
    ],
  },
  'motel-fergusons': {
    title: 'Fergusons Downtown', sub: '1028 Fremont Street • coffee, makers, a lawn', greeting: 'Oat milk?', bye: 'Market is on the first Sunday',
    items: [
      drink('mfe-latte', 'Oat Latte With a Leaf in It', 'He drank round the leaf. 🍹 for 60 s.', 6, 60, {}, 'LOU’S PICK'),
      food('mfe-toast', 'Toast, Nine Dollars', 'It has seeds on it. Tips ×1.4 for 100 s.', 9, 1.4, 1, 100, '🍞'),
      keep('mfe-pot', 'Hand-Thrown Pot', 'The potter is over there. She saw him knock the first one down.', 34, [25, 'Patron of the Makers']),
      keep('mfe-flower', 'Paper Sunflower', 'Like the one on the tower, minus the glass.', 12),
      smokes('mfe-pack', 'Pack From a Man by the Trailers', 'He rolls his own. These are not those.'),
    ],
  },
  'motel-travelodge-strip': {
    title: 'Travelodge', sub: '2830 South Las Vegas Boulevard • the lobby is round the corner', greeting: 'Checking in? How many paws?', bye: 'The ice machine is under the stairs',
    items: [
      keep('mtl-bear', 'Bear in a Nightcap', 'Soft, sleepy, and shorter than he is.', 16, [16, 'Sleeps Anywhere']),
      keep('mtl-key', 'Key Card for 219', 'Works on the third try, always.', 8),
      drink('mtl-coffee', 'Lobby Coffee', 'It has been on since five. 🍹 for 40 s.', 2, 40, {}, 'LOU’S PICK'),
      smokes('mtl-pack', 'Pack From the Machine', 'You have to pull the knob hard.'),
    ],
  },
  'motel-motel-6-tropicana': {
    title: 'Motel 6', sub: '195 East Tropicana • the light is on', greeting: 'One night or six?', bye: 'We will leave the light on',
    items: [
      keep('mm6-light', 'Bedside Lamp', 'It does not switch off. That is the idea.', 14, [16, 'Light Left On']),
      keep('mm6-key', 'Room 666 Key', 'There is no room 666. There is a key.', 9),
      food('mm6-chips', 'Bag of Chips', 'From the machine by the pool. Tips ×1.3 for 80 s.', 3, 1.3, 1, 80, '🥔', 'LOU’S PICK'),
      smokes('mm6-pack', 'Pack From the Front Desk', 'Six left in it.'),
    ],
  },
  'motel-red-roof-paradise': {
    title: 'Red Roof Inn', sub: '4350 Paradise Road • pets stay free', greeting: 'Pets stay free. Is he the pet or the guest?', bye: 'Sleep easy',
    items: [
      keep('mrr-tag', 'Collar Tag With a Little Roof', 'It says GUEST. He insisted.', 15, [16, 'Stays Free']),
      food('mrr-treat', 'Treat From the Jar', 'The jar says DOGS. Nobody checks. Tips ×1.4 for 80 s.', 3, 1.4, 1, 80, '🍪', 'LOU’S PICK'),
      keep('mrr-key', 'Key to 142', 'Red, like all of it.', 9),
      smokes('mrr-pack', 'Pack From the Night Clerk', 'Kept beside the jar.'),
    ],
  },
  'motel-el-mirador': {
    title: 'El Mirador Motel', sub: '2310 South Las Vegas Boulevard • daily, weekly', greeting: 'Up the left stair or the right?', bye: 'They both go to the same place',
    items: [
      keep('mem-key', 'Key to Number 12', 'Black tag, white number.', 9),
      keep('mem-tile', 'Red Roof Tile', 'It came down by itself. He was near it.', 13, [14, 'Good View']),
      drink('mem-horchata', 'Cup of Horchata', 'The clerk makes it on Sundays. 🍹 for 40 s.', 3, 40, {}, 'LOU’S PICK'),
      smokes('mem-pack', 'Pack From the Tattoo Shop', 'He looked at the pictures for an hour first.'),
    ],
  },
  'motel-nirvana': {
    title: 'Nirvana Hotel', sub: '3961 South Las Vegas Boulevard • breakfast served', greeting: 'Peace. Smoking or non?', bye: 'Peace',
    items: [
      food('mni-shish', 'Lamb Shishlik', 'From the grill next door. Tips ×1.6 for 100 s.', 15, 1.6, 1, 100, '🍢', 'LOU’S PICK'),
      keep('mni-lotus', 'Paper Lotus', 'Pink. It floats until he helps.', 12, [16, 'Inner Peace']),
      keep('mni-key', 'White Key Card', 'White room, white door, white key.', 8),
      smokes('mni-pack', 'Pack for the Terrace', 'Two chairs, one cat.'),
    ],
  },
  'motel-diplomat': {
    title: 'The Diplomat', sub: '3478 Paradise Road • rooms on the garden', greeting: 'Diplomatic plates, or just whiskers?', bye: 'Keep off the olive trees',
    items: [
      keep('mdi-pass', 'Garden Pass', 'It says NO PETS. Somebody crossed it out for him.', 14, [16, 'Immunity']),
      keep('mdi-olive', 'Olive From the Old Tree', 'He carried it the whole way and then did not want it.', 4),
      drink('mdi-tea', 'Iced Tea on the Lawn', 'With ice, a straw and a wasp. 🍹 for 40 s.', 4, 40, {}, 'LOU’S PICK'),
      smokes('mdi-pack', 'Pack From the Gardener', 'He was going to quit.'),
    ],
  },
  'motel-gold-spike-oasis': {
    title: 'Oasis at Gold Spike', sub: 'North 6th Street • rooms round the pool', greeting: 'Records in the lobby, towels by the gate', bye: 'The gate to the Gold Spike is at the back',
    items: [
      keep('mgo-key', 'Room on the Third Gallery', 'Teal rail, orange chair, the pool below. He will jump.', 36, [16, 'Third Gallery']),
      keep('mgo-lp', 'A Record From the Lobby', 'You may take one. He took the cover.', 6),
      drink('mgo-spritz', 'Paper Cup Spritz', 'Glass is not allowed at the pool. 🍹 for 55 s.', 8, 55, {}, 'LOU’S PICK'),
      smokes('mgo-pack', 'Pack From the Deck', 'Dry. Mostly.'),
    ],
  },
  'motel-travelodge-koval': {
    title: 'Travelodge', sub: '5075 Koval Lane', greeting: 'Welcome in. Airport or Strip?', bye: 'Coffee is on until ten',
    items: [
      keep('tvk-key', 'Key to 214', 'Second floor, on the lot. Planes from six in the morning.', 34, [15, 'Frequent Lodger']),
      drink('tvk-coffee', 'Lobby Coffee', 'From the big silver one. 🍹 for 40 s.', 2, 40, {}, 'LOU’S PICK'),
      food('tvk-muffin', 'Wrapped Muffin', 'Blueberry, by its own account. Tips ×1.3 for 2 min.', 3, 1.3, 1, 120, '🧁'),
      smokes('tvk-pack', 'Pack at the Desk', 'She slides it over without looking up.'),
    ],
  },
  'motel-motel-8': {
    title: 'Motel 8', sub: '3961 South Las Vegas Boulevard', greeting: 'Sign here. No, with a pen', bye: 'The plunge closes at ten',
    items: [
      keep('m8-key', 'Key to Number 8', 'Ground floor, green door, the Bay in the window.', 24, [12, 'Number Eight']),
      keep('m8-tag', 'Plunge Tag', 'A brass tag for the pool. He uses the edge, not the pool.', 4),
      drink('m8-soda', 'Soda From the Machine', 'You hit it once, on the left. 🍹 for 40 s.', 2, 40, {}, 'LOU’S PICK'),
      smokes('m8-pack', 'Pack From the Drawer', 'Under the phone book.'),
    ],
  },
  'motel-desert-oasis': {
    title: 'Desert Oasis Motel', sub: '3965 South Las Vegas Boulevard', greeting: 'By the night, the week or the year?', bye: 'Mind the cactus',
    items: [
      keep('dom-week', 'A Week, Paid Up', 'Upstairs, over the pool. The screen makes spots on the bed.', 89, [24, 'Weekly Rate']),
      keep('dom-fob', 'Red Plastic Fob', 'Drop in any mailbox. Nobody ever did.', 5),
      food('dom-noodles', 'Noodles in the Kettle', 'The apartments have a stove. This is faster. Tips ×1.3 for 2 min.', 3, 1.3, 1, 120, '🍜', 'LOU’S PICK'),
      smokes('dom-pack', 'Pack From Number 14', 'They sell them through the window.'),
    ],
  },
  'motel-laughing-jackalope': {
    title: 'Laughing Jackalope', sub: '3969 South Las Vegas Boulevard • bar & grill', greeting: 'You two related? The ears, I mean', bye: 'Watch out for the antlers',
    items: [
      food('ljk-burger', 'Jackalope Burger', 'It is beef. The name is the name. Tips ×1.5 for 2 min.', 9, 1.5, 1, 120, '🍔', 'LOU’S PICK'),
      drink('ljk-draft', 'Cold Draft', 'In a glass with a hare on it. 🍹 for 60 s.', 4, 60, {}),
      keep('ljk-mount', 'Stuffed Jackalope', 'For the wall. The left antler wobbles. He does not trust it.', 66, [22, 'Friend of the Jackalope']),
      smokes('ljk-pack', 'Pack From Behind the Bar', 'Next to the lucky quarter.'),
    ],
  },
  'motel-howard-johnson': {
    title: 'Howard Johnson', sub: 'East Tropicana Avenue • rooms from the yard', greeting: 'Upstairs or down?', bye: 'Ice is under the stairs',
    items: [
      keep('mhj-key', 'Room 1007', 'Blue door, ground floor, easy on short legs.', 32, [14, 'Behind the Blue Door']),
      food('mhj-clam', 'Fried Clams', 'They used to be famous for these. He never forgot. Tips ×1.4 for 2 min.', 9, 1.4, 1, 120, '🦪', 'LOU’S PICK'),
      drink('mhj-shake', 'Orange Shake', 'The colour of the old roofs. 🍹 for 50 s.', 5, 50, {}),
      smokes('mhj-pack', 'Pack From the Desk', 'The clerk looks at him, then at the pack, then away.'),
    ],
  },
  'motel-paradise-royale': {
    title: 'Paradise Royale', sub: '4505 Paradise Road • studios and townhomes', greeting: 'Studio, one bedroom, or the top arch?', bye: 'First month is on the wall',
    items: [
      keep('mpr-lease', 'Lease With a Paw on It', 'Twelve months. He read none of it.', 30, [18, 'Tenant']),
      keep('mpr-unit', 'Key to a Storage Unit', 'Empty. It echoes. He tested it.', 12),
      drink('mpr-soda', 'Cold Can by the Pool', 'Out of the red machine. 🍹 for 40 s.', 3, 40, {}, 'LOU’S PICK'),
      smokes('mpr-pack', 'Pack From the Third Floor', 'Lowered on a string.'),
    ],
  },
});
