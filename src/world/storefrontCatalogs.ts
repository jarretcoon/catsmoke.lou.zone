import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from './builder';
import type { StoreShop } from './walkinKit';
import './wynnFrontCatalogs';
import './mandalayPlaceCatalogs';
import './walkinCatalogsPH';

/*
 * The shops behind the walk-in storefronts (walkinKit.ts storefront()): the boutiques along the Encore Esplanade and the Wynn
 * atrium, the Palazzo's Shoppes, the five department stores' portals in the Fashion Show mall, the House of Blues door and the
 * PH Live portal. Each front draws a door under a name sign, so each answers F at the door. Brands that already have a menu
 * elsewhere (Chanel, Hermès and Rolex on the Wynn Plaza, the House of Blues, PH Live's box office) reuse it; the rest get a small
 * one here. Prices are rounded to what a window like this asks; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Café', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}) => item(id, 'Drinks', name, desc, price, { buzz, ...extra });

interface Def {
  key: string;
  /** An existing catalog to reuse; otherwise the shop below is registered as `sf-<key>`. */
  reuse?: string;
  title: string;
  hint: string;
  sub?: string;
  greeting?: string;
  bye?: string;
  items?: AbcItem[];
}

const DEFS: Def[] = [
  // ---- Encore Esplanade and the Wynn atrium
  { key: 'encore-hermes', reuse: 'wp-hermes', title: 'Hermès', hint: 'the orange box, scarves and a very long list' },
  { key: 'encore-rolex', reuse: 'wp-rolex', title: 'Rolex', hint: 'watches under green glass' },
  { key: 'wynn-chanel', reuse: 'wp-chanel', title: 'Chanel', hint: 'tweed, quilted bags and perfume' },
  {
    key: 'encore-cartier',
    title: 'Cartier',
    hint: 'red boxes, a panther and a long glass case',
    sub: 'Encore Esplanade • red boxes, a panther and a long glass case',
    greeting: 'Bonsoir. The panther guards the case. Lou and the panther have been staring at each other for a while.',
    bye: 'Au revoir',
    items: [
      gear('sf-cartier-panther', 'Jewellery', 'Panther Charm', 'A small gold panther. Lou has opinions about it. Collectible.', 420, [8, 'Panther Watch']),
      gear('sf-cartier-box', 'Gifts', 'Red Gift Box', 'The red box with the gold trim. The box is the gift. Collectible.', 30),
      wear('sf-cartier-chain', 'Jewellery', 'Trinity Chain', 'Wearable • +2 Swag. Three golds rolled into one.', 780, 'gold-chain'),
    ],
  },
  {
    key: 'encore-dior',
    title: 'Dior',
    hint: 'grey walls, bows and tall perfume bottles',
    sub: 'Encore Esplanade • grey walls, a lot of bows and perfume in tall bottles',
    greeting: 'Welcome. The grey is a colour. Lou is nearly the same grey, so he is already dressed for it.',
    bye: 'À bientôt',
    items: [
      gear('sf-dior-perfume', 'Fragrance', 'Miss Dior Perfume', 'A tall bottle with a bow on it. Lou smells of flowers for a week. Collectible.', 160, [6, 'Perfumed Cat']),
      gear('sf-dior-charm', 'Accessories', 'Bow Bag Charm', 'A tiny bow on a chain. The bow is the whole point. Collectible.', 340),
      wear('sf-dior-aviators', 'Eyewear', 'Dior Aviators', 'Wearable • +1 Swag. Grey lenses, a very small logo.', 480, 'aviators'),
    ],
  },
  {
    key: 'wynn-lv',
    title: 'Louis Vuitton',
    hint: 'monogram trunks and a patient queue',
    sub: 'Wynn Atrium • monogram trunks, a patient queue and a very small cat bag',
    greeting: 'Welcome. The monogram is on everything, including the floor. Lou would like a trunk he can sleep in.',
    bye: 'Bon voyage',
    items: [
      gear('sf-lv-tag', 'Travel', 'Monogram Luggage Tag', 'LV, over and over. Lou attaches it to himself. Collectible.', 290, [6, 'Frequent Flyer']),
      gear('sf-lv-scarf', 'Accessories', 'Monogram Scarf', 'Silk, a lot of little flowers. Collectible.', 450),
      wear('sf-lv-bow', 'Accessories', 'Monogram Bow Tie', 'Wearable • +1 Swag. Brown and gold, tied by someone who knew how.', 260, 'bowtie'),
    ],
  },
  // ---- The Shoppes at the Palazzo
  {
    key: 'palazzo-kors',
    title: 'Michael Kors',
    hint: 'gold hardware, bags and aviators',
    sub: 'The Shoppes at the Palazzo • gold hardware and a bag for a very quick flight',
    greeting: 'Welcome. Everything here is made for a jet. Lou has never been on one, only a monorail.',
    bye: 'Safe travels',
    items: [
      gear('sf-kors-tag', 'Accessories', 'Jet Set Keychain', 'A little tag that says JET SET. Lou is neither. Collectible.', 68),
      gear('sf-kors-bag', 'Bags', 'Crossbody Bag', 'Across a cat, just about. Collectible.', 295, [6, 'Jet Set Cat']),
      wear('sf-kors-shades', 'Eyewear', 'Gold Aviators', 'Wearable • +1 Swag. Gold, a little large.', 220, 'aviators'),
    ],
  },
  {
    key: 'palazzo-tory',
    title: 'Tory Burch',
    hint: 'navy, gold medallions and ballet flats',
    sub: 'The Shoppes at the Palazzo • navy, gold medallions and ballet flats',
    greeting: 'Hello! The medallion is on the shoes, the bags and the sunglasses. We are very consistent.',
    bye: 'Take care',
    items: [
      gear('sf-tory-medallion', 'Accessories', 'Gold Medallion Charm', 'The double-T, in gold. Lou thinks it is a toy. Collectible.', 150),
      gear('sf-tory-flats', 'Shoes', 'Ballet Flats (Cat Size)', 'He wears one on each paw, one at a time. Collectible.', 228, [5, 'Flat Cat']),
      wear('sf-tory-bandana', 'Accessories', 'Printed Silk Bandana', 'Wearable • +1 Swag. Navy, a lot of small flowers.', 98, 'bandana'),
    ],
  },
  {
    key: 'palazzo-kate',
    title: 'Kate Spade',
    hint: 'polka dots, bows and bright bags',
    sub: 'The Shoppes at the Palazzo • polka dots, bows and bright bags',
    greeting: 'Hi! Everything here is bright and a little silly. Lou says he is both.',
    bye: 'Have a bright day',
    items: [
      gear('sf-kate-keyring', 'Accessories', 'Spade Keyring', 'A spade on a ring. Lou has no keys. Collectible.', 60),
      gear('sf-kate-pouch', 'Accessories', 'Polka Dot Pouch', 'It holds a treat and two bows. Collectible.', 85),
      gear('sf-kate-umbrella', 'Accessories', 'Bow Umbrella', 'It does not rain indoors. He keeps it open anyway. Collectible.', 110, [4, 'Dry Cat']),
    ],
  },
  // ---- The Fashion Show's five anchors
  {
    key: 'fashion-neiman',
    title: 'Neiman Marcus',
    hint: 'gift boxes, hats and a café with popovers',
    sub: 'Fashion Show • gift boxes, a hat department and a café with popovers',
    greeting: 'Welcome. The café is on the top floor, the hats are on the second. Lou has been to both, in that order.',
    bye: 'Thank you for shopping',
    items: [
      food('sf-neiman-popover', 'Café Popover', 'A hollow golden popover with strawberry butter. Tips ×1.2, sprint +5% for 2 min.', 9, 1.2, 1.05, 120, '🥐', 'FRESH'),
      gear('sf-neiman-hatbox', 'Gifts', 'Hat Box', 'A round box with a ribbon. Lou is already inside. Collectible.', 60),
      wear('sf-neiman-hat', 'Hats', 'Wide-Brim Hat', 'Wearable • +2 Swag. The shade is the point.', 190, 'fedora'),
    ],
  },
  {
    key: 'fashion-saks',
    title: 'Saks Fifth Avenue',
    hint: 'the big black-and-white bag, silk and sunglasses',
    sub: 'Fashion Show • the big black-and-white bag, silk and a lot of mirrors',
    greeting: 'Welcome to Saks. Every bag is the same bag, in a different size. Lou is a medium.',
    bye: 'Come back soon',
    items: [
      gear('sf-saks-bag', 'Gifts', 'Black-and-White Shopping Bag', 'The bag is the best thing in the store. Collectible.', 8, [3, 'Bag Cat']),
      gear('sf-saks-scarf', 'Accessories', 'Silk Scarf', 'A square of silk. A very good thing to knock off a shelf. Collectible.', 145),
      wear('sf-saks-shades', 'Eyewear', 'Designer Sunglasses', 'Wearable • +1 Swag. Dark, a little oversized.', 260, 'aviators'),
    ],
  },
  {
    key: 'fashion-nordstrom',
    title: 'Nordstrom',
    hint: 'shoes, a piano and a free box',
    sub: 'Fashion Show • shoes on the ground floor, a piano on the second and a very good return policy',
    greeting: 'Hello! May I find you a size? Lou only wears the box.',
    bye: 'Come back soon',
    items: [
      gear('sf-nord-shoebox', 'Shoes', 'Shoe Box', 'The box is better than the shoe. Lou fits it. Collectible.', 12, [3, 'Box Cat']),
      gear('sf-nord-receipt', 'Gifts', 'Gift Receipt', 'It says the price nowhere, which is a gift. Collectible.', 0),
      drink('sf-nord-espresso', 'Espresso', 'A short, hot shot from the café. Sprint +15% for 60 s.', 5, 0, { speed: 1.15, secs: 60, icon: '☕' }),
    ],
  },
  {
    key: 'fashion-macys',
    title: 'Macy’s',
    hint: 'red star bags, a perfume wall and cologne cards',
    sub: 'Fashion Show • red star bags, a perfume wall and a parade balloon in the window',
    greeting: 'Welcome to Macy’s! The sale is on. The sale is always on. Lou has found the sale.',
    bye: 'Thanks for coming in',
    items: [
      gear('sf-macys-tote', 'Gifts', 'Red Star Tote', 'A red bag with a white star. The star points up. Collectible.', 12),
      gear('sf-macys-balloon', 'Souvenirs', 'Parade Balloon (Cat Size)', 'A tiny cat balloon, in the style of the famous parade. Collectible.', 25, [4, 'Balloon Cat']),
      gear('sf-macys-cologne', 'Fragrance', 'Cologne Sample Card', 'Three scents on a card. Lou licks the card. Collectible.', 3),
    ],
  },
  {
    key: 'fashion-dillards',
    title: 'Dillard’s',
    hint: 'housewares, handbags and a bargain rack',
    sub: 'Fashion Show • housewares, hosiery, handbags and a bargain rack in the back',
    greeting: 'Hello there. The good things are on the clearance rack in the back, as usual. Lou found it first.',
    bye: 'Y’all come back',
    items: [
      gear('sf-dillards-blanket', 'Home', 'Marked-Down Fleece Blanket', 'Marked down twice. Lou naps on it twice. Collectible.', 14),
      gear('sf-dillards-tag', 'Gifts', 'Clearance Tag', 'Red ink, a very good number. Collectible.', 1, [3, 'Bargain Cat']),
      wear('sf-dillards-hat', 'Hats', 'Western Straw Hat', 'Wearable • +2 Swag. A wide brim for a very small sun.', 55, 'cowboy-hat'),
    ],
  },
  // ---- venues that already have a menu
  { key: 'mandalay-hob', reuse: 'mp-hob', title: 'House of Blues', hint: 'bourbon, fried chicken, the band is warming up' },
  { key: 'ph-live', reuse: 'ph-live-box', title: 'PH Live Box Office', hint: 'tickets, a poster, a gold ticket' },
];

const BY_KEY = new Map<string, Def>();
for (const d of DEFS) {
  BY_KEY.set(d.key, d);
  if (!d.reuse) CATALOGS[`sf-${d.key}`] = { title: d.title, sub: d.sub!, greeting: d.greeting!, bye: d.bye!, items: d.items! };
}

/** The shop for a storefront, by key (see DEFS): pass it as the last argument of storefront() (walkinKit.ts). */
export function storeShop(b: WorldBuilder, key: string): StoreShop {
  const d = BY_KEY.get(key);
  if (!d) throw new Error(`storefrontCatalogs: no shop "${key}"`);
  return { b, catalog: d.reuse ?? `sf-${d.key}`, label: d.title, hint: d.hint };
}
