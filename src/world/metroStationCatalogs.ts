import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The payments window, the vending machine and the coffee table of the Metro station (districts/metroStationRoom.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'metro-desk': {
    title: 'Payments',
    sub: 'Metro • South Central Area Command',
    greeting: 'Cash only. Paws off the glass.',
    bye: 'Next in line',
    items: [
      item('msd-fine', 'Fines', 'Pay a Fine', 'One star goes away. They stamp the form, he sits on the form.', 60, { heat: 1 }),
      item('msd-all', 'Fines', 'Settle Everything', 'Every star he has, gone. Until tonight.', 250, { heat: 5 }, 'CLEAN SLATE'),
      keep('msd-mug', 'Copy of His Mug Shot', 'Front and side. The side is mostly whiskers.', 10, [10, 'Known to Police']),
      keep('msd-patch', 'Junior Officer Sticker', 'For children. He pointed at it until they gave in.', 4),
      item('msd-lost', 'Lost and Found', 'Unclaimed Wallet', 'Nobody has asked for it in ninety days.', 8, { gamble: { chance: 0.35, win: 26, winMsg: 'A twenty, a five and a one. Finders keepers, says the form.', loseMsg: 'A library card and a moth.' } }),
    ],
  },
  'metro-vending': {
    title: 'Vending Machine',
    sub: 'Exact change • please do not climb in',
    greeting: 'It hums. One light flickers.',
    bye: 'It hums on',
    items: [
      food('msv-soda', 'Can of Soda', 'Drops with a thud the whole lobby hears. Sprint +10% for 90 s.', 2, 1, 1.1, 90, '🥤'),
      food('msv-chips', 'Bag of Chips', 'It hung by a corner. He looked at it until it fell. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥔'),
      food('msv-tuna', 'Tuna and Crackers', 'Slot D7. Somebody here understands him. Tips ×1.25 for 3 min.', 4, 1.25, 1, 180, '🐟', 'LOU’S PICK'),
      food('msv-water', 'Bottled Water', 'Cold enough. Sprint +10% for 2 min.', 2, 1, 1.1, 120, '💧'),
    ],
  },
  'metro-coffee': {
    title: 'Lobby Coffee',
    sub: 'Honor box • since this morning, or some morning',
    greeting: 'One dollar in the box, please.',
    bye: 'The pot goes back on the plate',
    items: [
      food('msc-coffee', 'Station Coffee', 'It has seen things. Sprint +20% for 2 min.', 1, 1, 1.2, 120, '☕'),
      food('msc-donut', 'The Last Donut', 'Glazed. An officer watches him take it and says nothing. Tips ×1.2 for 2 min.', 2, 1.2, 1, 120, '🍩', 'LOU’S PICK'),
      food('msc-cream', 'Six Little Creams', 'He opens them himself. Tips ×1.1 for 3 min.', 1, 1.1, 1, 180, '🥛'),
    ],
  },
});
