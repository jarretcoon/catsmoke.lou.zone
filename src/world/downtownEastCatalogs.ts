import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The desk of the Neon Museum (districts/heroNeonMuseum.district.ts), the Mob Museum's store and the bar in its basement (heroMobMuseum), the counter of the
 * Gold & Silver Pawn Shop and the kitchens of Pawn Plaza (heroPawnShop), the coffee cart of the Fifth Street School (heroFifthStreet). Same dialog and
 * economy as every other shop; prices are rounded, and the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'neon-museum': {
    title: 'The Neon Museum',
    sub: 'Tickets and gifts • in the old La Concha lobby',
    greeting: 'Welcome to the La Concha! One for the Boneyard?',
    bye: 'Mind the rust out there',
    items: [
      item('nmm-ticket', 'Tickets', 'Boneyard Admission', 'A paper wristband, twice round one paw. Everybody smiles at a cat with a wristband. Tips ×1.4 for 4 min.', 20, { tip: 1.4, speed: 1, secs: 240, icon: '🎟️' }, 'LOU’S PICK'),
      keep('nmm-bulb', 'Burnt-Out Stardust Bulb', 'One of eleven thousand. It rolls beautifully.', 12, [10, 'Bulb Man']),
      keep('nmm-letter', 'Little Letter L', 'Tin, with a real rust spot. L for Lou.', 28),
      keep('nmm-duck', 'Ugly Duckling Pin', 'Yellow enamel. He has decided it is prey.', 9),
      keep('nmm-concha', 'La Concha Room Key', 'The motel has been gone since 2004. The key still says: drop in any mailbox.', 15),
      food('nmm-water', 'Bottled Water', 'There is no shade among the signs. Sprint +10% for 2 min.', 3, 1, 1.1, 120, '💧'),
    ],
  },
  'mob-museum': {
    title: 'The Mob Museum',
    sub: 'Tickets and the store • 300 Stewart Avenue',
    greeting: 'Good evening. You were never here.',
    bye: 'We did not see you leave',
    items: [
      item('mob-ticket', 'Tickets', 'Museum Admission', 'Three floors, one courtroom, a hundred years of people who should have known better. Tips ×1.4 for 4 min.', 34, { tip: 1.4, speed: 1, secs: 240, icon: '🎟️' }),
      item('mob-fedora', 'Hats', 'The Fedora', 'Black felt, small brim, holes for two ears. Wearable, +1 Swag.', 38, { wear: 'fedora' }, 'LOU’S PICK'),
      keep('mob-mug', 'Mug Shot, Framed', 'They stood him against the height chart. He is one foot tall.', 12, [15, 'Known Associate']),
      keep('mob-brick', 'Little Chalk Brick', 'Not from the wall. They count that one every night.', 9),
      keep('mob-deck', 'Deck With Five Aces', 'For display. For display, Lou.', 8, [10, 'Card Mechanic']),
      keep('mob-dollar', 'The One Dollar Deed', 'What the city paid for the building, in a frame.', 14),
    ],
  },
  'mob-underground': {
    title: 'The Underground',
    sub: 'Speakeasy in the basement • the hatch in the side door',
    greeting: 'Password? ... Close enough.',
    bye: 'You did not hear about us',
    items: [
      drink('mun-shine', 'Jar of House Moonshine', 'Cooked under this very floor. 🍹 for 3 min.', 16, 180, 'HOUSE MADE'),
      drink('mun-bees', 'Bee’s Knees', 'Gin, lemon, honey. Bees not included. 🍹 for 2 min.', 14, 120),
      drink('mun-old', 'Old Fashioned in a Book', 'The glass comes hidden in a hollow book. 🍹 for 2 min.', 18, 120),
      item('mun-cream', 'Drinks', 'Saucer of Cream, No Questions', 'What the cop on the beat used to get. Heat −1★.', 9, { heat: 1 }, 'LOU’S PICK'),
      item('mun-cigar', 'Smokes', 'Back Room Cigarillos', 'Loose, five of them, wrapped in yesterday’s racing form. +5 smokes.', 8, { smokes: 5 }),
    ],
  },
  'gold-silver-pawn': {
    title: 'Gold & Silver Pawn Shop',
    sub: 'World famous • 713 Las Vegas Boulevard South',
    greeting: 'What have you got for me today?',
    bye: 'Let me call a buddy of mine about that cat',
    items: [
      item('gsp-sell', 'We buy', 'Sell a Souvenir', 'Puts the last one he bought on the counter. The man turns it over once. Pays 2 dollars.', 0, { pawn: 2 }, 'WE BUY'),
      item('gsp-expert', 'We buy', 'Have an Expert Look at It', 'A bent spoon from behind the Riviera. The expert wants 10 dollars. It is probably nothing.', 10, { gamble: { chance: 0.3, win: 28, winMsg: '“This is the real thing!” The spoon is from the Dunes. $28.', loseMsg: '“It is a very nice reproduction.” The spoon goes back in the bag.' }, degen: [10, 'Appraised'] }),
      item('gsp-chain', 'Jewelry', 'Gold Chain, Pre-Owned', 'Somebody’s hot streak ended. Wearable, +1 Swag.', 120, { wear: 'gold-chain' }, 'FROM THE CASE'),
      item('gsp-shades', 'Jewelry', 'Pilot’s Aviators', 'Came in with a helicopter manual. Wearable, +1 Swag.', 45, { wear: 'aviators' }),
      keep('gsp-ring', 'Championship Ring', 'Not his size, not his team, not his sport.', 75, [20, 'Ring Finger']),
      keep('gsp-medal', 'Diver’s Medal, 1959', 'From a water show on the Strip. Nobody asked how it got here.', 32),
      keep('gsp-shirt', 'T-Shirt From the Shop', 'What nine of ten visitors go home with.', 20),
    ],
  },
  'rick-smoke': {
    title: 'Rick’s Rollin Smoke BBQ',
    sub: 'Pawn Plaza • ground floor, on the corner',
    greeting: 'Dine in or take out?',
    bye: 'Wipe your whiskers',
    items: [
      food('rrs-brisket', 'Sliced Brisket', 'Twelve hours in the smoke. Four minutes in the cat. Tips ×1.4 for 3 min.', 18, 1.4, 1, 180, '🍖', 'LOU’S PICK'),
      food('rrs-ribs', 'Half Rack of Ribs', 'He has buried one of the bones by the ATM. Tips ×1.3 for 3 min.', 21, 1.3, 1, 180, '🍖'),
      food('rrs-pork', 'Pulled Pork Sandwich', 'He pulls the rest of it himself. Tips ×1.25 for 3 min.', 13, 1.25, 1, 180, '🥪'),
      food('rrs-mac', 'Mac and Cheese', 'In a paper boat. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🧀'),
      drink('rrs-beer', 'Tall Can', 'From the bar under the ticker. 🍹 for 2 min.', 7, 120),
    ],
  },
  'pawn-candy': {
    title: 'Chumlee’s Candy on the Boulevard',
    sub: 'Pawn Plaza • by the pound',
    greeting: 'Grab a bag, grab a scoop!',
    bye: 'Sticky paws!',
    items: [
      food('pcc-gummy', 'Gummy Mice', 'He stalked the whole scoop first. Sprint +25% for 2 min.', 6, 1, 1.25, 120, '🍬', 'LOU’S PICK'),
      food('pcc-taffy', 'Salt Water Taffy', 'He has not been able to speak since. Sprint +15% for 3 min.', 5, 1, 1.15, 180, '🍬'),
      food('pcc-rocks', 'Bag of Gold Nuggets', 'Bubble gum. The man at the shop next door offered two dollars. Sprint +20% for 2 min.', 4, 1, 1.2, 120, '🍬'),
      keep('pcc-tin', 'Candy Tin With a Safe Door', 'The combination is 1 2 3.', 11),
    ],
  },
  'pawn-tacos': {
    title: 'Taqueria Ktrina',
    sub: 'Pawn Plaza • the window at the end',
    greeting: '¿Con todo?',
    bye: '¡Provecho!',
    items: [
      food('ptk-carne', 'Two Carne Asada Tacos', 'He eats the meat, then the napkin. Tips ×1.3 for 3 min.', 8, 1.3, 1, 180, '🌮', 'LOU’S PICK'),
      food('ptk-fish', 'Fish Taco', 'No contest. Tips ×1.35 for 3 min.', 6, 1.35, 1, 180, '🐟'),
      food('ptk-elote', 'Elote', 'Corn, mayonnaise, cheese, chile. He wears most of it. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🌽'),
      food('ptk-horchata', 'Horchata', 'Rice, milk, cinnamon. Mostly milk. Sprint +15% for 3 min.', 4, 1, 1.15, 180, '🥛'),
    ],
  },
  'fifth-street-coffee': {
    title: 'Courtyard Coffee Cart',
    sub: 'Historic Fifth Street School • between classes',
    greeting: 'Are you with the dancers or the architects?',
    bye: 'No running in the hall',
    items: [
      food('fsc-milk', 'Carton of School Milk', 'Half a pint. Sprint +15% for 3 min.', 2, 1, 1.15, 180, '🥛', 'LOU’S PICK'),
      food('fsc-latte', 'Latte', 'Drawn on by a student of the fine arts. Sprint +20% for 3 min.', 5, 1, 1.2, 180, '☕'),
      food('fsc-cookie', 'Bake Sale Cookie', 'For the roof tiles. Tips ×1.15 for 2 min.', 2, 1.15, 1, 120, '🍪'),
      keep('fsc-slate', 'Little Slate', 'He wrote his name on it. It says L.', 9),
    ],
  },
  'courthouse-cart': {
    title: 'Courthouse Hot Dogs',
    sub: 'Under the big roof • jurors eat first',
    greeting: 'All rise for lunch.',
    bye: 'Court is in recess',
    items: [
      food('chd-dog', 'Hot Dog, Guilty', 'With everything on it. He pleads the fifth. Tips ×1.3 for 3 min.', 6, 1.3, 1, 180, '🌭', 'LOU’S PICK'),
      food('chd-pretzel', 'Pretzel', 'Twisted, like the testimony. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🥨'),
      food('chd-water', 'Bottled Water', 'You cannot take it through the metal detector. Sprint +10% for 2 min.', 3, 1, 1.1, 120, '💧'),
      item('chd-lawyer', 'Counsel', 'Five Minutes With a Lawyer', 'She was only here for the pretzel. Heat −1★.', 25, { heat: 1 }),
    ],
  },
});
