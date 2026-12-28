import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Palace Station (palaceStationInterior.ts, palaceStationRooms.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const bet = (id: string, cat: string, name: string, desc: string, price: number, chance: number, win: number, winMsg: string, loseMsg: string, tag?: string) => item(id, cat, name, desc, price, { gamble: { chance, win, winMsg, loseMsg } }, tag);

Object.assign(CATALOGS, {
  'pst-oyster': {
    title: 'The Oyster Bar',
    sub: '18 stools, open all night, cooked in front of him • Palace Station',
    greeting: 'The line is two hours, hon. Unless you fit under it.',
    bye: 'Do not make eye contact with the line',
    items: [
      food('pst-panroast', 'Pan Roast', 'Shrimp, crab and lobster in a tomato cream. Two hours of line, gone in a minute. Tips ×1.7 for 5 min.', 29, 1.7, 1, 300, '🍲', 'LOU’S PICK'),
      food('pst-gumbo', 'Seafood Gumbo', 'He asked for a heat of ten. He regrets nothing below eight. Sprint +25% for 2 min.', 24, 1, 1.25, 120, '🍛'),
      food('pst-oysters', 'Oysters on the Half Shell', 'Six of them. He licked the first and swallowed the rest. Tips ×1.4 for 3 min.', 19, 1.4, 1, 180, '🦪'),
      food('pst-cioppino', 'Cioppino', 'Everything from the sea, in one bowl, looking at him. Tips ×1.6 for 4 min.', 28, 1.6, 1, 240, '🦞'),
      drink('pst-oyster-beer', 'Cold Beer in a Cold Glass', 'For the heat of ten. 🍹 for 60 s.', 6, 60),
    ],
  },
  'pst-bar': {
    title: 'The Center Bar',
    sub: 'Under the screens, in the middle of the floor • Palace Station',
    greeting: 'Locals’ price or tourists’ price? You look local. You look very local.',
    bye: 'The poker in the bar top says hi',
    items: [
      drink('pst-draft', 'Draft Beer', 'Cheap, cold and gone. 🍹 for 60 s.', 5, 60),
      drink('pst-marg', 'House Margarita', 'He eats the salt and leaves the lime. 🍹 for 2 min.', 9, 120, {}, 'LOU’S PICK'),
      drink('pst-whiskey', 'Whiskey, Neat', 'He looks into it like it owes him money. 🍹 for 3 min.', 11, 180),
      drink('pst-water', 'Water in a Tall Glass', 'He will knock it over. It is priced in. 🍹 for 20 s.', 1, 20),
      food('pst-pretzels', 'Bar Pretzels', 'A bowl that forty hands have been in. And now a paw. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥨'),
    ],
  },
  'pst-charcoal': {
    title: 'The Charcoal Room',
    sub: 'Steaks and chops, red leather, a wall of wine • Palace Station',
    greeting: 'We do have a dress code. The fur is fine.',
    bye: 'We will wrap the bone',
    items: [
      food('pst-ribeye', 'Bone-In Ribeye', 'Bigger than he is. He started from the middle. Tips ×1.8 for 5 min.', 62, 1.8, 1, 300, '🥩', 'LOU’S PICK'),
      food('pst-chop', 'Double Pork Chop', 'Cut twice as thick for twice the nap. Tips ×1.6 for 4 min.', 39, 1.6, 1, 240, '🍖'),
      food('pst-shrimpcock', 'Shrimp Cocktail', 'A glass full of toys. Tips ×1.4 for 3 min.', 18, 1.4, 1, 180, '🦐'),
      food('pst-potato', 'Loaded Baked Potato', 'Warm. He slept on it first. Sprint +10% for 2 min.', 11, 1, 1.1, 120, '🥔'),
      drink('pst-cab', 'Cabernet from the Wall', 'They need a ladder for it. He does not. 🍹 for 3 min.', 17, 180),
    ],
  },
  'pst-brass': {
    title: 'The Brass Fork',
    sub: 'Kitchen and bar • breakfast at any hour he calls morning',
    greeting: 'Sit anywhere. Not on the pie case.',
    bye: 'Come back for dinner. It is also breakfast',
    items: [
      food('pst-steakeggs', 'Steak and Eggs', 'The Vegas breakfast. He had it at 4 a.m. and 4 p.m. Tips ×1.4 for 4 min.', 15, 1.4, 1, 240, '🍳', 'LOU’S PICK'),
      food('pst-chickenwaffle', 'Chicken and Waffles', 'The bird is his. The waffle is a plate. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🧇'),
      food('pst-pie', 'Slice of Pie', 'From the glass case with the paw prints on it. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🥧'),
      food('pst-coffee', 'Coffee, Refilled Forever', 'She has not stopped pouring. Sprint +25% for 60 s.', 3, 1, 1.25, 60, '☕'),
      drink('pst-mary', 'Bloody Mary', 'A salad with a kick. 🍹 for 2 min.', 9, 120),
    ],
  },
  'pst-baccarat': {
    title: 'Stadium Baccarat',
    sub: 'One dealer, two big screens, twenty-one seats • Palace Station',
    greeting: 'Player, Banker or Tie? The screen has a timer. It is not kind.',
    bye: 'Next shoe in a minute',
    items: [
      bet('pst-bac-player', 'Bets', 'Player ($10)', 'Nine wins. He can count to nine. A little under one in two pays $20.', 10, 0.45, 20, 'PLAYER, NATURAL NINE! The whole stadium hums. $20 for Lou.', 'Banker takes it with a seven. Two rows down, somebody closes a notebook.', 'EVEN MONEY'),
      bet('pst-bac-banker', 'Bets', 'Banker ($10)', 'What the regulars bet, and they have notebooks. A little under one in two pays $19.', 10, 0.46, 19, 'BANKER! The house keeps a dollar and slides over $19.', 'Player draws a six out of nowhere. The notebooks are updated.'),
      bet('pst-bac-tie', 'Bets', 'Tie ($5)', 'Everybody tells him not to. One in ten or so pays $45.', 5, 0.09, 45, 'TIE! Nobody bets the tie. Lou bet the tie. $45!', 'No tie. There is never a tie.'),
      keep('pst-bac-card', 'Score Card and Tiny Pencil', 'He filled it with circles. It is the best system in the room.', 1, [3, 'Pattern Spotter']),
    ],
  },
  'pst-bingo': {
    title: 'Palace Bingo',
    sub: 'The house began as a bingo hall • B, I, N, G, O and a very quiet crowd',
    greeting: 'How many packs, sweetheart? And do you have your own dauber?',
    bye: 'Shhh. She is calling',
    items: [
      bet('pst-bingo-pack', 'Cards', 'One Pack ($5)', 'Six cards. He sits on four of them. About one in eight pays $30.', 5, 0.13, 30, 'BINGO! Lou yowls it. Two hundred heads turn. $30!', 'B 7. She needed B 7 too. So did everyone.'),
      bet('pst-bingo-big', 'Cards', 'The Big Pack ($20)', 'More paper than cat. About one in twelve pays $180.', 20, 0.085, 180, 'BINGO on the coverall! The caller checks it twice and counts out $180.', 'One number short. For the ninth year running, says the lady next to him.', 'BIG GAME'),
      keep('pst-dauber', 'Purple Dauber', 'He has daubed the card, the table and his own nose.', 3, [4, 'Dauber Hands']),
      keep('pst-troll', 'Lucky Troll Doll', 'Green hair, no luck so far. It sits by the cards and stares at him.', 6),
    ],
  },
  'pst-bingosnack': {
    title: 'The Bingo Snack Bar',
    sub: 'Quiet food for a quiet game',
    greeting: 'Anything crunchy, you eat it between games.',
    bye: 'Wrappers off before the next number, please',
    items: [
      food('pst-hotdog', 'Hot Dog', 'He takes the dog. The bun is a bed. Tips ×1.2 for 2 min.', 4, 1.2, 1, 120, '🌭', 'LOU’S PICK'),
      food('pst-nachos', 'Nachos', 'The orange comes off the paws by Thursday. Tips ×1.2 for 3 min.', 6, 1.2, 1, 180, '🧀'),
      food('pst-candybar', 'Candy Bar', 'Unwrapped very, very slowly. Sprint +15% for 90 s.', 2, 1, 1.15, 90, '🍫'),
      drink('pst-wine-spritz', 'White Wine Spritzer', 'What the winning table drinks. 🍹 for 90 s.', 6, 90),
    ],
  },
  'pst-book': {
    title: 'Race & Sports Book',
    sub: 'Odds on the wall, slips at the window • Palace Station',
    greeting: 'Who do you like? And please do not chase the horses on the screen.',
    bye: 'Keep your ticket. No, do not chew it',
    items: [
      bet('pst-straight', 'Bets', 'Cats, minus 3 and a half ($11)', 'He bets with his heart. A little under one in two pays $21.', 11, 0.47, 21, 'CATS COVER! Lou never doubted it. $21 at the window.', 'Dogs by a field goal. It is always the dogs.'),
      bet('pst-parlay', 'Bets', 'Three-Team Parlay ($5)', 'Two will hit. About one in ten pays $40.', 5, 0.1, 40, 'ALL THREE! The man on the next stool buys him a wing. $40!', 'Two out of three. A classic.', 'TEMPTING'),
      bet('pst-horse', 'Bets', 'The 7 Horse to Win ($2)', 'Named Laser Pointer. About one in nine pays $15.', 2, 0.11, 15, 'LASER POINTER BY A NOSE! $15 and a hoarse cat.', 'Laser Pointer went off the wall and never came back.'),
      keep('pst-slip', 'Losing Ticket, Laminated', 'The one that got away by half a point.', 4, [5, 'Souvenir Hoarder']),
    ],
  },
  'pst-tailgate': {
    title: 'Tailgate Social',
    sub: 'The bar in the sports book • every game, all at once',
    greeting: 'Grab a stool. Your team is on eleven. All of them are on eleven.',
    bye: 'Overtime! Sit back down',
    items: [
      drink('pst-pitcher', 'Pitcher of Beer', 'For the table. He is the table. 🍹 for 4 min.', 16, 240),
      drink('pst-lager', 'Pint of Lager', 'He watches the bubbles, not the game. 🍹 for 90 s.', 7, 90),
      food('pst-tailwings', 'Smoked Wings', 'Smoked. He asked if you can get them in a soft pack. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🍗', 'LOU’S PICK'),
      food('pst-sliders', 'Three Sliders', 'Cat-sized burgers. At last. Tips ×1.3 for 3 min.', 12, 1.3, 1, 180, '🍔'),
      food('pst-poppers', 'Jalapeño Poppers', 'He popped one. He ran a lap. Sprint +25% for 60 s.', 9, 1, 1.25, 60, '🌶️'),
    ],
  },
  'pst-panda': {
    title: 'Panda Express',
    sub: 'Two scoops and a side • Palace Station food hall',
    greeting: 'Free sample? ...That is the whole tray, sir.',
    bye: 'Your fortune is stuck to your chin',
    items: [
      food('pst-orange', 'Orange Chicken Plate', 'Sweet, sticky, a week in the whiskers. Tips ×1.3 for 3 min.', 11, 1.3, 1, 180, '🍊', 'LOU’S PICK'),
      food('pst-kungpao', 'Kung Pao Chicken', 'He eats around the peanuts and the point. Sprint +15% for 2 min.', 11, 1, 1.15, 120, '🍗'),
      food('pst-chowmein', 'Chow Mein', 'String. Edible string. Tips ×1.2 for 3 min.', 6, 1.2, 1, 180, '🍜'),
      food('pst-rangoon', 'Cream Cheese Rangoon', 'Three crisp hats full of cheese. Tips ×1.15 for 2 min.', 3, 1.15, 1, 120, '🥟'),
      food('pst-fortune', 'Fortune Cookie', 'YOU WILL SOON NAP. It is right every time. Sprint +10% for 60 s.', 1, 1, 1.1, 60, '🥠'),
    ],
  },
  'pst-wingstop': {
    title: 'Wingstop',
    sub: 'Where a cat gets his wings • Palace Station food hall',
    greeting: 'Bone-in or boneless? Yeah, I figured.',
    bye: 'Napkins are over there. So is the hose',
    items: [
      food('pst-lemonpepper', 'Lemon Pepper Wings', 'Ten of them, none left to tell of it. Tips ×1.35 for 3 min.', 13, 1.35, 1, 180, '🍗', 'LOU’S PICK'),
      food('pst-atomic', 'Atomic Wings', 'He saw time. Sprint +30% for 60 s.', 13, 1, 1.3, 60, '🔥'),
      food('pst-garlicparm', 'Garlic Parmesan Wings', 'Nobody hugs him for an hour. That was the plan. Tips ×1.3 for 3 min.', 13, 1.3, 1, 180, '🧄'),
      food('pst-fries', 'Seasoned Fries', 'They blow away if he chases them. Tips ×1.15 for 2 min.', 4, 1.15, 1, 120, '🍟'),
      food('pst-ranch', 'Cup of Ranch', 'No wings, just the cup. No questions. Tips ×1.1 for 2 min.', 1, 1.1, 1, 120, '🥛'),
    ],
  },
  'pst-rockets': {
    title: 'Johnny Rockets',
    sub: 'Burgers, shakes and a jukebox tune • Palace Station food hall',
    greeting: 'Hey there, cool cat! ...Sorry. I say that to everyone.',
    bye: 'Smile at your ketchup',
    items: [
      food('pst-rocket', 'The Original Burger', 'He took the lettuce out and put it on the next table. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🍔', 'LOU’S PICK'),
      food('pst-chilidog', 'Chili Dog', 'One of these words he likes. Tips ×1.25 for 3 min.', 9, 1.25, 1, 180, '🌭'),
      food('pst-shake', 'Vanilla Shake', 'And the rest of it in the metal cup. That one is his. Tips ×1.2 for 3 min.', 7, 1.2, 1, 180, '🥤'),
      food('pst-rings', 'Onion Rings', 'He wore one all the way to the slots. Sprint +10% for 2 min.', 5, 1, 1.1, 120, '🧅'),
    ],
  },
  'pst-lindo': {
    title: 'Lindo Michoacán',
    sub: 'The counter window • Palace Station food hall',
    greeting: '¡Pásale, gatito! What are you having?',
    bye: 'Gracias. And give back the salsa',
    items: [
      food('pst-carnitas', 'Carnitas Plate', 'Slow pork, fast cat. Tips ×1.35 for 3 min.', 14, 1.35, 1, 180, '🐖', 'LOU’S PICK'),
      food('pst-tacos', 'Three Street Tacos', 'Two for him, one for the pigeon he owes. Tips ×1.25 for 3 min.', 9, 1.25, 1, 180, '🌮'),
      food('pst-fishtaco', 'Fish Taco', 'The fish did not suffer. The tortilla did. Sprint +15% for 2 min.', 6, 1, 1.15, 120, '🐟'),
      food('pst-churro', 'Churro', 'A stick. He brought it back twice. Tips ×1.15 for 2 min.', 4, 1.15, 1, 120, '🥖'),
      drink('pst-paloma', 'Paloma', 'Means dove. He asked for two. 🍹 for 90 s.', 9, 90),
    ],
  },
  'pst-lounge': {
    title: 'High Limit Lounge',
    sub: 'Walnut, blue leather, a wall of lit bottles • Palace Station',
    greeting: 'Good evening, sir. Your usual? You have never been here, sir.',
    bye: 'The chair will remember you. It is suede',
    items: [
      drink('pst-old', 'Old Fashioned', 'One big square rock. He stares it down. 🍹 for 3 min.', 16, 180, {}, 'LOU’S PICK'),
      drink('pst-martini', 'Dirty Martini', 'Two olives, both on the floor now. 🍹 for 2 min.', 15, 120),
      drink('pst-cognac', 'The Good Cognac', 'He only wanted the glass. It is a very sittable glass. 🍹 for 5 min.', 45, 300),
      food('pst-cashews', 'Warm Cashews', 'In a silver dish, with a tiny spoon he has hidden. Tips ×1.2 for 3 min.', 7, 1.2, 1, 180, '🥜'),
      item('pst-cigar', 'Smokes', 'Two Loose Smokes', 'From the drawer nobody talks about. +2 smokes.', 4, { smokes: 2 }),
    ],
  },
  'pst-starbucks': {
    title: 'Starbucks',
    sub: 'By the front desk • Palace Station',
    greeting: 'Name for the cup? ...I am going to write "Lew".',
    bye: 'Lew! Lew? Order for Lew!',
    items: [
      food('pst-espresso', 'Double Espresso', 'He heard colors all the way to the casino. Sprint +30% for 60 s.', 4, 1, 1.3, 60, '☕', 'LOU’S PICK'),
      food('pst-psl', 'Pumpkin Spice Latte', 'It is always the season somewhere. Sprint +15% for 2 min.', 7, 1, 1.15, 120, '🎃'),
      food('pst-pupcup', 'Cup of Whipped Cream', 'They have a dog name for it. He let that go. Tips ×1.2 for 2 min.', 1, 1.2, 1, 120, '🍦'),
      food('pst-croissant', 'Butter Croissant', 'Forty layers. He took them off one at a time. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🥐'),
    ],
  },
  'pst-gifts': {
    title: 'Palace Station Gifts',
    sub: 'By the tower elevators • trains, dice, things with the logo on',
    greeting: 'You break it, you bought it. You are already looking at the shelf.',
    bye: 'Receipt is in the bag. The cat is also in the bag',
    items: [
      keep('pst-loco', 'Tin Locomotive', 'It whistles when he sits on it. So does he.', 24, [6, 'Station Master']),
      keep('pst-mug', 'Oyster Bar Mug', 'I SURVIVED THE LINE. He did not stand in it.', 14, [4, 'Line Cutter']),
      keep('pst-dice', 'Retired Dice', 'Drilled, cancelled and done with the business. Like some people upstairs.', 7),
      item('pst-hat', 'Wear', 'Conductor’s Trucker Hat', 'Wearable • +1 Swag. ALL ABOARD on the front, no train behind.', 20, { wear: 'trucker-hat' }),
      food('pst-taffy', 'Bag of Taffy', 'His mouth is shut until Tuesday. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🍬'),
    ],
  },
  'pst-sundries': {
    title: 'Sundries',
    sub: 'Halfway down the walk • aspirin, jerky, regret',
    greeting: 'Everything you forgot, at the price you remember forgetting it.',
    bye: 'The casino is that way. The casino is always that way',
    items: [
      item('pst-pack', 'Smokes', 'Pack of Smokes', 'Behind the counter, where the good things live. +20 smokes.', 15, { smokes: 20 }, 'ESSENTIAL'),
      food('pst-jerky', 'Beef Jerky', 'It fights back. Tips ×1.15 for 3 min.', 8, 1.15, 1, 180, '🥓', 'LOU’S PICK'),
      food('pst-energy', 'Energy Drink', 'He is vibrating at a frequency dogs resent. Sprint +25% for 90 s.', 5, 1, 1.25, 90, '⚡'),
      keep('pst-comb', 'Travel Comb', 'It gave up near the tail.', 3),
    ],
  },
});
