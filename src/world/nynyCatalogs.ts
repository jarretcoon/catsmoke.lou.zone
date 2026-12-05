import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the two street kiosks inside New York-New York's Greenwich Village (nynyInterior.ts): the Broadway
 * newsstand, and the hot-dog cart at the Central Park gate (its sign says HOT DOGS 1$, so the first item costs $1).
 * They open in the shared shop dialog, so they pay out through the same economy as the other Strip shops.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'nyny-newsstand': {
    title: 'Broadway Newsstand',
    sub: 'Papers • magazines • smokes • New York-New York',
    greeting: 'Paper? Smokes? Make up your mind, the line is you.',
    bye: 'Read it on the subway',
    items: [
      item('nn-nyt', 'Papers', 'The New York Times', 'The Sunday edition, bigger than Lou. He sits on it. Collectible.', 6, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('nn-post', 'Papers', 'New York Post', 'The tabloid. Lou reads the back page first. Collectible.', 3, { collect: true }),
      item('nn-daily', 'Papers', 'Daily News', 'Big headline, small cat. Collectible.', 3, { collect: true }),
      item('nn-pack', 'Smokes', 'Pack of Cigarettes', '+20 smokes. The newsstand guy does not ask. He has seen things.', 13, { smokes: 20 }),
      food('nn-gum', 'Snacks', 'Pack of Gum', 'Spearmint, five sticks. Tips ×1.05 for 90 s.', 2, 1.05, 1, 90, '🫧'),
      item('nn-water', 'Drinks', 'Bottle of Water', 'Cold, from the cooler under the counter. A little faster for 60 s.', 3, { speed: 1.1, secs: 60, icon: '💧' }),
      item('nn-keychain', 'Souvenirs', 'I ♥ NY Keychain', 'The classic, made somewhere else. Collectible.', 6, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
  'nyny-hotdog': {
    title: 'Central Park Hot Dog Cart',
    sub: 'Hot dogs 1$ • pretzels • sodas • New York-New York',
    greeting: 'Hot dogs, one dollar. Yes, one. Do not ask about the water.',
    bye: 'Enjoy the park',
    items: [
      food('nh-dog', 'Hot Dogs', 'Hot Dog', 'The sign says one dollar and the sign is right. Tips ×1.1 for 90 s.', 1, 1.1, 1, 90, '🌭', 'ONE DOLLAR'),
      food('nh-kraut', 'Hot Dogs', 'Hot Dog, Mustard & Sauerkraut', 'Yellow mustard and a pile of kraut. Tips ×1.15 for 2 min.', 2, 1.15, 1, 120, '🌭'),
      food('nh-pretzel', 'Snacks', 'Soft Pretzel', 'Warm, salted, the size of Lou’s head. A little faster for 90 s.', 3, 1.0, 1.1, 90, '🥨'),
      item('nh-soda', 'Drinks', 'Can of Soda', 'Cold from the ice. A little faster for 60 s.', 2, { speed: 1.1, secs: 60, icon: '🥤' }),
    ],
  },
});
