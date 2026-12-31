import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* What the gas stations sell at the pump (districts/gasSpots.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });

/** What a pump says to a cat with a lit cigarette. */
const LINES = [
  'NO SMOKING, says the pump. It is looking right at you, Lou.',
  'Please extinguish all cigarettes, says the pump. Lou pretends he cannot read.',
  'Would you like a car wash today? the pump asks. Lou washes himself.',
  'Your card could not be read. It is a paw.',
  'See cashier, says the pump. The cashier has seen enough of you.',
];
let said = 0;

Object.assign(CATALOGS, {
  'gas-pump': {
    title: 'Pay at the Pump',
    sub: 'Smokes • Coffee • Snacks • Please do not smoke here',
    get greeting() {
      return LINES[said++ % LINES.length];
    },
    bye: 'Back to the street',
    items: [
      item('gas-smokes', 'Smokes', 'Pack of Cigarettes', '+20 smokes, slid through the little window. Lit twenty feet from the pumps, in theory.', 12, { smokes: 20 }, 'LOU’S PICK'),
      item('gas-singles', 'Smokes', 'Two Loose Ones', '+2 smokes. The clerk never saw this.', 2, { smokes: 2 }),
      item('gas-coffee', 'Drinks', 'Coffee, 24 Ounces', 'From a pot that has seen both shifts. Runs ×1.2 for 3 min.', 3, { speed: 1.2, secs: 180, icon: '☕' }),
      item('gas-slush', 'Drinks', 'Blue Slush', 'It is a flavor. It is called blue. Tips ×1.15 for 3 min.', 4, { tip: 1.15, secs: 180, icon: '🥤' }),
      item('gas-dog', 'Food', 'Roller Hot Dog', 'It has been turning since Tuesday. Runs ×1.1, tips ×1.2 for 4 min.', 4, { tip: 1.2, speed: 1.1, secs: 240, icon: '🌭' }),
      item('gas-jerky', 'Food', 'Bag of Jerky', 'He takes it under a parked car to eat. Tips ×1.25 for 3 min.', 7, { tip: 1.25, secs: 180, icon: '🥩' }),
      item('gas-tree', 'Souvenirs', 'Pine Tree Air Freshener', 'He hung it on his collar. Collectible.', 3, { collect: true, degen: [3, 'Smells like a rental car'] }),
    ],
  },
});
