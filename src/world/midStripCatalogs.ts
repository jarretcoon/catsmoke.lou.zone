import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the south-Strip shops (southShops*.ts): Flamingo → Tropicana, both sides. Same shop dialog and
 * economy as frontageCatalogs.ts (🍹 buzz, timed food buffs, smokes, Swag wearables, collectibles, degen
 * points). Prices are rounded 2026 Strip prices; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const gear = (id: string, cat: string, name: string, desc: string, price: number, collect = true, degen?: [number, string]) => item(id, cat, name, desc, price, { collect, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  // ================================================================ Planet Hollywood north flank (Paris Dr) + the Strip corner
  'earl-of-sandwich': {
    title: 'Earl of Sandwich',
    sub: 'Planet Hollywood • the Strip corner • hot sandwiches since 1762 (ish)',
    greeting: 'Welcome! The Original 1762 is roast beef, cheddar and horseradish. Lou invented the sandwich. Lou is the Earl.',
    bye: 'Cheerio',
    items: [
      food('es-1762', 'The Original 1762', 'Roast beef, cheddar, horseradish, hot from the oven. Tips ×1.3 for 3 min.', 11, 1.3, 1, 180, '🥪', 'ORIGINAL'),
      food('es-holiday', 'Holiday Turkey', 'Thanksgiving on a roll, all year. Tips ×1.2, sprint +10% for 2 min.', 12, 1.2, 1.1, 120, '🦃'),
      food('es-cookie', 'Chocolate Chip Cookie', 'Lou eats the chips first. Sprint +15% for 90 s.', 4, 1, 1.15, 90, '🍪'),
    ],
  },
  'pinks': {
    title: "Pink's Hot Dogs",
    sub: 'Miracle Mile • Hollywood since 1939 • chili dogs, Vegas-sized',
    greeting: 'Welcome to Pink’s! The Martha Stewart Dog or the Three Dog Night? Lou says all of them.',
    bye: 'Chili on the way out',
    items: [
      food('pk-chili', 'Chili Cheese Dog', 'The one that started it all. Lou wears it. Tips ×1.3 for 3 min.', 9, 1.3, 1, 180, '🌭', 'SINCE 1939'),
      food('pk-3dog', 'Three Dog Night', 'Three dogs, bacon, nacho cheese. Tips ×1.4, sprint −5% for 2 min (heavy).', 17, 1.4, 0.95, 120, '🌭'),
      food('pk-fries', 'Chili Fries', 'A bucket. Sprint +10% for 90 s.', 8, 1, 1.1, 90, '🍟'),
      drink('pk-beer', 'Tallboy', '🍹 for 90 s.', 9, 90),
    ],
  },
  'chipotle': {
    title: 'Chipotle Mexican Grill',
    sub: 'Miracle Mile • burritos, bowls, a line that moves',
    greeting: 'Hi! Chicken, steak, or carnitas? Guac is extra. Lou knows.',
    bye: 'See you next time',
    items: [
      food('cp-bowl', 'Chicken Burrito Bowl', 'Rice, beans, salsa, a lot of guac. Tips ×1.3 for 3 min.', 13, 1.3, 1, 180, '🌯', 'ORDER ONE'),
      food('cp-chips', 'Chips & Queso', 'Lou gets his whole face in the cup. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🧀'),
      drink('cp-marg', 'Margarita (on the rocks)', '🍹 for 2 min.', 11, 120),
    ],
  },
  'chick-fil-a': {
    title: 'Chick-fil-A',
    sub: 'Miracle Mile • my pleasure • closed Sundays on the Strip? never',
    greeting: 'Welcome to Chick-fil-A! My pleasure. It is always my pleasure.',
    bye: 'My pleasure',
    items: [
      food('cfa-sand', 'Chicken Sandwich', 'Two pickles, one bun, zero regrets. Tips ×1.3 for 2 min.', 7, 1.3, 1, 120, '🐔', 'CLASSIC'),
      food('cfa-nuggets', 'Nuggets (12)', 'Lou eats eleven, then guards the twelfth. Sprint +15% for 90 s.', 9, 1, 1.15, 90, '🍗'),
      food('cfa-shake', 'Cookies & Cream Shake', 'Tips ×1.15, sprint +10% for 90 s.', 6, 1.15, 1.1, 90, '🥤'),
    ],
  },
  'la-salsa': {
    title: 'La Salsa Fresh Mexican Grill',
    sub: 'Miracle Mile • tacos, burritos, a salsa bar',
    greeting: '¡Hola! Salsa bar is self-serve. Lou has already been to the salsa bar.',
    bye: 'Adiós',
    items: [
      food('ls-tacos', 'Carne Asada Tacos', 'Three of them, no apologies. Tips ×1.25 for 2 min.', 12, 1.25, 1, 120, '🌮'),
      food('ls-burrito', 'Grilled Chicken Burrito', 'Foil-wrapped heat. Tips ×1.2, sprint +10% for 2 min.', 12, 1.2, 1.1, 120, '🌯'),
      drink('ls-cerveza', 'Dos Equis', '🍹 for 90 s.', 8, 90),
    ],
  },
  // ================================================================ Harmon Corner (Planet Hollywood's south end)
  'walgreens-harmon': {
    title: 'Walgreens',
    sub: 'Harmon Corner • 3667 S Las Vegas Blvd • Open 24 hours • Smokes • Snacks • Souvenirs',
    greeting: 'Walgreens at Harmon Corner. Open 24 hours, and the lights are always on. Always.',
    bye: 'Be well',
    items: [
      item('wh-pack', 'Smokes', 'Pack of Cigarettes', '+20 smokes. The corner store with a pharmacy on top.', 13, { smokes: 20 }),
      item('wh-carton', 'Smokes', 'Carton', '+200 smokes, Strip-corner markup included.', 115, { smokes: 200 }, 'BULK'),
      item('wh-energy', 'Snacks & Drinks', 'Energy Drink', 'Zoomies: sprint +30% for 60 s.', 5, { speed: 1.3, secs: 60, icon: '⚡' }),
      drink('wh-tallboy', '24 oz Tallboy', 'For the walk up the Strip. 🍹 for 90 s.', 5, 90),
      item('wh-kit', 'Essentials', 'Hangover Kit', 'Aspirin, electrolytes, regret. Clears your head: −1 wanted star.', 12, { heat: 1 }),
      item('wh-shades', 'Souvenirs', 'Vegas Souvenir Shades', 'Wearable • +1 Swag', 10, { wear: 'cheap-shades' }),
    ],
  },
  'taco-bell-cantina': {
    title: 'Taco Bell Cantina',
    sub: 'Harmon Corner • the one with the bar, a Strip-view patio and the Twisted Freezes',
    greeting: 'Welcome to the Cantina! Crunchwrap, baja blast and a twisted freeze. Lou says live más.',
    bye: 'Live más',
    items: [
      food('tb-crunch', 'Crunchwrap Supreme', 'A hexagon of regret. Tips ×1.3 for 2 min.', 7, 1.3, 1, 120, '🌮', 'ICONIC'),
      food('tb-chalupa', 'Cheesy Gordita Crunch', 'Sprint +10% for 2 min.', 6, 1, 1.1, 120, '🌯'),
      drink('tb-freeze', 'Twisted Freeze (spiked)', 'Baja Blast, tequila, a straw. 🍹 for 2 min.', 12, 120),
      drink('tb-pitcher', 'Baja Blast Margarita Pitcher', '🍹 for 4 min.', 34, 240, { degen: [6, 'Baja Blast Cat'] }),
    ],
  },
  'fat-tuesday-harmon': {
    title: 'Fat Tuesday',
    sub: 'Harmon Corner • frozen daiquiris • the patio over the sidewalk',
    greeting: 'Hey! Grab a souvenir cup, they only get bigger from here. Laissez les bons temps rouler!',
    bye: 'Laissez les bons temps rouler',
    items: [
      drink('fh-190', '190 Octane (souvenir cup)', 'The strong one, in a two-foot cup. 🍹 for 4 min.', 26, 240, { degen: [8, 'Two-Foot Cup'] }, 'STRONG'),
      drink('fh-hurricane', 'Category 5 Hurricane', 'Rum, rum, and a cherry. 🍹 for 3 min.', 19, 180),
      drink('fh-pina', 'Piña Colada (refill)', '🍹 for 2 min.', 14, 120),
    ],
  },
  'cocolini': {
    title: 'Cocolini',
    sub: 'Harmon Corner • gelato, espresso and Italian pastry',
    greeting: 'Buongiorno! Gelato or espresso? Lou says gelato, then espresso, then zoomies.',
    bye: 'Ciao',
    items: [
      food('cc-gelato', 'Pistachio Gelato', 'A double cup, sorry in advance. Sprint +20% for 90 s.', 8, 1, 1.2, 90, '🍨', 'LOU’S PICK'),
      food('cc-cannoli', 'Cannoli', 'Crisp shell, sweet ricotta. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🥐'),
      item('cc-espresso', 'Coffee', 'Double Espresso', 'Heart rate: yes. Sprint +25% for 60 s.', 4, { speed: 1.25, secs: 60, icon: '☕' }),
    ],
  },
  'pizza-ditalia': {
    title: "Pizza d'Italia",
    sub: 'Harmon Corner • slices by the foot, on the Strip',
    greeting: 'A slice? Pepperoni, cheese or the big one? There is only the big one.',
    bye: 'Buona serata',
    items: [
      food('pi-slice', 'Cheese Slice (the big one)', 'Folds twice, still hangs off the plate. Tips ×1.25 for 2 min.', 6, 1.25, 1, 120, '🍕', 'FOLD IT'),
      food('pi-pep', 'Pepperoni Slice', 'Tips ×1.3, sprint −5% for 2 min (grease).', 7, 1.3, 0.95, 120, '🍕'),
      drink('pi-soda', 'Soda & a Peroni', '🍹 for 90 s.', 9, 90),
    ],
  },
  'agora': {
    title: 'Agora',
    sub: 'Harmon Corner • Mediterranean • gyros, bowls and a salad bar',
    greeting: 'Yassou! Gyro, bowl, or both? Lou says both, hold the tzatziki. Lou is lying.',
    bye: 'Efharisto',
    items: [
      food('ag-gyro', 'Lamb Gyro', 'Warm pita, tzatziki, onions. Tips ×1.3 for 2 min.', 12, 1.3, 1, 120, '🥙', 'HOUSE'),
      food('ag-bowl', 'Greek Chicken Bowl', 'Rice, feta, olives. Tips ×1.2, sprint +10% for 2 min.', 13, 1.2, 1.1, 120, '🥗'),
      food('ag-baklava', 'Baklava', 'Honey on the whiskers. Sprint +15% for 90 s.', 5, 1, 1.15, 90, '🍯'),
    ],
  },
  'vegas-ink': {
    title: 'Vegas Ink Tattoo',
    sub: 'Harmon Corner • walk-in tattoos • flash on the walls',
    greeting: 'Walk-ins welcome. Pick a flash design off the wall. Lou already has a tabby stripe pattern, but sure.',
    bye: 'Heal well',
    items: [
      gear('vi-dice', 'Flash', 'Snake-Eyes Dice (flash)', 'Two ones. Lou will remember this when he loses. Collectible.', 80, true, [10, 'Inked']),
      gear('vi-sign', 'Flash', 'Welcome Sign (flash)', 'Fabulous, in blue-black ink. Collectible.', 90),
      item('vi-bandana', 'Merch', 'Ink Crew Bandana', 'Wearable • +1 Swag', 14, { wear: 'bandana' }),
    ],
  },
  'buffalo-wild-wings': {
    title: 'Buffalo Wild Wings',
    sub: 'Harmon Corner • wings, beer and a wall of screens',
    greeting: 'Welcome in! Pick a sauce from Mild to Blazin’. Lou picks Blazin’ and regrets it. Every time.',
    bye: 'Go team',
    items: [
      food('bw-wings', 'Boneless Wings (10)', 'Any sauce. Lou eats the sauce. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🍗', 'GAME DAY'),
      food('bw-blazin', 'Blazin’ Wings (6)', 'A waiver, a stopwatch, a regret. Sprint +30% for 60 s.', 14, 1, 1.3, 60, '🔥', 'WAIVER'),
      drink('bw-tower', 'Beer Tower (3 L)', '🍹 for 4 min.', 28, 240, { degen: [8, 'Tower Cat'] }),
    ],
  },
  // ================================================================ Miracle Mile Shops, the Harmon entrance
  'brighton': {
    title: 'Brighton Collectibles',
    sub: 'Miracle Mile • handbags, charm bracelets and little heart-shaped things',
    greeting: 'Welcome to Brighton! Would you like a charm? Lou would like all of them.',
    bye: 'Thank you',
    items: [
      gear('br-charm', 'Charms', 'Silver Heart Charm', 'A tiny heart for the collar. Collectible.', 35, true, [4, 'Charmed']),
      gear('br-bag', 'Handbags', 'Leather Mini Tote', 'Lou sleeps in it. Collectible.', 120),
      item('br-collar', 'Pet', 'Rhinestone Collar', 'Wearable • +2 Swag', 160, { wear: 'diamond-collar' }),
    ],
  },
  'ocean-one': {
    title: 'Ocean One Bar & Grille',
    sub: 'Miracle Mile • seafood and a bar over the Strip',
    greeting: 'Welcome aboard! Raw bar or hot? Lou says raw. Lou says it twice.',
    bye: 'Fair winds',
    items: [
      food('oo-oysters', 'Half-Dozen Oysters', 'On ice, with mignonette. Tips ×1.35 for 3 min.', 24, 1.35, 1, 180, '🦪', 'RAW BAR'),
      food('oo-fishtacos', 'Baja Fish Tacos', 'Tips ×1.2, sprint +10% for 2 min.', 18, 1.2, 1.1, 120, '🌮'),
      drink('oo-mojito', 'Coconut Mojito', '🍹 for 2 min.', 16, 120),
    ],
  },
  'lululemon-mm': {
    title: 'lululemon',
    sub: 'Miracle Mile • Align leggings, Scuba hoodies and a lot of calm',
    greeting: 'Welcome in! Can I get you into a fitting room? Lou does his stretches here.',
    bye: 'Sweat life',
    items: [
      gear('lm-bag', 'Accessories', 'Everywhere Belt Bag', 'Holds smokes, a lighter and a stolen chip. Collectible.', 38, true, [6, 'Belt Bag Cat']),
      item('lm-mat', 'Accessories', 'The Mat', 'Lou claims it immediately. Tips ×1.15 for 3 min (he is zen).', 98, { tip: 1.15, secs: 180, icon: '🧘' }),
      item('lm-bandana', 'Apparel', 'Headband', 'Wearable • +1 Swag', 28, { wear: 'bandana' }),
    ],
  },
  'original-diva': {
    title: 'Original Diva',
    sub: 'Miracle Mile • bling, sunglasses, scarves and showgirl jewellery',
    greeting: 'Hey gorgeous! Everything sparkles. Everything. Look up.',
    bye: 'Keep sparkling',
    items: [
      item('od-shades', 'Eyewear', 'Rhinestone Aviators', 'Wearable • +1 Swag', 60, { wear: 'aviators' }),
      item('od-chain', 'Jewellery', 'Gold Dice Chain', 'Wearable • +2 Swag', 250, { wear: 'gold-chain' }),
      gear('od-scarf', 'Scarves', 'Sequin Scarf', 'Lou pulls the threads. Collectible.', 22),
    ],
  },
  'rock-it': {
    title: 'Rock IT Mexican Bar',
    sub: 'Miracle Mile • margaritas by the pitcher, cantina on the Harmon side',
    greeting: '¡Hola! The pitcher is the small size. The big size has its own pitcher. Salud!',
    bye: 'Salud',
    items: [
      drink('ri-pitcher', 'Margarita Pitcher', 'Salt rim, lime, no lid. 🍹 for 4 min.', 38, 240, { degen: [6, 'Pitcher Cat'] }, 'POPULAR'),
      food('ri-nachos', 'Loaded Nachos', 'A tray, a mountain. Tips ×1.3 for 2 min.', 17, 1.3, 1, 120, '🧀'),
      drink('ri-shot', 'Tequila Shot', '🍹 for 60 s.', 9, 60),
    ],
  },
});

