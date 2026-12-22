import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import './northBCatalogs';
import './showcaseCatalogs';
import './walkinCatalogsMM';

/*
 * Menus for the shops of the true-size Showcase block (src/districts/heroShowcase.district.ts) that the old map had no menu for: Target, Ross, T.J. Maxx,
 * Coca-Cola, Denny's, T-Mobile, Lids, FlyOver's gift shop and Breeze. The rest of the block uses showcaseCatalogs.ts. Same dialog and economy.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, name: string, desc: string, price: number, w: string) => item(id, 'Wear', name, desc, price, { wear: w });
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
/** A few things from a menu that is already there. */
const some = (from: string, n: number): AbcItem[] => (CATALOGS[from]?.items ?? []).slice(0, n);

const MORE: Record<string, ShopCatalog> = {
  'showcase-target': {
    title: 'Target',
    sub: 'On the Strip • snacks, sunscreen and a cart with one bad wheel',
    greeting: 'Welcome to Target. You came in for one thing.',
    bye: 'That was not one thing',
    items: [
      item('sct-water', 'Snacks', 'Case of Water', 'What everybody on the Strip should be carrying. Sprint +15% for 2 min.', 6, { speed: 1.15, secs: 120, icon: '💧' }, 'SMART'),
      food('sct-mix', 'Snacks', 'Trail Mix Bag', 'Mostly chocolate by the end. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🥜'),
      food('sct-tuna', 'Pets', 'Tuna Cat Treats', 'An aisle just for Lou. Sprint +20% for 90 s.', 5, 1, 1.2, 90, '🐟'),
      wear('sct-shades', 'Dollar-Spot Shades', 'Wearable • +1 Swag', 10, 'cheap-shades'),
      keep('sct-dog', 'Gifts', 'Bull Terrier Plush', 'The dog on the sign, but small. Lou has concerns.', 15, [6, 'Dog Person']),
      keep('sct-candle', 'Home', 'Three-Wick Candle', 'Smells like a hotel lobby.', 12),
    ],
  },
  'showcase-ross': {
    title: 'Ross Dress for Less',
    sub: 'Four racks deep • everything must be dug for',
    greeting: 'Good luck in there.',
    bye: 'You saved so much',
    items: [
      wear('scr-hat', 'Marked-Down Cowboy Hat', 'Wearable • +2 Swag. Tag says $90, sticker says otherwise.', 28, 'cowboy-hat'),
      wear('scr-bandana', 'Clearance Bandana', 'Wearable • +1 Swag', 6, 'bandana'),
      keep('scr-suitcase', 'Luggage', 'One-Handle Suitcase', 'For everything bought on this trip. Lou sleeps in it.', 40, [8, 'Overpacker']),
      keep('scr-lamp', 'Home', 'A Very Tall Lamp', 'Nobody knows how it will get home.', 25),
      keep('scr-socks', 'Shoes', 'Six-Pack of Socks', 'Lou needs four.', 8),
    ],
  },
  'showcase-tj-maxx': {
    title: 'T.J. Maxx',
    sub: 'New on the Strip • a designer rack and a candle wall',
    greeting: 'Everything is one of a kind. Today.',
    bye: 'It will not be here tomorrow',
    items: [
      wear('sctj-shades', 'Runway Shades', 'Wearable • +1 Swag. Last season. Last-last season.', 17, 'cheap-shades'),
      keep('sctj-bag', 'Runway', 'Slightly Famous Handbag', 'A real one, in the wrong color.', 120, [15, 'Bargain Hunter']),
      keep('sctj-salt', 'Kitchen', 'Pink Salt Grinder', 'Every visit ends with one.', 9),
      food('sctj-pretzels', 'Snacks', 'Yogurt Pretzels', 'From the shelf at the register. Tips ×1.15 for 90 s.', 5, 1.15, 1, 90, '🥨'),
    ],
  },
  'showcase-coca-cola': {
    title: 'Coca-Cola Store',
    sub: 'Under the 100-foot bottle • floats, bears and sodas of the world',
    greeting: 'Welcome in! The polar bear is on his break.',
    bye: 'Have a Coke and a smile',
    items: [
      item('scc-world', 'Drinks', 'Around the World Tray', 'Sixteen little cups from sixteen countries. One is a dare. Sprint +25% for 2 min.', 22, { speed: 1.25, secs: 120, icon: '🥤' }, 'TASTE THEM ALL'),
      item('scc-coke', 'Drinks', 'Ice-Cold Coca-Cola', 'In the glass bottle. Sprint +15% for 90 s.', 5, { speed: 1.15, secs: 90, icon: '🥤' }),
      food('scc-float', 'Drinks', 'Coke Float', 'Vanilla ice cream, going under. Tips ×1.25 for 2 min.', 12, 1.25, 1, 120, '🍦'),
      wear('scc-cap', 'Red Trucker Cap', 'Wearable • +1 Swag', 24, 'trucker-hat'),
      keep('scc-bear', 'Gifts', 'Polar Bear Plush', 'Wears a scarf in 110 degrees.', 28, [8, 'Bear Friend']),
      keep('scc-bottle', 'Gifts', 'Personal Bottle: LOU', 'They had LOUIS and LOUISE. This one took a while.', 9, [6, 'Name on the Bottle']),
      keep('scc-opener', 'Gifts', 'Wall Bottle Opener', 'Lou opens nothing with it, beautifully.', 14),
    ],
  },
  'showcase-dennys': {
    title: "Denny's",
    sub: 'Open all night • a booth by the window on the Strip',
    greeting: 'Sit anywhere, hon. Coffee?',
    bye: 'See you at 4 a.m.',
    items: [
      food('scd-slam', 'Breakfast', 'Build-Your-Own Slam', 'Two pancakes, two eggs, two bacon, two sausage. Tips ×1.4 for 4 min.', 17, 1.4, 1, 240, '🥞', 'ALL DAY'),
      food('scd-moons', 'Burgers', 'Moons Over My Hammy', 'Ham, egg and two cheeses on sourdough. Tips ×1.3 for 3 min.', 18, 1.3, 1, 180, '🥪'),
      food('scd-hash', 'Sides', 'Hash Browns', 'Crisp at the edges. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🥔'),
      item('scd-coffee', 'Drinks', 'Bottomless Coffee', 'Lou has eleven. Sprint +25% for 90 s.', 5, { speed: 1.25, secs: 90, icon: '☕' }),
    ],
  },
  'showcase-t-mobile': {
    title: 'T-Mobile Signature Store',
    sub: 'Two floors of magenta • phones, cases and chargers',
    greeting: 'Hi! Is that phone paw-operated?',
    bye: 'Bars everywhere. The other kind too',
    items: [
      item('sctm-battery', 'Chargers', 'Pocket Battery', 'The most useful thing sold on the Strip. Sprint +15% for 3 min.', 30, { speed: 1.15, secs: 180, icon: '🔋' }, 'YOU NEED THIS'),
      keep('sctm-case', 'Cases', 'Magenta Phone Case', 'Lou has no phone. Lou has a case.', 25, [5, 'Magenta']),
      keep('sctm-ring', 'Cases', 'Ring Light', 'For the pictures of Lou.', 35, [8, 'Influencer']),
    ],
  },
  'showcase-lids': {
    title: 'Lids',
    sub: 'The corner of hats • stitched while you wait',
    greeting: 'What size? ...Extra extra extra small. Okay.',
    bye: 'Wear it backwards',
    items: [
      wear('scl-trucker', 'VEGAS Snapback', 'Wearable • +1 Swag', 32, 'trucker-hat'),
      wear('scl-cowboy', 'Stadium Cowboy Hat', 'Wearable • +2 Swag', 48, 'cowboy-hat'),
      keep('scl-stitch', 'Custom', 'Cap Stitched LOU', 'Two holes cut for the ears, no charge.', 40, [10, 'Custom Fitted']),
      keep('scl-knights', 'Teams', 'Golden Hockey Cap', 'Gold, with a very serious helmet on it.', 36),
    ],
  },
  'showcase-flyover': {
    title: 'FlyOver Gift Shop',
    sub: 'By the ticket hall • for people whose legs still dangle',
    greeting: 'Careful, your knees will come back in a minute.',
    bye: 'Happy landings',
    items: [
      keep('scf-photo', 'Photos', 'Your Flight Photo', 'Everybody screaming. Lou asleep.', 20, [8, 'Frequent Flyer']),
      wear('scf-shades', 'Aviators', 'Wearable • +1 Swag', 24, 'aviators'),
      keep('scf-plane', 'Toys', 'Balsa Glider', 'One good throw off a footbridge.', 7),
      item('scf-mist', 'Snacks', 'Canyon Lemonade', 'For the nerves. Sprint +15% for 90 s.', 8, { speed: 1.15, secs: 90, icon: '🍋' }),
    ],
  },
  'showcase-breeze': {
    title: 'Breeze Daiquiri Bar',
    sub: 'A wall of machines, all of them turning',
    greeting: 'Pick a color.',
    bye: 'Sip slow. Or do not',
    items: [
      drink('scb-mango', 'Mango Freeze', 'Orange, cold, and stronger than it looks. 🍹 for 2 min.', 18, 120),
      drink('scb-190', '190 Octane', 'The one the bartender asks about twice. 🍹 for 4 min.', 24, 240),
      drink('scb-yard', 'Yard of Strawberry', 'Taller than Lou. 🍹 for 3 min.', 32, 180),
      item('scb-virgin', 'Drinks', 'Piña Colada, No Rum', 'All the coconut. Sprint +10% for 90 s.', 12, { speed: 1.1, secs: 90, icon: '🥥' }),
    ],
  },
  'showcase-five-guys': {
    ...CATALOGS['five-guys'],
    sub: 'Burgers and fries • two floors at the Showcase',
  },
  'showcase-food-court': {
    title: 'Showcase Food Court',
    sub: 'Up the escalator • Popeyes, Del Taco, Sbarro, Panda Express, Subway and more',
    greeting: 'One tray, six lines. Choose.',
    bye: 'Bus your tray',
    items: [
      ...some('showcase-popeyes', 2),
      ...some('showcase-del-taco', 2),
      ...some('showcase-sbarro', 2),
      ...some('showcase-rock-n-potato', 2),
      ...some('showcase-happy-lemon', 1),
      food('scfc-orange', 'Panda Express', 'Orange Chicken Bowl', 'The one everybody points at. Tips ×1.3 for 3 min.', 13, 1.3, 1, 180, '🍗'),
      food('scfc-sub', 'Subway', 'Footlong Tuna', 'Half for now. Lou eats both halves now. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🥖'),
      food('scfc-samosa', 'India Express', 'Two Samosas', 'Green sauce or red. Sprint +10% for 90 s.', 9, 1, 1.1, 90, '🥟'),
    ],
  },
};

Object.assign(CATALOGS, MORE);
