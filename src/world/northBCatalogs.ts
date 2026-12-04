import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the middle-north Strip frontage (Palazzo → Flamingo, east side; the Caesars Strip side):
 * the Palazzo and Venetian shops and restaurants, the Casino Royale block, Harrah's, the LINQ's Strip
 * row, the Flamingo's north frontage. Each opens in the shared shop dialog (abcShop.ts) and pays out
 * through the same economy (shopFx.ts). Prices are rounded 2026 Strip prices; effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, degen }, tag);

const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });

export const NORTH_B_CATALOGS: Record<string, ShopCatalog> = {
  // ================================================================ The Shoppes at the Palazzo
  grimaldis: cat('Grimaldi’s Pizzeria', 'Coal brick-oven pizza • The Shoppes at the Palazzo', 'Welcome to Grimaldi’s! The oven runs at 1,200 degrees. Lou stays three feet back.', 'Mangia, mangia', [
    food('gr-margherita', 'Margherita Pie', 'Fresh mozzarella, basil, a blistered coal-fired crust. Tips ×1.3 for 3 min.', 24, 1.3, 1, 180, '🍕', 'LOU’S PICK'),
    food('gr-white', 'White Pie', 'Ricotta, garlic, no sauce. Lou licks the plate. Sprint +15% for 2 min.', 26, 1, 1.15, 120, '🍕'),
    food('gr-calzone', 'Stuffed Calzone', 'Ricotta and ham in a golden half-moon. Tips ×1.2 for 2 min.', 19, 1.2, 1, 120, '🥟'),
    item('gr-cannoli', 'Dessert', 'Cannoli', 'Crisp shell, sweet ricotta. Powdered sugar on every whisker. Sprint +20% for 60 s.', 9, { speed: 1.2, secs: 60, icon: '🍰' }),
    drink('gr-chianti', 'Glass of Chianti', 'Red, rustic, in a short tumbler. 🍹 for 2 min.', 14, 120),
  ]),
  carnevino: cat('Carnevino Italian Steakhouse', 'Dry-aged beef • Riserva ribeye • The Palazzo, on the Strip', 'Buonasera. Everything on the left of the menu hung in a cooler for 60 days.', 'Buona notte', [
    food('cv-ribeye', 'Dry-Aged Ribeye (Riserva)', 'Sixty days on the bone. Lou has opinions about dry-aging. Tips ×1.5 for 4 min.', 135, 1.5, 1, 240, '🥩', 'WHALE'),
    food('cv-pasta', 'Hand-Cut Pappardelle', 'Short-rib ragù, a snowfall of parmesan. Tips ×1.25 for 2 min.', 38, 1.25, 1, 120, '🍝'),
    food('cv-fries', 'Truffle Fries', 'Shoestrings in truffle salt. Sprint +15% for 90 s.', 18, 1, 1.15, 90, '🍟'),
    item('cv-tiramisu', 'Dessert', 'Tiramisu for the Table', 'A cloud of mascarpone and espresso. Tips ×1.15 for 90 s.', 17, { tip: 1.15, secs: 90, icon: '🍰' }),
    drink('cv-barolo', 'Barolo (by the glass)', 'Deep red, 2016. Lou swirls it badly. 🍹 for 3 min.', 38, 180),
  ]),
  morels: cat('Morels French Steakhouse & Bistro', 'Steak frites • Foie gras • Oysters • The Palazzo', 'Bonsoir! The bistro tables face the Strip. Lou prefers the one with the heat lamp.', 'Bonne soirée', [
    food('mo-frites', 'Steak Frites', 'Hanger steak, Béarnaise, a mountain of fries. Tips ×1.35 for 3 min.', 46, 1.35, 1, 180, '🥩', 'LOU’S PICK'),
    food('mo-onion', 'French Onion Soup', 'A lid of melted Gruyère. Lou burns his tongue every time. Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🥣'),
    food('mo-escargot', 'Escargot', 'Garlic butter, six at a time. Lou does not understand. Sprint +10% for 90 s.', 19, 1, 1.1, 90, '🐌'),
    item('mo-creme', 'Dessert', 'Crème Brûlée', 'Crack the top like a skater on a pond. Tips ×1.15 for 90 s.', 14, { tip: 1.15, secs: 90, icon: '🍮' }),
    drink('mo-kir', 'Kir Royale', 'Cassis and bubbles on the terrace. 🍹 for 2 min.', 20, 120),
  ]),
  wakuda: cat('WAKUDA', 'Tetsuya Wakuda • Japanese-Australian • The Palazzo', 'Irasshaimase. The chef’s tuna pizza is the only pizza in this building that Lou respects.', 'Arigato', [
    food('wk-tuna', 'Tuna Pizza', 'Crisp tortilla, truffle aioli, raw bluefin. Lou stares. Tips ×1.4 for 3 min.', 29, 1.4, 1, 180, '🍣', 'SIGNATURE'),
    food('wk-wagyu', 'Wagyu Beef Skewers', 'Miyazaki, hot stone, soy butter. Tips ×1.35 for 3 min.', 48, 1.35, 1, 180, '🥩'),
    food('wk-cod', 'Miso Black Cod', 'Lacquered, sweet, flaking. Sprint +20% for 2 min.', 42, 1, 1.2, 120, '🐟'),
    drink('wk-sake', 'Junmai Ginjo Sake', 'Cold, in a tiny cedar box. 🍹 for 2 min.', 22, 120),
  ]),
  miznon: cat('Miznon', 'Tel Aviv pita • Whole roasted cauliflower • The Palazzo', 'Shalom! Everything is stuffed into a pita and handed over the counter.', 'Toda raba', [
    food('mz-cauli', 'Whole Roasted Cauliflower', 'The size of a baby’s head, charred and salted. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🥦', 'SIGNATURE'),
    food('mz-steak', 'Ribeye Steak Pita', 'Cooked on the flat-top. Tips ×1.35 for 2 min.', 22, 1.35, 1, 120, '🥙'),
    food('mz-fries', 'Pita Fries & Tahini', 'Sprint +15% for 90 s.', 9, 1, 1.15, 90, '🍟'),
    item('mz-baklava', 'Dessert', 'Pita Dulce de Leche', 'Warm, sticky and unashamed. Tips ×1.15 for 90 s.', 11, { tip: 1.15, secs: 90, icon: '🍯' }),
  ]),
  'stuart-weitzman': cat('Stuart Weitzman', 'Italian-made shoes and boots • The Shoppes at the Palazzo', 'Welcome to Stuart Weitzman. Please mind the carpet; Lou has been licking his paws.', 'Walk well', [
    keep('sw-pumps', 'Shoes', 'Nudist Sandal (Gold)', 'Very thin straps, very high heel. Lou wears one on his tail for a joke. Collectible.', 495, [20, 'Heel Collector']),
    keep('sw-boot', 'Shoes', '5050 Over-the-Knee Boot', 'The classic. It is taller than Lou is long. Collectible.', 895, [25, 'Boot Collector'], 'ICON'),
    keep('sw-box', 'Shoes', 'The Empty Shoebox', 'Lou’s favourite thing in the store. A cat bed for $0. Collectible.', 0, [8, 'Box Cat']),
  ]),
  'jimmy-choo': cat('Jimmy Choo', 'London shoes and bags • The Shoppes at the Palazzo', 'Welcome to Jimmy Choo. The glitter is real. So is the price.', 'Thank you, darling', [
    keep('jc-stiletto', 'Shoes', 'Azia Crystal Pump', 'A glitter heel tall enough to see over the roulette table. Collectible.', 850, [24, 'Stiletto Cat'], 'GLITTER'),
    keep('jc-bag', 'Bags', 'Varenne Mini Bag', 'Small, gold and heavier than the cat. Collectible.', 1450, [28, 'Handbag Hoarder']),
    keep('jc-sneaker', 'Shoes', 'Diamond Sneaker', 'Silver glitter laces. Lou has never worn shoes and will not start. Collectible.', 650, [18, 'Sneakerhead']),
  ]),
  'st-croix': cat('St. Croix Collections', 'Island gifts • Gold • The Shoppes at the Palazzo', 'Welcome! Everything here is shaped like a sand dollar or a starfish.', 'Come again', [
    keep('sc-sand', 'Gifts', 'Gold Sand Dollar Pendant', 'It does not smell like the sea. Lou checks. Collectible.', 340, [14, 'Beachcomber']),
    keep('sc-shell', 'Gifts', 'Hand-Carved Shell Box', 'A tiny box with nothing in it. Lou tries to fit. Collectible.', 120, [8, 'Box Cat']),
    keep('sc-charm', 'Gifts', 'Silver Starfish Charm', 'Collectible.', 85, [6, 'Beachcomber']),
  ]),
  bellusso: cat('Bellusso', 'Fine jewelry and watches • The Palazzo', 'Welcome to Bellusso. The cases are cleaned twice an hour; please do not nose the glass.', 'A presto', [
    keep('bl-ring', 'Jewelry', 'Two-Carat Solitaire', 'Lou thinks it is a very small mouse. Collectible.', 12500, [40, 'Window Shopper'], 'WHALE'),
    keep('bl-watch', 'Watches', 'Rose-Gold Chronograph', 'It ticks. Lou stares at it for an hour. Collectible.', 8900, [32, 'Time Cat']),
    keep('bl-bracelet', 'Jewelry', 'Tennis Bracelet', 'Collectible.', 4200, [26, 'Window Shopper']),
  ]),
  'valiant-paris': cat('Valiant Paris', 'Couture • The Shoppes at the Palazzo', 'Bienvenue. The collection is mostly sequins. Lou is excited.', 'Au revoir', [
    keep('vp-gown', 'Couture', 'Sequin Evening Gown', 'It catches every light on the Strip. Lou shreds the hem. Collectible.', 2400, [30, 'Couture Cat']),
    keep('vp-jacket', 'Couture', 'Beaded Bolero', 'Collectible.', 980, [20, 'Couture Cat']),
  ]),
  cuadra: cat('Cuadra', 'Handmade boots and leather • The Shoppes at the Palazzo', 'Howdy, amigo. Every boot is cut by hand in León, Mexico.', 'Vaya con Dios', [
    item('cu-hat', 'Western', 'Rhinestone Cowboy Hat', 'Wearable • +2 Swag. Off the hat wall, under the longhorns.', 45, { wear: 'cowboy-hat' }, 'DEAL'),
    keep('cu-boots', 'Boots', 'Exotic Leather Cowboy Boots', 'Python on the shaft, a stitched cactus on the toe. Collectible.', 780, [22, 'Boot Collector']),
    keep('cu-belt', 'Leather', 'Tooled Leather Belt', 'Lou uses it to climb. Collectible.', 190, [10, 'Western Wear']),
  ]),

  // ================================================================ The Venetian: the Strip arcade
  'zio-gelato': cat('Zio Gelato', 'Italian gelato • Venetian arcade', 'Buongiorno! Twenty flavours, made on the premises. Lou says all of them.', 'Ciao ciao', [
    item('zg-pistachio', 'Gelato', 'Pistachio Gelato (Two Scoops)', 'Cold and green and real nuts. Sprint +20% for 90 s.', 9, { speed: 1.2, secs: 90, icon: '🍨' }, 'LOU’S PICK'),
    item('zg-stracciatella', 'Gelato', 'Stracciatella Cone', 'Chocolate shards in cream. Sprint +15% for 90 s.', 8, { speed: 1.15, secs: 90, icon: '🍦' }),
    item('zg-affogato', 'Gelato', 'Affogato', 'Espresso over a scoop. Tips ×1.2 for 2 min.', 10, { tip: 1.2, secs: 120, icon: '☕' }),
  ]),
  'black-tap': cat('Black Tap Craft Burgers & Beer', 'Crazy Shakes • Burgers • Venetian arcade', 'Welcome to Black Tap. Yes, the shakes have a whole slice of cake on top.', 'Stay crazy', [
    food('bt-burger', 'All-American Burger', 'Two patties, pickle, special sauce. Tips ×1.3 for 3 min.', 21, 1.3, 1, 180, '🍔', 'LOU’S PICK'),
    item('bt-shake', 'Drinks', 'Crazy Shake', 'Cookies ’n cream with a whole slice of cake and a rainbow of candy. Sprint +30% for 90 s. Lou needs a nap after.', 18, { speed: 1.3, secs: 90, icon: '🥤' }, 'CRAZY'),
    food('bt-wings', 'Beer-Battered Onion Rings', 'Tips ×1.15 for 90 s.', 12, 1.15, 1, 90, '🧅'),
    drink('bt-beer', 'Craft Beer Flight', 'Four little tasters. 🍹 for 2 min.', 14, 120),
  ]),
  'spirits-spice': cat('Spirits & Spice', 'Liquor, spices and gifts • Venetian arcade', 'Welcome! Take-away cocktails to go. Please carry them in the cup, not the cat.', 'Cheers', [
    drink('ss-margarita', 'Frozen Margarita (to go)', 'In a yard-long cup. 🍹 for 3 min.', 15, 180, 'TO GO'),
    drink('ss-miniature', 'Whiskey Miniature', 'Tiny bottle, big attitude. 🍹 for 90 s.', 6, 90),
    keep('ss-spice', 'Gifts', 'Desert Spice Rub', 'Smoked paprika and a lot of salt. Lou’s eyes water. Collectible.', 14, [4, 'Pantry Cat']),
  ]),
  'marshall-rousso': cat('Marshall Rousso', 'Menswear • Venetian arcade', 'Welcome. Every jacket is cut slim. Lou is built wide.', 'Thank you, sir', [
    keep('mr-blazer', 'Menswear', 'Navy Blazer', 'Lou wears it as a tent. Collectible.', 495, [18, 'Dapper']),
    keep('mr-pocket', 'Menswear', 'Silk Pocket Square', 'A pocket square. A cat pillow. Collectible.', 45, [6, 'Dapper']),
  ]),
  'citta-luci': cat('Città delle Luci', 'Murano glass and Venetian gifts • Venetian arcade', 'Benvenuti! Every glass piece is blown on the island of Murano. Please do not swat.', 'Arrivederci', [
    keep('cl-glass', 'Glass', 'Murano Glass Gondola', 'A tiny gondola, blown by hand. Lou nudges it toward the edge of the shelf. Collectible.', 220, [14, 'Glass Slayer'], 'MURANO'),
    keep('cl-mask', 'Masks', 'Carnevale Mask', 'Gold, feathered, from the wall. Collectible.', 95, [10, 'Carnevale']),
    keep('cl-lamp', 'Glass', 'Venetian Chandelier (mini)', 'It tinkles. Lou is not allowed near it. Collectible.', 340, [16, 'Glass Slayer']),
  ]),
  'coffee-bean': cat('The Coffee Bean & Tea Leaf', 'Iced blended • Cold brew • Venetian arcade', 'Welcome! An Ice Blended® and a pastry for the road?', 'Brew on', [
    item('cb-vanilla', 'Drinks', 'Vanilla Ice Blended®', 'Cold and sweet. Sprint +25% for 90 s.', 7, { speed: 1.25, secs: 90, icon: '🥤' }, 'LOU’S PICK'),
    item('cb-cold', 'Drinks', 'Cold Brew', 'Smooth. Tips ×1.2 for 2 min.', 5, { tip: 1.2, secs: 120, icon: '☕' }),
    item('cb-latte', 'Drinks', 'Hot Latte', 'Tips ×1.15 for 90 s.', 6, { tip: 1.15, secs: 90, icon: '☕' }),
  ]),
  venetzia: cat('Venetzia Fine Jewelry', 'Gold, diamonds and cameos • Venetian arcade', 'Welcome to Venetzia. The cameos are carved from real shell.', 'A presto', [
    keep('vz-cameo', 'Jewelry', 'Shell Cameo Brooch', 'A lady in profile, carved by hand. Lou finds her unimpressed. Collectible.', 780, [18, 'Window Shopper']),
    keep('vz-chain', 'Jewelry', '18K Gold Rope Chain', 'Collectible.', 2100, [24, 'Window Shopper']),
  ]),
  tumi: cat('Tumi', 'Travel bags and luggage • Venetian arcade', 'Welcome to Tumi. Ballistic nylon: it survives a 40-pound cat.', 'Safe travels', [
    keep('tu-carryon', 'Luggage', 'Alpha 3 International Carry-On', 'A hard-sided case. Lou naps in it, at a cost. Collectible.', 895, [22, 'Frequent Flyer'], 'ICON'),
    keep('tu-tag', 'Luggage', 'Leather Luggage Tag', 'Collectible.', 55, [6, 'Frequent Flyer']),
    keep('tu-backpack', 'Luggage', 'Voyageur Backpack', 'Collectible.', 295, [14, 'Frequent Flyer']),
  ]),
  animazing: cat('Animazing Gallery', 'Pop art, anime and Disney collectibles • Grand Canal Shoppes', 'Welcome! Original cels, limited-edition prints and a very large Mickey.', 'Keep creating', [
    keep('an-cel', 'Art', 'Original Animation Cel', 'Hand-painted on acetate. Lou presses his nose to the frame. Collectible.', 1200, [24, 'Art Cat']),
    keep('an-print', 'Art', 'Limited-Edition Pop Print', 'Collectible.', 450, [14, 'Art Cat']),
  ]),
  'imagine-davinci': cat('Imagine Exhibitions • Da Vinci', 'Gallery • Da Vinci: The Exhibition • Grand Canal Shoppes', 'Welcome to Da Vinci. Fifty working machines, built from his notebooks. Please do not wind them.', 'Arrivederci', [
    keep('dv-ticket', 'Tickets', 'Da Vinci Exhibition Ticket', 'The Vitruvian Man, the flying machine, the catapult. Lou watches the pigeon. Collectible.', 29, [12, 'Renaissance Cat']),
    keep('dv-print', 'Art', 'Notebook Page Print', 'Collectible.', 40, [8, 'Renaissance Cat']),
  ]),

  // ================================================================ Casino Royale block
  'mcdonalds-royale': cat('McDonald’s', 'The golden arches on the Strip • Casino Royale', 'Welcome to McDonald’s. The arches outside have been there since before Lou was born.', 'Thanks, see you', [
    food('mc-fries', 'Large Fries', 'Hot, salty and gone in 30 seconds. Sprint +15% for 90 s.', 5, 1, 1.15, 90, '🍟', 'LOU’S PICK'),
    food('mc-nuggets', '10-Piece McNuggets', 'Sweet-and-sour sauce on the cat’s whiskers. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍗'),
    food('mc-bigmac', 'Big Mac', 'Two all-beef patties, special sauce. Tips ×1.3 for 3 min.', 8, 1.3, 1, 180, '🍔'),
    item('mc-mcflurry', 'Dessert', 'McFlurry', 'Soft-serve with a candy mess. Sprint +20% for 60 s.', 5, { speed: 1.2, secs: 60, icon: '🍦' }),
  ]),
  chipotle: cat('Chipotle Mexican Grill', 'Burritos and bowls • The Strip at Casino Royale', 'Welcome to Chipotle. Guac is extra. Lou knows.', 'Gracias', [
    food('cp-bowl', 'Chicken Burrito Bowl', 'Rice, black beans, fajita veg. Lou eats the chicken. Tips ×1.25 for 3 min.', 13, 1.25, 1, 180, '🥣', 'LOU’S PICK'),
    food('cp-burrito', 'Steak Burrito', 'Foil-wrapped, the size of a cat loaf. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🌯'),
    food('cp-chips', 'Chips & Guacamole', 'Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🥑'),
    drink('cp-marg', 'Margarita (Frozen)', 'Tequila, lime, salt. 🍹 for 2 min.', 11, 120),
  ]),
  outback: cat('Outback Steakhouse', 'No rules, just right • Casino Royale, on the Strip', 'G’day! Table for one cat? The bush bread is free.', 'No worries, mate', [
    food('ob-bloomin', 'Bloomin’ Onion', 'A deep-fried flower the size of Lou’s head. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🧅', 'SIGNATURE'),
    food('ob-ribeye', 'Outback Special Sirloin', 'A big, honest steak. Tips ×1.4 for 3 min.', 32, 1.4, 1, 180, '🥩'),
    food('ob-bread', 'Honey-Wheat Bushman Bread', 'Warm, dark and free with butter. Sprint +10% for 90 s.', 0, 1, 1.1, 90, '🍞', 'FREE'),
    drink('ob-beer', 'Foster’s Lager', 'Oil can, ice cold. 🍹 for 2 min.', 9, 120),
  ]),
  'five-guys': cat('Five Guys', 'Burgers and fries • By Casino Royale', 'Welcome to Five Guys! There are peanuts on the floor. Lou eats a few.', 'Enjoy', [
    food('fg-burger', 'Cheeseburger (Little)', 'Two thin patties, griddled. Tips ×1.25 for 3 min.', 11, 1.25, 1, 180, '🍔', 'LOU’S PICK'),
    food('fg-fries', 'Cajun Fries', 'A bag with a cup poured on top. Sprint +20% for 90 s.', 8, 1, 1.2, 90, '🍟'),
    drink('fg-shake', 'Oreo Milkshake', 'Thick, cold, dairy-based. 🍹 for 90 s.', 8, 90),
  ]),
  // ================================================================ Harrah's, Strip side
  'starbucks-harrahs': cat('Starbucks (Harrah’s)', 'Coffee on the Strip', 'Name for the cup? “Lou.” They write “Lew”.', 'Thanks, Lew', [
    food('sbh-coldbrew', 'Venti Cold Brew', 'Caffeinated cat: sprint +30% for 60 s.', 6, 1, 1.3, 60, '☕'),
    food('sbh-pup', 'Puppuccino', 'A cup of whipped cream. For dogs. Lou takes it anyway. Tips ×1.15.', 0, 1.15, 1, 60, '🥛', 'FREE'),
    item('sbh-cake', 'Pastry', 'Lemon Loaf', 'A thick slice, glazed. Sprint +10% for 90 s.', 4, { speed: 1.1, secs: 90, icon: '🍰' }),
  ]),
  'ruths-chris': cat('Ruth’s Chris Steak House', 'USDA Prime beef, sizzling on a 500° plate • Harrah’s', 'Good evening. Your steak arrives on a plate hotter than a roof in July. Lou stays back.', 'Enjoy your evening', [
    food('rc-ribeye', 'Prime Ribeye (Sizzling)', 'Butter-topped, on a 500° plate. Tips ×1.5 for 4 min.', 78, 1.5, 1, 240, '🥩', 'SIGNATURE'),
    food('rc-sweet', 'Sweet Potato Casserole', 'Pecan crust. Sprint +15% for 2 min.', 14, 1, 1.15, 120, '🍠'),
    food('rc-bread', 'Garlic Bread', 'Warm and free, to start. Tips ×1.1 for 60 s.', 0, 1.1, 1, 60, '🍞', 'FREE'),
    drink('rc-martini', 'Espresso Martini', 'The best part of the evening. 🍹 for 2 min.', 18, 120),
  ]),
  'oyster-bar': cat('Oyster Bar (Harrah’s)', 'Pan roasts and fresh oysters • Harrah’s Las Vegas', 'Counter seats only. Everything is shucked while you watch.', 'Come back soon', [
    food('oy-panroast', 'Oyster Pan Roast', 'Creamy, peppery, and it comes with oyster crackers. Tips ×1.35 for 3 min.', 24, 1.35, 1, 180, '🦪', 'SIGNATURE'),
    food('oy-half', 'Half-Dozen Blue Points', 'Lemon, mignonette, a lot of ice. Tips ×1.2 for 2 min.', 22, 1.2, 1, 120, '🦪'),
    food('oy-chowder', 'Clam Chowder', 'Thick and creamy. Sprint +15% for 90 s.', 9, 1, 1.15, 90, '🥣'),
    drink('oy-beer', 'Draft Lager', '🍹 for 90 s.', 8, 90),
  ]),
  'fulton-street': cat('Fulton Street Food Hall', 'Eight kitchens, one hall • Harrah’s Las Vegas', 'Welcome to the hall. Pick a counter, any counter. Lou wants all of them.', 'See you at breakfast', [
    food('fh-pastrami', 'Pastrami on Rye', 'Hand-sliced, pickled, piled high. Tips ×1.3 for 3 min.', 16, 1.3, 1, 180, '🥪', 'LOU’S PICK'),
    food('fh-pizza', 'Cheese Pizza Slice', 'Big, foldable, greasy. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🍕'),
    food('fh-tacos', 'Street Tacos (3)', 'Carnitas, onion, lime. Sprint +15% for 2 min.', 12, 1, 1.15, 120, '🌮'),
    item('fh-donut', 'Dessert', 'Glazed Doughnut', 'Still warm. Sprint +20% for 60 s.', 4, { speed: 1.2, secs: 60, icon: '🍩' }),
  ]),
  // ================================================================ The LINQ, Strip side and promenade
  'linq-wine-spirits': cat('The LINQ Wine & Spirits', 'Bottles, cans and a cooler on the Strip • The LINQ', 'Welcome in. Anything cold, anything strong. IDs at the register, Lou.', 'Stay hydrated', [
    drink('lw-seltzer', 'Hard Seltzer (Tall Can)', 'Ice cold from the back cooler. 🍹 for 90 s.', 6, 90),
    drink('lw-marg', 'Frozen Margarita To-Go', 'Salt rim, lid, straw. Walk-friendly. 🍹 for 2 min.', 14, 120),
    drink('lw-whiskey', 'Mini Bourbon', 'A pocket-sized pour. 🍹 for 2 min.', 9, 120),
    item('lw-cig', 'Smokes', 'Pack of Lights', 'The counter pack, behind the glass. Sprint +10% for 60 s.', 11, { speed: 1.1, secs: 60, icon: '🚬' }),
    keep('lw-shades', 'Souvenirs', 'LINQ Sunglasses', 'Mirrored, mildly offensive in daylight. Swag.', 12),
  ]),
  dunkin: cat('Dunkin’', 'Donuts and coffee • The LINQ', 'Welcome to Dunkin’. America runs on it, and so does Lou.', 'Thanks, have a good one', [
    food('dk-iced', 'Medium Iced Coffee', 'Cream, sugar, a pink-and-orange cup. Sprint +30% for 60 s.', 5, 1, 1.3, 60, '🧋', 'LOU’S PICK'),
    item('dk-glazed', 'Donuts', 'Glazed Donut', 'A dozen would be better. Sprint +20% for 60 s.', 2, { speed: 1.2, secs: 60, icon: '🍩' }),
    food('dk-sandwich', 'Bacon Egg & Cheese', 'On a croissant. Tips ×1.15 for 2 min.', 7, 1.15, 1, 120, '🥐'),
    food('dk-munchkins', 'Munchkins (25)', 'Bite-sized, shared with nobody. Sprint +15% for 90 s.', 7, 1, 1.15, 90, '🍩'),
  ]),
  'hash-house': cat('Hash House A Go Go', 'Twisted farm food • Go big or go home • The LINQ', 'Hi there! Everything here is the size of your head. The chicken is on a rosemary stick.', 'Go big or go home', [
    food('hh-chicken', 'Sage Fried Chicken & Waffles', 'Two pounds of chicken on a waffle on a stick. Tips ×1.5 for 4 min.', 29, 1.5, 1, 240, '🍗', 'SIGNATURE'),
    food('hh-hash', 'Andy’s Sage Fried Chicken Hash', 'A tower of hash and eggs. Tips ×1.3 for 3 min.', 24, 1.3, 1, 180, '🍳'),
    food('hh-pancake', 'Bananas Foster Pancake', 'Wider than a hat. Sprint +25% for 2 min.', 17, 1, 1.25, 120, '🥞'),
    drink('hh-bloody', 'Bloody Mary', 'Garnished like a salad bar. 🍹 for 2 min.', 15, 120),
  ]),
  'off-the-strip': cat('Off The Strip Bistro & Bar', 'Craft beer and libations • Steak, chops, seafood • The LINQ Promenade', 'Pull up a stool. The patio is the best seat on the Promenade.', 'Come back soon', [
    food('ot-burger', 'The Off The Strip Burger', 'A half-pound on a brioche bun. Tips ×1.25 for 3 min.', 19, 1.25, 1, 180, '🍔', 'LOU’S PICK'),
    food('ot-wings', 'Smoked Wings', 'A dozen, a lot of napkins. Sprint +15% for 2 min.', 17, 1, 1.15, 120, '🍗'),
    drink('ot-ipa', 'Craft IPA', 'A pint of something local. 🍹 for 90 s.', 9, 90),
    drink('ot-old', 'Old Fashioned', 'Stirred, not shaken, over a big cube. 🍹 for 2 min.', 15, 120),
  ]),
  // ================================================================ the rest of the LINQ Promenade's fronts
  nectar: cat('Nectar Bath Treats', 'Bath bombs, bubble bars, soaps • The LINQ Promenade', 'Smells like a candy store with a spa license. Lou sneezes twice.', 'Stay fizzy', [
    keep('nb-bomb', 'Bath', 'Cotton Candy Bath Bomb', 'Fizzes pink for ten minutes. Lou keeps well clear of the tub. Collectible.', 9),
    keep('nb-bubble', 'Bath', 'Bubble Bar', 'Crumble it under the tap. Collectible.', 11),
    keep('nb-scrub', 'Bath', 'Sugar Scrub', 'Smells good enough to eat; Lou has checked. Collectible.', 16),
    keep('nb-catnip', 'Bath', 'Catnip Bath Bomb', 'The shop keeps these behind the till. Collectible.', 12, [5, 'Spa Cat'], 'LOU’S PICK'),
  ]),
  havaianas: cat('Havaianas', 'Flip-flops from Brazil • The LINQ Promenade', 'Olá! Every colour of flip-flop on the wall. Lou has four paws and no use for them.', 'Tchau', [
    keep('hv-slim', 'Flip-Flops', 'Slim Logo Flip-Flops', 'The thin strap, in a colour you will lose on the beach. Collectible.', 28),
    keep('hv-brasil', 'Flip-Flops', 'Brasil Flip-Flops', 'The flag on the sole. Collectible.', 30),
    keep('hv-tote', 'Beach', 'Beach Tote', 'Roomy enough for a cat. Lou checked. Collectible.', 38),
    item('hv-shades', 'Beach', 'Beach Sunglasses', 'Wearable • +1 Swag. Pool-party cheap.', 22, { wear: 'cheap-shades' }),
  ]),
  'favorite-bistro': cat('Favorite Bistro', 'Coffee, croissants and a quiet table • The LINQ Promenade', 'Bonjour. The patio faces the fountain. Lou likes the table nearest the pastries.', 'Merci, au revoir', [
    food('fb-croque', 'Croque Monsieur', 'Ham and Gruyère under a lid of béchamel. Tips ×1.25 for 2 min.', 18, 1.25, 1, 120, '🥪', 'LOU’S PICK'),
    food('fb-nicoise', 'Salade Niçoise', 'Tuna, olives, egg, no cat-sized portion. Sprint +10% for 2 min.', 19, 1, 1.1, 120, '🥗'),
    food('fb-croissant', 'Butter Croissant', 'Flaky, warm, gone in four bites. Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🥐'),
    drink('fb-latte', 'Café au Lait', 'A bowl-sized cup. 🍹 for 90 s.', 7, 90),
    item('fb-brulee', 'Dessert', 'Crème Brûlée', 'Crack the top like a skater on a pond. Tips ×1.15 for 90 s.', 12, { tip: 1.15, secs: 90, icon: '🍮' }),
  ]),
  'kimmel-club': cat('Jimmy Kimmel’s Comedy Club', 'Stand-up nightly • The LINQ Promenade', 'Two shows a night, two-drink minimum. Lou sits in the back and judges.', 'Tip your bartender', [
    item('kc-ticket', 'Tickets', 'Comedy Show (tonight)', 'Four comics and a headliner. Lou laughs once, quietly. Tips ×1.2 for 3 min.', 55, { tip: 1.2, secs: 180, icon: '🎤', degen: [8, 'Open Mic Cat'] }, 'TONIGHT'),
    drink('kc-drink', 'Two-Drink Minimum (one)', 'Half of the minimum. 🍹 for 2 min.', 22, 120),
    keep('kc-shirt', 'Souvenirs', 'Club T-Shirt', 'The logo in red and white. Collectible.', 30),
    item('kc-popcorn', 'Snacks', 'Popcorn', 'Tips ×1.1 for 2 min.', 8, { tip: 1.1, secs: 120, icon: '🍿' }),
  ]),
  harley: cat('Harley-Davidson', 'Riding gear and tees • The LINQ Promenade', 'Gear for the open road. Lou is a passenger at best.', 'Ride safe', [
    keep('hd-tee', 'Gear', 'Bar & Shield Tee', 'Black, orange, a size too big for a cat. Collectible.', 35),
    item('hd-cap', 'Gear', 'Bar & Shield Cap', 'Wearable • +1 Swag. Snapback.', 32, { wear: 'trucker-hat' }),
    item('hd-bandana', 'Gear', 'Riding Bandana', 'Wearable • +1 Swag. Keeps the road off the whiskers.', 16, { wear: 'bandana' }),
    item('hd-aviators', 'Gear', 'Road Aviators', 'Wearable • +2 Swag. Mirrored.', 85, { wear: 'aviators' }, 'DEAL'),
    keep('hd-cuff', 'Gear', 'Leather Cuff', 'Studded. Collectible.', 48),
  ]),
  pier30: cat('Pier 30', 'Surf, swim and style • The LINQ Promenade', 'Beachwear for a city with no beach. Lou does not swim, but he accessorises.', 'Hang loose', [
    keep('p3-shorts', 'Swim', 'Board Shorts', 'A wave on each leg. Collectible.', 62),
    keep('p3-towel', 'Swim', 'Striped Beach Towel', 'Big enough for two cats. Collectible.', 32),
    item('p3-shades', 'Style', 'Surf Shades', 'Wearable • +1 Swag. Pool-party cheap.', 25, { wear: 'cheap-shades' }),
    item('p3-visor', 'Style', 'Sun Visor', 'Wearable • +1 Swag. Navy, with a wave.', 22, { wear: 'trucker-hat' }),
  ]),
  // ---- the casino floor and the front desk behind the pastel row's two lobby doors
  'casino-royale': cat('Casino Royale', 'Penny slots, craps and the cheapest drinks around • on the Strip, at Flamingo', 'Welcome to Casino Royale. The tables are low, the drinks are cold and the carpet has seen things. Lou stays where the cage can see him.', 'Good luck out there', [
    item('crc-slot', 'Casino', 'A Pull on the Penny Slots', '$5 buys a few spins. Two in five pay $12; the house keeps the rest.', 5, { gamble: { chance: 0.4, win: 12, winMsg: 'Three cherries! The machine coughs up a paper ticket. +$12.', loseMsg: 'Spun, spun, nothing. The slot plays a happy song anyway.' }, degen: [4, 'Penny Slot Cat'] }, 'GAMBLE'),
    item('crc-craps', 'Casino', 'A Roll at the Craps Table', '$10 on the pass line, close to even money. Lou blows on the dice, which is not allowed.', 10, { gamble: { chance: 0.48, win: 20, winMsg: 'Seven! The table roars and a stranger pats Lou on the head. +$20.', loseMsg: 'Seven-out. The stickman rakes it in without looking up.' }, degen: [8, 'Dice Cat'] }),
    drink('crc-marg', 'Jumbo Margarita', 'Frozen, in a souvenir cup the size of Lou’s head. 🍹 for 2 min.', 9, 120, 'LOU’S PICK'),
    food('crc-peanuts', 'Bar Peanuts', 'A bowl by the video poker, free if you look like you belong. Tips ×1.1 for 90 s.', 0, 1.1, 1, 90, '🥜', 'FREE'),
    keep('crc-chip', 'Souvenirs', 'A $1 Casino Royale Chip', 'Heavy, red and worth exactly what it says. Collectible.', 3, [6, 'Chip Collector']),
    keep('crc-card', 'Souvenirs', 'Players Club Card', 'Free to sign up. The card has not once been swiped by a cat. Collectible.', 0, [5, 'Club Member'], 'FREE'),
  ]),
  'best-western-royale': cat('Best Western Plus Casino Royale', 'The front desk • rooms on the Strip', 'Welcome to the Best Western Plus. Check-in is at three, the coffee is on all day, and the cat is, regretfully, not on the reservation.', 'Enjoy your stay', [
    food('bw-waffle', 'Free Breakfast Waffle', 'The little iron that flips. Lou stands guard until it beeps. Tips ×1.15 for 90 s.', 0, 1.15, 1, 90, '🧇', 'FREE'),
    food('bw-coffee', 'Lobby Coffee', 'The pot by the desk, on since dawn. Sprint +15% for 90 s.', 0, 1, 1.15, 90, '☕', 'FREE'),
    item('bw-ice', 'Essentials', 'Bucket of Ice', 'It is 108° out. Lou sits in the bucket. Sprint +20% for 60 s.', 0, { speed: 1.2, secs: 60, icon: '🧊' }, 'FREE'),
    item('bw-water', 'Essentials', 'Cold Bottled Water', 'From the lobby cooler. Sprint +10% for 2 min.', 2, { speed: 1.1, secs: 120, icon: '💧' }),
    keep('bw-key', 'Souvenirs', 'Room Key Card', 'A blue card that opens nothing Lou has found yet. Collectible.', 0, [5, 'Key Card Cat'], 'FREE'),
  ]),
};

Object.assign(CATALOGS, NORTH_B_CATALOGS);
