import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import './midStripCatalogs';

/*
 * The shops behind the Via Bellagio's glass doors (viaBellagio.ts). Every bay draws a door between two gold pulls, the
 * brand on the fascia and the wares in the window, so every bay answers F with its own small menu in the shared shop
 * dialog. Two bays (CHANEL at the west end, SAINT LAURENT on the south side) are the Via's Boutique spots (the wearables
 * shop), so they have no entry here. Prices are rounded to what a window like this asks; the effects are cat logic.
 * Keyed by the plain lettering on the fascia (BRANDS[].name in viaBellagio.ts).
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string) => item(id, 'Café', name, desc, price, { tip, speed, secs, icon });

export interface ViaShop {
  /** The catalog id (CATALOGS). */
  id: string;
  /** The name on the F prompt and the dialog title. */
  label: string;
  /** What the window shows, for the F prompt. */
  hint: string;
}

interface Def {
  brand: string;
  id: string;
  title: string;
  hint: string;
  sub: string;
  greeting: string;
  bye: string;
  items: AbcItem[];
}

const DEFS: Def[] = [
  {
    brand: 'GUCCI',
    id: 'via-gucci',
    title: 'Gucci',
    hint: 'bags, silk and green-red stripes',
    sub: 'Via Bellagio • leather, silk and a stripe that knows what it is',
    greeting: 'Welcome. The stripe is green, red, green. Lou has been standing on it since he walked in.',
    bye: 'Arrivederci',
    items: [
      gear('vb-gucci-bamboo', 'Bags', 'Bamboo Top-Handle Bag', 'The handle is real bamboo. Lou tested the handle. Collectible.', 890, [10, 'Handbag Hoarder']),
      gear('vb-gucci-scarf', 'Scarves', 'Silk Flora Scarf', 'A garden you can wear. Lou wears it on one shoulder. Collectible.', 195),
      wear('vb-gucci-bow', 'Accessories', 'Web Stripe Silk Bow Tie', 'Wearable • +1 Swag. Green, red, green.', 140, 'bowtie'),
    ],
  },
  {
    brand: 'PRADA',
    id: 'via-prada',
    title: 'Prada',
    hint: 'nylon bags and dark glass',
    sub: 'Via Bellagio • black nylon, a small triangle, a big price',
    greeting: 'Good afternoon. Everything is black, on purpose. Lou is also black, on purpose.',
    bye: 'Grazie',
    items: [
      gear('vb-prada-nylon', 'Bags', 'Re-Nylon Backpack', 'Black nylon, a small triangle, a very large number. Collectible.', 780, [8, 'Nylon Cat']),
      gear('vb-prada-card', 'Leather', 'Saffiano Card Holder', 'It holds one card. Lou has none. It holds a treat. Collectible.', 150),
      wear('vb-prada-shades', 'Eyewear', 'Linea Rossa Shades', 'Wearable • +1 Swag. The red stripe is the whole idea.', 210, 'aviators'),
    ],
  },
  {
    brand: 'HERMÈS',
    id: 'via-hermes',
    title: 'Hermès',
    hint: 'orange boxes, silk and leather',
    sub: 'Via Bellagio • the orange box, and sometimes what is in it',
    greeting: 'Bonjour. We do not take orders for the famous bag. We take names for a list. Lou is on the list.',
    bye: 'Au revoir',
    items: [
      gear('vb-hermes-box', 'Boxes', 'The Orange Box (empty)', 'The box is the point. Lou is already inside it. Collectible.', 85, [6, 'Box Cat']),
      gear('vb-hermes-carre', 'Silk', 'Silk Carré Scarf', 'Ninety centimetres of silk, a horse on it. Collectible.', 420),
      wear('vb-hermes-chain', 'Jewellery', 'Chaîne d’Ancre Chain', 'Wearable • +2 Swag. An anchor link in gold.', 890, 'gold-chain'),
    ],
  },
  {
    brand: 'LOUIS VUITTON',
    id: 'via-louis-vuitton',
    title: 'Louis Vuitton',
    hint: 'monogram trunks and travel goods',
    sub: 'Via Bellagio • trunks, monograms and a very good luggage tag',
    greeting: 'Bienvenue. Every trunk here has been somewhere. Lou has been nowhere. He is very comfortable.',
    bye: 'Bon voyage',
    items: [
      gear('vb-lv-speedy', 'Bags', 'Speedy Keychain', 'A tiny Speedy on a ring. The monogram is the right way up. Collectible.', 210),
      gear('vb-lv-cardcase', 'Leather', 'Monogram Card Case', 'Brown, gold, a little worn already. Collectible.', 320, [6, 'Monogram Cat']),
      wear('vb-lv-fedora', 'Hats', 'Monogram Travel Hat', 'Wearable • +2 Swag. Packed for a trip he is not taking.', 460, 'fedora'),
    ],
  },
  {
    brand: 'DIOR',
    id: 'via-dior',
    title: 'Dior',
    hint: 'fashion, perfume and a book tote',
    sub: 'Via Bellagio • grey walls, a perfume bar and a tote with a title',
    greeting: 'Welcome to Dior. We have a perfume that smells like a garden. Lou has smelled the garden. He prefers the dumpster.',
    bye: 'À bientôt',
    items: [
      gear('vb-dior-perfume', 'Perfume', 'J’adore Travel Spray', 'Lou smells like a flower now. The flower is confused. Collectible.', 180),
      gear('vb-dior-charm', 'Bags', 'Book Tote Charm', 'A tote, but small enough for a cat to carry. Collectible.', 290, [6, 'Tote Cat']),
      wear('vb-dior-shades', 'Eyewear', 'Dior Gold Aviators', 'Wearable • +1 Swag. Pool-party shades, grey-room prices.', 380, 'aviators'),
    ],
  },
  {
    brand: 'FENDI',
    id: 'via-fendi',
    title: 'Fendi',
    hint: 'bags in gold and fur charms',
    sub: 'Via Bellagio • the Baguette, a fur charm and a lot of gold',
    greeting: 'Welcome to Fendi. The Baguette is a bag, not bread. Lou asked twice.',
    bye: 'Ciao',
    items: [
      gear('vb-fendi-baguette', 'Bags', 'Baguette Keychain', 'A bag the size of a thumb. It is not bread. Collectible.', 280),
      gear('vb-fendi-fur', 'Charms', 'Fur Charm', 'It looks like a small cat. Lou is offended. Collectible.', 340, [6, 'Fur Rival']),
      gear('vb-fendi-wallet', 'Leather', 'Zucca Wallet', 'Brown on brown on brown, a lot of F. Collectible.', 430),
    ],
  },
  {
    brand: 'BOTTEGA VENETA',
    id: 'via-bottega-veneta',
    title: 'Bottega Veneta',
    hint: 'woven leather bags in green',
    sub: 'Via Bellagio • woven leather, green walls, no logo anywhere',
    greeting: 'Welcome. There is no logo on anything. If you have to ask, the weave tells you.',
    bye: 'Grazie mille',
    items: [
      gear('vb-bv-pouch', 'Bags', 'Intrecciato Woven Pouch', 'Woven by someone with more patience than Lou. Collectible.', 650, [8, 'Weave Cat']),
      gear('vb-bv-fob', 'Leather', 'Cassette Key Fob', 'A small green square of leather. He does not have keys. Collectible.', 190),
      gear('vb-bv-bed', 'Home', 'Woven Leather Pet Bed', 'It is a bed. He sleeps in it. It is a very good bed. Collectible.', 480),
    ],
  },
  {
    brand: 'TIFFANY & CO.',
    id: 'via-tiffany',
    title: 'Tiffany & Co.',
    hint: 'blue boxes and diamonds',
    sub: 'Via Bellagio • robin’s-egg blue, white ribbon, a case of diamonds',
    greeting: 'Good morning. The box is the colour. Lou is already breathing on the glass.',
    bye: 'Thank you, come again',
    items: [
      gear('vb-tiff-box', 'Boxes', 'Robin’s-Egg Blue Box', 'It is the colour. It is a box. Lou keeps it. Collectible.', 95, [6, 'Blue Box Cat']),
      wear('vb-tiff-collar', 'Jewellery', 'Heart Tag Diamond Collar', 'Wearable • +4 Swag. A little heart tag, a lot of diamonds.', 980, 'diamond-collar', 'SIGNATURE'),
      food('vb-tiff-croissant', 'Croissant in the Window', 'Eaten while looking in the window, as tradition asks. Tips ×1.2 for 2 min.', 9, 1.2, 1, 120, '🥐'),
    ],
  },
  {
    brand: 'GIORGIO ARMANI',
    id: 'via-armani',
    title: 'Giorgio Armani',
    hint: 'tailoring in grey and greige',
    sub: 'Via Bellagio • quiet suits, quiet money, one very soft scarf',
    greeting: 'Welcome. Everything is grey or greige. Lou says he is exactly this colour.',
    bye: 'Grazie',
    items: [
      wear('vb-armani-bow', 'Accessories', 'Black Silk Bow Tie', 'Wearable • +1 Swag. Quiet money.', 160, 'bowtie'),
      gear('vb-armani-scarf', 'Scarves', 'Cashmere Scarf (Greige)', 'Neither grey nor beige. Lou naps on it. Collectible.', 340),
      gear('vb-armani-spray', 'Perfume', 'Acqua Travel Spray', 'Sea, citrus and a cat who has been near the sea once. Collectible.', 120),
    ],
  },
  {
    brand: 'CARTIER',
    id: 'via-cartier',
    title: 'Cartier',
    hint: 'watches and jewellery in a red room',
    sub: 'Via Bellagio • a red room, a panther and a lot of small gold',
    greeting: 'Bonjour. The panther is the house cat. Lou has asked to meet him. The panther has declined.',
    bye: 'Au revoir',
    items: [
      gear('vb-cartier-tank', 'Watches', 'Tank Watch', 'A rectangle with the time inside it. Lou checks it at four in the morning. Collectible.', 880, [10, 'Time Keeper']),
      wear('vb-cartier-chain', 'Jewellery', 'Panthère Chain', 'Wearable • +2 Swag. A panther, to remind him he is a very small one.', 780, 'gold-chain'),
      gear('vb-cartier-box', 'Boxes', 'Red Gift Box', 'Red box, gold ribbon. The ribbon is a toy. Collectible.', 70),
    ],
  },
  {
    brand: 'OMEGA',
    id: 'via-omega',
    title: 'Omega',
    hint: 'watches under glass',
    sub: 'Via Bellagio • divers, pilots and one that has been to the Moon',
    greeting: 'Welcome. This one went to the Moon. Lou says he went too. There is no photo.',
    bye: 'Time to go',
    items: [
      gear('vb-omega-speedy', 'Watches', 'Speedmaster Moonwatch', 'Flown to the Moon. Lou did not go with it. Collectible.', 790, [10, 'Moonwatch']),
      gear('vb-omega-strap', 'Straps', 'Seamaster Strap', 'Water resistant to three hundred metres. Lou is resistant to none. Collectible.', 120),
      gear('vb-omega-stopwatch', 'Watches', 'Pocket Stopwatch', 'Times a nap to the hundredth of a second. Collectible.', 260),
    ],
  },
  {
    brand: 'BVLGARI',
    id: 'via-bvlgari',
    title: 'Bvlgari',
    hint: 'jewellery, serpents and gold',
    sub: 'Via Bellagio • serpents, gemstones and a very heavy gold chain',
    greeting: 'Welcome. The serpent coils around everything. Lou is trying to coil back.',
    bye: 'Arrivederci',
    items: [
      wear('vb-bvlgari-chain', 'Jewellery', 'Serpenti Chain', 'Wearable • +2 Swag. It coils, he coils back.', 840, 'gold-chain'),
      gear('vb-bvlgari-ring', 'Boxes', 'B.zero1 Ring Box', 'The ring is not included. The box is the part he wanted. Collectible.', 140),
      gear('vb-bvlgari-perfume', 'Perfume', 'Allegra Eau de Parfum', 'A bottle that looks like a jewel. Collectible.', 130, [6, 'Perfume Cat']),
    ],
  },
  {
    brand: 'VALENTINO',
    id: 'via-valentino',
    title: 'Valentino',
    hint: 'red, studs and tailored silk',
    sub: 'Via Bellagio • one very particular red, studded and tailored',
    greeting: 'Buongiorno. There is one red. It has its own name. Lou has picked it for his birthday.',
    bye: 'Ciao',
    items: [
      gear('vb-valentino-stud', 'Leather', 'Rockstud Keychain', 'Pyramid studs on a strap. Lou chews it. Collectible.', 240),
      gear('vb-valentino-scarf', 'Scarves', 'Rosso Scarf', 'A red with its own name. Collectible.', 310, [6, 'Rosso Cat']),
      wear('vb-valentino-bow', 'Accessories', 'Rosso Bow Tie', 'Wearable • +1 Swag. The red, tied in a bow.', 175, 'bowtie'),
    ],
  },
  {
    brand: 'CELINE',
    id: 'via-celine',
    title: 'Celine',
    hint: 'leather goods and dark shades',
    sub: 'Via Bellagio • tan leather, brass clasps and sharp sunglasses',
    greeting: 'Welcome. Nothing here is loud. Lou is loud. We are making an exception.',
    bye: 'À bientôt',
    items: [
      gear('vb-celine-card', 'Leather', 'Triomphe Card Holder', 'Tan leather with a brass clasp. It holds a treat. Collectible.', 330),
      wear('vb-celine-shades', 'Eyewear', 'Triomphe Shades', 'Wearable • +1 Swag. Sharp, dark and a little smug.', 290, 'aviators'),
      gear('vb-celine-box', 'Bags', 'Box Bag Keyring', 'A tiny box bag with a big opinion. Collectible.', 210, [6, 'Box Bag Cat']),
    ],
  },
  {
    brand: 'BALENCIAGA',
    id: 'via-balenciaga',
    title: 'Balenciaga',
    hint: 'streetwear, big sneakers, crumpled bags',
    sub: 'Via Bellagio • big sneakers, crumpled bags and a very long receipt',
    greeting: 'Welcome. The bag looks crumpled on purpose. Lou understands. He looks crumpled on purpose too.',
    bye: 'Peace',
    items: [
      gear('vb-balenciaga-charm', 'Bags', 'City Bag Charm', 'Crumpled on purpose. Lou understands. Collectible.', 360),
      wear('vb-balenciaga-cap', 'Hats', 'Logo Cap', 'Wearable • +1 Swag. It costs a great deal more than the ABC Stores one. He owns both.', 380, 'trucker-hat'),
      gear('vb-balenciaga-box', 'Shoes', 'Big Sneaker Box', 'The sneaker is huge. The box is also huge. Lou sleeps in the box. Collectible.', 120, [6, 'Chunky Cat']),
    ],
  },
  {
    brand: 'LORO PIANA',
    id: 'via-loro-piana',
    title: 'Loro Piana',
    hint: 'cashmere and quiet luxury',
    sub: 'Via Bellagio • baby cashmere, vicuña and a very soft room',
    greeting: 'Welcome. Please touch everything. Lou has already touched everything. It is very soft.',
    bye: 'A presto',
    items: [
      gear('vb-lp-throw', 'Home', 'Baby Cashmere Throw', 'A blanket that costs more than the sofa. Lou chose it anyway. Collectible.', 940, [10, 'Soft Landing']),
      wear('vb-lp-fedora', 'Hats', 'Cashmere Fedora', 'Wearable • +2 Swag. Soft, with a brim.', 460, 'fedora'),
      gear('vb-lp-socks', 'Cashmere', 'Cashmere Socks (4)', 'One per paw. He wore all four for ten seconds. Collectible.', 180),
    ],
  },
  {
    brand: 'CHOPARD',
    id: 'via-chopard',
    title: 'Chopard',
    hint: 'watches and moving diamonds',
    sub: 'Via Bellagio • diamonds that dance inside the glass, and a gold eagle',
    greeting: 'Welcome. The diamonds inside the glass move when you do. Lou has been moving for an hour.',
    bye: 'Au revoir',
    items: [
      gear('vb-chopard-diamonds', 'Jewellery', 'Happy Diamonds Pendant', 'The diamonds move inside the glass. Lou watches them for an hour. Collectible.', 690, [8, 'Diamond Gazer']),
      gear('vb-chopard-eagle', 'Watches', 'Alpine Eagle Watch', 'Steel, a lot of dial, a small eagle somewhere. Collectible.', 830),
      gear('vb-chopard-pouch', 'Gifts', 'Velvet Gift Pouch', 'A pouch for a watch. A cat fits in it, just. Collectible.', 60),
    ],
  },
  {
    brand: 'GRAFF',
    id: 'via-graff',
    title: 'Graff',
    hint: 'diamonds, by appointment',
    sub: 'Via Bellagio • very large diamonds, cut in London, by appointment',
    greeting: 'Welcome to Graff. We have an appointment book. Lou is in it, under “cat”.',
    bye: 'Thank you for visiting',
    items: [
      wear('vb-graff-collar', 'Jewellery', 'The Graff Collar', 'Wearable • +4 Swag. Cut in London, worn in Vegas.', 990, 'diamond-collar', 'SIGNATURE'),
      gear('vb-graff-loupe', 'Tools', 'Jeweller’s Loupe', 'Lets Lou check a stone. All he finds is his own whiskers. Collectible.', 240),
      gear('vb-graff-tray', 'Gifts', 'Velvet Ring Tray', 'It is a tray. He sleeps on it. It is velvet. Collectible.', 150),
    ],
  },
  {
    brand: 'BRIONI',
    id: 'via-brioni',
    title: 'Brioni',
    hint: 'bespoke suits and silk ties',
    sub: 'Via Bellagio • bespoke suits, silk ties and a tailor with a very long tape',
    greeting: 'Welcome. Our tailors measure by hand. Lou refuses to stand still. They have a very long tape.',
    bye: 'Arrivederci',
    items: [
      wear('vb-brioni-bow', 'Accessories', 'Bespoke Silk Bow Tie', 'Wearable • +1 Swag. Cut by hand, tied by a cat.', 220, 'bowtie'),
      gear('vb-brioni-square', 'Silk', 'Silk Pocket Square', 'A small square of silk. A great deal of pride. Collectible.', 130),
      gear('vb-brioni-chalk', 'Tools', 'Tailor’s Chalk', 'He marks the sofa. He marks the other sofa. Collectible.', 40),
    ],
  },
  {
    brand: 'ROLEX',
    id: 'via-rolex',
    title: 'Rolex',
    hint: 'watches in a green room',
    sub: 'Via Bellagio • green walls, a crown on everything, a long wait list',
    greeting: 'Welcome. The one you want is not on the shelf. The one on the shelf is the one you want. Lou has asked.',
    bye: 'Time well spent',
    items: [
      gear('vb-rolex-sub', 'Watches', 'Submariner Watch', 'The one on every wrist at the high-limit table. Collectible.', 940, [12, 'Wrist Check']),
      gear('vb-rolex-box', 'Boxes', 'Green Presentation Box', 'Green, with a crown. Lou has a lot of boxes. Collectible.', 60),
      gear('vb-rolex-cloth', 'Care', 'Polishing Cloth', 'It polishes a watch. Lou polishes a paw. Collectible.', 20),
    ],
  },
  {
    brand: 'HARRY WINSTON',
    id: 'via-harry-winston',
    title: 'Harry Winston',
    hint: 'diamonds, by appointment',
    sub: 'Via Bellagio • the King of Diamonds, Fifth Avenue 1932',
    greeting: 'Welcome to Harry Winston. The stones are behind the glass. The cat is also, somehow, behind the glass.',
    bye: 'Do come again',
    items: [
      wear('vb-winston-collar', 'Jewellery', 'Cluster Diamond Collar', 'Wearable • +4 Swag. It has its own guard.', 1100, 'diamond-collar', 'SIGNATURE'),
      gear('vb-winston-loupe', 'Tools', 'Jeweller’s Loupe', 'Lou checks a stone. All he finds is his own whiskers. Collectible.', 240),
      gear('vb-winston-tray', 'Gifts', 'Midnight Blue Ring Tray', 'It is a tray. He sleeps on it. It is velvet. Collectible.', 150),
    ],
  },
  {
    brand: 'DOLCE & GABBANA',
    id: 'via-dolce-gabbana',
    title: 'Dolce & Gabbana',
    hint: 'gold, black and leopard',
    sub: 'Via Bellagio • Sicily by way of Milan',
    greeting: 'Benvenuto! Leopard is in this season. Lou is a tabby. We can work with a tabby.',
    bye: 'Ciao, bello',
    items: [
      gear('vb-dg-scarf', 'Accessories', 'Leopard Silk Scarf', 'He has been outdone by a scarf and he knows it. Collectible.', 390, [10, 'Wrong Spots']),
      gear('vb-dg-tin', 'Gifts', 'Painted Sicilian Biscuit Tin', 'The biscuits are gone. Nobody saw anything. Collectible.', 85),
      gear('vb-dg-bag', 'Boxes', 'Black Ribbon Shopping Bag', 'The best thing in the shop, if you ask the cat. Collectible.', 30),
    ],
  },
  {
    brand: 'GUERLAIN',
    id: 'via-guerlain',
    title: 'Guerlain',
    hint: 'perfume in gold bee bottles',
    sub: 'Via Bellagio • perfume from Paris since 1828',
    greeting: 'Bonjour! Would the cat like to smell something other than smoke today?',
    bye: 'Au revoir, and thank you for the sneeze',
    items: [
      gear('vb-guerlain-bee', 'Perfume', 'Gold Bee Bottle', 'Sixty-nine bees on one bottle. Lou has swatted eleven. Collectible.', 420, [10, 'Bee Hunter']),
      gear('vb-guerlain-soap', 'Bath', 'Honey Soap', 'He will not be needing this. Collectible.', 45),
      gear('vb-guerlain-strips', 'Perfume', 'Box of Scent Strips', 'They all smell of cat now. Collectible.', 20),
    ],
  },
];

/** brand (as on the fascia) → its shop. */
export const VIA_SHOPS: Record<string, ViaShop> = {};
for (const d of DEFS) {
  CATALOGS[d.id] = { title: d.title, sub: d.sub, greeting: d.greeting, bye: d.bye, items: d.items };
  VIA_SHOPS[d.brand] = { id: d.id, label: d.title, hint: d.hint };
}
// Van Cleef & Arpels keeps the menu it has had since it stood on the plaza wall (midStripCatalogs.ts)
VIA_SHOPS['VAN CLEEF & ARPELS'] = { id: 'van-cleef', label: 'Van Cleef & Arpels', hint: 'four-leaf clovers in gold' };
