import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The two tenant directories in front of The Shops at Crystals (midStripCosmo.ts, `directory()`). The shops they name
 * (Alexander McQueen ... Zegna) open off the mall's own atrium, not onto the Strip: F at a board opens the tenant list,
 * one tab per shop, with a few things each shop really sells. (On the true-size map the mall is there to walk into,
 * districts/crystalsMall.ts, and its own counters take their shelves from here: world/crystalsMallCatalogs.ts.) Address, 3720 S Las Vegas Blvd (Simon's tenant directory, 12-05-2026: all ten are
 * open; Richard Mille is on Level 1). Prices are rounded to what the shop asks; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) }, tag);
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);

Object.assign(CATALOGS, {
  // ---- the north board: Alexander McQueen, Audemars Piguet, Canada Goose, Golden Goose, Hublot
  'crystals-board-a': {
    title: 'The Shops at Crystals',
    sub: 'Tenant directory • 3720 S Las Vegas Blvd • the shops open off the mall atrium, not the Strip',
    greeting: 'Welcome to Crystals. The shops are inside, off the atrium, and each tab here is one of them. This is the short way, for a cat in a hurry.',
    bye: 'Enjoy Crystals',
    items: [
      gear('cry-mcq-sneaker', 'Alexander McQueen', 'Oversized Sneaker', 'The chunky white sole with the little heel tab. Lou sleeps in one. Collectible.', 750, [6, 'Oversized Lou']),
      wear('cry-mcq-scarf', 'Alexander McQueen', 'Skull Scarf', 'Wearable • +2 Swag. Silk, a lot of tiny skulls, a good knot.', 395, 'bandana'),
      gear('cry-mcq-ring', 'Alexander McQueen', 'Skull Ring', 'Silver, a little menacing, too big for any paw. Collectible.', 350),
      gear('cry-ap-royaloak', 'Audemars Piguet', 'Royal Oak Selfwinding', 'The octagonal bezel with eight screws. Lou checks it for nap time. Collectible.', 29000, [30, 'Royal Oak Lou'], 'WAITLIST'),
      gear('cry-ap-strap', 'Audemars Piguet', 'Spare Strap', 'Rubber, in a box, for the day the first one gets cat hair. Collectible.', 450),
      gear('cry-ap-cloth', 'Audemars Piguet', 'Polishing Cloth', 'A square of cloth in a very nice envelope. Collectible.', 25),
      gear('cry-cg-parka', 'Canada Goose', 'Expedition Parka', 'Rated for the Arctic. It is 105 degrees outside. Lou wears it to the pool. Collectible.', 1995, [8, 'Arctic Lou']),
      gear('cry-cg-vest', 'Canada Goose', 'Freestyle Vest', 'Down, no sleeves, the red-white-blue patch on the arm. Collectible.', 595),
      gear('cry-cg-beanie', 'Canada Goose', 'Wool Beanie', 'Pom-pom, the patch, ears optional. Collectible.', 175),
      gear('cry-gg-superstar', 'Golden Goose', 'Super-Star Sneakers', 'Distressed on purpose, with the star on the side. Collectible.', 595, [4, 'Scuffed Lou']),
      gear('cry-gg-ballstar', 'Golden Goose', 'Ball-Star Sneakers', 'Leather, a patched star and a scuff that cost money. Collectible.', 625),
      gear('cry-gg-hoodie', 'Golden Goose', 'Distressed Hoodie', 'Worn out before it left the shop. Lou approves. Collectible.', 595),
      gear('cry-hub-bigbang', 'Hublot', 'Big Bang Unico', 'A skeleton dial, a black rubber strap and a very large case. Collectible.', 19500, [22, 'Big Bang Lou']),
      gear('cry-hub-fusion', 'Hublot', 'Classic Fusion', 'The slim one: the porthole bezel, the screws, a quieter wrist. Collectible.', 8200),
      gear('cry-hub-strap', 'Hublot', 'Rubber Strap', 'The same strap, in a colour Lou matched to his tail. Collectible.', 600),
    ],
  },
  // ---- the south board: Moncler, Richard Mille, Vacheron Constantin, Van Cleef & Arpels, Zegna
  'crystals-board-b': {
    title: 'The Shops at Crystals',
    sub: 'Tenant directory • 3720 S Las Vegas Blvd • the shops open off the mall atrium, not the Strip',
    greeting: 'Welcome to Crystals. The shops are inside, off the atrium, and each tab here is one of them. This is the short way, for a cat in a hurry.',
    bye: 'Enjoy Crystals',
    items: [
      gear('cry-mon-maya', 'Moncler', 'Maya Down Jacket', 'Short, shiny, quilted and very warm. It is 105 outside. Lou wears it anyway. Collectible.', 1990, [8, 'Puffy Lou']),
      gear('cry-mon-beanie', 'Moncler', 'Logo Beanie', 'Wool, a little patch on the front. Collectible.', 350),
      gear('cry-mon-gloves', 'Moncler', 'Padded Gloves', 'Four of them would fit; a cat has four paws. Collectible.', 450),
      gear('cry-rm-011', 'Richard Mille', 'RM 011 Flyback Chronograph', 'A skeleton case in carbon that weighs nothing and costs a house. Level 1. Collectible.', 190000, [60, 'Richard Mille Lou'], 'APPOINTMENT'),
      gear('cry-rm-6702', 'Richard Mille', 'RM 67-02 Extra Flat', 'The slim one, in rubber and titanium. Lou thinks it is an ear tag. Collectible.', 135000, [40, 'Extra Flat Lou']),
      gear('cry-rm-strap', 'Richard Mille', 'Rubber Strap', 'One strap, one box. Collectible.', 1200),
      gear('cry-vc-overseas', 'Vacheron Constantin', 'Overseas Self-Winding', 'Steel, a blue dial and a Maltese cross inside it. Lou is a fan. Collectible.', 27000, [26, 'Overseas Lou']),
      gear('cry-vc-patrimony', 'Vacheron Constantin', 'Patrimony', 'A thin gold case, a plain white dial and nothing to prove. Collectible.', 21500, [18, 'Patrimony Lou']),
      gear('cry-vc-strap', 'Vacheron Constantin', 'Leather Strap', 'Hand-stitched, in a drawer. Collectible.', 650),
      wear('cry-vca-alhambra', 'Van Cleef & Arpels', 'Vintage Alhambra Pendant', 'Wearable • +3 Swag. A gold four-leaf clover on a chain; a good luck charm for the slots.', 3700, 'gold-chain', 'LUCKY'),
      gear('cry-vca-perlee', 'Van Cleef & Arpels', 'Perlée Clovers Bracelet', 'Pink gold, beaded edges, a little clover. Collectible.', 3800),
      gear('cry-vca-frivole', 'Van Cleef & Arpels', 'Frivole Earrings', 'A flower, nine diamonds, a very small box. Collectible.', 5400),
      gear('cry-zeg-oasi', 'Zegna', 'Oasi Cashmere Jacket', 'A soft jacket the colour of a good cat. Collectible.', 3000, [10, 'Cashmere Lou']),
      wear('cry-zeg-bowtie', 'Zegna', 'Silk Bow Tie', 'Wearable • +2 Swag. Silk, the right black, a perfect knot.', 195, 'bowtie'),
      gear('cry-zeg-sneaker', 'Zegna', 'Triple Stitch Sneakers', 'Calf leather, three stitches. Collectible.', 850),
    ],
  },
});
