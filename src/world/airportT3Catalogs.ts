import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Terminal 3's counters (src/districts/airportT3.ts): eight of the airlines that check in there, the information desk, the two currency exchanges, the shops,
 * the bar and the checkpoint. They open in the shared shop dialog. Prices are the game's, not the airlines' fare rules or anybody's exchange rate.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Counter', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Bar', name, desc, price, { buzz }, tag);
const keep = (id: string, name: string, desc: string, price: number, tag?: string, degen?: [number, string]) => item(id, 'Souvenirs', name, desc, price, { collect: true, ...(degen ? { degen } : {}) }, tag);

/** An airline's counter: a pass to keep, then what it sells. */
const airline = (name: string, greeting: string, bye: string, items: AbcItem[]) => ({ title: `${name} • Check-in`, sub: 'Level 2 • Terminal 3 • Harry Reid International', greeting, bye, items });
const bag = (id: string, desc: string, price: number) => food(id, 'Checked Bag', `${desc} A little faster for 3 min.`, price, 1, 1.08, 180, '🧳');
const pet = (id: string, desc: string, price: number) => food(id, 'Pet in Cabin', `${desc} Tips ×1.25 for 3 min.`, price, 1.25, 1, 180, '🐈');

Object.assign(CATALOGS, {
  'ap-t3-ba': airline('British Airways', 'Good evening. London, is it? And will the cat be having the window?', 'Do enjoy the flight', [
    keep('t3-ba-pass', 'Boarding Pass to London', 'Ten hours in seat 2A, if he had a passport. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    bag('t3-ba-bag', 'One case, twenty-three kilos, no questions.', 60),
    food('t3-ba-tea', 'Tea for the Queue', 'Milk first. Do not argue. Faster for 3 min.', 5, 1, 1.12, 180, '🫖'),
    food('t3-ba-biscuit', 'Shortbread', 'Two fingers in tartan paper. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🍪'),
  ]),
  'ap-t3-vs': airline('Virgin Atlantic', 'Hello you. Off to London with nothing but whiskers?', 'See you up there', [
    keep('t3-vs-pass', 'Boarding Pass, Upper Deck Dreams', 'Red ink, his name spelled right for once. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    bag('t3-vs-bag', 'Tagged, weighed, waved goodbye.', 65),
    food('t3-vs-seat', 'Seat by the Bar', 'It has a rail to lean on. Tips ×1.2 for 3 min.', 45, 1.2, 1, 180, '💺'),
    keep('t3-vs-socks', 'Red Flight Socks', 'Two pairs: he has four feet. Collectible.', 12),
  ]),
  'ap-t3-ac': airline('Air Canada', 'Bonjour, hello. Toronto? It is minus nine. You have the coat for it.', 'Bon voyage', [
    keep('t3-ac-pass', 'Boarding Pass to Toronto', 'In two languages, misspelled in both. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    bag('t3-ac-bag', 'The skis go at the end, by the wall.', 40),
    pet('t3-ac-pet', 'Under the seat, in the soft carrier, sorry about that.', 100),
    food('t3-ac-maple', 'Maple Cookies', 'Shaped like the leaf. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🍁'),
  ]),
  'ap-t3-kl': airline('KLM', 'Goedenavond. Amsterdam tonight, and yes, there are canals. And yes, there are fish.', 'Tot ziens', [
    keep('t3-kl-pass', 'Boarding Pass to Amsterdam', 'Blue all over. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    keep('t3-kl-house', 'Little Blue House', 'A canal house as tall as his paw. Collectible.', 22, 'LOU’S PICK'),
    bag('t3-kl-bag', 'It arrives when he does. Usually.', 60),
    food('t3-kl-waffle', 'Stroopwafel', 'Warm it on a cup of coffee. Tips ×1.15 for 2 min.', 4, 1.15, 1, 120, '🧇'),
  ]),
  'ap-t3-ha': airline('Hawaiian Airlines', 'Aloha! The ninth island says goodbye, the first eight say hello.', 'Mahalo', [
    keep('t3-ha-pass', 'Boarding Pass to Honolulu', 'Smells faintly of flowers. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    keep('t3-ha-lei', 'Shell Lei', 'Fits round a small neck twice. Collectible.', 15, 'ALOHA'),
    bag('t3-ha-cooler', 'Everybody here checks a cooler.', 45),
    food('t3-ha-juice', 'Guava Juice', 'Pink and very cold. A little faster for 2 min.', 4, 1, 1.08, 120, '🧃'),
  ]),
  'ap-t3-as': airline('Alaska Airlines', 'Seattle, Portland, or somewhere with salmon? He is pointing at salmon.', 'Fly safe', [
    keep('t3-as-pass', 'Boarding Pass to Seattle', 'Slightly damp already. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    bag('t3-as-bag', 'On the belt in twenty minutes at the other end, they promise.', 40),
    pet('t3-as-pet', 'The baggage people have met cats before.', 100),
    food('t3-as-cheese', 'Fruit and Cheese Plate', 'He leaves the fruit. Tips ×1.2 for 3 min.', 12, 1.2, 1, 180, '🧀'),
  ]),
  'ap-t3-b6': airline('JetBlue', 'New York or Boston? Either way there are snacks.', 'Thanks for flying with us', [
    keep('t3-b6-pass', 'Boarding Pass to New York', 'Red-eye, the way he likes it. Collectible.', 0, undefined, [5, 'Frequent Flyer']),
    food('t3-b6-room', 'More Legroom Seat', 'Four legs, all of them happy. Tips ×1.2 for 3 min.', 39, 1.2, 1, 180, '💺'),
    pet('t3-b6-pet', 'One small cat, one small carrier.', 125),
    food('t3-b6-chips', 'Blue Potato Chips', 'As many bags as he can carry: one. Tips ×1.1 for 90 s.', 0, 1.1, 1, 90, '🥔', 'FREE'),
  ]),
  'ap-t3-f9': airline('Frontier', 'Which animal would you like on the tail? We have a lynx. It is nearly you.', 'Hold on to your hat', [
    keep('t3-f9-pass', 'Boarding Pass to Denver', 'Printed small, to save on ink. Collectible.', 5, undefined, [5, 'Frequent Flyer']),
    food('t3-f9-bundle', 'The Whole Bundle', 'A bag, a seat, and a place near the front. A little faster for 4 min.', 70, 1, 1.1, 240, '🎫'),
    keep('t3-f9-card', 'Tail Animal Card', 'The lynx. It looks like his uncle. Collectible.', 0, 'LOU’S PICK'),
    pet('t3-f9-pet', 'A real animal, on an airline that paints them.', 99),
  ]),
  't3-info': {
    title: 'Airport Information',
    sub: 'Level Zero • Terminal 3 • ask us anything',
    greeting: 'Welcome to Las Vegas. Taxis are straight outside, the tables are everywhere, and no, that is not a stupid question.',
    bye: 'Enjoy Las Vegas',
    items: [
      food('t3-plugs', 'Ear Plugs', 'For the hotel next to the club. A little faster for 3 min.', 2, 1, 1.06, 180, '👂'),
      keep('t3-map', 'Map of the Strip', 'Folds out to four times his size. He sleeps on it. Collectible.', 0, 'FREE'),
      food('t3-tip', 'Local Tip', 'Drink water, tip the driver, walk one casino farther. Tips ×1.1 for 5 min.', 0, 1.1, 1, 300, '💡'),
      keep('t3-pin', 'Volunteer Pin', 'ASK ME, it says. Nobody asks him twice. Collectible.', 6),
    ],
  },
  't3-exchange': {
    title: 'Currency Exchange',
    sub: 'Terminal 3 • Harry Reid International',
    greeting: 'Pounds, euros, pesos, won. We buy, we sell, we count it twice.',
    bye: 'Count it, please',
    items: [
      keep('t3-pound', 'One Pound Coin', 'Two metals, twelve sides. Slides nicely off a table. Collectible.', 2),
      keep('t3-euro', 'Two Euro Coin', 'Somebody’s change from Amsterdam. Collectible.', 3),
      keep('t3-yen', 'Lucky Five Yen', 'It has a hole in it, for a collar. Collectible.', 1, 'LUCKY'),
      food('t3-roll', 'A Roll of Quarters', 'It makes him look like he means business. Tips ×1.15 for 3 min.', 10, 1.15, 1, 180, '🪙'),
    ],
  },
  't3-coffee': {
    title: 'Level Zero Coffee',
    sub: 'Level Zero • Terminal 3',
    greeting: 'What time is it where you came from? I will make it strong.',
    bye: 'Your bag just went past',
    items: [
      food('t3-flat', 'Flat White', 'Small, serious. Faster for 3 min.', 6, 1, 1.13, 180, '☕'),
      food('t3-iced', 'Iced Latte', 'More ice than latte. It is hot out. Faster for 3 min.', 7, 1, 1.12, 180, '🧋'),
      food('t3-milk', 'Saucer of Warm Milk', 'Not on the board. For regulars with tails. Tips ×1.2 for 2 min.', 2, 1.2, 1, 120, '🥛'),
      food('t3-muffin', 'Blueberry Muffin', 'He takes the top and leaves you the rest. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🧁'),
      food('t3-bagel', 'Bagel with Lox', 'The bagel is optional. Tips ×1.2 for 3 min.', 13, 1.2, 1, 180, '🥯', 'LOU’S PICK'),
    ],
  },
  't3-gifts': {
    title: 'Vegas Gifts & News',
    sub: 'Level Zero • Terminal 3',
    greeting: 'Magnets three for ten. Nobody ever buys one.',
    bye: 'Mind the escalator',
    items: [
      keep('t3-magnet', 'Welcome Sign Magnet', 'It holds up a parking ticket. Collectible.', 4),
      keep('t3-plane', 'Die-Cast Airliner', 'Rolls right off any shelf. Collectible.', 18, undefined, [5, 'Frequent Flyer']),
      keep('t3-chips', 'Chocolate Poker Chips', 'Real foil, real chocolate, not legal tender. Collectible.', 7),
      item('t3-hat', 'Travel', 'Trucker Hat', 'Wearable • +1 Swag. VEGAS on the front, sweat on the inside by noon.', 14, { wear: 'trucker-hat' }),
      food('t3-paper', 'Morning Paper', 'He sits on the page you are reading. Tips ×1.05 for 5 min.', 3, 1.05, 1, 300, '📰'),
      food('t3-water', 'Big Bottle of Water', 'The only souvenir you will need by noon. A little faster for 3 min.', 5, 1, 1.07, 180, '💧'),
    ],
  },
  't3-news': {
    title: 'Last Call News & Gifts',
    sub: 'Level 2, ticketing • Terminal 3',
    greeting: 'Forgot to bring something home? They always do.',
    bye: 'Have a good flight',
    items: [
      keep('t3-shotglass', 'Neon Shot Glass', 'Proof that you were here. Collectible.', 8),
      keep('t3-neck', 'Butterfly Postcard', 'The three thousand over the escalator, all in one picture. Collectible.', 2, 'ART'),
      keep('t3-cards', 'Deck Dealt on the Strip', 'One corner clipped, so it stays honest. Collectible.', 5),
      food('t3-gum', 'Gum for the Ears', 'Chew on the way up. A little faster for 2 min.', 3, 1, 1.05, 120, '🍬'),
      food('t3-jerky', 'Beef Jerky', 'He can open the bag himself. Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🥩'),
    ],
  },
  't3-bites': {
    title: 'Runway Bites',
    sub: 'Level 2, ticketing • Terminal 3',
    greeting: 'Eat now. Up there it is pretzels.',
    bye: 'Boarding starts early',
    items: [
      food('t3-tuna', 'Tuna Melt', 'He was already looking at it. Tips ×1.25 for 3 min.', 12, 1.25, 1, 180, '🥪', 'LOU’S PICK'),
      food('t3-pretzel', 'Soft Pretzel', 'Bigger than the one on the plane by far. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🥨'),
      food('t3-salad', 'Chicken Salad', 'Hold the salad. Tips ×1.15 for 3 min.', 13, 1.15, 1, 180, '🥗'),
      food('t3-lemonade', 'Lemonade', 'Sour enough to wake a red-eye. A little faster for 3 min.', 5, 1, 1.1, 180, '🍋'),
    ],
  },
  't3-bar': {
    title: 'Crafted Bar',
    sub: 'Level 2, across from international check-in • Terminal 3',
    greeting: 'You have two hours. That is one drink, slowly, or three.',
    bye: 'Do not miss it',
    items: [
      drink('t3-draft', 'Local Draft', 'Brewed a few miles from this stool. 🍹 for 40 s.', 11, 40),
      drink('t3-marg', 'Prickly Pear Margarita', 'Desert pink. 🍹 for 55 s.', 17, 55, 'HOUSE'),
      drink('t3-neat', 'Whiskey, Neat', 'No ice, no hurry. 🍹 for 60 s.', 18, 60),
      food('t3-sandwich', 'Turkey Sandwich', 'For the passenger. The turkey is for the cat. Tips ×1.2 for 3 min.', 15, 1.2, 1, 180, '🥪'),
    ],
  },
  't3-tsa': {
    title: 'Checkpoint for the E and D Gates',
    sub: 'Level 2 • Terminal 3 • boarding pass and ID, please',
    greeting: 'Boarding pass? No? Then this is as far as it goes, little one. The Strip flight leaves from Terminal 1, Gate A20.',
    bye: 'Next, please',
    items: [
      food('t3-pre', 'PreCheck Sign-Up', 'Shoes stay on. He has none. A little faster for 5 min.', 78, 1, 1.12, 300, '🛂', 'FAST LANE'),
      keep('t3-tag', 'Cabin Bag Tag', 'A bit of elastic to bat about. Collectible.', 0),
      food('t3-tray', 'Ride in a Grey Tray', 'Once through the rollers, for the picture. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🗃️'),
    ],
  },
  't3-lost': {
    title: 'Lost & Found',
    sub: 'Level 2 • Terminal 3 • thirty days, then it is anybody’s',
    greeting: 'We have forty umbrellas. In Las Vegas. Do not ask me.',
    bye: 'Check your pockets',
    items: [
      keep('t3-boot', 'One Cowboy Boot', 'Left foot. The right one is still out there. Collectible.', 6),
      keep('t3-ring', 'Wedding Ring, Unclaimed', 'Engraved with a date and a chapel. Collectible.', 30, 'NO QUESTIONS'),
      keep('t3-brolly', 'Umbrella Number Forty-One', 'Nobody will miss it. Collectible.', 4),
      item('t3-shades', 'Lost things', 'Somebody’s Sunglasses', 'Wearable • +1 Swag. They look better on him.', 9, { wear: 'cheap-shades' }),
    ],
  },
});
