import { CATALOGS } from '../shopCatalogs';
import { item } from './northFrontCatalogs';

/*
 * Menus for the nine shops on the Fashion Show mall's east wall (fashionMallEast.ts): Abercrombie & Fitch, Aerie, Ann Taylor, Anthropologie,
 * Artem Galerie, Bellami, Chico's, Crocs and Dr. Martens. All nine are on the official directory (fslv.com); what each sells is from its own
 * site or the directory entry (Artem Galerie: Asian and 19th-century art, Empire pieces, decorative bronzes and hand-carved marble; Bellami: clip-in
 * hair extensions from about $200 a set and a Beauty Bar that installs them for about $125). Prices are rounded; things Lou can buy are collectibles
 * with a degen badge, a few are wearable, socks and tea give a short sprint.
 */

const gear = (id: string, cat: string, name: string, desc: string, price: number, degen: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, degen }, price === 0 ? 'FREE' : tag);
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const sprint = (id: string, cat: string, name: string, desc: string, price: number, icon: string) => item(id, cat, name, desc, price, { speed: 1.1, secs: 90, icon });

Object.assign(CATALOGS, {
  'fm3-abercrombie': {
    title: 'Abercrombie & Fitch',
    sub: 'Fashion Show • Dark room, loud music, moose on everything • Cologne by the spray',
    greeting: 'Hey. Fierce is by the door. The lights are low on purpose. So is the volume of anything you say.',
    bye: 'Take a sample on the way out',
    items: [
      gear('af-hoodie', 'Apparel', 'Essential Hoodie', 'Heavyweight cotton with a small moose. Collectible.', 80, [4, 'Moose Cat']),
      gear('af-cologne', 'Fragrance', 'Fierce Cologne', 'You can smell it from the parking garage. Collectible.', 90, [4, 'Eau de Lou'], 'SIGNATURE'),
      gear('af-jeans', 'Apparel', 'Baggy Jeans', 'Wide leg, a lot of fabric. Collectible.', 90, [3, 'Denim Cat']),
      wear('af-cap', 'Accessories', 'Moose Trucker Cap', 'Mesh back, curved brim. Lou wears it.', 35, 'trucker-hat'),
    ],
  },
  'fm3-aerie': {
    title: 'Aerie',
    sub: 'Fashion Show • Soft leggings, loungewear and a very calm wall of pastel',
    greeting: 'Hi! The softest things are at the back. Lou has already found them.',
    bye: 'Stay cozy',
    items: [
      gear('ae-leggings', 'Apparel', 'Real Soft Leggings', 'Soft, no seam, no regrets. Collectible.', 45, [3, 'Cozy Cat']),
      gear('ae-sweatshirt', 'Apparel', 'Cloud Crew Sweatshirt', 'Oversized and warm enough for a casino air conditioner. Collectible.', 50, [4, 'Cloud Cat']),
      gear('ae-scrunchie', 'Accessories', 'Scrunchie 3-Pack', 'Three scrunchies, nobody has hair. Collectible.', 12, [2, 'Scrunch Cat']),
      sprint('ae-socks', 'Apparel', 'Cozy Socks', 'Fuzzy, mismatched on purpose. Sprint +10% for 90 s.', 10, '🧦'),
    ],
  },
  'fm3-anntaylor': {
    title: 'Ann Taylor',
    sub: 'Fashion Show • Workwear, blazers and the pants that fit on the first try',
    greeting: 'Welcome in! Dressing room is open. We also have a steamer for anything he sat on.',
    bye: 'Dress for the room',
    items: [
      gear('at-blazer', 'Apparel', 'Tailored Blazer', 'A sharp navy one, lined, a little too big for a cat. Collectible.', 150, [5, 'Boardroom Cat']),
      gear('at-pants', 'Apparel', 'Wear-to-Work Pants', 'Stretch, pleated, wrinkle free. Collectible.', 100, [3, 'Pleats Cat']),
      wear('at-scarf', 'Accessories', 'Silk Scarf', 'Printed silk, tied round the neck like a bandana. Lou wears it.', 60, 'bandana'),
      gear('at-pearls', 'Jewelry', 'Pearl Stud Earrings', 'Small, shiny, one of them will roll away. Collectible.', 40, [3, 'Pearl Cat']),
    ],
  },
  'fm3-anthropologie': {
    title: 'Anthropologie',
    sub: 'Fashion Show • Dresses, candles, ceramics and a wall of little brass knobs',
    greeting: 'Hello! Every candle smells like a different forest. Please sniff one at a time.',
    bye: 'Come back for the knobs',
    items: [
      gear('an-candle', 'Home', 'Forest Candle', 'A big jar with a wood wick. Smells like three different forests. Collectible.', 38, [3, 'Candle Cat']),
      gear('an-mug', 'Home', 'Hand-Painted Mug', 'A little bird on a little branch. Collectible.', 14, [2, 'Mug Cat']),
      gear('an-knob', 'Home', 'Ceramic Drawer Knob', 'Glazed blue, one knob for no drawer in particular. Collectible.', 8, [2, 'Knob Cat'], 'THE WALL'),
      wear('an-garland', 'Accessories', 'Silk Flower Garland', 'A string of cloth blossoms. Lou wears it like a lei.', 48, 'lei'),
    ],
  },
  'fm3-artem': {
    title: 'Artem Galerie',
    sub: 'Fashion Show • Asian art, 19th-century paintings, Empire pieces, decorative bronzes and carved marble',
    greeting: 'Welcome to the gallery. Please look with your eyes. The bronze cat is not a toy.',
    bye: 'The gallery is always open',
    items: [
      gear('ag-card', 'Gallery', 'Exhibit Postcard', 'A small print of a very large painting. Collectible.', 0, [2, 'Gallery Cat']),
      gear('ag-print', 'Gallery', 'Old Master Print', 'A framed print after a painting in a very big museum. Collectible.', 140, [4, 'Art Collector']),
      gear('ag-marble', 'Gallery', 'Hand-Carved Marble Paperweight', 'Heavy and smooth, carved by hand. Collectible.', 320, [5, 'Marble Cat']),
      gear('ag-bronze', 'Gallery', 'Decorative Bronze Figurine', 'A small bronze, cold to the paw. The price is quiet. Collectible.', 850, [8, 'Patron of the Arts'], 'MUSEUM QUALITY'),
    ],
  },
  'fm3-bellami': {
    title: 'Bellami Hair',
    sub: 'Fashion Show • Clip-in extensions • Beauty Bar installs and cuts',
    greeting: 'Hi! Sets start around two hundred dollars. The Beauty Bar can clip it in while you wait. Lou says the tail is fine.',
    bye: 'Book the Beauty Bar next time',
    items: [
      gear('bl-clipin', 'Hair', 'Clip-In Extension Set', 'A full set of Remy clip-ins, a shade called Vanilla Latte. From about $205. Collectible.', 205, [4, 'Hair Cat'], 'FROM $205'),
      gear('bl-install', 'Services', 'Clip-In Installation', 'The Beauty Bar clips it in while he waits. About $125. Collectible.', 125, [3, 'Beauty Bar']),
      gear('bl-cut', 'Services', 'Clip-In Cut', 'A cut, shaped to match the tail. About $100. Collectible.', 100, [3, 'Fresh Cut']),
      gear('bl-brush', 'Hair', 'Detangling Brush', 'The only brush Lou allows. Collectible.', 20, [2, 'Brush Cat']),
    ],
  },
  'fm3-chicos': {
    title: 'Chico’s',
    sub: 'Fashion Show • Easy dressing, bold prints, jewelry by the case',
    greeting: 'Welcome in, hon! We have the jacket in four colors. All of them go with black.',
    bye: 'Come back for the sale',
    items: [
      gear('ch-jacket', 'Apparel', 'Zenergy Jacket', 'Lightweight, travels well, hides a snack. Collectible.', 90, [4, 'Travel Cat']),
      gear('ch-print', 'Apparel', 'Bold Print Blouse', 'Large flowers, loud enough for the casino floor. Collectible.', 70, [3, 'Print Cat']),
      wear('ch-necklace', 'Jewelry', 'Statement Necklace', 'Big gold links, small cat. Lou wears it.', 55, 'gold-chain'),
      gear('ch-bracelet', 'Jewelry', 'Beaded Bracelet', 'Turquoise beads, a stretchy band. Collectible.', 30, [2, 'Bead Cat']),
    ],
  },
  'fm3-crocs': {
    title: 'Crocs',
    sub: 'Fashion Show • Clogs in every color • A wall of Jibbitz charms',
    greeting: 'Welcome to Crocs! Pick a clog, pick your charms. The charms go in the holes. That is the whole system.',
    bye: 'Click, click',
    items: [
      gear('cr-clog', 'Footwear', 'Classic Clog', 'Lightweight, roomy, a hole for every day of the week. Collectible.', 50, [4, 'Clog Cat'], 'THE ORIGINAL'),
      gear('cr-jibbitz', 'Charms', 'Jibbitz Charm 5-Pack', 'A tiny slot machine, a tiny cat, three others. Collectible.', 15, [2, 'Charm Cat']),
      gear('cr-platform', 'Footwear', 'Platform Clog', 'An inch and a half taller. Lou likes the view. Collectible.', 65, [4, 'Platform Cat']),
      sprint('cr-socks', 'Footwear', 'Crew Socks', 'Pair them with the clogs. Sprint +10% for 90 s.', 12, '🧦'),
    ],
  },
  'fm3-drmartens': {
    title: 'Dr. Martens',
    sub: 'Fashion Show • 1460 boots, Jadon platforms, yellow stitching and a lot of eyelets',
    greeting: 'Hey. Boots are on the wall. The 1460 breaks in after about two weeks of regret.',
    bye: 'Lace them tight',
    items: [
      gear('dm-1460', 'Footwear', '1460 Boots', 'Eight eyelets, yellow stitching, a hard heel. Collectible.', 170, [5, 'Boot Cat'], 'THE ONE'),
      gear('dm-jadon', 'Footwear', 'Jadon Platform Boots', 'A tall sole and a very loud walk. Collectible.', 190, [5, 'Platform Boots']),
      gear('dm-laces', 'Footwear', 'Spare Laces', 'Flat black, forty-eight inches. Collectible.', 6, [2, 'Lace Cat']),
      gear('dm-polish', 'Footwear', 'Wonder Balsam', 'Wax for the leather, smells like a church. Collectible.', 12, [2, 'Shine Cat']),
    ],
  },
});
