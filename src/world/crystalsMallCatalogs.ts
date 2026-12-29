import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import './crystalsCatalogs';
import './viaBellagioCatalogs';

/*
 * The shops inside The Shops at Crystals (districts/crystalsMall.ts), each with its own card at its own counter. All of them are tenants there (the mall's
 * own list, December 2026). A house that also stands on the Via Bellagio sells the same things here and one thing of its own; the ones that are on the two
 * boards outside (crystalsCatalogs.ts) take their shelf from there.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) }, tag);
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon });

export interface MallShop {
  /** The catalog id. */
  id: string;
  label: string;
  hint: string;
}
/** A front of the plan (realMap/crystalsHallFacts.ts, FRONTS) and the shop behind it. */
export const MALL_SHOPS: Record<string, MallShop> = {};

/** The same house as on the Via Bellagio. */
const house = (front: string, via: string, hint: string, line: string, own: AbcItem): void => {
  const c = CATALOGS[via];
  const id = `cr-${front}`;
  CATALOGS[id] = { ...c, sub: `The Shops at Crystals • ${line}`, items: [own, ...c.items] };
  MALL_SHOPS[front] = { id, label: c.title, hint };
};
house('prada', 'via-prada', 'black nylon and a small triangle', 'by the Boulevard doors, Level 1', gear('cr-prada-cap', 'Nylon', 'Triangle Key Ring', 'The triangle, very small, for keys he does not have. Collectible.', 295));
house('dior', 'via-dior', 'grey salons and a lot of quilting', 'Level 1, across from the Treehouse', gear('cr-dior-hatbox', 'Boxes', 'Grey Hat Box', 'Round, quilted, and exactly one cat deep. Collectible.', 680, [12, 'Hat Box Lou']));
house('hermes', 'via-hermes', 'an orange box for everything', 'Level 1, the orange window', gear('cr-hermes-saddle', 'Leather', 'Very Small Saddle', 'For a very small horse. He has declined to be the horse. Collectible.', 1450, [8, 'Not the Horse']));
house('bottega', 'via-bottega-veneta', 'woven leather, very green', 'Level 1, a green room', gear('cr-bv-mat', 'Leather', 'Woven Leather Mat', 'Woven by hand. Tested by claw. Collectible.', 890));
house('bulgari', 'via-bvlgari', 'snakes in gold and marble', 'Level 1, by the Treehouse', gear('cr-bulgari-spray', 'Jewellery', 'Serpenti Ring', 'A gold snake that goes round twice. He has kept an eye on it. Collectible.', 4900, [16, 'Snake Charmer']));
house('armani', 'via-armani', 'tailoring in grey and greige', 'Level 1, Suite 106', gear('cr-armani-pillow', 'Home', 'Greige Cushion', 'The exact colour of him in the evening. Collectible.', 410));
house('lv', 'via-louis-vuitton', 'trunks on Level 1, the men upstairs', 'by the Boulevard doors, two levels', gear('cr-lv-trunk', 'Travel', 'Cat-Size Trunk', 'Brass corners, a tray, and a nap inside. Collectible.', 8200, [30, 'Steamer Trunk Lou'], 'NAP TESTED'));
house('fendi', 'via-fendi', 'two Fs and a yellow box', 'Level 2, over the great hall', gear('cr-fendi-charm', 'Bags', 'Fluffy Bag Charm', 'It looked at him first. Collectible.', 750, [9, 'It Started It']));
house('loropiana', 'via-loro-piana', 'cashmere and quiet luxury', 'Level 2, a very soft room', gear('cr-lp-hoodie', 'Cashmere', 'Cashmere Swatch Book', 'Forty shades of beige. He is number eleven. Collectible.', 95));
house('tiffany', 'via-tiffany', 'silver in a small blue box', 'Level 2, by the bridge over the hall', gear('cr-tiffany-bell', 'Silver', 'Silver Collar Bell', 'It rings once, very politely. Collectible.', 325, [7, 'Polite Bell']));
house('cartier', 'via-cartier', 'a red room and a panther', 'Level 2, by the grand stair', gear('cr-cartier-pin', 'Jewellery', 'Panther Pin', 'A distant cousin, with emerald eyes. Collectible.', 5600, [20, 'Family Resemblance']));
house('winston', 'via-harry-winston', 'diamonds, by the pair', 'Level 2, at the ARIA end', gear('cr-winston-cloth', 'Diamonds', 'Loupe on a Chain', 'For looking at small things very closely. He looked at a crumb. Collectible.', 180));

