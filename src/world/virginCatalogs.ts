import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Virgin Hotels Las Vegas (virginInterior.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'vg-bar': {
    title: 'The Center Bar',
    sub: 'Under the wooden tree • Virgin Hotels',
    greeting: 'The stool on the end is the cat’s. It just is.',
    bye: 'Mind the step',
    items: [
      drink('vgb-red', 'The Red Eye', 'Mezcal, blood orange, a rim of chili salt. 🍹 for 2 min.', 19, 120, {}, 'NEW'),
      drink('vgb-desert', 'Desert Rose', 'Gin and prickly pear. It matches the carpet. 🍹 for 2 min.', 18, 120),
      drink('vgb-lager', 'Cold Lager', 'In a tall glass he can look through. 🍹 for 60 s.', 9, 60),
      drink('vgb-soda', 'Lime Soda (no booze)', 'Bubbles go up his nose. 🍹 for 30 s.', 6, 30),
      food('vgb-nuts', 'Bar Nuts', 'He eats the cashews and leaves the rest. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🥜'),
    ],
  },
  'vg-kitchen': {
    title: 'The Kitchen at Commons Club',
    sub: 'Brick arches, plants, and food on real plates',
    greeting: 'One? We have a small table and a tall chair.',
    bye: 'Come back hungry',
    items: [
      food('vgk-trout', 'Whole Trout, Lemon on the Side', 'He asks them to hold the lemon. Tips ×1.4 for 4 min.', 34, 1.4, 1, 240, '🐟', 'LOU’S PICK'),
      food('vgk-chicken', 'Half a Roast Chicken', 'The other half is somebody’s problem. Tips ×1.3 for 3 min.', 29, 1.3, 1, 180, '🍗'),
      food('vgk-burger', 'The House Burger', 'Two hands, or one mouth held wide. Tips ×1.25 for 3 min.', 22, 1.25, 1, 180, '🍔'),
      food('vgk-egg', 'Eggs, All Day', 'Any way he wants. He wants them on the floor. Tips ×1.15 for 2 min.', 16, 1.15, 1, 120, '🍳'),
      drink('vgk-milk', 'Oat Milk in a Wine Glass', 'He sends it back. They bring the real one. 🍹 for 30 s.', 6, 30),
    ],
  },
  'vg-commons': {
    title: 'Commons Club Bar',
    sub: 'No membership. That is the joke',
    greeting: 'Everybody here is a member. Even you.',
    bye: 'See you at the next meeting',
    items: [
      drink('vgc-spritz', 'Orange Spritz', 'Tall, cold, mostly ice. 🍹 for 90 s.', 16, 90),
      drink('vgc-oldf', 'Old Fashioned', 'One big cube. He bats at it. 🍹 for 2 min.', 18, 120),
      drink('vgc-flight', 'Flight of Four', 'Four small glasses, four small opinions. 🍹 for 3 min.', 24, 180),
      drink('vgc-tonic', 'Cucumber Tonic (no booze)', 'Tastes like a clean window. 🍹 for 30 s.', 7, 30),
    ],
  },
  'vg-thai': {
    title: 'Night + Market',
    sub: 'Thai street food, orange walls, loud radio',
    greeting: 'Spicy? Real spicy, or hotel spicy?',
    bye: 'Napkins are over there',
    items: [
      food('vgt-wings', 'Party Wings', 'Sticky, sweet and hot. Every whisker is involved. Tips ×1.25 for 3 min.', 17, 1.25, 1, 180, '🍗', 'NEW'),
      food('vgt-pad', 'Pad See Ew', 'Wide noodles. He starts at one end. Tips ×1.2 for 3 min.', 19, 1.2, 1, 180, '🍜'),
      food('vgt-rice', 'Crispy Rice Salad', 'It fights back. Tips ×1.15 and a short sprint for 90 s.', 16, 1.15, 1.15, 90, '🍚'),
      food('vgt-chili', 'One Bird’s Eye Chili', 'He was told not to. Sprint +35% for 60 s.', 1, 1, 1.35, 60, '🌶️'),
      drink('vgt-tea', 'Thai Iced Tea', 'Orange as the walls. 🍹 for 45 s.', 7, 45),
    ],
  },
  'vg-money': {
    title: 'Money, Baby!',
    sub: 'Sports bar • every game on every wall',
    greeting: 'Sit where you can see the screens. So, anywhere.',
    bye: 'Tip your bookie',
    items: [
      food('vgm-nachos', 'Nachos for the Table', 'There is no table. Tips ×1.25 for 3 min.', 19, 1.25, 1, 180, '🧀'),
      food('vgm-slider', 'Three Sliders', 'Gone before the replay. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍔'),
      food('vgm-dog', 'Stadium Hot Dog', 'He does not mind the name. Tips ×1.15 for 2 min.', 11, 1.15, 1, 120, '🌭'),
      drink('vgm-bucket', 'Bucket of Five', 'Ice, five bottles, one cat. 🍹 for 3 min.', 32, 180),
      drink('vgm-pint', 'Pint', '🍹 for 60 s.', 9, 60),
    ],
  },
  'vg-coffee': {
    title: 'Funny Library Coffee Shop',
    sub: 'Coffee, and shelves of books that try to be funny',
    greeting: 'Read anything. Knock over nothing.',
    bye: 'Shhh',
    items: [
      drink('vgf-latte', 'Latte with a Cat on It', 'The foam does not look like him. A good sprint.', 7, 0, { speed: 1.18, secs: 120, icon: '☕' }, 'LOU’S PICK'),
      drink('vgf-cold', 'Cold Brew', 'He vibrates slightly. Sprint +25% for 90 s.', 6, 0, { speed: 1.25, secs: 90, icon: '🧊' }),
      food('vgf-croissant', 'Butter Croissant', 'Mostly on the floor by the second bite. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🥐'),
      keep('vgf-book', '“1,001 Jokes about Dogs”', 'He has read it twice.', 14, [6, 'Well Read']),
      keep('vgf-sign', '“Please Disturb” Door Sign', 'Hangs on anything. He hangs it on a cactus.', 9),
    ],
  },
});
