import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus and shelves for the Treasure Island village front (tiVillageFront.ts): Señor Frog's, the Mystère box
 * office, Gilley's Saloon, two Margarita Bars, a Starbucks and the CVS, plus the Starbucks kiosk by the boardwalk.
 * Prices are rounded 2026 Strip prices; the effects are cat logic (collectibles pay out degen points).
 */

Object.assign(CATALOGS, {
  'tv-senor-frogs': {
    title: "Señor Frog's",
    sub: "Treasure Island • Sirens' Cove • Tacos, nachos and a lot of yard-long drinks",
    greeting: '¡Hola! Sit by the water. The music is loud on purpose.',
    bye: '¡Adiós, amigo!',
    items: [
      food('sf-nachos', 'Mountain of Nachos', 'Chips, queso, pico, jalapeños. Tips ×1.25 for 2 min.', 19, 1.25, 1, 120, '🧀'),
      food('sf-fajita', 'Fajitas Mixtas', 'Sizzling skillet, tortillas on the side. Tips ×1.35 for 2 min.', 32, 1.35, 1, 120, '🌮', 'LOU’S PICK'),
      drink('sf-yard', 'Yard-Long Margarita', 'The famous plastic yard. 🍹 for 5 min.', 28, 300, {}, 'HOUSE'),
      drink('sf-shot', 'Wooly Shot', 'A shot with the bartender and a bell. 🍹 for 3 min.', 14, 180),
      item('sf-hat', 'Merch', 'Frog Sombrero', 'Tiny frog on a tiny hat. Lou refuses to take it off. Collectible.', 20, { collect: true, degen: [6, 'Frog Hat Lou'] }),
    ],
  },
  'tv-mystere-office': {
    title: 'Mystère Box Office',
    sub: 'Treasure Island • Cirque du Soleil • Since 1993',
    greeting: 'One for tonight? Seats in section C see the whole circle. The cat is free if it stays in the bag.',
    bye: 'Enjoy the show',
    items: [
      item('my-ticket', 'Tickets', 'Mystère Ticket (Cat Section)', 'Standing room, nearest the aerial acts. Collectible.', 78, { collect: true, degen: [10, 'Cirque Cat'] }, 'TONIGHT'),
      item('my-poster', 'Merch', 'Mystère Poster', 'The blue swirl, signed by nobody in particular. Collectible.', 25, { collect: true, degen: [4, 'Poster Child'] }),
      item('my-nose', 'Merch', 'Red Foam Nose', 'It does not fit. Lou wears it anyway. Collectible.', 8, { collect: true, degen: [3, 'Clown Cat'] }),
    ],
  },
  'tv-gilleys': {
    title: "Gilley's Saloon, Dance Hall & BBQ",
    sub: 'Treasure Island • Mechanical bull • Live country • Smoked brisket',
    greeting: 'Howdy! Boots on the dance floor, bull in the corner. The cat can ride at midnight.',
    bye: 'Y’all come back',
    items: [
      food('gi-brisket', 'Brisket Plate', 'Fourteen hours in the smoker. Tips ×1.4 for 2 min.', 34, 1.4, 1, 120, '🥩', 'LOU’S PICK'),
      food('gi-ribs', 'Half Rack of Ribs', 'Sticky sauce, pickles and a slice of white bread. Tips ×1.35 for 2 min.', 29, 1.35, 1, 120, '🍖'),
      food('gi-cornbread', 'Skillet Cornbread', 'Honey butter on the side. Sprint +15% for 2 min.', 9, 1, 1.15, 120, '🌽'),
      drink('gi-whiskey', 'Whiskey Neat', 'Bourbon in a short glass. 🍹 for 3 min.', 13, 180),
      drink('gi-lonestar', 'Longneck Lager', 'Ice cold with a lime. 🍹 for 2 min.', 8, 120),
    ],
  },
  'tv-margarita-sirens': {
    title: "Sirens' Cove Margarita Bar",
    sub: 'Treasure Island • Frozen margaritas by the water • Salt on every rim',
    greeting: 'Frozen or on the rocks? Sit by the cove, the ships are free to look at.',
    bye: 'Salud',
    items: [
      drink('ms-frozen', 'Frozen Lime Margarita', 'Brain freeze included. 🍹 for 2 min.', 16, 120, {}, 'HOUSE'),
      drink('ms-strawberry', 'Strawberry Swirl', 'Half lime, half strawberry. 🍹 for 2 min.', 17, 120),
      drink('ms-coronarita', 'Coronarita', 'A frozen margarita with a beer upside down in it. 🍹 for 4 min.', 22, 240),
      food('ms-chips', 'Chips & Salsa', 'A basket that is never quite empty. Sprint +10% for 90 s.', 7, 1, 1.1, 90, '🌶️'),
    ],
  },
  'tv-margarita-jolly': {
    title: 'Jolly Roger Margarita Bar',
    sub: 'Treasure Island • Rum runners and pirate margaritas • Skull-and-crossbones glasses',
    greeting: 'Ahoy. The treasure is in the glass.',
    bye: 'Fair winds',
    items: [
      drink('mj-pirate', 'Pirate Margarita', 'Dark rum float and a skull stirrer. 🍹 for 3 min.', 18, 180, {}, 'HOUSE'),
      drink('mj-runner', 'Rum Runner', 'Blackberry, banana, a slow burn. 🍹 for 3 min.', 17, 180),
      drink('mj-mango', 'Mango Tajín Margarita', 'Sweet, hot and chilled. 🍹 for 2 min.', 16, 120),
      item('mj-glass', 'Merch', 'Skull Souvenir Glass', 'Keep the glass, forget the night. Collectible.', 15, { collect: true, degen: [4, 'Jolly Roger Lou'] }),
    ],
  },
  'tv-starbucks': {
    title: 'Starbucks',
    sub: 'Treasure Island • Strip level • Open early, open late',
    greeting: 'Hi there! What can I start for you? Lou, I’ll write “Lou” on it.',
    bye: 'Have a great day',
    items: [
      drink('sb-latte', 'Grande Latte', 'Double shot, steamed milk. Sprint +15% for 2 min.', 6, 0, { speed: 1.15, secs: 120, icon: '☕' }, 'HOUSE'),
      drink('sb-coldbrew', 'Cold Brew', 'Steeped overnight, over ice. Sprint +20% for 90 s.', 5, 0, { speed: 1.2, secs: 90, icon: '🧊' }),
      drink('sb-frap', 'Caramel Frappuccino', 'A milkshake that learned to code. Sprint +10% for 2 min.', 7, 0, { speed: 1.1, secs: 120, icon: '🥤' }),
      food('sb-croissant', 'Butter Croissant', 'Flaky, warmed. Tips ×1.15 for 90 s.', 4, 1.15, 1, 90, '🥐'),
    ],
  },
  'tv-cvs': {
    title: 'CVS pharmacy',
    sub: 'Treasure Island • Snacks, sunscreen, phone chargers and a very late-night aisle',
    greeting: 'Pharmacy is in the back. The cat food is next to the cough drops.',
    bye: 'Thanks for stopping in',
    items: [
      item('cv-water', 'Drinks', 'Dasani Water (1 L)', 'The reason people go to CVS. Sprint +10% for 90 s.', 3, { speed: 1.1, secs: 90, icon: '💧' }),
      item('cv-sun', 'Merch', 'SPF 50 Sunscreen', 'Lou will not use it. Collectible.', 11, { collect: true, degen: [3, 'Sun Smart'] }),
      item('cv-charger', 'Merch', 'Phone Charger Cable', 'Two dollars for the cable, nine for the brick. Collectible.', 12, { collect: true, degen: [3, 'Fully Charged'] }),
      drink('cv-energy', 'Energy Drink', 'Cold blue can. Sprint +20% for 90 s.', 4, 0, { speed: 1.2, secs: 90, icon: '⚡' }),
      food('cv-jerky', 'Beef Jerky Bag', 'Peppered, chewy, rare. Tips ×1.15 for 90 s.', 8, 1.15, 1, 90, '🥓'),
    ],
  },
});
