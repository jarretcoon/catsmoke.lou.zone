import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Showcase Mall court (showcaseCourt.ts): the tenants the Strip's directory board lists for the Showcase
 * Mall at 3785 S Las Vegas Blvd (midStripDirectories.ts), checked against their own sites 12-05: Del Taco, Popeyes,
 * Sbarro, Raising Cane's, Happy Lemon and Rock N' Potato (#207) as food counters, and Burlington, Marshalls, Skechers,
 * Aerie, BrewDog, Hard Rock Cafe, Olive Garden and Outback Steakhouse as the shops and restaurants of the two-sided block.
 * Same shop dialog and economy as the other Strip shops; prices are rounded 2026 Strip prices, the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, cat: string, name: string, desc: string, price: number, w: string) => item(id, cat, name, desc, price, { wear: w });

Object.assign(CATALOGS, {
  'showcase-del-taco': {
    title: 'Del Taco',
    sub: 'Showcase Mall • tacos, burritos and crinkle fries, 24-hour Strip fast food',
    greeting: 'Welcome to Del Taco. Two crunchy tacos and fries, and nobody has to talk about it.',
    bye: 'Buenas noches',
    items: [
      food('shw-dt-taco', 'Tacos', 'Crunchy Tacos (two)', 'Seasoned beef, lettuce, cheese, a taco shell that shatters. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🌮'),
      food('shw-dt-epic', 'Burritos', 'Epic Burrito', 'Wrapped around fries and half the menu. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🌯', 'THE ONE'),
      food('shw-dt-fries', 'Sides', 'Crinkle-Cut Fries', 'A paper boat of them, hot. Sprint +10% for 90 s.', 4, 1, 1.1, 90, '🍟'),
      food('shw-dt-quesa', 'Quesadillas', 'Cheesy Quesadilla', 'A triangle of melted everything. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🧀'),
      item('shw-dt-shake', 'Drinks', 'Vanilla Shake', 'Thick, cold, a straw that fights back. A little faster for 60 s.', 5, { speed: 1.1, secs: 60, icon: '🥤' }),
    ],
  },
  'showcase-popeyes': {
    title: 'Popeyes Louisiana Kitchen',
    sub: 'Showcase Mall • fried chicken, Cajun sides and biscuits',
    greeting: 'Welcome to Popeyes. The sandwich is the one you saw on the internet.',
    bye: 'Come back for the biscuit',
    items: [
      food('shw-pp-sand', 'Chicken', 'Classic Chicken Sandwich', 'Brioche bun, a thick fillet, barrel pickles. Tips ×1.3 for 3 min.', 7, 1.3, 1, 180, '🍗', 'THE SANDWICH'),
      food('shw-pp-tenders', 'Chicken', 'Chicken Tenders (five)', 'Hand-battered, with a dip. Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🍗'),
      food('shw-pp-fries', 'Sides', 'Cajun Fries', 'Dusted in spice. Sprint +10% for 90 s.', 4, 1, 1.1, 90, '🍟'),
      food('shw-pp-biscuit', 'Sides', 'Buttermilk Biscuit', 'Warm, with a little honey. Tips ×1.2 for 2 min.', 2, 1.2, 1, 120, '🥐'),
      item('shw-pp-tea', 'Drinks', 'Sweet Tea', 'Cold and sweeter than the cat. A little faster for 60 s.', 3, { speed: 1.1, secs: 60, icon: '🥤' }),
    ],
  },
  'showcase-sbarro': {
    title: 'Sbarro',
    sub: 'Showcase Mall • New York style pizza by the slice since 1956',
    greeting: 'A slice? A big slice? A slice the size of a cat?',
    bye: 'Fuhgeddaboudit',
    items: [
      food('shw-sb-cheese', 'Slices', 'New York Cheese Slice', 'A big triangle, folded to eat. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍕', 'BY THE SLICE'),
      food('shw-sb-pepperoni', 'Slices', 'Pepperoni Slice', 'Cupped, greasy and perfect. Tips ×1.3 for 3 min.', 8, 1.3, 1, 180, '🍕'),
      food('shw-sb-ziti', 'Pasta', 'Baked Ziti', 'Tomato sauce and a lid of mozzarella. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🍝'),
      food('shw-sb-stromboli', 'Pasta', 'Pepperoni Stromboli', 'A pizza that got rolled up. Sprint +10% for 90 s.', 11, 1, 1.1, 90, '🥖'),
      food('shw-sb-cannoli', 'Dessert', 'Cannoli', 'A shell and a lot of ricotta. Sprint +10% for 90 s.', 5, 1, 1.1, 90, '🍰'),
    ],
  },
  'showcase-canes': {
    title: 'Raising Cane’s Chicken Fingers',
    sub: 'Showcase Mall • chicken fingers, crinkle-cut fries and one sauce',
    greeting: 'Welcome to Cane’s. There is one thing on the menu, and it is the right thing.',
    bye: 'Y’all come back',
    items: [
      food('shw-rc-box', 'Combos', 'The Box Combo', 'Four fingers, crinkle-cut fries, coleslaw, Texas toast and Cane’s Sauce. Tips ×1.4 for 3 min.', 13, 1.4, 1, 180, '🍗', 'THE ONE'),
      food('shw-rc-3', 'Combos', '3 Finger Combo', 'Three fingers, fries, toast. Tips ×1.3 for 3 min.', 11, 1.3, 1, 180, '🍗'),
      food('shw-rc-toast', 'Sides', 'Texas Toast', 'A thick slice, buttered and gone. Sprint +10% for 90 s.', 1, 1, 1.1, 90, '🍞'),
      food('shw-rc-sauce', 'Sides', 'Extra Cane’s Sauce', 'The sauce. Lou has opinions. Tips ×1.2 for 2 min.', 1, 1.2, 1, 120, '🥫'),
      item('shw-rc-lemonade', 'Drinks', 'Fresh-Squeezed Lemonade', 'Tart and cold. A little faster for 60 s.', 4, { speed: 1.1, secs: 60, icon: '🍋' }),
    ],
  },
  'showcase-happy-lemon': {
    title: 'Happy Lemon',
    sub: 'Showcase Mall, 3785 S Las Vegas Blvd #205 • milk tea, fruit tea and cheese foam',
    greeting: 'Welcome to Happy Lemon! The salty cheese foam on top is the thing everyone orders.',
    bye: 'Stay happy',
    items: [
      item('shw-hl-saltcheese', 'Drinks', 'Rock Salt & Cheese Tea', 'Black tea under a cap of salted cheese foam. A little faster for 90 s.', 7, { speed: 1.15, secs: 90, icon: '🧋' }, 'HOUSE FAVORITE'),
      item('shw-hl-winter', 'Drinks', 'Wintermelon Milk Tea', 'Sweet, caramel-brown, a straw as thick as a pencil. A little faster for 60 s.', 6, { speed: 1.1, secs: 60, icon: '🧋' }),
      item('shw-hl-mango', 'Drinks', 'Mango Green Tea', 'Fruit and jasmine, over ice. A little faster for 60 s.', 6, { speed: 1.1, secs: 60, icon: '🥭' }),
      food('shw-hl-popcorn', 'Snacks', 'Popcorn Chicken', 'Crisp bites in a paper cone. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍗'),
      gear('shw-hl-cup', 'Merch', 'Happy Lemon Reusable Cup', 'A yellow cup with a lemon face. Collectible.', 9),
    ],
  },
  'showcase-rock-n-potato': {
    title: 'Rock N’ Potato',
    sub: 'Showcase Mall, 3785 S Las Vegas Blvd #207 • loaded baked potatoes with a rock-and-roll setlist',
    greeting: 'Welcome to Rock N’ Potato. Everything on the menu is named after a band. Everything has a potato in it.',
    bye: 'Thanks, you rock',
    items: [
      food('shw-rp-groupie', 'Potatoes', 'Original “Groupie”', 'Lobster bisque cheese sauce, sour cream, bacon and chives on a baked potato. Tips ×1.3 for 3 min.', 11, 1.3, 1, 180, '🥔', 'THE ORIGINAL'),
      food('shw-rp-birria', 'Potatoes', 'Birria “King”', 'Angus beef birria, cheese, sour cream and cilantro on a baked potato. Tips ×1.3 for 3 min.', 19, 1.3, 1, 180, '🥔'),
      food('shw-rp-mac', 'Potatoes', '“Fleetwood” Mac', 'Lobster mac & cheese with truffle oil on a baked potato. Tips ×1.5 for 4 min.', 25, 1.5, 0.95, 240, '🥔', 'LOBSTER'),
      food('shw-rp-tots', 'Sides', 'Hangover Tots', 'Egg, gravy, cheese and chives on crispy tater tots. Sprint +10% for 90 s.', 11, 1, 1.1, 90, '🍟'),
      food('shw-rp-roll', 'Sandwiches', 'Lobster Roll', 'A buttered roll, lobster, truffle oil and parmesan. Tips ×1.3 for 3 min.', 18, 1.3, 1, 180, '🦞'),
    ],
  },
  'showcase-burlington': {
    title: 'Burlington',
    sub: 'Showcase Mall • name-brand clothes, shoes and bags for less',
    greeting: 'Welcome to Burlington. Everything is a bargain, and Lou has found the bargain bin.',
    bye: 'Save big',
    items: [
      wear('shw-bu-shades', 'Accessories', 'Clearance Sunglasses', 'Wearable • +1 Swag. Last season’s, and they still work.', 14, 'cheap-shades'),
      wear('shw-bu-bandana', 'Accessories', 'Paisley Bandana', 'Wearable • +1 Swag. Red, with a pattern a bull would charge.', 8, 'bandana'),
      gear('shw-bu-socks', 'Basics', 'Six-Pack of Socks', 'Lou has four feet and three of them are cold. Collectible.', 12),
      gear('shw-bu-throw', 'Home', 'Fleece Throw Blanket', 'Soft, striped, instantly his. Collectible.', 20),
      gear('shw-bu-tote', 'Bags', 'Canvas Tote Bag', 'It says VEGAS in a font nobody picked. Collectible.', 15),
    ],
  },
  'showcase-marshalls': {
    title: 'Marshalls',
    sub: 'Showcase Mall • brand names for less, a new treasure on every rack',
    greeting: 'Welcome to Marshalls. The treasure hunt starts at the back.',
    bye: 'Happy hunting',
    items: [
      wear('shw-ma-aviators', 'Accessories', 'Designer-Look Aviators', 'Wearable • +1 Swag. Gold frames, a tag still on.', 29, 'aviators'),
      wear('shw-ma-fedora', 'Accessories', 'Wool Fedora', 'Wearable • +1 Swag. A little big, a lot of attitude.', 34, 'fedora'),
      gear('shw-ma-candle', 'Home', 'Scented Candle (Fig & Vanilla)', 'Smells like a better apartment. Collectible.', 16),
      gear('shw-ma-mug', 'Home', 'Marble-Print Mug', 'A cup shaped like a cup with a rich cousin. Collectible.', 11),
      gear('shw-ma-robe', 'Basics', 'Plush Bathrobe', 'Lou sits in the sleeve. Collectible.', 39),
    ],
  },
  'showcase-skechers': {
    title: 'Skechers',
    sub: 'Showcase Mall • comfort footwear, from Go Walk to memory foam',
    greeting: 'Welcome to Skechers. Try the memory foam; they will not let you leave without trying the memory foam.',
    bye: 'Walk it off',
    items: [
      gear('shw-sk-gowalk', 'Shoes', 'Go Walk Slip-Ins', 'Step in without bending over, which is Lou’s biggest worry. Collectible.', 85, [6, 'Souvenir Hoarder']),
      gear('shw-sk-arch', 'Shoes', 'Arch Fit Walking Shoe', 'Support for the longest Strip walk. Collectible.', 95),
      gear('shw-sk-d-lites', 'Shoes', 'D’Lites Chunky Sneaker', 'A thick white sole and a Strip-sized tongue. Collectible.', 90, [6, 'Souvenir Hoarder']),
      wear('shw-sk-cap', 'Accessories', 'Skechers Trucker Hat', 'Wearable • +1 Swag. Mesh back, navy front.', 24, 'trucker-hat'),
      gear('shw-sk-insoles', 'Accessories', 'Memory Foam Insoles', 'A cloud for the paws. Collectible.', 18),
    ],
  },
  'showcase-aerie': {
    title: 'Aerie',
    sub: 'Showcase Mall • loungewear, leggings and soft things',
    greeting: 'Welcome to Aerie. Everything here is soft, and so is the carpet.',
    bye: 'Stay comfy',
    items: [
      gear('shw-ae-hoodie', 'Loungewear', 'Oversized Hoodie', 'Soft and enormous. Lou becomes a loaf inside it. Collectible.', 50),
      gear('shw-ae-leggings', 'Loungewear', 'Offline Leggings', 'High-waisted, with a pocket for a lighter. Collectible.', 55),
      gear('shw-ae-robe', 'Loungewear', 'Waffle-Knit Robe', 'A waffle, but a robe. Collectible.', 48),
      wear('shw-ae-bandana', 'Accessories', 'Silk Scrunchie Bandana', 'Wearable • +1 Swag. Blush pink, very gentle.', 12, 'bandana'),
      gear('shw-ae-candle', 'Home', 'Scented Candle', 'Smells like clean laundry. Collectible.', 18),
    ],
  },
  'showcase-brewdog': {
    title: 'BrewDog',
    sub: 'Showcase Mall • craft beer and pub food from the Scottish brewer',
    greeting: 'Welcome to BrewDog. Punk IPA is the first thing on the board.',
    bye: 'Cheers',
    items: [
      drink('shw-bd-punk', 'Punk IPA', 'The flagship: citrus, pine, a bitter finish. 🍹 for 2 min.', 9, 120, {}, 'FLAGSHIP'),
      drink('shw-bd-hazy', 'Hazy Jane', 'Hazy, juicy and a little sweet. 🍹 for 2 min.', 9, 120),
      drink('shw-bd-flight', 'Beer Flight', 'Four small pours on a paddle. 🍹 for 4 min.', 16, 240),
      food('shw-bd-burger', 'Pub Food', 'Smash Burger', 'Double patty, cheese, a bun that gives up. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🍔'),
      food('shw-bd-fries', 'Pub Food', 'Beer-Battered Fries', 'Chunky, salty, a ketchup cup. Sprint +10% for 90 s.', 8, 1, 1.1, 90, '🍟'),
    ],
  },
  'showcase-hard-rock': {
    title: 'Hard Rock Cafe',
    sub: 'Showcase Mall • rock and roll memorabilia, burgers and the rock shop',
    greeting: 'Welcome to Hard Rock Cafe. The guitars on the wall are real, and so is the volume.',
    bye: 'Rock on',
    items: [
      food('shw-hr-burger', 'Burgers', 'Legendary Burger', 'Two patties, bacon, cheese and an onion ring. Tips ×1.4 for 3 min.', 22, 1.4, 1, 180, '🍔', 'LEGENDARY'),
      food('shw-hr-tenders', 'Starters', 'Tupelo Chicken Tenders', 'Crispy tenders, honey mustard. Tips ×1.2 for 2 min.', 19, 1.2, 1, 120, '🍗'),
      food('shw-hr-ribs', 'Mains', 'BBQ Ribs', 'Half a rack, glazed and sticky. Tips ×1.5 for 4 min.', 36, 1.5, 0.95, 240, '🍖'),
      drink('shw-hr-marg', 'Frozen Margarita', 'Salted rim, a lime, a straw. 🍹 for 3 min.', 15, 180),
      gear('shw-hr-tee', 'Rock Shop', 'Hard Rock Cafe Las Vegas Tee', 'Black, with the guitar logo and a city name. Collectible.', 38, [6, 'Souvenir Hoarder']),
      gear('shw-hr-pin', 'Rock Shop', 'Collectible City Pin', 'A little enamel guitar, Las Vegas edition. Collectible.', 12, [4, 'Souvenir Hoarder']),
    ],
  },
  'showcase-olive-garden': {
    title: 'Olive Garden',
    sub: 'Showcase Mall • Italian family restaurant, breadsticks and soup',
    greeting: 'When you are here, you are family. The breadsticks keep coming.',
    bye: 'Arrivederci',
    items: [
      food('shw-og-sticks', 'Starters', 'Breadsticks & Soup', 'Warm garlic breadsticks and a bowl of zuppa toscana. Sprint +10% for 90 s.', 9, 1, 1.1, 90, '🥖', 'UNLIMITED'),
      food('shw-og-alfredo', 'Pasta', 'Chicken Alfredo', 'Fettuccine in cream sauce, a sliced chicken breast. Tips ×1.3 for 3 min.', 21, 1.3, 1, 180, '🍝', 'CLASSIC'),
      food('shw-og-tour', 'Pasta', 'Tour of Italy', 'Lasagna, chicken parmigiana and fettuccine alfredo on one plate. Tips ×1.4 for 3 min.', 25, 1.4, 1, 180, '🍝'),
      food('shw-og-salad', 'Starters', 'Garden Salad', 'Crisp lettuce, olives, a pepperoncini. Sprint +10% for 90 s.', 8, 1, 1.1, 90, '🥗'),
      drink('shw-og-wine', 'House Red Wine', 'A glass of something Italian-ish. 🍹 for 2 min.', 10, 120),
    ],
  },
  'showcase-outback': {
    title: 'Outback Steakhouse',
    sub: 'Showcase Mall • Australian-themed steaks, ribs and the Bloomin’ Onion',
    greeting: 'G’day, mate. Do you have room for a Bloomin’ Onion? Lou does.',
    bye: 'No worries',
    items: [
      food('shw-ob-onion', 'Starters', 'Bloomin’ Onion', 'A fried onion, opened like a flower, with a dipping sauce. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🧅', 'SIGNATURE'),
      food('shw-ob-ribeye', 'Steaks', 'Outback Special Sirloin', 'A seasoned steak, cooked how you said. Tips ×1.4 for 3 min.', 26, 1.4, 1, 180, '🥩'),
      food('shw-ob-ribs', 'Ribs', 'Baby Back Ribs', 'Sticky and fall-apart. Tips ×1.5 for 4 min.', 29, 1.5, 0.95, 240, '🍖'),
      food('shw-ob-fries', 'Sides', 'Aussie Fries', 'Cheddar, bacon and a drizzle of ranch. Sprint +10% for 90 s.', 11, 1, 1.1, 90, '🍟'),
      drink('shw-ob-beer', 'Draft Lager', 'A big cold pint. 🍹 for 2 min.', 8, 120),
    ],
  },
});
