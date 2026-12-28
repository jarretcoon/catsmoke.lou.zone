import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the Tuscany on Flamingo Road (tuscanyInterior.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'tu-bar': {
    title: 'The Center Bar',
    sub: 'In the middle of the floor, under the orange light • Tuscany',
    greeting: 'We saved you the stool with the good view of the good machine.',
    bye: 'It pays on the way out. Sometimes',
    items: [
      drink('tub-draft', 'Domestic Draft', 'Cold and uncomplicated, like a windowsill in January. 🍹 for 60 s.', 5, 60),
      drink('tub-chianti', 'House Chianti', 'The glass is taller than he is. He manages. 🍹 for 2 min.', 9, 120, {}, 'LOU’S PICK'),
      drink('tub-negroni', 'Negroni', 'Bitter, red, on one big rock he bats at. 🍹 for 2 min.', 12, 120),
      drink('tub-soda', 'Soda and Lime (no booze)', 'For the drive he should not be doing. 🍹 for 20 s.', 2, 20),
      food('tub-olives', 'Bowl of Olives', 'He eats none and moves all of them. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🫒'),
    ],
  },
  'tu-pub': {
    title: 'Pub 365',
    sub: 'A different beer for every day of the year',
    greeting: 'What day is it? Then you’re having that one.',
    bye: 'See you tomorrow. Different beer',
    items: [
      drink('tup-day', 'Beer of the Day', 'He has a card. It has 365 boxes. Four are stamped. 🍹 for 90 s.', 7, 90, {}, 'TODAY ONLY'),
      drink('tup-sour', 'Raspberry Sour', 'His face does the thing. 🍹 for 90 s.', 9, 90),
      drink('tup-barrel', 'Barrel-Aged Something', 'From the bottom of the list, where the numbers get big. 🍹 for 4 min.', 18, 240),
      food('tup-wings', 'Pub Wings', 'Twelve bones to hide in the booth. Tips ×1.25 for 3 min.', 14, 1.25, 1, 180, '🍗', 'LOU’S PICK'),
      food('tup-tots', 'Loaded Tots', 'Golden, small, and they roll. Sprint +15% for 90 s.', 9, 1, 1.15, 90, '🥔'),
      keep('tup-mug', '365 Club Mug', 'His name goes on the wall on day 365. He is a cat of short plans.', 25, [75, 'joined the 365 Club at Pub 365']),
    ],
  },
  'tu-gardens': {
    title: 'Tuscany Gardens',
    sub: 'Italian steakhouse • white cloths, red wine',
    greeting: 'Buonasera, signore. A table for one very small gentleman?',
    bye: 'Grazie. Please return the breadstick',
    items: [
      food('tug-filet', 'Filet, Rare', 'He asked them to walk it past a candle. Tips ×1.7 for 5 min.', 48, 1.7, 1, 300, '🥩', 'LOU’S PICK'),
      food('tug-osso', 'Osso Buco', 'Dinner with a bone in it. Somebody finally understands. Tips ×1.6 for 4 min.', 39, 1.6, 1, 240, '🍖'),
      food('tug-lasagna', 'Lasagna', 'He knows another cat who swears by it. Tips ×1.4 for 4 min.', 24, 1.4, 1, 240, '🍝', 'CLASSIC'),
      food('tug-calamari', 'Calamari', 'Rings. He wears one. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🦑'),
      drink('tug-super', 'A Big Red', 'The waiter pours, Lou nods, nobody laughs. 🍹 for 3 min.', 19, 180),
    ],
  },
  'tu-cafe': {
    title: 'Marilyn’s Café',
    sub: 'Open around the clock, pictures of her on every wall',
    greeting: 'Hi, sugar. Counter or booth?',
    bye: 'Mind the step in those heels',
    items: [
      food('tuc-steakeggs', 'Steak & Eggs', 'The steak for him, the eggs for the look of it. Tips ×1.4 for 4 min.', 16, 1.4, 1, 240, '🍳', 'LOU’S PICK'),
      food('tuc-pancake', 'Short Stack', 'Three pancakes, one paw print each. Sprint +15% for 90 s.', 9, 1, 1.15, 90, '🥞'),
      food('tuc-tuna', 'Tuna Melt', 'He would like it without the bread. And the cheese. Tips ×1.3 for 3 min.', 12, 1.3, 1, 180, '🐟'),
      food('tuc-shake', 'Pink Milkshake', 'With a cherry nobody can catch. Tips ×1.2 for 3 min.', 7, 1.2, 1, 180, '🥤'),
      food('tuc-coffee', 'Bottomless Coffee', 'He finds the bottom. Sprint +25% for 60 s.', 4, 1, 1.25, 60, '☕'),
    ],
  },
  'tu-piazza': {
    title: 'Piazza Lounge',
    sub: 'Live music, no cover, red stools',
    greeting: 'The band takes requests. Not that one.',
    bye: 'Two drinks minimum, one encore maximum',
    items: [
      drink('tuz-martini', 'Lounge Martini', 'Shaken by the drummer, more or less. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('tuz-manhattan', 'Manhattan', 'Tastes like a saxophone. 🍹 for 2 min.', 13, 120),
      drink('tuz-spritz', 'Piazza Spritz', 'Orange as the couch he ruined. 🍹 for 90 s.', 11, 90),
      item('tuz-song', 'The Band', 'Request a Slow One', 'They know it. He knows he knows it. Tips ×1.3 for 3 min.', 10, { tip: 1.3, speed: 1, secs: 180, icon: '🎷' }),
    ],
  },
  'tu-caffe': {
    title: 'The Lobby Cart',
    sub: 'Coffee, pastry, a map with a coffee ring on it',
    greeting: 'Checking in or just sniffing?',
    bye: 'Elevators? It’s all walkways here',
    items: [
      food('tul-espresso', 'Espresso', 'One lick. Vertical. Sprint +30% for 45 s.', 4, 1, 1.3, 45, '☕'),
      food('tul-cannoli', 'Cannoli', 'He leaves the shell. He was told to leave the other thing. Tips ×1.2 for 3 min.', 6, 1.2, 1, 180, '🥐', 'LOU’S PICK'),
      food('tul-milk', 'Steamed Milk', 'No coffee in it. Finally. Tips ×1.15 for 2 min.', 3, 1.15, 1, 120, '🥛'),
      keep('tul-card', 'Postcard of the Fountain', 'Cypress, water, and a cat in the corner who was not asked.', 3),
    ],
  },
});
