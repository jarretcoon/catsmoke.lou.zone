import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The Cosmopolitan's restaurant collection, behind the host stand in the east foyer (cosmoDining.ts). The restaurants named
 * on the lit plates over the podium (midStripCosmo.ts) sit on the upper levels, which the game does not model, so the host
 * stand is how you order from them: one tab per restaurant, the dishes each one is known for. 3708 S Las Vegas Blvd; levels
 * and dishes from the Cosmopolitan's own restaurant pages and the restaurants' menus, 12-05-2026: The Henry and The Barbershop
 * on Level 1; China Poblano, Amaya and Block 16 (Boulevard Tower) on Level 2; Scarpetta, Jaleo, Zuma, STK and Beauty & Essex
 * (behind its pawn shop) on Level 3. LPM closed in March 2026, so it is not here and its plate is gone. Prices are rounded to
 * what the menu asks; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const dish = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const sip = (id: string, cat: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, cat, name, desc, price, { buzz, ...extra }, tag);

const H = 'The Henry';
const B = 'The Barbershop';
const CP = 'China Poblano';
const AM = 'Amaya';
const B16 = 'Block 16';
const SC = 'Scarpetta';
const JA = 'Jaleo';
const ZU = 'Zuma';
const ST = 'STK';
const BE = 'Beauty & Essex';

