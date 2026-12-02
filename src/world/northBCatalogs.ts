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
};

Object.assign(CATALOGS, NORTH_B_CATALOGS);
