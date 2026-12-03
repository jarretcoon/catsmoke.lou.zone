import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The menu for the MGM Grand Garden Arena (the Arena Store and the concession stand in its lobby): the shared shop
 * dialog with timed snacks, two wearables, a collectible and degen points.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const treat = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Concessions', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'mgm-garden-arena': {
    title: 'MGM Grand Garden Arena',
    sub: 'Fight night • concerts • the Strip',
    greeting: 'Doors are open. Ringside is that way, past the big screen. What can I get you?',
    bye: 'Enjoy the fight',
    items: [
      treat('ga-nachos', 'Ringside Nachos', 'A tray of chips under a lot of cheese. Tips up for 2 min.', 12, 1.15, 1, 120, '🧀'),
      treat('ga-pretzel', 'Giant Soft Pretzel', 'Warm, salted, bigger than Lou. A little faster for 2 min.', 9, 1, 1.1, 120, '🥨'),
      treat('ga-cola', 'Championship Cola (Large)', 'Ice, fizz and a sugar rush: Lou sprints for 90 s.', 8, 1, 1.14, 90, '🥤', 'RUSH'),
      treat('ga-wings', 'Knockout Wings', 'Hot ones, with the blue-cheese corner. Tips up and a little faster for 3 min.', 16, 1.2, 1.05, 180, '🍗', 'TREAT'),
      item('ga-chain', 'Apparel', "Champion's Gold Chain", 'Wearable • +1 Swag. Heavy, gold-coloured and worn with a straight face.', 30, { wear: 'gold-chain' }),
      item('ga-bandana', 'Apparel', 'Fight Night Bandana', 'Wearable • +1 Swag. Green and gold, tied like a corner man.', 18, { wear: 'bandana' }),
      item('ga-gloves', 'Souvenirs', 'Mini Boxing Gloves (Pair)', 'Collectible. Red leather, a little too small for Lou, which is the point.', 24, { collect: true, degen: [8, 'Ringside Regular'] }),
      item('ga-poster', 'Souvenirs', 'Fight Night Poster', 'Collectible. The big board from the front, folded into a tube.', 14, { collect: true }),
    ],
  },
});
