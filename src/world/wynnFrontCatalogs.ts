import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus and shelves for the Wynn Plaza boutique row and the Encore wall's venue entrances (wynnFront.ts).
 * Prices are rounded 2026 Strip prices; the effects are cat logic (collectibles pay out degen points).
 */

Object.assign(CATALOGS, {
  // ================================================================ Wynn Plaza boutiques
  'wp-chanel': {
    title: 'CHANEL',
    sub: 'Wynn Plaza • Fashion, fragrance & fine jewelry',
    greeting: 'Bonjour. Please, take your time. The tweed is not for scratching.',
    bye: 'Au revoir',
    items: [
      item('ch-no5', 'Fragrance', 'N°5 Eau de Parfum', 'A bottle of the famous one. Lou smells it for a full minute. Collectible.', 145, { collect: true, degen: [6, 'Smells Expensive'] }, 'ICON'),
      item('ch-bag', 'Accessories', 'Quilted Flap Bag', 'Chain strap, lambskin, a little gold clasp. Collectible.', 1450, { collect: true, degen: [12, 'Quilted Whiskers'] }, 'BIG SPENDER'),
      item('ch-lip', 'Beauty', 'Rouge Coco Lipstick', 'A red that stays on after the kiss. Collectible.', 48, { collect: true, degen: [3, 'Red Lip Cat'] }),
    ],
  },
  'wp-gucci': {
    title: 'GUCCI',
    sub: 'Wynn Plaza • Leather goods, shoes & ready-to-wear',
    greeting: 'Welcome. Everything is on display and nothing is on sale.',
    bye: 'Ciao',
    items: [
      item('gu-belt', 'Accessories', 'GG Marmont Belt', 'A double-G buckle, gold. Collectible.', 490, { collect: true, degen: [8, 'Double G Cat'] }, 'ICON'),
      item('gu-loafer', 'Accessories', 'Horsebit Loafers', 'Lou tries them on. All four. Collectible.', 890, { collect: true, degen: [10, 'Loafer Lou'] }),
      item('gu-scarf', 'Accessories', 'Silk Print Scarf', 'A jungle print, hand-rolled hem. Collectible.', 340, { collect: true, degen: [5, 'Jungle Silk'] }),
    ],
  },
  'wp-hermes': {
    title: 'HERMÈS',
    sub: 'Wynn Plaza • Paris • Leather, silk & the bag you cannot buy',
    greeting: 'Bonjour. The Birkin is on the waiting list. The waiting list is on a waiting list.',
    bye: 'Bonne journée',
    items: [
      item('he-scarf', 'Accessories', 'Carré Silk Scarf', 'Hand-rolled, 90 cm, a cat on a fence. Collectible.', 460, { collect: true, degen: [6, 'Carré Cat'] }, 'ICON'),
      item('he-belt', 'Accessories', 'H Belt Kit', 'Reversible leather with the famous buckle. Collectible.', 720, { collect: true, degen: [8, 'Orange Box Lou'] }),
      item('he-orange', 'Merch', 'The Orange Box', 'Just the box. A gift in itself. Collectible.', 0, { collect: true, degen: [2, 'Box Collector'] }, 'FREE'),
    ],
  },
  'wp-rolex': {
    title: 'ROLEX',
    sub: 'Wynn Plaza • Official Rolex retailer • Oyster, Datejust, Submariner',
    greeting: 'Good afternoon. Yes, we have it. No, you cannot try it on without an appointment.',
    bye: 'Time is on your side',
    items: [
      item('rx-sub', 'Watches', 'Submariner Date', 'Green bezel, a sweep second hand. Lou checks his bedtime. Collectible.', 14500, { collect: true, degen: [20, 'Sub Cat'] }, 'WAITLIST'),
      item('rx-datejust', 'Watches', 'Datejust 36', 'Fluted bezel, a jubilee bracelet. Collectible.', 9200, { collect: true, degen: [14, 'Datejust Lou'] }),
      item('rx-cap', 'Merch', 'Crown Logo Cap', 'The cheapest way into the store. Collectible.', 45, { collect: true, degen: [3, 'Crown Cap'] }),
    ],
  },
  'wp-wos': {
    title: 'Watches of Switzerland',
    sub: 'Wynn Plaza • Omega • Tudor • Breitling • TAG Heuer',
    greeting: 'Welcome in. We can set up a fitting at the counter, and the espresso is on us.',
    bye: 'Thank you for visiting',
    items: [
      item('ws-omega', 'Watches', 'Omega Speedmaster', 'The watch that went to the Moon. Lou has been to the couch. Collectible.', 7400, { collect: true, degen: [12, 'Moonwatch Cat'] }, 'MOON'),
      item('ws-tag', 'Watches', 'TAG Heuer Carrera', 'A racing chronograph with a black dial. Collectible.', 3900, { collect: true, degen: [9, 'Carrera Lou'] }),
      item('ws-strap', 'Accessories', 'Leather Watch Strap', 'A spare in cognac. Collectible.', 120, { collect: true, degen: [3, 'Strapped In'] }),
    ],
  },
  'wp-tiffany': {
    title: 'Tiffany & Co.',
    sub: 'Wynn Plaza • Since 1837 • The little blue box',
    greeting: 'Welcome to Tiffany. Our blue is trademarked, but you are free to admire it.',
    bye: 'Thank you, and congratulations',
    items: [
      item('tf-heart', 'Jewelry', 'Return to Tiffany Heart Tag', 'A sterling heart on a bead chain. Collectible.', 295, { collect: true, degen: [6, 'Blue Box Cat'] }, 'ICON'),
      item('tf-ring', 'Jewelry', 'Tiffany Setting Ring', 'A solitaire in platinum, a promise Lou will not keep. Collectible.', 6200, { collect: true, degen: [14, 'Solitaire Lou'] }),
      item('tf-box', 'Merch', 'The Robin’s-Egg Blue Box', 'White ribbon. Lou sits in it. Collectible.', 0, { collect: true, degen: [2, 'Box Cat'] }, 'FREE'),
    ],
  },
  'wp-urth': {
    title: 'Urth Caffé',
    sub: 'Wynn Plaza • Organic coffee & tea • Pastries • Wynn Las Vegas',
    greeting: 'Hi! Everything is organic, even the cat treat.',
    bye: 'Take care',
    items: [
      drink('ur-latte', 'Spanish Latte', 'Sweetened condensed milk and a double shot. Sprint +15% for 2 min.', 7, 0, { speed: 1.15, secs: 120, icon: '☕' }, 'HOUSE'),
      drink('ur-matcha', 'Iced Matcha', 'Ceremonial matcha over coconut milk. Sprint +10% for 2 min.', 7, 0, { speed: 1.1, secs: 120, icon: '🍵' }),
      food('ur-croissant', 'Almond Croissant', 'Flaky, with a bite of frangipane. Tips ×1.15 for 90 s.', 6, 1.15, 1, 90, '🥐'),
      food('ur-quiche', 'Spinach Quiche', 'A wedge of it, with a side salad. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🥧'),
    ],
  },
  // ================================================================ Encore wall venues
  'ec-mizumi': {
    title: 'Mizumi',
    sub: 'Wynn Las Vegas • Japanese • Teppan & sushi with a view of the waterfall',
    greeting: 'Irasshaimase. The best seat looks out on the Lake of Dreams.',
    bye: 'Arigato gozaimashita',
    items: [
      food('mz-omakase', 'Chef’s Omakase', 'Eight courses, the chef decides. Tips ×1.5 for 2 min.', 195, 1.5, 1, 120, '🍣', 'BIG SPENDER'),
      food('mz-wagyu', 'Wagyu Teppan', 'Seared on the iron at your table. Tips ×1.4 for 2 min.', 78, 1.4, 1, 120, '🥩'),
      drink('mz-sake', 'Junmai Daiginjo (Flight)', 'Three small cups. 🍹 for 3 min.', 36, 180),
    ],
  },
  'ec-casa-playa': {
    title: 'Casa Playa',
    sub: 'Encore • Mexican coastal kitchen • Ceviche & tableside guac',
    greeting: '¡Hola! Grab a table on the patio and watch the Strip go by.',
    bye: 'Hasta pronto',
    items: [
      food('cp2-ceviche', 'Baja Ceviche', 'Lime-cured fish, avocado, a chili crunch. Tips ×1.3 for 2 min.', 24, 1.3, 1, 120, '🐟', 'LOU’S PICK'),
      food('cp2-guac', 'Tableside Guacamole', 'Mashed to order, with warm chips. Sprint +15% for 2 min.', 18, 1, 1.15, 120, '🥑'),
      drink('cp2-marg', 'Casa Margarita', 'Reposado, agave, a salted rim. 🍹 for 2 min.', 17, 120),
    ],
  },
  'ec-cipriani': {
    title: 'Cipriani',
    sub: 'Wynn Las Vegas • Italian • The Bellini was invented in Venice',
    greeting: 'Buonasera. A Bellini first? It is the house rule.',
    bye: 'Buonanotte',
    items: [
      drink('ci-bellini', 'Bellini', 'White peach puree and prosecco. 🍹 for 2 min.', 24, 120, {}, 'HOUSE'),
      food('ci-carpaccio', 'Beef Carpaccio', 'Shaved thin with a mustard sauce. Tips ×1.3 for 2 min.', 32, 1.3, 1, 120, '🥩'),
      food('ci-tagliolini', 'Tagliolini Gratinati', 'Baked pasta with ham and a cream sauce. Tips ×1.35 for 2 min.', 38, 1.35, 1, 120, '🍝'),
    ],
  },
  'ec-pisces': {
    title: 'Pisces',
    sub: 'Encore • Seafood • Raw bar & lobster rolls',
    greeting: 'Welcome. The oysters came in this morning. Lou says the tuna did too.',
    bye: 'Fair winds',
    items: [
      food('pi-oysters', 'Half-Dozen Oysters', 'Shucked to order on shaved ice. Tips ×1.3 for 2 min.', 26, 1.3, 1, 120, '🦪'),
      food('pi-lobster', 'Maine Lobster Roll', 'Warm butter, a toasted bun. Tips ×1.4 for 2 min.', 44, 1.4, 1, 120, '🦞', 'LOU’S PICK'),
      drink('pi-spritz', 'Aperol Spritz', 'Orange and bubbly. 🍹 for 2 min.', 16, 120),
    ],
  },
  'ec-parasol-down': {
    title: 'Parasol Down',
    sub: 'Encore • Bar & lounge under a glass roof • Open late',
    greeting: 'Welcome to Parasol Down. The other one is upstairs. This one stays open later.',
    bye: 'See you after midnight',
    items: [
      drink('pd-negroni', 'Barrel-Aged Negroni', 'Bitter, sweet and cold. 🍹 for 3 min.', 20, 180, {}, 'HOUSE'),
      drink('pd-champ', 'Glass of Champagne', 'Brut, with a strawberry. 🍹 for 2 min.', 22, 120),
      food('pd-fries', 'Truffle Fries', 'Parmesan and a little parsley. Sprint +15% for 2 min.', 16, 1, 1.15, 120, '🍟'),
    ],
  },
  'ec-wazuzu': {
    title: 'Wazuzu',
    sub: 'Encore • Asian bistro • Wok-fired plates & a sushi bar',
    greeting: 'Welcome to Wazuzu. Sit under the golden dragon, Lou. Not on the dragon.',
    bye: 'Xie xie',
    items: [
      food('wz-noodles', 'Wok-Fired Noodles', 'Egg noodles, scallion, a char Lou adores. Tips ×1.3 for 2 min.', 24, 1.3, 1, 120, '🍜', 'LOU’S PICK'),
      food('wz-dumplings', 'Pork Dumplings', 'Pan-fried, with a black vinegar dip. Sprint +15% for 2 min.', 16, 1, 1.15, 120, '🥟'),
      drink('wz-lychee', 'Lychee Martini', 'Pale and sweet. 🍹 for 2 min.', 17, 120),
    ],
  },
});
