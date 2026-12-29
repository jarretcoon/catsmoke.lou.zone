import type { AbcItem, ShopCatalog } from './abcShop';
import { CATALOGS } from './shopCatalogs';

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, cat: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, cat, name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
function reg(id: string, c: ShopCatalog): string {
  if (!CATALOGS[id]) CATALOGS[id] = c;
  return id;
}

// ---------------------------------------------------------------- the flat bars (census B6 / #30)
// Every bar spot that has no menu of its own gets one here, themed by its name, so F never answers with a bare
// one-line toast. (The 8 bars with a menu in shopCatalogs.ts keep theirs.) Prices are Strip bar prices.
interface BarFlavor {
  re: RegExp;
  id: string;
  sub: string;
  greeting: string;
  bye: string;
  items: AbcItem[];
}

const FLAVORS: BarFlavor[] = [
  {
    re: /brooklyn bowl/i,
    id: 'brooklyn-bowl',
    sub: 'Fried chicken, cold beer, a band • lanes to rent by the foul line',
    greeting: 'Shoes are over there, kitty. What are you drinking?',
    bye: 'Go bowl a strike',
    items: [
      drink('bb-shake', 'Drinks', 'Bourbon Street Shake', 'Vanilla, bourbon, caramel, a red straw. The house favorite. 🍹 for 4 min and tips +50%.', 18, 240, {}, 'HOUSE'),
      drink('bb-lager', 'Drinks', 'Brooklyn Lager', 'Amber, cold, in a pint glass. 🍹 for 90 s.', 11, 90),
      food('bb-chicken', 'Kitchen', 'Fried Chicken Basket', 'Crisp, a little honey, a biscuit. Tips ×1.4 for 3 min.', 29, 1.4, 1, 180, '🍗'),
      food('bb-mac', 'Kitchen', 'Mac & Cheese', 'Baked, with a crust. Tips ×1.2 for 2 min.', 15, 1.2, 1, 120, '🧀'),
      food('bb-fries', 'Kitchen', 'Rock & Roll Fries', 'Gravy and melted cheese. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🍟'),
      item('bb-pin', 'Keepsakes', 'Signed Bowling Pin', 'The band signed it. Collectible.', 25, { collect: true }),
    ],
  },
  {
    re: /chandelier/i,
    id: 'chandelier',
    sub: 'Crystal strands overhead • cocktails with names',
    greeting: 'A glass under the lights, kitty?',
    bye: 'Cheers',
    items: [
      drink('cb-strand', 'Cocktails', 'Strand of Pearls', 'Gin, elderflower, a cold twist. The house cocktail. 🍹 for 3 min.', 21, 180, {}, 'HOUSE'),
      drink('cb-flute', 'Cocktails', 'Champagne Flute', 'Small bubbles, big chandelier. 🍹 for 2 min.', 18, 120),
      food('cb-popcorn', 'Bites', 'Truffle Popcorn', 'Warm, a little too fancy. Tips ×1.1 for 90 s.', 9, 1.1, 1, 90, '🍿'),
      item('cb-swizzle', 'Keepsakes', 'Crystal Swizzle Stick', 'Glass, with one tiny strand. Collectible.', 6, { collect: true }),
    ],
  },
  {
    re: /carnaval/i,
    id: 'carnaval',
    sub: 'A courtyard stage and a bead pile • hurricanes by the tray',
    greeting: 'Throw a bead, get a drink!',
    bye: 'Laissez les bons temps',
    items: [
      drink('cc-hurricane', 'Drinks', 'Hurricane', 'Rum and red syrup in a tall cup. 🍹 for 4 min and tips +50%.', 14, 240, {}, 'HOUSE'),
      drink('cc-draft', 'Drinks', 'Draft Beer', 'Cold, in a plastic cup. 🍹 for 90 s.', 8, 90),
      food('cc-pretzel', 'Bites', 'Soft Pretzel', 'Big as a steering wheel. Tips ×1.1 for 90 s.', 8, 1.1, 1, 90, '🥨'),
      item('cc-beads', 'Keepsakes', 'Strand of Beads', 'Purple, green and gold. Collectible.', 3, { collect: true }),
    ],
  },
  {
    re: /big chill/i,
    id: 'bigchill',
    sub: '$2 drafts on the slot floor • the daiquiri machine never stops',
    greeting: 'Two bucks a beer, kitty. Slots are over there.',
    bye: 'Good luck',
    items: [
      drink('bc-draft', 'Drinks', '$2 Draft', 'Cold, light, and two dollars. 🍹 for 90 s.', 2, 90, {}, 'DEAL'),
      drink('bc-daiquiri', 'Drinks', 'Frozen Daiquiri', 'Strawberry swirl, a lot of ice. 🍹 for 2 min.', 7, 120),
      food('bc-nachos', 'Bites', 'Slot Floor Nachos', 'A tray of chips and orange cheese. Tips ×1.2 for 2 min.', 10, 1.2, 1, 120, '🧀'),
      item('bc-cup', 'Keepsakes', 'Souvenir Daiquiri Cup', 'Frosted plastic, a straw, a smile. Collectible.', 5, { collect: true }),
    ],
  },
  {
    re: /carousel|cat-a-round/i,
    id: 'carousel',
    sub: 'The bar goes round • horses overhead, sprinkles on everything',
    greeting: 'Step right up, kitty! The stools turn.',
    bye: 'Come back soon',
    items: [
      drink('ca-candy', 'Cocktails', 'Cotton Candy Cocktail', 'Blue fluff melts into the glass. 🍹 for 3 min.', 13, 180, {}, 'HOUSE'),
      drink('ca-lemonade', 'Drinks', 'Pink Lemonade Spritz', 'Tart, sweet, a little fizzy. 🍹 for 90 s.', 9, 90),
      food('ca-popcorn', 'Bites', 'Caramel Popcorn', 'A paper cone, still warm. Tips ×1.1 for 90 s.', 6, 1.1, 1, 90, '🍿'),
      item('ca-horse', 'Keepsakes', 'Carousel Horse Swizzle', 'A tiny painted horse on a stick. Collectible.', 4, { collect: true }),
    ],
  },
  {
    re: /peppermill|fireside/i,
    id: 'fireside',
    sub: 'A fire pit on the water • neon and tiki glass',
    greeting: 'Sit by the fire. Share a bowl?',
    bye: 'Enjoy the glow',
    items: [
      drink('pm-scorpion', 'Drinks', 'Scorpion Bowl (for two)', 'Rum, orange, a straw each. 🍹 for 4 min and tips +50%.', 24, 240, {}, 'HOUSE'),
      drink('pm-coconut', 'Drinks', 'Coconut Daiquiri', 'Frozen, with a cherry. 🍹 for 2 min.', 12, 120),
      food('pm-club', 'Bites', 'Late-Night Club Sandwich', 'Three layers and a toothpick. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🥪'),
      item('pm-matches', 'Keepsakes', 'Fire Pit Matchbook', 'Glowing pink cover. Collectible.', 3, { collect: true }),
    ],
  },
  {
    re: /times square|dueling/i,
    id: 'pianos',
    sub: 'Two grand pianos, one song at a time',
    greeting: 'Got a request? Put a dollar in the jar.',
    bye: 'Encore!',
    items: [
      drink('ts-draft', 'Drinks', 'Draft Beer', 'Cold, in a stein. 🍹 for 90 s.', 9, 90),
      drink('ts-whiskey', 'Drinks', 'Piano Man Old Fashioned', 'Sugar, bitters, a bright orange peel. 🍹 for 3 min.', 14, 180, {}, 'HOUSE'),
      food('ts-wings', 'Bites', 'Hot Wings', 'Buffalo, with blue cheese. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🍗'),
      item('ts-request', 'Keepsakes', 'Song Request Card', 'The pianist reads it out loud. Collectible.', 1, { collect: true }),
    ],
  },
  {
    re: /luxor|pyramid/i,
    id: 'pyramid',
    sub: 'Under the big beam • the glass is cold, the lights are gold',
    greeting: 'Welcome to the pyramid, kitty.',
    bye: 'May the cat be with you',
    items: [
      drink('lx-sphinx', 'Cocktails', 'Sphinx Sour', 'Whiskey, lemon, a sugar rim. 🍹 for 3 min.', 15, 180, {}, 'HOUSE'),
      drink('lx-nile', 'Drinks', 'Nile Lager', 'Light and cold. 🍹 for 90 s.', 9, 90),
      food('lx-falafel', 'Bites', 'Falafel Wrap', 'Warm pita, tahini. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🥙'),
      item('lx-scarab', 'Keepsakes', 'Scarab Coaster', 'A cork coaster with a gold beetle. Collectible.', 4, { collect: true }),
    ],
  },
  {
    re: /center bar/i,
    id: 'centerbar',
    sub: 'The round bar in the middle of the casino floor',
    greeting: 'What can I get you? The poker pays a free one now and then.',
    bye: 'Cheers',
    items: [
      drink('cm-martini', 'Cocktails', 'Center Bar Martini', 'Vodka, a lemon twist, an olive on the side. 🍹 for 3 min.', 17, 180, {}, 'HOUSE'),
      drink('cm-draft', 'Drinks', 'Draft Beer', 'Cold, in a short glass. 🍹 for 90 s.', 9, 90),
      food('cm-nuts', 'Bites', 'Bar Nuts', 'Warm, salty, endless. Tips ×1.1 for 90 s.', 7, 1.1, 1, 90, '🥜'),
      item('cm-napkin', 'Keepsakes', 'Cocktail Napkin', 'A gold lion in the corner. Collectible.', 1, { collect: true }),
    ],
  },
  {
    re: /gate|terminal/i,
    id: 'gate',
    sub: 'Airport prices • the board says on time',
    greeting: 'Your gate is that way. The beer is right here.',
    bye: 'Safe travels',
    items: [
      drink('gb-beer', 'Drinks', 'Gate Beer', 'Cold, cap on, airport price. 🍹 for 90 s.', 11, 90),
      drink('gb-bloody', 'Drinks', 'Bloody Mary', 'A celery stalk and a bacon strip. 🍹 for 3 min.', 15, 180, {}, 'HOUSE'),
      food('gb-pretzel', 'Bites', 'Pretzel Bites', 'Salty, with mustard. Tips ×1.1 for 90 s.', 10, 1.1, 1, 90, '🥨'),
      item('gb-coaster', 'Keepsakes', 'Boarding Pass Coaster', 'Gate 7, seat 1A, no destination. Collectible.', 2, { collect: true }),
    ],
  },
  {
    re: /rooftop|blvd/i,
    id: 'rooftop',
    sub: 'Up top • the whole Strip lit up below',
    greeting: 'Mind the edge, kitty. The view is free.',
    bye: 'Take the elevator',
    items: [
      drink('rt-spritz', 'Cocktails', 'Rooftop Spritz', 'Bitter orange and bubbles. 🍹 for 3 min.', 16, 180, {}, 'HOUSE'),
      drink('rt-margarita', 'Cocktails', 'Sunset Margarita', 'Salt rim, a slow fade of colours. 🍹 for 2 min.', 15, 120),
      food('rt-sliders', 'Bites', 'Skyline Sliders', 'Three small burgers. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🍔'),
      item('rt-card', 'Keepsakes', 'Skyline Postcard', 'The Strip at night, a little crooked. Collectible.', 3, { collect: true }),
    ],
  },
  {
    re: /tiki/i,
    id: 'tiki',
    sub: 'Bamboo, ceiling fans and the eighteenth green',
    greeting: 'How was the round? Do not tell me the score.',
    bye: 'Watch the water on eighteen',
    items: [
      drink('tk-maitai', 'Cocktails', 'Mai Tai', 'Two rums, lime, a paper umbrella. 🍹 for 3 min.', 15, 180, {}, 'HOUSE'),
      drink('tk-palmer', 'Drinks', 'Iced Tea and Lemonade', 'Half and half, as golfers have it. 🍹 for 90 s.', 7, 90),
      food('tk-sliders', 'Bites', 'Pork Sliders', 'Three of them, with pineapple. Tips ×1.15 for 2 min.', 14, 1.15, 1, 120, '🍔'),
      item('tk-mug', 'Keepsakes', 'Tiki Mug', 'It scowls. Collectible.', 12, { collect: true }),
    ],
  },
  {
    re: /pool|beach|garden of the gods/i,
    id: 'pool',
    sub: 'Sun, deck chairs and a thatched bar',
    greeting: 'Towel on a chair? Order from the water.',
    bye: 'Stay hydrated',
    items: [
      drink('pl-margarita', 'Drinks', 'Poolside Margarita', 'Frozen lime, a salt rim. 🍹 for 3 min.', 14, 180, {}, 'HOUSE'),
      drink('pl-lemonade', 'Drinks', 'Frozen Lemonade', 'Slushy, bright, cold. 🍹 for 90 s.', 8, 90),
      food('pl-chips', 'Bites', 'Chips and Guac', 'Warm chips, cold guac. Tips ×1.1 for 90 s.', 12, 1.1, 1, 90, '🥑'),
      item('pl-tag', 'Keepsakes', 'Cabana Towel Tag', 'Number 12, laminated. Collectible.', 2, { collect: true }),
    ],
  },
  {
    re: /daiquiri|frozen/i,
    id: 'daiquiri',
    sub: 'Frozen drinks to go • a yard cup for the road',
    greeting: 'Which flavor? Mix two if you like.',
    bye: 'Sip slow',
    items: [
      drink('dq-yard', 'Drinks', 'Yard Daiquiri', 'The tall souvenir cup. 🍹 for 5 min and tips +50%.', 14, 300, {}, 'HOUSE'),
      drink('dq-pina', 'Drinks', 'Piña Colada', 'Coconut and pineapple, frozen. 🍹 for 2 min.', 10, 120),
      drink('dq-berry', 'Drinks', 'Strawberry Swirl', 'Strawberry and lime, half and half. 🍹 for 2 min.', 10, 120),
      item('dq-cup', 'Keepsakes', 'Souvenir Yard Cup', 'Neon plastic, a long straw. Collectible.', 4, { collect: true }),
    ],
  },
];

/** The menu of any bar spot that has none of its own: themed by the spot's name, else a plain bar. Registered once per label. */
export function flatBarCatalog(label: string): string {
  const f = FLAVORS.find((x) => x.re.test(label));
  return reg(`flatbar-${slug(label)}`, {
    title: label.replace(/\s*\(.*\)\s*$/, ''),
    sub: f?.sub ?? 'A bar top and a row of stools',
    greeting: f?.greeting ?? 'What are you having?',
    bye: f?.bye ?? 'Cheers',
    items:
      f?.items ?? [
        drink('fb-draft', 'Drinks', 'Draft Beer', 'Cold, in a plastic cup with a lid. 🍹 for 90 s.', 8, 90),
        drink('fb-whiskey', 'Drinks', 'Well Whiskey, Neat', 'Short glass, no questions. 🍹 for 2 min.', 10, 120),
        drink('fb-yard', 'Drinks', 'Yard Drink', 'The tall souvenir cup. 🍹 for 5 min and tips +50%.', 12, 300, {}, 'HOUSE'),
        food('fb-pretzel', 'Bites', 'Bar Pretzel', 'Warm, with beer cheese. Tips ×1.1 for 90 s.', 9, 1.1, 1, 90, '🥨'),
      ],
  });
}