// ================================================================ Via Bellagio's plaza wall (midStripBellagio.ts)
Object.assign(CATALOGS, {
  'van-cleef': {
    title: 'Van Cleef & Arpels',
    sub: 'Via Bellagio • high jewellery since 1906, in a case under glass',
    greeting: 'Bonjour. Everything here is under glass. Lou has his nose on the glass. Please ask him to step back.',
    bye: 'Au revoir',
    items: [
      gear('vc-clover', 'Jewellery', 'Vintage Alhambra Clover Charm', 'Four leaves of mother-of-pearl. Lou calls it luck. Collectible.', 480, true, [12, 'Lucky Clover']),
      item('vc-chain', 'Jewellery', 'Gold Alhambra Chain', 'Wearable • +2 Swag', 950, { wear: 'gold-chain' }, 'SIGNATURE'),
      gear('vc-box', 'Objets', 'Fairy Music Box', 'It plays La Vie en Rose. Lou sleeps on it. Collectible.', 320),
    ],
  },
  'carbone-riviera': {
    title: 'Carbone Riviera',
    sub: 'Bellagio • Italian-American on the pool terrace • the spicy rigatoni',
    greeting: 'Buonasera. Table for one cat? The spicy rigatoni vodka is the one. Lou has already ordered it.',
    bye: 'Buona notte',
    items: [
      food('cr-rigatoni', 'Spicy Rigatoni Vodka', 'The one everyone orders. Tips ×1.4 for 3 min.', 36, 1.4, 1, 180, '🍝', 'THE ONE'),
      food('cr-veal', 'Veal Parm', 'A plate you could sleep on. Tips ×1.3, sprint −5% for 3 min (heavy).', 68, 1.3, 0.95, 180, '🥩'),
      drink('cr-spritz', 'Aperol Spritz', 'Poolside orange. 🍹 for 2 min.', 19, 120),
      drink('cr-limoncello', 'Limoncello Flight', 'Three small glasses, one big smile. 🍹 for 3 min.', 28, 180, { degen: [6, 'Riviera Cat'] }),
    ],
  },
  'bellagio-gallery': {
    title: 'Bellagio Gallery of Fine Art',
    sub: 'Bellagio • the gift shop at the door of the gallery',
    greeting: 'Welcome to the gallery shop. Please do not knock anything off a pedestal. This applies to Lou.',
    bye: 'Merci',
    items: [
      gear('bg-cards', 'Prints', 'Postcard Set (Monet)', 'Water lilies, twelve of them. Collectible.', 14),
      gear('bg-print', 'Prints', 'Impressionist Print', 'A framed sunset on the Seine. Lou stares at the birds. Collectible.', 48, true, [5, 'Art Cat']),
      item('bg-fedora', 'Apparel', 'Gallery Fedora', 'Wearable • +1 Swag', 55, { wear: 'fedora' }),
      item('bg-espresso', 'Café', 'Espresso (from the café)', 'Sprint +25% for 60 s.', 5, { speed: 1.25, secs: 60, icon: '☕' }),
    ],
  },
});

