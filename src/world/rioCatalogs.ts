import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of the Rio (rioInterior.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'rio-lapa': {
    title: 'Lapa Lounge',
    sub: 'Under the golden monkeys • Rio Las Vegas',
    greeting: 'They do not come down. Please stop staring at them.',
    bye: 'The big one winks at everybody',
    items: [
      drink('rl-caip', 'Caipirinha', 'Lime, sugar, cachaça. He licks the sugar first. 🍹 for 2 min.', 17, 120, {}, 'LOU’S PICK'),
      drink('rl-monkey', 'The Hanging Monkey', 'Rum and banana. Served right way up, for now. 🍹 for 2 min.', 18, 120, {}, 'NEW'),
      drink('rl-passion', 'Passion Fruit Something', 'The seeds crunch. He looks betrayed. 🍹 for 90 s.', 16, 90),
      drink('rl-guarana', 'Guaraná (no booze)', 'Bubbles with a passport. A small sprint.', 6, 0, { speed: 1.15, secs: 90, icon: '🥤' }),
      food('rl-cheese', 'Cheese Bread', 'Six warm balls that roll. Five make it to the table. Tips ×1.2 for 3 min.', 12, 1.2, 1, 180, '🧀'),
    ],
  },
  'rio-bookbar': {
    title: 'The Photo Finish Bar',
    sub: 'Under the ring of screens • Race & Sportsbook',
    greeting: 'Who do you like in the seventh? Everybody likes somebody in the seventh.',
    bye: 'Rip it up somewhere else',
    items: [
      drink('rb-draft', 'Tall Draft', 'Cold, with a head he sneezes into. 🍹 for 60 s.', 9, 60),
      drink('rb-long', 'The Long Shot', 'Whiskey and cola at 40 to 1. 🍹 for 2 min.', 15, 120),
      drink('rb-soda', 'Soda Water (no booze)', 'What a winner drinks. 🍹 for 30 s.', 4, 30),
      food('rb-wings', 'Eight Wings', 'He counts them. There are seven now. Tips ×1.2 for 3 min.', 16, 1.2, 1, 180, '🍗'),
      food('rb-pretzel', 'Pretzel, the Size of Him', 'He sleeps in the middle hole. Tips ×1.15 for 2 min.', 13, 1.15, 1, 120, '🥨'),
      keep('rb-ticket', 'A Losing Ticket', 'Somebody left it. He believes in it.', 2, [3, 'Any Day Now']),
    ],
  },
  'rio-steak': {
    title: 'Philly Me Up',
    sub: 'Cheesesteaks • Canteen Food Hall',
    greeting: 'Wit or witout? Hair, I mean. It is everywhere.',
    bye: 'Tuck in your elbows. All four',
    items: [
      food('rs-classic', 'The Cheesesteak', 'A foot long. So is he, folded. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🥖', 'LOU’S PICK'),
      food('rs-pork', 'Roast Pork, Sharp Provolone', 'Sharper than he is before noon. Tips ×1.25 for 3 min.', 18, 1.25, 1, 180, '🥪'),
      food('rs-fries', 'Cheese Fries', 'The fork is a formality. Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🍟'),
      drink('rs-birch', 'Birch Beer', 'Not beer. Not birch. Pink. 🍹 for 30 s.', 5, 30),
    ],
  },
  'rio-chicken': {
    title: 'Tender Is the Bite',
    sub: 'Chicken tenders, seven sauces • Canteen Food Hall',
    greeting: 'Sauce? All the sauces? On the paw?',
    bye: 'We counted seven sauces. Give it back',
    items: [
      food('rc-four', 'Four Tenders', 'Hot, gold, gone. Tips ×1.25 for 3 min.', 14, 1.25, 1, 180, '🍗'),
      food('rc-hot', 'Four Tenders, Regret Hot', 'He runs in a circle, then a line. Sprint +30% for 60 s.', 15, 1.05, 1.3, 60, '🌶️', 'NEW'),
      food('rc-waffle', 'Tender on a Waffle', 'Breakfast that lost a bet. Tips ×1.2 for 3 min.', 16, 1.2, 1, 180, '🧇'),
      drink('rc-lemon', 'Lemonade', 'He makes the face. 🍹 for 30 s.', 5, 30),
    ],
  },
  'rio-ramen': {
    title: 'Slurp No More Ramen',
    sub: 'Bowls bigger than he is • Canteen Food Hall',
    greeting: 'Loud is polite here.',
    bye: 'Your whiskers are noodles',
    items: [
      food('rr-tonkotsu', 'Pork Bone Ramen', 'He finds the egg by feel. Tips ×1.3 for 4 min.', 18, 1.3, 1, 240, '🍜', 'LOU’S PICK'),
      food('rr-tuna', 'Spicy Tuna Bowl', 'He eats around the rice. And the spicy. Tips ×1.35 for 3 min.', 19, 1.35, 1, 180, '🍣'),
      food('rr-gyoza', 'Six Gyoza', 'One gets away under a stool. Tips ×1.15 for 2 min.', 10, 1.15, 1, 120, '🥟'),
      drink('rr-tea', 'Barley Tea', 'Tastes like toast that went swimming. 🍹 for 30 s.', 4, 30),
    ],
  },
  'rio-sweet': {
    title: 'The Sprinkle Embassy',
    sub: 'Ice cream in the round • Canteen Food Hall',
    greeting: 'One lick per sample, sir. That was a bath.',
    bye: 'You have some on your everything',
    items: [
      food('rw-cone', 'Vanilla Cone', 'He takes it personally when it melts. Tips ×1.15 for 2 min.', 7, 1.15, 1, 120, '🍦', 'LOU’S PICK'),
      food('rw-sundae', 'The Carnival Sundae', 'Seven colors and a feather. Do not eat the feather. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🍨', 'NEW'),
      food('rw-donut', 'Donut, Pink', 'He wears it for a minute first. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🍩'),
      drink('rw-shake', 'Strawberry Shake', 'The straw is the best part. 🍹 for 45 s.', 9, 45),
      keep('rw-mask', 'A Paper Carnival Mask', 'Fits over the ears. Nobody knows it is him.', 9, [5, 'Masked Regular']),
    ],
  },
});
