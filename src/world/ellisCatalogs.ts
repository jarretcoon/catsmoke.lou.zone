import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Ellis Island on Koval Lane (ellisInterior.ts, and the rooftop bar of heroEllisIsland.district.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'ei-bar': {
    title: 'The Casino Bar',
    sub: 'Black tile, brass rail, red stools • Ellis Island',
    greeting: 'You’re blocking the fourth quarter, little man.',
    bye: 'Tip your cat',
    items: [
      drink('eib-draft', 'House Draft', 'Brewed about forty steps from here. He counted. 🍹 for 60 s.', 4, 60, {}, 'LOU’S PICK'),
      drink('eib-whiskey', 'Whiskey, Neat', 'He sniffs it, sneezes, and orders another. 🍹 for 2 min.', 9, 120),
      drink('eib-marg', 'Red Rim Margarita', 'Chili salt on his whiskers until Tuesday. 🍹 for 2 min.', 11, 120),
      drink('eib-root', 'Root Beer (no booze)', 'The brewery makes it for the drivers. 🍹 for 30 s.', 3, 30),
      food('eib-pretz', 'Bar Pretzels', 'The bowl is communal. He licked it. It is his now. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🥨'),
    ],
  },
  'ei-brew': {
    title: 'The Front Yard Bar',
    sub: 'Beer made in the back, drunk in the front',
    greeting: 'Big one or small one? For you, a saucer.',
    bye: 'Watch the step, and the bench, and the dog',
    items: [
      drink('eif-hefe', 'Hefeweizen', 'Cloudy, like his plans. 🍹 for 60 s.', 5, 60),
      drink('eif-ipa', 'Koval Lane IPA', 'Bitter. He respects that. 🍹 for 90 s.', 6, 90),
      drink('eif-amber', 'Amber Ale', 'The color of his eyes, says the bartender. Bigger tip. 🍹 for 90 s.', 5, 90),
      drink('eif-stout', 'Oatmeal Stout', 'Nearly a meal. Nearly. 🍹 for 2 min.', 6, 120),
      drink('eif-flight', 'Flight on a Plank', 'Four little glasses. He knocks one off, on purpose. 🍹 for 3 min.', 12, 180, {}, 'POPULAR'),
      keep('eif-glass', 'Pint Glass', 'Hold it to the light and an island shows up.', 14),
    ],
  },
  'ei-bbq': {
    title: 'Ellis Island BBQ',
    sub: 'Smoke since breakfast',
    greeting: 'Ribs, chicken, or both? It’s always both.',
    bye: 'The napkins are free. Take more',
    items: [
      food('eiq-ribs', 'Full Rack of Ribs', 'Longer than he is. He wins. Tips ×1.4 for 4 min.', 19, 1.4, 1, 240, '🍖', 'LOU’S PICK'),
      food('eiq-chick', 'Half a Smoked Chicken', 'He takes the half with the skin. Tips ×1.3 for 3 min.', 16, 1.3, 1, 180, '🍗'),
      food('eiq-beans', 'Baked Beans in a Tin Cup', 'Fuel. Sprint +20% for 90 s.', 5, 1, 1.2, 90, '🥫'),
      food('eiq-corn', 'Corn on the Cob', 'It rolls. He chases. Sprint +15% for 60 s.', 4, 1, 1.15, 60, '🌽'),
      food('eiq-combo', 'The Both Plate', 'Ribs and chicken, slaw he ignores. Tips ×1.5 for 4 min.', 26, 1.5, 1, 240, '🍽️', 'BIG'),
    ],
  },
  'ei-pub': {
    title: 'Village Pub & Cafe',
    sub: 'Open all night, booths included',
    greeting: 'Sit anywhere. Not on the table. Fine, on the table.',
    bye: 'Breakfast starts now. It always starts now',
    items: [
      food('eip-steak', 'The Late Steak', 'Not on the menu. Everybody orders it. Tips ×1.5 for 4 min.', 20, 1.5, 1, 240, '🥩', 'ASK FOR IT'),
      food('eip-fish', 'Fish & Chips', 'The fish is his. The chips are furniture. Tips ×1.35 for 3 min.', 15, 1.35, 1, 180, '🐟', 'LOU’S PICK'),
      food('eip-potato', 'Loaded Potato', 'Sour cream on the nose. Tips ×1.15 for 2 min.', 7, 1.15, 1, 120, '🥔'),
      food('eip-eggs', 'Ham & Eggs, 3 AM', 'Tastes best when it is dark out. Tips ×1.2 for 3 min.', 11, 1.2, 1, 180, '🍳'),
      drink('eip-coffee', 'Bottomless Coffee', 'He looked for the bottom. Awake for a week. Sprint +20% for 2 min.', 3, 0, { speed: 1.2, secs: 120, icon: '☕' }),
      drink('eip-milk', 'Glass of Milk', 'Cold, in a real glass. 🍹 for 30 s.', 3, 30),
    ],
  },
  'ei-1968': {
    title: 'Bar 1968',
    sub: 'Named for the year the doors opened',
    greeting: 'Same bar, new globes.',
    bye: 'See you in another fifty-odd years',
    items: [
      drink('ei8-old', 'Old Fashioned', 'The way it was made that year. 🍹 for 2 min.', 10, 120),
      drink('ei8-martini', 'Three-Olive Martini', 'He bats the olives across the bar, one by one. 🍹 for 2 min.', 11, 120),
      drink('ei8-shandy', 'Shandy', 'Half beer, half lemonade, all afternoon. 🍹 for 45 s.', 5, 45),
      keep('ei8-coaster', 'Coaster, 1968', 'A ring on it that will not come off.', 5),
    ],
  },
  'ei-karaoke': {
    title: 'Karaoke Sign-Up',
    sub: 'The Front Yard stage • Every night',
    greeting: 'Name? Song? Any idea what key?',
    bye: 'Give it up for the cat!',
    items: [
      item('eik-ballad', 'Songs', 'A Slow One', 'He holds the last note for eleven seconds. People weep. Tips ×1.3 for 3 min.', 5, { tip: 1.3, secs: 180, icon: '🎤' }, 'LOU’S PICK'),
      item('eik-rock', 'Songs', 'A Loud One', 'All chorus. He knows none of the words. Tips ×1.2 and a strut for 2 min.', 5, { tip: 1.2, speed: 1.1, secs: 120, icon: '🎸' }),
      item('eik-duet', 'Songs', 'A Duet with a Stranger', 'Her name is Barb. She was great. Tips ×1.4 for 2 min.', 8, { tip: 1.4, secs: 120, icon: '👯' }),
      item('eik-meow', 'Songs', 'Meow, Unaccompanied', 'Four minutes. No music. Standing ovation. Tips ×1.6 for 90 s.', 12, { tip: 1.6, secs: 90, icon: '🐈' }, 'BRAVE'),
    ],
  },
  'ei-deck': {
    title: 'The Deck',
    sub: 'Up the stairs, over Koval Lane',
    greeting: 'You took the stairs? All of them?',
    bye: 'Going down is easier',
    items: [
      drink('eid-sunset', 'Sunset Spritz', 'Orange on top, orange below. 🍹 for 90 s.', 9, 90, {}, 'VIEW INCLUDED'),
      drink('eid-can', 'Tall Cold Can', 'He opens it himself. Nobody saw how. 🍹 for 60 s.', 5, 60),
      drink('eid-lemon', 'Frozen Lemonade (no booze)', 'Brain freeze, small brain. 🍹 for 30 s.', 6, 30),
      food('eid-wings', 'Smoked Wings', 'He guards the bones. Tips ×1.25 for 3 min.', 12, 1.25, 1, 180, '🍗'),
    ],
  },
});