/** The ones with a shelf on the boards outside. */
const fromBoard = (front: string, board: string, cat: string, title: string, sub: string, hint: string, greeting: string, bye: string, own: AbcItem[]): void => {
  const id = `cr-${front}`;
  CATALOGS[id] = { title, sub: `The Shops at Crystals • ${sub}`, greeting, bye, items: [...CATALOGS[board].items.filter((i) => i.cat === cat), ...own] };
  MALL_SHOPS[front] = { id, label: title, hint };
};
fromBoard('mcqueen', 'crystals-board-a', 'Alexander McQueen', 'Alexander McQueen', 'Level 1, at the west end', 'skulls, silk and very big soles', 'Good evening. Mind the skulls. They are all friendly.', 'Stay sharp', [gear('cr-mcq-umbrella', 'Alexander McQueen', 'Skull Umbrella', 'It has not rained since he bought it. Collectible.', 620)]);
fromBoard('ap', 'crystals-board-a', 'Audemars Piguet', 'Audemars Piguet', 'Level 1, by the concierge', 'eight screws and a waiting list', 'Welcome. The one you want has a waiting list. So does the one you do not want.', 'We will call you', [gear('cr-ap-loupe', 'Audemars Piguet', 'A Place on the List', 'Number 4,112. Lou has patience and nine lives. Collectible.', 100, [6, 'On the List'])]);
fromBoard('vancleef', 'crystals-board-b', 'Van Cleef & Arpels', 'Van Cleef & Arpels', 'Level 2, over Chanel', 'four-leaf clovers in gold', 'Bonjour. Everything here is a flower, a fairy or a clover. Choose the clover, this is Las Vegas.', 'Bonne chance', []);
fromBoard('zegna', 'crystals-board-b', 'Zegna', 'Zegna', 'Level 1, on the way to CityCenter Place', 'wool from its own mountain', 'Buongiorno. The wool is from our own mountain. Please do not knead the wool.', 'A presto', [gear('cr-zeg-swatch', 'Zegna', 'Ball of Merino', 'Not for sale, they said. Then they saw his face. Collectible.', 45, [8, 'Kneads It'])]);

