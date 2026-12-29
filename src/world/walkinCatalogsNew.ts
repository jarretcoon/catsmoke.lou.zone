import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus of the casinos that are only on the true-size map (newFloorKit.ts): the Vanderpump, Casino Royale, the Strat and the Sahara. The same shop dialog
 * as walkinCatalogs2.ts: buzz, timed food buffs, collectibles.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, tag?: string) => item(id, 'Souvenirs', name, desc, price, { collect: true }, tag);

Object.assign(CATALOGS, {
  // ---------------------------------------------------------------- The Vanderpump Hotel
  'vp-lobby-bar': {
    title: 'The Lobby Bar',
    sub: 'Black, gold and lilac • on the casino floor',
    greeting: 'Good evening, darling. The cat gets the good stool.',
    bye: 'Come back soon',
    items: [
      drink('vp-rose', 'Glass of Rosé', 'Pale pink, very cold. 🍹 for 90 s.', 19, 90),
      drink('vp-lavender', 'Lavender Martini', 'The colour of the card tables. 🍹 for 2 min.', 24, 120, {}, 'NEW'),
      drink('vp-olive', 'Dirty Martini', 'Three olives off the little trees. 🍹 for 2 min.', 23, 120),
      drink('vp-soda', 'Rose Lemonade (no booze)', 'Fizzy, pink, safe. 🍹 for 45 s.', 12, 45),
      food('vp-dates', 'Bacon-Wrapped Dates', 'Tips ×1.2 for 2 min.', 18, 1.2, 1, 120, '🥓'),
    ],
  },
  'vp-lounge': {
    title: 'The Lounge',
    sub: 'Velvet chairs • open late',
    greeting: 'Sit anywhere. The lights stay low.',
    bye: 'Mind the step',
    items: [
      drink('vpl-old-fashioned', 'Smoked Old Fashioned', 'It arrives under a glass bell. 🍹 for 2 min.', 26, 120, {}, 'NEW'),
      drink('vpl-espresso', 'Espresso Martini', '🍹 for 2 min and a little faster for 90 s.', 23, 120, { speed: 1.1, secs: 90, icon: '☕' }),
      food('vpl-sliders', 'Two Small Burgers', 'Tips ×1.2 for 2 min.', 21, 1.2, 1, 120, '🍔'),
      keep('vpl-matches', 'Book of Matches', 'Black, with a gold V. Collectible.', 4),
    ],
  },
  // ---------------------------------------------------------------- Casino Royale
  'cr-bar': {
    title: 'The Long Bar',
    sub: 'Marble, video poker, cheap beer • Casino Royale',
    greeting: 'What’ll it be? Yes, that is still the price.',
    bye: 'Tip your bartender',
    items: [
      drink('crb-beer', 'Bottle of Beer', 'The cheapest cold one on this side of the Strip. 🍹 for 45 s.', 3, 45, {}, 'DEAL'),
      drink('crb-margarita', 'Margarita', 'In a plastic cup, as it should be. 🍹 for 90 s.', 9, 90),
      drink('crb-whiskey', 'Whiskey, Neat', '🍹 for 2 min.', 11, 120),
      drink('crb-cola', 'Cola (no booze)', 'With a straw. 🍹 for 30 s.', 4, 30),
    ],
  },
  'cr-diner': {
    title: 'The Diner Counter',
    sub: 'Breakfast at any hour',
    greeting: 'Hi hon. Coffee?',
    bye: 'See you at breakfast',
    items: [
      food('crd-pancakes', 'Stack of Pancakes', 'Butter, syrup. Tips ×1.25 for 2 min.', 13, 1.25, 1, 120, '🥞'),
      food('crd-eggs', 'Two Eggs and Bacon', 'Tips ×1.2 and a little faster for 90 s.', 15, 1.2, 1.06, 90, '🍳'),
      drink('crd-coffee', 'Bottomless Coffee', '🍹 for 30 s and a short sprint.', 4, 30, { speed: 1.12, secs: 90, icon: '☕' }),
    ],
  },
  'cr-subs': {
    title: 'Sandwiches',
    sub: 'Made while you watch',
    greeting: 'What bread?',
    bye: 'Have a good one',
    items: [
      food('crs-tuna', 'Tuna Sub', 'Lou does not share this one. Tips ×1.25 for 2 min.', 11, 1.25, 1, 120, '🥪'),
      food('crs-turkey', 'Turkey Sub', 'Tips ×1.15 for 2 min.', 10, 1.15, 1, 120, '🥪'),
      food('crs-cookie', 'Warm Cookie', 'A little faster for 60 s.', 2, 1.05, 1.08, 60, '🍪'),
    ],
  },
  'cr-dogs': {
    title: 'Hot Dogs',
    sub: 'Steamed, grilled, loaded',
    greeting: 'One with everything?',
    bye: 'Next!',
    items: [
      food('crh-dog', 'Hot Dog', 'Mustard and relish. Tips ×1.15 for 90 s.', 6, 1.15, 1, 90, '🌭', 'DEAL'),
      food('crh-chili', 'Chili Dog', 'Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🌭'),
      food('crh-pretzel', 'Soft Pretzel', 'Salt all over the whiskers. A little faster for 60 s.', 5, 1.05, 1.08, 60, '🥨'),
    ],
  },
  // ---------------------------------------------------------------- The Strat
  'st-center-bar': {
    title: 'The Center Bar',
    sub: 'Under the rings • The Strat casino',
    greeting: 'White stool, blue screen, cold glass.',
    bye: 'Look up on your way out',
    items: [
      drink('stb-blue', 'Blue Tower', 'Vodka, lemon and something very blue. 🍹 for 2 min.', 16, 120, {}, 'NEW'),
      drink('stb-draft', 'Draft Lager', '🍹 for 60 s.', 9, 60),
      drink('stb-mule', 'Mule', 'In the copper cup. 🍹 for 90 s.', 14, 90),
      drink('stb-water', 'Sparkling Water', '🍹 for 30 s.', 5, 30),
    ],
  },
  'st-gifts': {
    title: 'The Tower Gift Shop',
    sub: 'Everything shaped like a tower',
    greeting: 'It is 1,149 feet tall. The mug is less.',
    bye: 'Do not drop it',
    items: [
      keep('stg-tower', 'Little Metal Tower', 'It wobbles, like the big one in the wind. Collectible.', 14, 'NEW'),
      keep('stg-mug', 'Tower Mug', 'The handle is the elevator. Collectible.', 16),
      keep('stg-card', 'Postcard from the Bottom', 'A picture taken straight up. Collectible.', 2),
      food('stg-fudge', 'Square of Fudge', 'A little faster for 60 s.', 5, 1.05, 1.08, 60, '🍫'),
    ],
  },
  'st-diner': {
    title: 'The Late Counter',
    sub: 'Burgers and pie until sunrise',
    greeting: 'Grab a seat, the grill is hot.',
    bye: 'Night',
    items: [
      food('std-burger', 'Cheeseburger', 'Tips ×1.25 for 2 min.', 15, 1.25, 1, 120, '🍔'),
      food('std-pie', 'Slice of Pie', 'Tips ×1.15 for 2 min.', 8, 1.15, 1, 120, '🥧'),
      drink('std-shake', 'Blue Milkshake', 'Nobody knows the flavour. A little faster for 90 s.', 9, 30, { speed: 1.08, secs: 90, icon: '🥤' }),
    ],
  },
  'st-108-drinks': {
    title: '108 Drinks',
    sub: 'Level 108 • 863 feet over the Boulevard',
    greeting: 'What will it be? The view is free.',
    bye: 'Mind the glass',
    items: [
      drink('s8d-cloud', 'Over the Clouds', 'Gin, violet and a white foam on top. 🍹 for 2 min.', 21, 120, {}, 'NEW'),
      drink('s8d-slush', 'Frozen Mojito', 'Out of the machine that never stops turning. 🍹 for 2 min.', 18, 120),
      drink('s8d-wine', 'Glass of White', '🍹 for 90 s.', 15, 90),
      drink('s8d-draft', 'Draft Beer', '🍹 for 60 s.', 11, 60),
      drink('s8d-water', 'Bottled Water', '🍹 for 30 s.', 6, 30),
    ],
  },
  'st-108-eats': {
    title: '108 Eats',
    sub: 'Something warm before the jump. Or after.',
    greeting: 'Eat after the ride, that is my advice.',
    bye: 'Hold on to it',
    items: [
      food('s8e-pretzel', 'Big Pretzel', 'With mustard. Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🥨'),
      food('s8e-pizza', 'Pepperoni Slice', 'Tips ×1.2 for 2 min.', 11, 1.2, 1, 120, '🍕'),
      food('s8e-dog', 'Tower Dog', 'Longer than the bun. Tips ×1.25 for 2 min.', 13, 1.25, 1, 120, '🌭', 'NEW'),
      drink('s8e-cola', 'Fountain Cola', 'A little faster for 90 s.', 6, 30, { speed: 1.08, secs: 90, icon: '🥤' }),
    ],
  },
  // ---------------------------------------------------------------- Sahara
  'sa-casbar': {
    title: 'Casbar Lounge',
    sub: 'The bar in the middle of the floor • Sahara',
    greeting: 'There has been a Casbar here since the fifties.',
    bye: 'Same time tomorrow',
    items: [
      drink('sac-sunset', 'Desert Sunset', 'Tequila, orange, a red line at the bottom. 🍹 for 2 min.', 17, 120, {}, 'NEW'),
      drink('sac-martini', 'The Two-Olive Martini', 'The way the old lounge acts drank it. 🍹 for 2 min.', 18, 120),
      drink('sac-draft', 'Draft Beer', '🍹 for 60 s.', 9, 60),
      drink('sac-iced', 'Iced Tea (no booze)', '🍹 for 30 s.', 6, 30),
    ],
  },
  'sa-crab': {
    title: 'The Sports Grill',
    sub: 'Seasoned fries, wings, every game on',
    greeting: 'Table for one cat?',
    bye: 'Go team',
    items: [
      food('sag-fries', 'Crab-Seasoned Fries', 'With the white cheese sauce. Tips ×1.25 for 2 min.', 13, 1.25, 1, 120, '🍟', 'NEW'),
      food('sag-wings', 'Ten Wings', 'Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🍗'),
      drink('sag-pitcher', 'Pitcher', '🍹 for 2 min.', 24, 120),
    ],
  },
  'sa-coffee': {
    title: 'Lobby Coffee',
    sub: 'By the doors',
    greeting: 'Morning. Or whatever it is.',
    bye: 'Careful, hot',
    items: [
      drink('saf-latte', 'Date Latte', 'Sweet, a little like the desert. A short sprint.', 7, 30, { speed: 1.12, secs: 90, icon: '☕' }),
      food('saf-roll', 'Cinnamon Roll', 'Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🥐'),
      keep('saf-key', 'Old Brass Room Key', 'From when the doors had keys. Collectible.', 9),
    ],
  },
  // ---------------------------------------------------------------- the Wynn's bar on the lake
  'wynn-bar-parasol': {
    title: 'Bar Parasol',
    sub: 'By the Lake of Dreams • Wynn Las Vegas',
    greeting: 'Sit where you can see the falls.',
    bye: 'Mind the frog',
    items: [
      drink('wbp-frog', 'The Singing Frog', 'Green chartreuse, lime, a mint leaf for a hat. 🍹 for 2 min.', 26, 120, {}, 'NEW'),
      drink('wbp-champagne', 'Champagne by the Lake', '🍹 for 90 s and Swag points for the view.', 30, 90, { degen: [8, 'Lakeside'] }),
      drink('wbp-dream', 'Lake Water (no booze)', 'Blueberry, tonic, a violet. 🍹 for 45 s.', 14, 45),
      food('wbp-olives', 'Warm Olives', 'Tips ×1.15 for 2 min.', 14, 1.15, 1, 120, '🫒'),
    ],
  },
  // ---------------------------------------------------------------- the Fontainebleau's tall room
  'fb-bleau-bar': {
    title: 'Bleau Bar',
    sub: 'Under the gold rods',
    greeting: 'Sit anywhere. Do not bat at the crystals.',
    bye: 'Mind the chandelier',
    items: [
      drink('fbb-martini', 'Midnight Martini', 'Very cold, very blue. 🍹 for 2 min.', 24, 120, {}, 'NEW'),
      drink('fbb-gold', 'Gold Leaf Old Fashioned', 'There is real gold in it. 🍹 for 2 min.', 28, 120),
      drink('fbb-soda', 'Yuzu Soda (no booze)', 'Sour and bright. 🍹 for 40 s.', 12, 40),
      food('fbb-nuts', 'Warm Nuts', 'Tips ×1.15 for 2 min.', 12, 1.15, 1, 120, '🥜'),
    ],
  },
  // ---------------------------------------------------------------- Treasure Island's lobby
  'ti-pizza': {
    title: 'The Slice Window',
    sub: 'Pizza by the slice, from the wall',
    greeting: 'Plain, pepperoni, or one of each?',
    bye: 'Napkins are free',
    items: [
      food('tip-plain', 'Cheese Slice', 'Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🍕'),
      food('tip-pepperoni', 'Pepperoni Slice', 'Tips ×1.2 for 2 min.', 11, 1.2, 1, 120, '🍕'),
      food('tip-knots', 'Garlic Knots', 'A little faster for 90 s.', 8, 1.1, 1.1, 90, '🧄'),
      drink('tip-lemon', 'Lemonade (no booze)', 'Cold. 🍹 for 30 s.', 6, 30),
    ],
  },
  // ---------------------------------------------------------------- the hall to the Flamingo's garden
  'flamingo-gifts': {
    title: 'Flamingo Gifts',
    sub: 'Everything here is pink',
    greeting: 'If it is not pink, we do not sell it.',
    bye: 'Stay pink',
    items: [
      keep('flg-plush', 'Plush Flamingo', 'One leg is longer. Collectible.', 24, 'NEW'),
      keep('flg-float', 'Pool Float', 'A flamingo as big as a sofa, folded into a bag. Collectible.', 39),
      keep('flg-boa', 'Feather Boa', 'It sheds nearly as much as Lou does. Collectible.', 28),
      keep('flg-postcard', 'Postcard of the Pond', 'The birds looked at the camera. Collectible.', 3, 'DEAL'),
    ],
  },
  'flamingo-snacks': {
    title: 'Garden Snacks',
    sub: 'Take it out to the pond',
    greeting: 'Eat it before the ducks see it.',
    bye: 'Do not feed the koi',
    items: [
      drink('fls-lemonade', 'Pink Lemonade (no booze)', 'Cold and pink. 🍹 for 30 s.', 8, 30),
      drink('fls-frozen', 'Frozen Daiquiri', 'In a cup with a bird on it. 🍹 for 2 min.', 18, 120, {}, 'NEW'),
      food('fls-pretzel', 'Soft Pretzel', 'Tips ×1.15 for 2 min.', 9, 1.15, 1, 120, '🥨'),
      food('fls-cone', 'Strawberry Soft Serve', 'A little faster for 90 s.', 9, 1.1, 1.1, 90, '🍦'),
    ],
  },
});
