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
});