CATALOGS['cosmo-dining'] = {
  title: 'Cosmopolitan Restaurant Collection',
  sub: 'Host stand • 3708 S Las Vegas Blvd • Levels 1 to 3, one tab per restaurant',
  greeting: 'Welcome to the Cosmopolitan. The restaurants are upstairs and a little hard to find; tell me which one and the kitchen will send it down. Lou says all of them.',
  bye: 'Enjoy your evening',
  items: [
    // Level 1
    dish('cd-henry-benedict', H, 'Short Rib Benedict', 'Level 1 • braised short rib, soft poached eggs, hollandaise, on hashbrowns. Tips ×1.3 for 3 min.', 24, 1.3, 1, 180, '🍳', 'SIGNATURE'),
    dish('cd-henry-toast', H, 'Brioche French Toast', 'Fruit and berry compote, whipped butter, syrup. Sprint +10% for 2 min.', 19, 1, 1.1, 120, '🍞'),
    sip('cd-henry-mimosa', H, 'Brunch Mimosa', 'The late-night-through-lunch spot does Sunday brunch too. 🍹 for 90 s.', 14, 90),
    sip('cd-bar-mustache', B, 'Mustache Ride', 'Level 1 • the hidden whiskey bar: Irish whiskey, cherry, vanilla, a Guinness float and a black mustache. 🍹 for 2 min.', 19, 120),
    sip('cd-bar-espresso', B, 'Espresso Is in Fashion', 'Rye, espresso, an espresso-sugar rim. 🍹 for 90 s and a sprint +10% for 90 s.', 18, 90, { speed: 1.1, secs: 90, icon: '☕' }),
    sip('cd-bar-bonnie', B, 'Bonnie + Clyde', 'Serves two, and the branded flask comes home with you. 🍹 for 2 min. Collectible.', 42, 120, { collect: true }, 'FLASK'),
    // Level 2
    dish('cd-cp-carnitas', CP, 'Taco de Carnitas', 'Level 2 • José Andrés: braised pork, onions, chicharrón, salsa verde cruda. Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🌮', 'BIB GOURMAND'),
    dish('cd-cp-dandan', CP, 'Dan Dan Mian', 'Wheat noodles, Szechuan pork sauce, toasted peanuts, chile pequín. Tips ×1.3 for 3 min.', 19, 1.3, 1, 180, '🍜'),
    dish('cd-cp-mango', CP, 'Mango Sticky Rice', 'House-made rice cream, fresh mango and mango granita. Sprint +15% for 90 s.', 14, 1, 1.15, 90, '🥭'),
    dish('cd-am-fajita', AM, 'Fajita Board', 'Level 2 • the show-stopping fajita board, sizzling to the table. Tips ×1.4 for 3 min.', 48, 1.4, 1, 180, '🌮', 'SHOW'),
    dish('cd-am-aguachile', AM, 'Aguachile', 'Coastal Mexico: raw shrimp in lime and chile. Sprint +10% for 2 min.', 26, 1, 1.1, 120, '🦐'),
    sip('cd-am-tequila', AM, 'Aged Tequila Pour', 'The catador picks it: a smooth reposado. 🍹 for 2 min.', 24, 120),
    dish('cd-b16-chicken', B16, "Hattie B's Hot Chicken", 'Level 2 (Boulevard Tower) • Nashville hot, fried, with a pickle. Tips ×1.3 for 3 min.', 16, 1.3, 1, 180, '🍗', 'HOT'),
    dish('cd-b16-lardo', B16, 'Lardo Griddled Mortadella', 'A big sandwich, griddled, from Portland. Tips ×1.3 for 3 min.', 15, 1.3, 1, 180, '🥪'),
    dish('cd-b16-donut', B16, 'Bananas Foster Donut', 'District: Donuts. Sliders. Brew. Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🍩'),
    dish('cd-b16-burger', B16, "Naughty Patty's Smash Burger", 'Crispy edges, stacked. Tips ×1.3 for 3 min.', 13, 1.3, 1, 180, '🍔'),
    // Level 3
    dish('cd-sc-spaghetti', SC, 'Spaghetti, Tomato & Basil', 'Level 3 • the one everyone orders. Tips ×1.4 for 3 min.', 32, 1.4, 1, 180, '🍝', 'SIGNATURE'),
    dish('cd-sc-bomboloni', SC, 'Nutella Bomboloni', 'Doughnuts filled with Nutella and pastry cream, banana gelato. Sprint +15% for 90 s.', 17, 1, 1.15, 90, '🍩'),
    sip('cd-sc-barolo', SC, 'Glass of Barolo', 'A Wine Spectator award wine list. 🍹 for 2 min.', 24, 120),
    dish('cd-ja-jamon', JA, 'Jamón Ibérico de Bellota', 'Level 3 • Cinco Jotas, 48-month cured, sliced thin. Tips ×1.5 for 3 min.', 38, 1.5, 1, 180, '🥓', 'CINCO JOTAS'),
    dish('cd-ja-croquetas', JA, 'Croquetas de Pollo', 'Golden chicken fritters, the way José Andrés has done them for years. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🍘'),
    dish('cd-ja-gambas', JA, 'Gambas al Ajillo', 'Shrimp sautéed with garlic, still sizzling. Sprint +10% for 2 min.', 19, 1, 1.1, 120, '🦐'),
    sip('cd-ja-sangria', JA, 'Sangria', 'Sangria hour, any hour here. 🍹 for 90 s.', 14, 90),
    dish('cd-zu-cod', ZU, 'Black Cod Miso', 'Level 3 • the izakaya classic from the robata kitchen: miso-marinated, wrapped in a leaf. Tips ×1.5 for 3 min.', 48, 1.5, 1, 180, '🐟', 'SIGNATURE'),
    dish('cd-zu-beef', ZU, 'Spicy Beef Tenderloin', 'Sesame, red chili and sweet soy, off the robata grill. Tips ×1.4 for 3 min.', 58, 1.4, 1, 180, '🥩'),
    dish('cd-zu-shrimp', ZU, 'Rock Shrimp Tempura', 'Crisp, with a spicy mayo. Sprint +10% for 2 min.', 26, 1, 1.1, 120, '🍤'),
    dish('cd-st-ravioli', ST, 'Short Rib Ravioli', 'Level 3 • walnuts, truffle au jus, shaved apples. Tips ×1.3 for 3 min.', 29, 1.3, 1, 180, '🥟'),
    dish('cd-st-tartare', ST, 'Tuna Tartare', 'Hass avocado, taro chips, soy-honey. Sprint +10% for 2 min.', 24, 1, 1.1, 120, '🐟'),
    dish('cd-st-seabass', ST, 'Miso Glazed Chilean Seabass', 'Bok choy, ginger, crispy shallots, Thai basil. Tips ×1.4 for 3 min.', 52, 1.4, 1, 180, '🐟'),
    dish('cd-st-tomahawk', ST, 'Wagyu Carrera Tomahawk, 50 oz', 'Australian wagyu with roasted bone marrow and street corn. Tips ×1.6 for 4 min.', 195, 1.6, 0.95, 240, '🥩', 'SHARE'),
    dish('cd-be-tacos', BE, 'Tuna Poke Wonton Tacos', 'Level 3 • behind the pawn shop door: cilantro, radish, wasabi kewpie. Tips ×1.3 for 3 min.', 22, 1.3, 1, 180, '🌮', 'SIGNATURE'),
    sip('cd-be-champagne', BE, 'Glass of Champagne', 'Poured in the bi-level lounge. 🍹 for 2 min.', 22, 120),
  ],
};
