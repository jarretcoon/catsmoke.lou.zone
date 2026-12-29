import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the Gold Coast (goldCoastInterior.ts, and the bar by the pool of metro/places/goldCoast.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'gc-bar': {
    title: 'The Casino Bar',
    sub: 'Red stools, open all night • Gold Coast',
    greeting: 'Your usual? You have a usual now.',
    bye: 'He tipped in lint',
    items: [
      drink('gc-old', 'Old Fashioned', 'Older than the carpet. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('gc-margarita', 'House Margarita', 'Salt on the rim, salt on the whiskers. 🍹 for 2 min.', 9, 120),
      drink('gc-draft', 'Draft in a Frozen Glass', 'He stuck to it for a while. 🍹 for 75 s.', 5, 75),
      drink('gc-coffee', 'Graveyard Shift Coffee (no booze)', 'Brewed at noon, served at four. Runs ×1.15 for 2 min.', 3, 0, { speed: 1.15, secs: 120, icon: '☕' }),
      drink('gc-cream', 'Shot of Cream (no booze)', 'Neat. 🍹 for 30 s.', 4, 30),
    ],
  },
  'gc-pingpang': {
    title: 'Ping Pang Pong',
    sub: 'Dim sum by day, everything else by night',
    greeting: 'One guest? One whole fish?',
    bye: 'He left the bones in a perfect row',
    items: [
      food('gc-siumai', 'Pork and Shrimp Siu Mai', 'Four in a basket. None in the basket. Runs ×1.12, tips ×1.25 for 5 min.', 9, 1.25, 1.12, 300, '🥟', 'LOU’S PICK'),
      food('gc-fish', 'Steamed Whole Fish', 'It looked at him. He looked back. Tips ×1.35 for 4 min.', 32, 1.35, 1, 240, '🐟'),
      food('gc-duck', 'Half a Roast Duck', 'The other half ran. Tips ×1.3 for 5 min.', 24, 1.3, 1, 300, '🦆'),
      food('gc-hargow', 'Crystal Shrimp Dumplings', 'You can see the shrimp. He saw it first. Tips ×1.2 for 4 min.', 9, 1.2, 1, 240, '🦐'),
      drink('gc-jasmine', 'Pot of Jasmine Tea', 'Very calm for one minute. Runs ×1.1 for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '🍵' }),
    ],
  },
  'gc-noodle': {
    title: 'Noodle Exchange',
    sub: 'Bowls over the counter until late',
    greeting: 'Slurping is a compliment.',
    bye: 'Exchanged: one bowl, empty',
    items: [
      food('gc-wonton', 'Wonton Noodle Soup', 'He fished it. Runs ×1.12, tips ×1.25 for 5 min.', 14, 1.25, 1.12, 300, '🍜', 'LOU’S PICK'),
      food('gc-chow', 'Beef Chow Fun', 'Wide noodles, wide cat. Tips ×1.25 for 4 min.', 15, 1.25, 1, 240, '🥡'),
      food('gc-congee', 'Rice Porridge with Fish', 'For the morning after, at any hour. Runs ×1.15 for 3 min.', 10, 1, 1.15, 180, '🥣'),
      drink('gc-boba', 'Milk Tea with Pearls', 'He batted every pearl across the floor. Runs ×1.1 for 2 min.', 6, 0, { speed: 1.1, secs: 120, icon: '🧋' }),
    ],
  },
  'gc-gifts': {
    title: 'Gold Coast Gifts',
    sub: 'By the front desk',
    greeting: 'If it is gold, it is plastic.',
    bye: 'Paid in small coins, warm ones',
    items: [
      keep('gc-coin', 'Chocolate Doubloon', 'Foil outside. He will not find out what is inside.', 3),
      keep('gc-shell', 'Seashell From the Desert Coast', 'Hold it to an ear: slot machines.', 9),
      keep('gc-shirt', 'Bowling Shirt, “Lou” on the Pocket', 'Red and cream. Somebody else’s Lou, once.', 34, [25, 'Name on the pocket']),
      drink('gc-water', 'Cold Water (no booze)', 'Nine tenths of the Mojave plan. Runs ×1.1 for 90 s.', 3, 0, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },
  'gc-bingo': {
    title: 'Bingo Desk',
    sub: 'Seven hundred and twenty seats upstairs, six sessions a day',
    greeting: 'Daubers are not toys, sir.',
    bye: 'B, nothing. O, well',
    items: [
      keep('gc-dauber', 'Purple Dauber', 'He signed three walls before anybody looked.', 4, [10, 'Dauber paw']),
      keep('gc-troll', 'Lucky Troll', 'Pink hair. Has seen things.', 7),
      keep('gc-card', 'Last Night’s Card', 'One number short. Framed, in his heart.', 2),
      food('gc-nachos', 'Bingo Nachos', 'The cheese is a color, not a food. Tips ×1.15 for 4 min.', 7, 1.15, 1, 240, '🧀'),
    ],
  },
  'gc-lanes': {
    title: 'Shoes & Lanes',
    sub: 'Seventy lanes. He gets one • Gold Coast Bowling Center',
    greeting: 'What size are the back ones?',
    bye: 'Returned three shoes. We gave him four',
    items: [
      item('gc-shoes', 'Lanes', 'Rental Shoes, Two Pair', 'Red, blue, sprayed twice. Runs ×1.2 for 3 min.', 6, { tip: 1, speed: 1.2, secs: 180, icon: '🎳' }, 'LOU’S PICK'),
      keep('gc-pin', 'Retired Pin', 'Hit 41,000 times. Holds no grudge.', 18, [15, 'Pin on the shelf']),
      keep('gc-ball', 'House Ball, Six Pounds', 'Heavier than he is in the morning.', 22),
    ],
  },
  'gc-snack': {
    title: 'Snack Bar at the Lanes',
    sub: 'Behind lane seventy, more or less',
    greeting: 'Order by number. There is no number.',
    bye: 'Fries were counted. Fries were eaten',
    items: [
      food('gc-dog', 'Alley Dog', 'It is a name. He checked. Tips ×1.2 for 4 min.', 6, 1.2, 1, 240, '🌭', 'LOU’S PICK'),
      food('gc-fries', 'Basket of Fries', 'Crinkled, like his ears. Tips ×1.1 for 3 min.', 5, 1.1, 1, 180, '🍟'),
      food('gc-pizza', 'Slice from Under the Lamp', 'Since eleven. Runs ×1.1, tips ×1.1 for 3 min.', 5, 1.1, 1.1, 180, '🍕'),
      drink('gc-pitcher', 'Pitcher for One', 'The other glasses are for show. 🍹 for 2 min.', 14, 120),
      drink('gc-slush', 'Blue Slush (no booze)', 'It is blue flavor. Runs ×1.15 for 2 min.', 4, 0, { speed: 1.15, secs: 120, icon: '🧊' }),
    ],
  },
  'gc-pool': {
    title: 'Pool Bar',
    sub: 'Under the beams, over the tiles • Gold Coast',
    greeting: 'Towels are for guests. You are, technically, a guest.',
    bye: 'Did not swim. Will never swim',
    items: [
      drink('gc-colada', 'Piña Colada', 'He wears the umbrella. 🍹 for 2 min.', 11, 120, {}, 'LOU’S PICK'),
      drink('gc-bucket', 'Bucket of Lagers', 'Four bottles, two paws. 🍹 for 2 min.', 20, 120),
      drink('gc-lemonade', 'Lemonade (no booze)', 'He made the face. Runs ×1.1 for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '🍋' }),
      food('gc-tacos', 'Two Fish Tacos', 'The tacos were in the way. Tips ×1.2 for 4 min.', 9, 1.2, 1, 240, '🌮'),
    ],
  },
});
