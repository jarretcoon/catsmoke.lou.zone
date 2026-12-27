import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The menus of Silver Sevens on Paradise Road (silverSevensInterior.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Souvenirs', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'ss-bar': {
    title: 'The Sports Bar',
    sub: 'Jersey stools, eleven screens, one price • Silver Sevens',
    greeting: 'Happy hour’s on. It’s always about to be over.',
    bye: 'Tip your bartender. Lucky number’s seven',
    items: [
      drink('ssb-pint', 'Happy Hour Pint', 'Two seventy-seven, all in. He pays in pocket change. 🍹 for 60 s.', 2.77, 60, {}, '$2.77'),
      drink('ssb-shot', 'Happy Hour Shot', 'Also two seventy-seven. He sees a pattern. 🍹 for 90 s.', 2.77, 90),
      drink('ssb-marg', 'Margarita', 'Salt all the way round, licked off in one lap. 🍹 for 2 min.', 6, 120, {}, 'LOU’S PICK'),
      drink('ssb-cola', 'Cola (no booze)', 'For the designated cat. 🍹 for 20 s.', 2, 20),
      food('ssb-nuts', 'Bar Nuts', 'He bats them down the bar one by one. Tips ×1.1 for 2 min.', 1, 1.1, 1, 120, '🥜'),
      keep('ssb-jersey', 'Number 7 Jersey', 'LAS VEGAS on the back and a big 7. It fits a stool or a cat.', 27.77, [77, 'signed for the Sevens']),
    ],
  },
  'ss-cafe': {
    title: 'Sterling Spoon Café',
    sub: 'Open early, open late • Silver Sevens',
    greeting: 'Sit anywhere, hon. Coffee’s already coming.',
    bye: 'Take a mint. Take two, they’re small',
    items: [
      food('ssc-steak', 'Steak & Eggs', 'The plate locals drive here for. The steak is his. Tips ×1.3 for 4 min.', 9.77, 1.3, 1, 240, '🥩', 'LOU’S PICK'),
      food('ssc-cakes', 'Silver Dollar Pancakes', 'Seven of them, naturally. Tips ×1.2 for 3 min.', 7.77, 1.2, 1, 180, '🥞', 'SEVEN OF THEM'),
      food('ssc-fried', 'Chicken-Fried Steak', 'Gravy to the edge of the plate and one paw past it. Tips ×1.25 for 4 min.', 12, 1.25, 1, 240, '🍗'),
      food('ssc-soup', 'Soup of the Day', 'It is Tuesday’s soup. It is not Tuesday. Tips ×1.15 for 3 min.', 5, 1.15, 1, 180, '🥣'),
      food('ssc-coffee', 'Bottomless Coffee', 'He looked for the bottom. Sprint +20% for 2 min.', 3, 1, 1.2, 120, '☕'),
      drink('ssc-shake', 'Vanilla Shake', 'With the metal cup too. He takes the metal cup. 🍹 for 30 s.', 6, 30),
    ],
  },
});