const shop = (front: string, title: string, sub: string, hint: string, greeting: string, bye: string, items: AbcItem[]): void => {
  const id = `cr-${front}`;
  CATALOGS[id] = { title, sub: `The Shops at Crystals • ${sub}`, greeting, bye, items };
  MALL_SHOPS[front] = { id, label: title, hint };
};
shop('versace', 'Versace', 'Level 1, a white room with a gold key round it', 'gold keys, baroque and a Medusa', 'Welcome to Versace. Quiet is two doors down.', 'Be loud', [
  wear('cr-ver-shades', 'Eyewear', 'Medusa Sunglasses', 'Wearable • +2 Swag. Gold at the temples. Do not look straight at them.', 320, 'aviators'),
  wear('cr-ver-chain', 'Jewellery', 'Greek Key Chain', 'Wearable • +3 Swag. Gold, heavy, and it turns corners.', 690, 'gold-chain'),
  gear('cr-ver-robe', 'Home', 'Baroque Bathrobe', 'Black and gold, and longer than he is. He wears the pocket. Collectible.', 650, [14, 'Baroque Lou']),
  gear('cr-ver-plate', 'Home', 'Medusa Plate', 'For serving one shrimp. Collectible.', 275),
]);
shop('burberry', 'Burberry', 'Level 1, on the north side', 'the check, and coats for rain', 'Good afternoon. Three inches of rain a year here, and we sell the coat for it.', 'Stay dry', [
  wear('cr-bur-scarf', 'Scarves', 'Check Cashmere Scarf', 'Wearable • +2 Swag. The one with the check.', 520, 'bandana'),
  gear('cr-bur-trench', 'Coats', 'Trench Coat, Child Size 2', 'Belted. From behind he is a very short detective. Collectible.', 990, [12, 'Private Eye']),
  gear('cr-bur-umbrella', 'Rain', 'Check Umbrella', 'Las Vegas has twenty-six wet days a year. He is ready for all of them. Collectible.', 390),
  gear('cr-bur-bowl', 'Pets', 'Check Travel Bowl', 'Folds flat. Tastes of leather. Collectible.', 210),
]);
shop('chanel', 'Chanel', 'Level 1, a white wall with black lines', 'black, white, and a camellia', 'Bonjour. Black or white? The cat is both and also orange, how brave.', 'À bientôt', [
  wear('cr-cha-bow', 'Accessories', 'Black Satin Bow', 'Wearable • +2 Swag. Simplicity, tied twice.', 575, 'bowtie'),
  gear('cr-cha-bag', 'Bags', 'Quilted Flap Bag', 'Diamond stitch, a chain, and a scratch he will not discuss. Collectible.', 10800, [34, 'Quilted Lou']),
  gear('cr-cha-no5', 'Perfume', 'No. 5, the Small One', 'He is still at No. 1 through 4. Collectible.', 146),
  gear('cr-cha-camellia', 'Accessories', 'White Camellia Pin', 'It does not smell of anything, and that is the point. Collectible.', 650),
]);
shop('tomford', 'Tom Ford', 'Level 1, black glass and chrome', 'black glass, tuxedos, very big sunglasses', 'Good evening. It is always evening in here.', 'Good night', [
  wear('cr-tf-shades', 'Eyewear', 'Very Big Sunglasses', 'Wearable • +2 Swag. Nobody will know it is him. Everybody will know it is him.', 435, 'cheap-shades'),
  wear('cr-tf-bow', 'Evening', 'Velvet Bow Tie', 'Wearable • +2 Swag. Wide, black, a little dangerous.', 290, 'bowtie'),
  gear('cr-tf-scent', 'Perfume', 'Smoked Oud', 'He smelled like this before he came in. Collectible.', 295, [10, 'Signature Scent']),
  gear('cr-tf-lint', 'Evening', 'Black Velvet Lint Brush', 'The clerk gave it to him without a word. Collectible.', 75),
]);
shop('lvmen', "Louis Vuitton Men's", 'Level 2, over the first one', 'trunks, trainers and a surfboard', 'Hello. The surfboard is real. The nearest wave is 260 miles away.', 'Bon voyage', [
  wear('cr-lvm-cap', 'Hats', 'Damier Cap', 'Wearable • +1 Swag. Small squares, all over.', 540, 'trucker-hat'),
  gear('cr-lvm-trainer', 'Shoes', 'Trainer, Left', 'He does not need four. He did not need one. Collectible.', 1430),
  gear('cr-lvm-dice', 'Travel', 'Dice in a Leather Case', 'Five dice, one small trunk to keep them in. Collectible.', 1210, [15, 'High Roller Trunk'], 'LUCKY'),
  gear('cr-lvm-tag', 'Travel', 'Luggage Tag, Stamped L.O.U.', 'Stamped while he waited, on the counter, in the way. Collectible.', 160),
]);

