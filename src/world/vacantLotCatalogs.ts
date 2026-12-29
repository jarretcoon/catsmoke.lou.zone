import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Recharge Zone convenience store (vacantLots.ts) and the four Rental Car Center counters
 * (rentalCenter.ts). They open in the shared shop dialog, so they pay out through the same economy as the
 * other Strip shops: cash in, buffs, the 🍹 buzz, smokes, souvenirs and degen points.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);

/** One rental counter: the same protection and road-trip kit under four brands, each with its own keepsake. */
const counter = (id: string, brand: string, line: string, keepsake: [string, string, string, number]): ShopCatalog => ({
  title: `${brand} • Rental Car Center`,
  sub: `${line} • Rental Car Center`,
  greeting: `Welcome to ${brand}. Name, licence and a credit card, and we can talk about the waiver.`,
  bye: 'Drive safe, bring it back full',
  items: [
    item(`${id}-ldw`, 'Protection', 'Loss Damage Waiver', 'Covers every ding, scratch and mystery stain. Lou signs without reading it, and the heat dies down: −2 wanted stars.', 29, { heat: 2 }, 'COVERED'),
    food(`${id}-snacks`, 'Road Trip', 'Road-Trip Snack Bag', 'Jerky, gummies and a sleeve of crackers for the drive. Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🥨'),
    food(`${id}-water`, 'Road Trip', 'Cold Water & Gum', 'From the counter cooler. A little faster for 60 s.', 4, 1.0, 1.1, 60, '💧'),
    item(`${id}-shades`, 'Road Trip', 'Neon Plastic Shades', 'Wearable • +1 Swag. Dark enough for the Strip at noon.', 12, { wear: 'cheap-shades' }),
    item(keepsake[0], 'Keepsakes', keepsake[1], keepsake[2], keepsake[3], { collect: true, degen: [5, 'Souvenir Hoarder'] }),
  ],
});

Object.assign(CATALOGS, {
  'rz-store': {
    title: 'Recharge Zone',
    sub: 'Convenience • ice • coffee • open 24 hours',
    greeting: 'Open 24 hours. The coffee has been on since Tuesday.',
    bye: 'Stay charged',
    items: [
      item('rz-pack', 'Smokes', 'Pack of Cigarettes', '+20 smokes. The clerk cards Lou. He shows a paw.', 13, { smokes: 20 }),
      item('rz-energy', 'Drinks', 'Energy Drink', 'Zoomies: move +30% for 60 s.', 6, { speed: 1.3, secs: 60, icon: '⚡' }),
      item('rz-slush', 'Drinks', 'Brain-Freeze Slushie', 'Blue, cold and a little faster for 45 s.', 4, { speed: 1.1, secs: 45, icon: '🧊' }),
      drink('rz-tallboy', 'Cold Tall Boy', 'Straight from the back cooler. 🍹 for 90 s.', 5, 90),
      item('rz-coffee', 'Drinks', 'Gas-Station Coffee', 'Burnt in the best way. A little faster for 2 min.', 3, { speed: 1.1, secs: 120, icon: '☕' }),
      food('rz-hotdog', 'Snacks', 'Roller-Grill Hot Dog', 'It has been rolling since Tuesday. Tips ×1.15 for 90 s.', 4, 1.15, 1, 90, '🌭'),
      food('rz-jerky', 'Snacks', 'Beef Jerky', 'A little faster for 90 s.', 7, 1.0, 1.1, 90, '🥩'),
      item('rz-ice', 'Essentials', 'Bag of Ice (10 lb)', 'Lou holds it to his head. Clears your head: −1 wanted star.', 4, { heat: 1 }, 'COOL DOWN'),
      item('rz-keychain', 'Souvenirs', 'Slot Machine Keychain', 'A tiny slot machine that always pays three cherries. Lou has never won a real one. Collectible.', 6, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('rz-cards', 'Souvenirs', 'Strip Playing Cards', 'A fifty-two card deck with a casino on every one. Lou deals from the bottom. Collectible.', 5, { collect: true }),
    ],
  },
  'rcc-hertz': counter('rcc-hertz', 'Hertz', 'Gold Plus Rewards • upgrades', ['rcc-hertz-tag', 'Gold Keytag', 'A yellow keytag, number one in the queue. Collectible.', 4]),
  'rcc-avis': counter('rcc-avis', 'Avis', 'Preferred • we try harder', ['rcc-avis-mug', 'We Try Harder Mug', 'Red, white and a little chipped. Collectible.', 8]),
  'rcc-enterprise': counter('rcc-enterprise', 'Enterprise', 'Plus • we’ll pick you up', ['rcc-enterprise-pen', 'Pickup Promise Pen', 'It writes in green, and Lou knocks it under the desk. Collectible.', 3]),
  'rcc-budget': counter('rcc-budget', 'Budget', 'Fastbreak • more car, less money', ['rcc-budget-visor', 'Budget Sun Visor', 'Orange and blue, and it fits between his ears. Collectible.', 6]),
  'rcc-sixt': counter('rcc-sixt', 'SIXT', 'Express • the good ones are upstairs', ['rcc-sixt-model', 'Little Orange Convertible', 'Four inches long and already scratched. Collectible.', 9]),
  'rcc-thrifty': counter('rcc-thrifty', 'Thrifty', 'Blue Chip • absolutely the best car for your money', ['rcc-thrifty-map', 'Free Fold-Out Map', 'It never folds back. Lou sleeps on it. Collectible.', 1]),
  'rcc-payless': counter('rcc-payless', 'Payless', 'Perks Club • nothing extra, really', ['rcc-payless-tree', 'Pine Air Freshener', 'He smells of forest and menthol now. Collectible.', 3]),
  'rcc-dollar': counter('rcc-dollar', 'Dollar', 'Express Renewal • one dollar, more or less', ['rcc-dollar-magnet', 'Dollar Fridge Magnet', 'Worth less than its name. Collectible.', 2]),
  'rcc-alamo': counter('rcc-alamo', 'Alamo', 'Skip the counter • drive happy', ['rcc-alamo-star', 'Alamo Sheriff Star', 'Blue and gold tin. Lou pins it on and arrests nobody. Collectible.', 5]),
  'rcc-national': counter('rcc-national', 'National', 'Emerald Aisle • pick any car', ['rcc-national-tag', 'Emerald Keytag', 'Green for “choose any car in the aisle”. Collectible.', 4]),
});
