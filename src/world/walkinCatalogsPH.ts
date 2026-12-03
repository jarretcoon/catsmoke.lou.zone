import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Planet Hollywood walk-in (build 6, second batch of walk-ins). Same shared shop dialog as
 * walkinCatalogs.ts: buzz, timed food buffs, wearables, collectibles and degen points.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'ph-heart-bar': {
    title: 'Heart Bar',
    sub: 'The round bar under the big red heart • Planet Hollywood',
    greeting: 'Sit anywhere. Everyone here is somebody.',
    bye: 'Break a leg',
    items: [
      drink('hb-red', 'The Red Carpet', 'Cherry vodka and sparkling rosé. 🍹 for 2 min.', 18, 120, { degen: [5, 'Five-Star Feline'] }),
      drink('hb-cosmo', 'Hollywood Cosmo', 'Cranberry, lime, a flamed orange peel. 🍹 for 90 s.', 17, 90),
      drink('hb-soda', 'Heartbreaker (no booze)', 'Raspberry, lime, ginger beer. 🍹 for 45 s.', 10, 45),
      food('hb-nuts', 'Spiced Nuts', 'A warm bowl. Tips ×1.1 for 90 s.', 8, 1.1, 1, 90, '🥜'),
    ],
  },
  'ph-purple-zebra': {
    title: 'Purple Zebra',
    sub: 'Self-serve daiquiris, 20 flavors • Planet Hollywood',
    greeting: 'Grab a cup. Mix whatever you like.',
    bye: 'Stay striped',
    items: [
      drink('pz-daiquiri', 'Frozen Daiquiri (your mix)', 'Strawberry, mango and blue raspberry in one cup. 🍹 for 2 min.', 14, 120, { speed: 1.08, secs: 90, icon: '🍹' }),
      drink('pz-yard', 'Yard-Long Daiquiri', 'The 32-inch cup. 🍹 for 3 min and degen points.', 24, 180, { degen: [8, 'Yard Legend'] }, 'BIG'),
      drink('pz-virgin', 'Virgin Slush', 'Sugar, no booze. 🍹 for 45 s.', 8, 45),
      item('pz-cup', 'Keepsakes', 'Purple Zebra Souvenir Cup', 'Zebra stripes, a long straw. Collectible.', 12, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
  'ph-glass-bar': {
    title: 'Glass Bar',
    sub: 'A rock ’n’ roll hangout fused with a Hollywood hideaway • Planet Hollywood',
    greeting: 'Back bar is lit blue tonight. What will it be?',
    bye: 'Rock on',
    items: [
      drink('gb-blue', 'Blue Cocktail', 'The bar’s blue signature in a tall glass. 🍹 for 2 min.', 19, 120),
      drink('gb-mule', 'Encore Mule', 'Ginger, lime and a copper mug. 🍹 for 90 s.', 16, 90, { degen: [5, 'Five-Star Feline'] }),
      drink('gb-vinyl', 'Neat Pour (vinyl list)', 'Bourbon, one big cube. 🍹 for 2 min.', 22, 120),
      item('gb-pick', 'Keepsakes', 'Guitar Pick Set', 'Six picks in a tin. Collectible.', 9, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
  'ph-ringer': {
    title: 'Ringer',
    sub: 'Wings, pizza and sliders under the screens • Planet Hollywood',
    greeting: 'Game’s on. Grab a seat under the big wall.',
    bye: 'Go team',
    items: [
      food('rg-wings', 'Wings (a dozen)', 'Buffalo, dry-rub or sweet chili. Tips ×1.3 for 2 min.', 19, 1.3, 1, 120, '🍗'),
      food('rg-sliders', 'Slider Trio', 'Beef, chicken and a veggie. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🍔'),
      food('rg-pizza', 'Pepperoni Slice', 'Big and floppy. A little faster for 90 s.', 9, 1.1, 1.08, 90, '🍕'),
      drink('rg-pint', 'Pint of IPA', 'Cold, on game day. 🍹 for 90 s.', 9, 90),
      item('rg-foam', 'Wearables', 'Ringer Foam Finger', 'Wearable • +1 Swag. Number one, loudly.', 12, { wear: 'bandana' }),
    ],
  },
  'ph-live-box': {
    title: 'PH Live Box Office',
    sub: '7,000 seats • the gold portal • Planet Hollywood',
    greeting: 'Tonight’s show is on. How many tickets?',
    bye: 'Enjoy the show',
    items: [
      item('phl-ticket', 'Keepsakes', 'Gold Ticket Stub', 'Admit one, at the back, behind a pole. Collectible.', 15, { collect: true, degen: [8, 'Souvenir Hoarder'] }),
      item('phl-poster', 'Keepsakes', 'Residency Poster', 'Rolled in a tube. Collectible.', 20, { collect: true, degen: [6, 'Souvenir Hoarder'] }),
      item('phl-tee', 'Wearables', 'PH Live Tour Bandana', 'Wearable • +1 Swag. Tour dates on the back.', 18, { wear: 'bandana' }),
      drink('phl-water', 'Bottle of Water', 'Seven dollars. 🍹 for 30 s.', 7, 30),
    ],
  },
});
