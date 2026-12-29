import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of The Orleans (orleansInterior.ts, and the bar by the pool of metro/places/orleans.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'orl-gator': {
    title: 'Alligator Bar',
    sub: 'They are plaster. Probably • The Orleans',
    greeting: 'Do not feed the one on the left.',
    bye: 'See you later. You know the rest',
    items: [
      drink('orl-hurricane', 'Hurricane', 'Red, tall, ends the evening early. 🍹 for 2 min.', 14, 120, {}, 'LOU’S PICK'),
      drink('orl-sazerac', 'Sazerac', 'Tastes like a very old piano. 🍹 for 2 min.', 15, 120),
      drink('orl-swamp', 'Swamp Water', 'Green. Nobody asks. 🍹 for 90 s.', 11, 90),
      drink('orl-abita', 'Bayou Lager', 'Cold bottle, warm paw. 🍹 for 75 s.', 7, 75),
      drink('orl-milk', 'Milk Punch, Hold the Punch (no booze)', 'So, milk. 🍹 for 30 s.', 5, 30),
    ],
  },
  'orl-crawfish': {
    title: 'The Crawfish Bar',
    sub: 'Under a tin roof, indoors',
    greeting: 'Pinch the tail. Not mine.',
    bye: 'He smells like Friday',
    items: [
      food('orl-boil', 'Crawfish by the Pound', 'He ate the heads first. Runs ×1.12, tips ×1.25 for 5 min.', 19, 1.25, 1.12, 300, '🦞', 'LOU’S PICK'),
      food('orl-poboy', 'Shrimp Po’boy', 'Half a loaf of bread, all of the shrimp. Tips ×1.2 for 4 min.', 14, 1.2, 1, 240, '🥖'),
      food('orl-hush', 'Hush Puppies', 'He objected to the name. Tips ×1.1 for 3 min.', 7, 1.1, 1, 180, '🧆'),
      drink('orl-tea', 'Sweet Tea', 'More sugar than tea. Runs ×1.1 for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '🧋' }),
    ],
  },
  'orl-mardi': {
    title: 'Mardi Gras Bar',
    sub: 'It is always Tuesday',
    greeting: 'Beads are free. Drinks are not.',
    bye: 'Laissez les bons temps nap',
    items: [
      drink('orl-gold', 'Purple, Green and Gold', 'Three layers. He drank them in the wrong order. 🍹 for 2 min.', 13, 120, {}, 'LOU’S PICK'),
      drink('orl-ramos', 'Gin Fizz', 'Shaken for twelve minutes by a man named Earl. 🍹 for 2 min.', 14, 120),
      drink('orl-coffee', 'Chicory Coffee (no booze)', 'Ears straight up. Runs ×1.15 for 2 min.', 5, 0, { speed: 1.15, secs: 120, icon: '☕' }),
      food('orl-kingcake', 'Slice of King Cake', 'He got the baby. He kept the baby. Tips ×1.15 for 4 min.', 8, 1.15, 1, 240, '🎂'),
    ],
  },
  'orl-oyster': {
    title: 'Big Al’s Oyster Bar',
    sub: 'Pull up a stool and a bib',
    greeting: 'Two dozen, or are you shy?',
    bye: 'Left the shells in a neat row',
    items: [
      food('orl-dozen', 'A Dozen on Ice', 'Shucked while he stared. Tips ×1.35 for 4 min.', 26, 1.35, 1, 240, '🦪', 'LOU’S PICK'),
      food('orl-gumbo', 'Bowl of Gumbo', 'It has everything in it. Everything. Runs ×1.12, tips ×1.25 for 5 min.', 16, 1.25, 1.12, 300, '🍲'),
      food('orl-panroast', 'Pan Roast', 'Cream, crab and a steam kettle that hisses back. Tips ×1.3 for 5 min.', 24, 1.3, 1, 300, '🦀'),
      food('orl-beignet', 'Beignets', 'He is a white cat now. Runs ×1.15 for 3 min.', 8, 1, 1.15, 180, '🍩'),
      drink('orl-bloody', 'Bloody Mary', 'With a shrimp for a stirrer. 🍹 for 90 s.', 12, 90),
    ],
  },
  'orl-shop': {
    title: 'Carnival Goods',
    sub: 'Masks, beads, more beads',
    greeting: 'That one was made for your ears.',
    bye: 'Leaves a trail of beads',
    items: [
      keep('orl-mask', 'Feathered Mask', 'Nobody will know it is him. Everybody will.', 24, [6, 'Went to the ball in a mask']),
      keep('orl-beads', 'Pound of Beads', 'He sleeps in them.', 9, [5, 'Earned the beads honestly']),
      keep('orl-gatorhead', 'Rubber Alligator', 'It squeaks. He does not let go.', 16),
      item('orl-praline', 'Souvenirs', 'Box of Pralines', 'Sticky whiskers. Tips ×1.1 for 3 min.', 11, { tip: 1.1, secs: 180, icon: '🍬' }),
    ],
  },
  'orl-pool': {
    title: 'The Pool Bar',
    sub: 'Under the green roof • The Orleans',
    greeting: 'Dry paws on the counter, please.',
    bye: 'Back to the orange chairs',
    items: [
      drink('orl-tallhurricane', 'Hurricane, Tall Glass', 'With an orange slice he will not share. 🍹 for 2 min.', 15, 120, {}, 'LOU’S PICK'),
      drink('orl-lemonade', 'Frozen Lemonade (no booze)', 'He got a headache and told no one. 🍹 for 30 s.', 6, 30),
      food('orl-poolboy', 'Little Po’boy', 'One bite for you, four for him. Runs ×1.1, tips ×1.15 for 4 min.', 10, 1.15, 1.1, 240, '🥖'),
      keep('orl-towel', 'Orange Towel', 'The same orange as the chairs. The chairs miss it.', 12, [4, 'Took the towel along']),
    ],
  },
});
