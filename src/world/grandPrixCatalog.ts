import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* What the one open garage at Grand Prix Plaza sells (heroGrandPrix.district.ts). */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });

Object.assign(CATALOGS, {
  'gp-garage': {
    title: 'Garage 24',
    sub: 'The only one open • Grand Prix Plaza',
    greeting: 'Two seconds, in and out. That is the record. No pressure.',
    bye: 'Out he goes',
    items: [
      item('gp-soft', 'Food', 'Soft Pretzel', 'Grips at once. Gone in a few laps. Tips ×1.25 for 2 min.', 9, { tip: 1.25, speed: 1, secs: 120, icon: '🥨' }, 'SOFT'),
      item('gp-medium', 'Drinks', 'Medium Coffee', 'A compromise, and it knows it. Sprint +20% for 90 s.', 6, { speed: 1.2, secs: 90, icon: '☕' }, 'MEDIUM'),
      item('gp-hard', 'Food', 'Hard-Boiled Egg', 'Slow to warm to. Lasts all day. Tips ×1.1 for 5 min.', 4, { tip: 1.1, speed: 1, secs: 300, icon: '🥚' }, 'HARD'),
      item('gp-wet', 'Drinks', 'Bottle of Water', 'For wet conditions. There are none. 🍹 for 15 s.', 4, { buzz: 15 }),
      item('gp-flag', 'Souvenirs', 'Checkered Flag, Small', 'He carries it through every door he goes through. He keeps winning. Collectible.', 16, { collect: true, degen: [8, 'Finished First'] }),
      item('gp-plug', 'Souvenirs', 'Ear Plugs, Four', 'Two for each ear. He has tried to explain. Collectible.', 7, { collect: true }),
    ],
  },
});
