import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of M Resort (mResortInterior.ts, and the bar by the pool of metro/places/mResort.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'mre-lobby': {
    title: 'Lobby Bar',
    sub: 'Under the red ceiling • M Resort',
    greeting: 'Checking in, checking out, or just checking?',
    bye: 'He watched you leave through forty feet of glass',
    items: [
      drink('mre-red', 'Red Ceiling', 'Pomegranate, gin, one gold scroll of lemon. 🍹 for 2 min.', 15, 120, {}, 'LOU’S PICK'),
      drink('mre-bubbles', 'Glass of Bubbles', 'They go up. You watched all of them. 🍹 for 90 s.', 14, 90),
      drink('mre-cream', 'Cream, Neat (no booze)', 'In a stemmed glass, on a napkin. 🍹 for 30 s.', 6, 30),
      food('mre-olives', 'Warm Olives', 'Chased across the marble. Tips ×1.1 for 2 min.', 8, 1.1, 1, 120, '🫒'),
    ],
  },
  'mre-cafe': {
    title: 'M Café',
    sub: 'Coffee and pastry, from early to late • M Resort',
    greeting: 'For here, for the pool, or for the machines?',
    bye: 'The barista spelled it “M. Lou”',
    items: [
      drink('mre-flat', 'Flat White (no booze)', 'Flat, white, gone. Speed ×1.25 for 90 s.', 6, 10, { speed: 1.25, secs: 90 }, 'LOU’S PICK'),
      drink('mre-cold', 'Cold Brew (no booze)', 'Your tail has its own plans now. Speed ×1.35 for 90 s.', 6, 10, { speed: 1.35, secs: 90 }),
      food('mre-danish', 'Cheese Danish', 'The middle first, then the rest. Tips ×1.1 for 2 min.', 6, 1.1, 1, 120, '🥐'),
      food('mre-gelato', 'Two Scoops of Gelato', 'Pistachio and more pistachio. Tips ×1.15 for 2 min.', 8, 1.15, 1, 120, '🍨'),
    ],
  },
  'mre-32': {
    title: '32 Degrees Draft',
    sub: 'Close to a hundred taps, all of them cold',
    greeting: 'Every one of these pulls. Please pick one, not all.',
    bye: 'The rail is made of ice. Your nose found out',
    items: [
      drink('mre-pils', 'Frozen Rail Pilsner', 'Thirty-two degrees and not one more. 🍹 for 90 s.', 8, 90, {}, 'LOU’S PICK'),
      drink('mre-amber', 'Desert Amber', 'The color of the lamps over the walk. 🍹 for 90 s.', 9, 90),
      drink('mre-flight', 'Flight of Four', 'You are a cat. You land every time. 🍹 for 2 min.', 14, 120),
      food('mre-mix', 'Bar Mix', 'Only the little fish were eaten. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🥨'),
    ],
  },
  'mre-mbar': {
    title: 'M Bar',
    sub: 'The round one at the end of the walk',
    greeting: 'Sit anywhere. It has no corners.',
    bye: 'You walked round it twice looking for the end',
    items: [
      drink('mre-mule', 'The M Mule', 'In a copper cup you can see yourself in. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('mre-old', 'Old Fashioned', 'One big ice cube, batted twice. 🍹 for 2 min.', 14, 120),
      drink('mre-gold', 'Golden Funnel', 'Named for the lamp. Poured like it too. 🍹 for 2 min.', 15, 120),
      drink('mre-soda', 'Soda and Lime (no booze)', 'It hissed first. 🍹 for 20 s.', 4, 20),
    ],
  },
  'mre-anthony': {
    title: 'Anthony’s Prime Steak & Seafood',
    sub: 'The counter by the casino • M Resort',
    greeting: 'The dining room is full. The counter never is.',
    bye: 'They wrapped the bone for you, with a bow',
    items: [
      food('mre-filet', 'Filet, Eight Ounces', 'Cut small, by request of nobody. Tips ×1.45 for 3 min.', 54, 1.45, 1, 180, '🥩', 'LOU’S PICK'),
      food('mre-lobster', 'Lobster Tail', 'A tail for a tail. Tips ×1.4 for 3 min.', 48, 1.4, 1, 180, '🦞'),
      food('mre-crab', 'Crab Cake', 'All crab. No cake, you checked. Tips ×1.3 for 2 min.', 22, 1.3, 1, 120, '🦀'),
      drink('mre-cab', 'Glass of Cabernet', 'It has legs. It did not run. 🍹 for 2 min.', 16, 120),
    ],
  },
  'mre-tavern': {
    title: 'Raiders Tavern Bar',
    sub: 'Black, silver and forty screens',
    greeting: 'Black fur gets a discount. No, it doesn’t.',
    bye: 'Somebody in face paint saluted you',
    items: [
      drink('mre-silver', 'Silver Pint', 'Served in black and silver, like you at night. 🍹 for 90 s.', 9, 90, {}, 'LOU’S PICK'),
      drink('mre-black', 'Black Hole Stout', 'Goes in, does not come out. 🍹 for 2 min.', 10, 120),
      drink('mre-marg', 'Fourth-Down Margarita', 'You went for it. 🍹 for 2 min.', 14, 120),
      drink('mre-ginger', 'Ginger Beer (no booze)', 'Bites back. 🍹 for 20 s.', 5, 20),
    ],
  },
  'mre-grill': {
    title: 'Raiders Tavern & Grill',
    sub: 'From the kitchen side',
    greeting: 'Kickoff food or halftime food?',
    bye: 'Your plate went back cleaner than it came',
    items: [
      food('mre-burger', 'The Tavern Burger', 'With a flag in it. You took the flag. Tips ×1.3 for 2 min.', 19, 1.3, 1, 120, '🍔', 'LOU’S PICK'),
      food('mre-wing', 'Dry-Rub Wings', 'Ten. Then none. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍗'),
      food('mre-fish', 'Fish and Chips', 'You had it at fish. Tips ×1.3 for 2 min.', 20, 1.3, 1, 120, '🐟'),
      food('mre-tots', 'Loaded Tots', 'They roll. This is the best part. Speed ×1.15 for 2 min.', 12, 1, 1.15, 120, '🥔'),
    ],
  },
  'mre-deli': {
    title: 'Vig Deli',
    sub: 'The house takes a small cut. Of pastrami',
    greeting: 'Number forty-one? That’s you. It’s always you.',
    bye: 'He slipped you the end of the turkey',
    items: [
      food('mre-pastrami', 'Pastrami on Rye', 'Taller than it is wide, like the hotel. Tips ×1.3 for 2 min.', 17, 1.3, 1, 120, '🥪', 'LOU’S PICK'),
      food('mre-tuna', 'Tuna Melt', 'No comment. Eaten with both eyes shut. Tips ×1.35 for 2 min.', 15, 1.35, 1, 120, '🐟'),
      food('mre-soup', 'Matzo Ball Soup', 'A ball. In soup. You looked at it for a while. Speed ×1.2 for 2 min.', 9, 1.1, 1.2, 120, '🍲'),
      food('mre-pickle', 'Half-Sour Pickle', 'You jumped three feet. Then you ate it. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥒'),
    ],
  },
  'mre-jayde': {
    title: 'Jayde Fuzion',
    sub: 'Noodles, sushi and dumplings',
    greeting: 'The fish is very fresh. Please stop whispering to it.',
    bye: 'Your fortune: you will be hungry again in an hour',
    items: [
      food('mre-nigiri', 'Salmon Nigiri', 'Six. You left the rice in a neat row. Tips ×1.35 for 2 min.', 18, 1.35, 1, 120, '🍣', 'LOU’S PICK'),
      food('mre-dumpling', 'Pork Dumplings', 'They squeak. Tips ×1.25 for 2 min.', 13, 1.25, 1, 120, '🥟'),
      food('mre-udon', 'Seafood Udon', 'Long, slow, worth it. Speed ×1.2 for 2 min.', 19, 1.1, 1.2, 120, '🍜'),
      drink('mre-tea', 'Jasmine Tea (no booze)', 'You pushed the cup exactly one inch. 🍹 for 20 s.', 4, 20),
    ],
  },
  'mre-shop': {
    title: 'The M Store',
    sub: 'Things with an M on them • M Resort',
    greeting: 'Turn it round and it says W. Please don’t.',
    bye: 'You turned it round',
    items: [
      keep('mre-letter', 'Small White M', 'One foot high. The real one is forty-five.', 24),
      keep('mre-drum', 'Amber Lamp, Desk Size', 'Glows like the walk at night.', 42),
      keep('mre-card', 'Opening Day Card', 'March 1, 2009. Fireworks not included.', 19),
      keep('mre-robe', 'White Hotel Robe', 'Still too long. Still warm.', 72, [2, 'Wore a hotel robe to the tables']),
      keep('mre-dice', 'Pair of Red Dice', 'Used once, by somebody lucky.', 12, [1, 'Rolled dice down a marble hall']),
    ],
  },
  'mre-pool': {
    title: 'Pool Bar',
    sub: 'Under the green roof • M Resort',
    greeting: 'The mountains are free. The rest is on the board.',
    bye: 'You drank from the pool again, didn’t you',
    items: [
      drink('mre-blue', 'Something Blue', 'As blue as the hotel. Nobody knows why. 🍹 for 2 min.', 15, 120, {}, 'LOU’S PICK'),
      drink('mre-lemon', 'Frozen Lemonade (no booze)', 'Brain freeze, nine times. 🍹 for 30 s.', 8, 30),
      food('mre-club', 'Club Sandwich', 'Four corners, four naps. Tips ×1.25 for 2 min.', 17, 1.25, 1, 120, '🥪'),
      food('mre-shrimp', 'Chilled Shrimp', 'Counted twice, eaten once. Speed ×1.2 for 2 min.', 19, 1.1, 1.2, 120, '🍤'),
      keep('mre-towel', 'Pool Towel', 'Blue and white, warm from the sun.', 22),
    ],
  },
});