Object.assign(CATALOGS, {
  'cr-mastros': {
    title: "Mastro's Ocean Club",
    sub: 'In the Treehouse • Level 2, The Shops at Crystals • open from 5 PM, and for cats who climb',
    greeting: "Welcome to Mastro's. You are sitting in a tree with a martini. The cat says this is the first restaurant that makes sense.",
    bye: 'Mind the bridge',
    items: [
      food('cr-mas-martini', 'Bar', 'Smoking Martini', 'It smokes. He respects that. Tips ×1.6 for 3 min.', 26, 1.6, 0.95, 180, '🍸'),
      food('cr-mas-tower', 'Seafood', 'Seafood Tower', 'Shrimp, crab and lobster on ice, in floors like a hotel. He took the penthouse. Tips ×2 for 4 min.', 145, 2, 1, 240, '🦞'),
      food('cr-mas-tuna', 'Seafood', 'Ahi Tuna, Raw in the Middle', 'Raw all over would also be fine. Tips ×1.5 for 3 min.', 58, 1.5, 1.1, 180, '🐟'),
      food('cr-mas-filet', 'Steak', 'Bone-In Filet', 'On a plate at 400 degrees. He waited eleven minutes, his record. Tips ×1.7 for 3 min.', 84, 1.7, 1, 180, '🥩'),
      food('cr-mas-cake', 'Dessert', 'Warm Butter Cake', 'With ice cream. The table next to him cried a little. Tips ×1.4, speed ×1.1 for 2 min.', 22, 1.4, 1.1, 120, '🍰'),
      gear('cr-mas-bib', 'To keep', 'Lobster Bib', 'Tied on by the captain, with respect. Collectible.', 8),
    ],
  },
  'cr-centro': {
    title: 'Bar Centro',
    sub: 'José Andrés • at the head of the grand stair, Level 2',
    greeting: 'Hola! Coffee, a sandwich or a vermouth? The cat may have the anchovies.',
    bye: 'Hasta luego',
    items: [
      food('cr-cen-cortado', 'Coffee', 'Cortado', 'Half coffee, half milk. He takes the second half. Speed ×1.2 for 2 min.', 7, 1, 1.2, 120, '☕'),
      food('cr-cen-gin', 'Bar', 'Gin and Tonic, Spanish Size', 'In a bowl with a stem, with half a garden in it. Tips ×1.4 for 3 min.', 19, 1.4, 1, 180, '🍹'),
      food('cr-cen-anchovy', 'Tapas', 'Boquerones', 'White anchovies in oil. Ordered three times, by pointing. Tips ×1.5 for 3 min.', 14, 1.5, 1.05, 180, '🐟'),
      food('cr-cen-jamon', 'Tapas', 'Jamón Ibérico', 'Cut very thin. He was cut off after the fourth plate. Tips ×1.5 for 3 min.', 32, 1.5, 1, 180, '🍖'),
      food('cr-cen-flan', 'Sweet', 'Flan', 'It moves when he touches it, so he touches it. Tips ×1.2 for 2 min.', 11, 1.2, 1, 120, '🍮'),
    ],
  },
  'cr-concierge': {
    title: 'Crystals Concierge',
    sub: 'Level 1, by the Treehouse • 3720 S Las Vegas Blvd • Sun to Thu 11 AM to 9 PM, Fri and Sat 10 AM to 10 PM',
    greeting: 'Welcome to The Shops at Crystals. The Boulevard is behind you, CityCenter Place is down the hall, the grand stair is to the west. The rocks are not for climbing.',
    bye: 'Enjoy Crystals',
    items: [
      gear('cr-con-map', 'Help', 'Folded Map of Crystals', 'There is no straight line on it anywhere. Collectible.', 0),
      gear('cr-con-wrap', 'Help', 'Gift Wrapping', 'The gift is a box. In the box is the ribbon. Everybody wins. Collectible.', 15),
      gear('cr-con-shard', 'To keep', 'Glass Paperweight', 'The building, very small. He has already knocked it off the desk. Collectible.', 48, [6, 'Gravity Checked']),
      gear('cr-con-bag', 'To keep', 'Stiff White Shopping Bag', 'Rope handles, good acoustics. He is in it. Collectible.', 5, [5, 'Bagged']),
    ],
  },
});