// ================================================================ the Cosmopolitan's Strip face
Object.assign(CATALOGS, {
  'eggslut': {
    title: 'Eggslut',
    sub: 'The Cosmopolitan • Strip level • the egg sandwich, since Grand Central Market',
    greeting: 'Welcome to Eggslut. Yes, that is the name. The Slut is an egg in a jar on potato purée. Lou says the egg is the star.',
    bye: 'Egg on, friend',
    items: [
      food('eg-slut', 'The Slut', 'A coddled egg on potato purée with a baguette. Lou licks the jar. Tips ×1.4 for 3 min.', 13, 1.4, 1, 180, '🥚', 'SIGNATURE'),
      food('eg-fairfax', 'Fairfax Sandwich', 'Soft scrambled eggs, cheddar, caramelised onion, sriracha mayo on a brioche bun. Sprint +10% for 2 min.', 11, 1.2, 1.1, 120, '🍳'),
      food('eg-bacon', 'Bacon, Egg & Cheese', 'The one with the line out the door. Tips ×1.3 for 2 min.', 12, 1.3, 1, 120, '🥓'),
      drink('eg-oj', 'Fresh Orange Juice', 'No buzz, big vitamins. Sprint +15% for 60 s.', 6, 0, { speed: 1.15, secs: 60 }),
    ],
  },
  'milk-bar': {
    title: 'Milk Bar',
    sub: 'The Cosmopolitan • Christina Tosi’s cereal milk, cookies and birthday cake',
    greeting: 'Welcome to Milk Bar! The cereal milk soft serve is the one. Lou has asked for a dish of it. Lou has asked twice.',
    bye: 'Stay sweet',
    items: [
      food('mb-cerealmilk', 'Cereal Milk Soft Serve', 'Tastes like the milk at the bottom of the bowl. Sprint +20% for 90 s.', 7, 1, 1.2, 90, '🍦', 'SIGNATURE'),
      food('mb-cookie', 'Compost Cookie', 'Pretzels, potato chips, coffee, chocolate chips: everything in the cookie. Tips ×1.2 for 2 min.', 5, 1.2, 1.05, 120, '🍪'),
      food('mb-cake', 'Birthday Cake Slice', 'A slice of the cake with the funfetti and the crumbs. Tips ×1.3 for 3 min.', 9, 1.3, 1, 180, '🎂'),
      gear('mb-tote', 'Merch', 'Milk Bar Tote', 'Pink, canvas, smells faintly of cookies. Collectible.', 22, true),
    ],
  },
  'momofuku': {
    title: 'Momofuku',
    sub: 'The Cosmopolitan • David Chang’s noodle bar, pork buns, fried chicken',
    greeting: 'Welcome to Momofuku. Pork buns first, noodles after. Lou has opinions about the fried chicken.',
    bye: 'Thank you, chef',
    items: [
      food('mf-bun', 'Pork Belly Bun', 'Steamed bun, hoisin, cucumber, scallion. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🥟', 'SIGNATURE'),
      food('mf-ramen', 'Momofuku Ramen', 'Pork, egg, noodles, a lot of broth. Sprint −5% for 2 min (heavy), tips ×1.4.', 19, 1.4, 0.95, 120, '🍜'),
      food('mf-chicken', 'Fried Chicken Plate', 'Crisp skin, ssam sauce. Tips ×1.3 for 2 min.', 18, 1.3, 1, 120, '🍗'),
      drink('mf-highball', 'Lychee Highball', 'Sweet and a little dangerous. 🍹 for 90 s.', 14, 90),
    ],
  },
});
