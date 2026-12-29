// What the houses of src/districts/townHousesPlan.ts sell that have a counter of their own (the hotels have a front desk's menu: mallCatalogs.ts).
import { CATALOGS } from '../shopCatalogs';
import { drink, food, item, keep } from './smallCasinoCatalogs';

Object.assign(CATALOGS, {
  'carson-kitchen': {
    title: 'Carson Kitchen', sub: 'John E. Carson Building • 124 South 6th', greeting: 'A stool at the counter? Up you get', bye: 'Lick the plate. Everybody does',
    items: [
      food('ck-skins', 'Crispy Chicken Skins', 'With smoked honey. He would like the rest of the chicken too. Tips ×1.5 for 110 s.', 12, 1.5, 1, 110, '🍗', 'LOU’S PICK'),
      food('ck-eggs', 'Deviled Eggs', 'Three of them, with caviar on. Tips ×1.4 for 90 s.', 11, 1.4, 1, 90, '🥚'),
      food('ck-burger', 'Butter Burger', 'Exactly what it says. Tips ×1.6 for 100 s.', 17, 1.6, 1, 100, '🍔'),
      drink('ck-highball', 'House Highball', 'Tall, cold, on a paper mat. 🍹 for 80 s.', 13, 80),
      keep('ck-napkin', 'Linen Napkin', 'It was going to the laundry anyway.', 6),
    ],
  },
  bunkhouse: {
    title: 'Bunkhouse Saloon', sub: '124 South 11th • live music, video poker', greeting: 'Band is on at nine. Or ten', bye: 'Mind the wagon wheel',
    items: [
      drink('bh-can', 'Tall Can', 'Out of a tub of ice. 🍹 for 45 s.', 5, 45, {}, 'LOU’S PICK'),
      drink('bh-whiskey', 'Bunkhouse Whiskey', 'Two fingers. Lou has no fingers, so: two paws. 🍹 for 90 s.', 10, 90),
      food('bh-tots', 'Basket of Tots', 'Shared with the band, not by choice. Tips ×1.3 for 80 s.', 7, 1.3, 1, 80, '🥔'),
      keep('bh-shirt', 'Bunkhouse Band Shirt', 'Every band that played here in one very small print.', 28, [22, 'I Was at the Bunkhouse']),
      item('bh-pack', 'Smokes', 'Pack From the Bar', '+20 smokes. The yard is that way.', 12, { smokes: 20 }),
    ],
  },
});
