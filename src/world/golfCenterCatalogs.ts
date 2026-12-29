import { CATALOGS } from '../shopCatalogs.ts';
import { bet, drink, food, item, keep } from './smallCasinoCatalogs.ts';

/*
 * The Las Vegas Golf Center (districts/heroGolfCenter.district.ts): the bar's window on the patio and the shop inside the front door.
 */
Object.assign(CATALOGS, {
  'gc-bar': {
    title: 'The Tenth Hole',
    sub: 'Golf Center patio • happy hour, every hour',
    greeting: 'Shoes are fine. No shoes are fine too.',
    bye: 'Mind the balls',
    items: [
      drink('gcb-bucket', 'Bucket on Ice', 'Not balls. Read the menu. 🍹 for 3 min.', 25, 180, {}, 'HAPPY HOUR'),
      drink('gcb-palmer', 'Arnold, With a Kick', 'Half tea, half lemonade, half vodka. 🍹 for 2 min.', 11, 120),
      food('gcb-dog', 'Turn Dog', 'Between the ninth hole and the first there is a hot dog. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🌭', 'LOU’S PICK'),
      food('gcb-pretzel', 'Pretzel the Size of a Cat', 'They laid them side by side. It won. Tips ×1.15 for 2 min.', 10, 1.15, 1, 120, '🥨'),
      item('gcb-cigar', 'Smokes', 'Course Cigar', '+4 smokes’ worth, lit before the second tee.', 6, { smokes: 4 }),
      bet('gcb-putt', 'Putt for a Drink', '$5, eleven feet, over a pretzel.', 5, 0.45, 12, 'Dead center, tail up. +$12!', 'It stopped on the salt.'),
    ],
  },
  'gc-shop': {
    title: 'Las Vegas Golf Center',
    sub: 'Pro shop • nine short holes and eighty bays',
    greeting: 'Range is through the back. Cats play free, buckets are extra.',
    bye: 'Keep your head down',
    items: [
      keep('gcs-visor', 'Visor With Ear Holes', 'They cut them while he waited.', 19, [10, 'On the Green']),
      keep('gcs-balls', 'Sleeve of Used Balls', 'Three, found by the airport fence. One says KEN.', 4),
      keep('gcs-tee', 'Handful of Tees', 'He mostly chews them.', 1),
      keep('gcs-wedge', 'Sand Wedge, Kitten Flex', 'For all that sand. There is a lot of sand.', 59, [20, 'Short Game']),
      food('gcs-bar', 'Starter’s Granola Bar', 'Sprint +10% for 2 min.', 3, 1, 1.1, 120, '🍫'),
    ],
  },
});
