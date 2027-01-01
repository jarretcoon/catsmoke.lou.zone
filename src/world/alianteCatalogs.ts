import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Aliante (alianteInterior.ts, and the bar by the pool of metro/places/aliante.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true });

Object.assign(CATALOGS, {
  'aliante-lime': {
    title: 'The Salted Lime',
    sub: '2,700 empty bottles overhead. Do not look at us • Aliante',
    greeting: 'The lamp up there? All tequila. All empty. Long story.',
    bye: 'He counted the bottles, lost his place, and left',
    items: [
      drink('ali-salt', 'House Margarita, Salted', 'Lick the rim. You were going to anyway. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('ali-repo', 'Reposado, Neat', 'Rested for eleven months. You do that by lunch. 🍹 for 2 min.', 15, 120),
      drink('ali-agua', 'Lime and Soda (no booze)', 'The lime is real. The salt is extra. 🍹 for 20 s.', 4, 20),
      food('ali-guac', 'Guacamole for One Paw', 'Mashed at the table, then mashed by you. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🥑'),
      food('ali-street', 'Three Street Tacos', 'The street is indoors now. Tips ×1.3 for 2 min.', 14, 1.3, 1, 120, '🌮'),
    ],
  },
  'aliante-eta': {
    title: 'ETA Lounge',
    sub: 'Red glass, dark stools, no arrivals board • Aliante',
    greeting: 'ETA? About two minutes. Three if you keep staring.',
    bye: 'He arrived. That was the whole plan',
    items: [
      drink('ali-red', 'The Red Shelf', 'Nobody knows which bottle it was. 🍹 for 2 min.', 14, 120, {}, 'LOU’S PICK'),
      drink('ali-marti', 'Martini, Two Olives', 'The olives are toys. We have seen it before. 🍹 for 2 min.', 15, 120),
      drink('ali-lager', 'Cold Lager', 'It comes with a coaster to push off the bar. 🍹 for 90 s.', 8, 90),
      drink('ali-milk', 'Warm Milk, Shaken (no booze)', 'The shaking is for show. 🍹 for 30 s.', 5, 30),
      food('ali-nuts', 'Bar Nuts', 'Free in spirit. Tips ×1.1 for 90 s.', 5, 1.1, 1, 90, '🥜'),
    ],
  },
  'aliante-mrkt': {
    title: 'MRKT',
    sub: 'Green glass, white cloths, two kinds of animal • Aliante',
    greeting: 'The sea half or the land half? You may not have both halves.',
    bye: 'He sent his compliments to the fish',
    items: [
      food('ali-filet', 'Filet, Eight Ounces', 'A twentieth of you, before dinner. Tips ×1.6 for 3 min.', 62, 1.6, 1, 180, '🥩', 'LOU’S PICK'),
      food('ali-bass', 'Sea Bass in Miso', 'It was somebody. It is delicious. Tips ×1.5 for 3 min.', 48, 1.5, 1, 180, '🐟'),
      food('ali-tower', 'Small Shellfish Tower', 'The one tower here you may climb. Tips ×1.4 for 2 min.', 54, 1.4, 1, 120, '🦞'),
      food('ali-mac', 'Lobster Mac', 'The good part is hiding. Dig. Tips ×1.3 for 2 min.', 24, 1.3, 1, 120, '🧀'),
      drink('ali-pinot', 'Pinot, by the Glass', 'By the glass, not in the glass. Sit next to it. 🍹 for 2 min.', 17, 120),
    ],
  },
  'aliante-render': {
    title: 'Render Modern Kitchen',
    sub: 'A kitchen, but from now • Aliante',
    greeting: 'Sit anywhere. Not there. That is the grill.',
    bye: 'He finished the plate, and then the placemat',
    items: [
      food('ali-benny', 'Crab Benedict', 'A hat of sauce on everything. Tips ×1.4 for 2 min.', 19, 1.4, 1, 120, '🦀', 'LOU’S PICK'),
      food('ali-smash', 'Double Smash Burger', 'They were angry with it. It worked. Tips ×1.3 for 2 min.', 17, 1.3, 1, 120, '🍔'),
      food('ali-waffle', 'Chicken and Waffle', 'Two birds walked in. Only the waffle is square. Tips ×1.3 for 2 min.', 18, 1.3, 1, 120, '🧇'),
      drink('ali-drip', 'Bottomless Coffee (no booze)', 'We checked. There is a bottom. 🍹 for 20 s.', 5, 20),
    ],
  },
  'aliante-capri': {
    title: 'Capriotti’s Sandwich Shop',
    sub: 'Sandwiches by the foot • Aliante',
    greeting: 'Nine, twelve or twenty inches? You are about twenty.',
    bye: 'He is asleep along a twenty-inch roll. A perfect fit',
    items: [
      food('ali-turkey', 'Turkey, Stuffing, Cranberry', 'A whole Thursday in November. Tips ×1.4 for 2 min.', 14, 1.4, 1, 120, '🥪', 'LOU’S PICK'),
      food('ali-steak', 'Cheese Steak', 'It drips where you have just washed. Tips ×1.3 for 2 min.', 14, 1.3, 1, 120, '🥩'),
      food('ali-ital', 'The Italian', 'Four meats and an opinion. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🥖'),
      drink('ali-birch', 'Root Beer (no booze)', 'Tastes of a tree that went to college. 🍹 for 20 s.', 4, 20),
    ],
  },
  'aliante-rockets': {
    title: 'Johnny Rockets',
    sub: 'Chrome, red stools, 1950-something • Aliante',
    greeting: 'Hey there, cool cat. I have waited all week to say that.',
    bye: 'He spun on the stool until we had to stop him',
    items: [
      food('ali-orig', 'Burger, No. 1', 'They only needed the one number. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🍔', 'LOU’S PICK'),
      food('ali-shake', 'Strawberry Shake', 'The rest comes in the steel cup. So does your head. Run ×1.2 for 2 min.', 9, 1, 1.2, 120, '🥤'),
      food('ali-fries', 'Fries With a Ketchup Smile', 'It smiles. You do not. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🍟'),
    ],
  },
  'aliante-rubios': {
    title: 'Rubio’s Coastal Grill',
    sub: 'The coast is that way. Far that way • Aliante',
    greeting: 'Fish taco? I have not even finished the question.',
    bye: 'He left the taco, and took the fish',
    items: [
      food('ali-fish', 'The Fish Taco', 'You can stop reading. Tips ×1.4 for 2 min.', 6, 1.4, 1, 120, '🐟', 'LOU’S PICK'),
      food('ali-shrimp', 'Shrimp Burrito', 'As long as your tail, and heavier. Tips ×1.4 for 2 min.', 15, 1.4, 1, 120, '🌯'),
      food('ali-bowl', 'Salmon Bowl', 'A bowl with your name on it. We can add the name. Tips ×1.3 for 2 min.', 16, 1.3, 1, 120, '🥣'),
      drink('ali-horch', 'Agua Fresca (no booze)', 'Water that made something of itself. 🍹 for 20 s.', 4, 20),
    ],
  },
  'aliante-coffee': {
    title: 'Starbucks',
    sub: 'They will write LEW on the cup • Aliante',
    greeting: 'Name for the order? L, O, U. Great. Order for Blue.',
    bye: 'Order for Blue has left the building',
    items: [
      drink('ali-latte', 'Iced Latte (no booze)', 'Mostly milk. We know who we are talking to. 🍹 for 30 s.', 7, 30, {}, 'LOU’S PICK'),
      food('ali-shot', 'Double Espresso', 'Your ears will hum. Run ×1.3 for 60 s.', 5, 1, 1.3, 60, '☕'),
      food('ali-pop', 'Cake on a Stick', 'The stick is yours to keep. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🍡'),
      food('ali-tuna', 'Cheese Danish', 'The label promised nothing and kept its word. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🥐'),
    ],
  },
  'aliante-shop': {
    title: 'Aliante Gift Shop',
    sub: 'Winged things, and things you forgot • Aliante',
    greeting: 'If you break the glass bird, you have bought a glass bird.',
    bye: 'One glass bird, paid in full, in pieces',
    items: [
      keep('ali-bird', 'A Blue Glass Bird', 'Looks at you as if it knew.', 24),
      keep('ali-cap', 'A Cap With a Bird on It', 'No holes for ears. They fold.', 28),
      keep('ali-towel', 'A Pool Towel', 'Orange. It is now your towel.', 19),
      keep('ali-snow', 'A Snow Globe of North Las Vegas', 'It snows more in there than it ever did here.', 16),
      drink('ali-water', 'Bottled Water (no booze)', 'Four dollars of it. 🍹 for 10 s.', 4, 10),
      food('ali-jerky', 'Turkey Jerky', 'It fought back a little. Run ×1.1 for 2 min.', 9, 1, 1.1, 120, '🥓'),
    ],
  },
  'aliante-pool': {
    title: 'Resort Pool Bar',
    sub: 'Orange chairs, blue water, one dry cat • Aliante',
    greeting: 'The water is that way. I see. The shade is this way.',
    bye: 'He took a towel, two chairs and the shade',
    items: [
      drink('ali-slush', 'Lemonade, Frozen (no booze)', 'Your ears go numb. 🍹 for 30 s.', 7, 30, {}, 'LOU’S PICK'),
      drink('ali-orange', 'Orange Crush', 'It matches the chairs. 🍹 for 2 min.', 13, 120),
      food('ali-dog', 'A Hot Dog', 'You have met. It did not end well. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🌭'),
      keep('ali-ptowel', 'A Towel With a Past', 'Somebody was happy on it once.', 12),
    ],
  },
});
