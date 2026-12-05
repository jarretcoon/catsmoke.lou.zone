import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The shops behind the Grand Canal Shoppes' painted fronts (grandVenetian.ts). Every painted front draws a door, a blade
 * sign with the tenant's name and a window, so every front answers F with that tenant's own menu in the shared shop
 * dialog. The signs cycle through these tenants down both banks and round St. Mark's Square: the fourteen mall brands
 * first (so the doors that come round twice are brands), then the five real directory tenants (Buddy V's, Rockhouse,
 * Animazing Gallery, Gol Art, Laterra Gems), each on one door. GCS_TENANTS is the one list: grandVenetian.ts builds its sign
 * atlas from it, so a sign and its shop cannot drift. The Venetian's casino-level restaurants (CHICA, Juliet, Noodle Asia)
 * are not in the Shoppes: RESTAURANT_ROW below holds them, on their own doors off the lobby.
 * Prices are what each venue's own site, menu or window asked in 2025-26, rounded to whole dollars; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}) => item(id, 'Drinks', name, desc, price, { buzz, ...extra });
/** A drink with a menu tag (the shop dialog shows it as a badge). */
const tdrink = (id: string, name: string, desc: string, price: number, buzz: number, tag: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);

export interface GcsShop {
  /** The catalog id (CATALOGS). */
  id: string;
  /** The name on the F prompt and the dialog title. */
  label: string;
  /** What the window shows, for the F prompt. */
  hint: string;
}

interface Def {
  tenant: string;
  id: string;
  title: string;
  hint: string;
  sub: string;
  greeting: string;
  bye: string;
  items: AbcItem[];
}

const GCS = 'Grand Canal Shoppes';

const DEFS: Def[] = [
  {
    tenant: 'BURBERRY',
    id: 'gcs-burberry',
    title: 'Burberry',
    hint: 'trench coats and the check',
    sub: `${GCS} • the check, in cashmere, wool and rain`,
    greeting: 'Welcome. The check is the one with the lines. It is also on the scarf, the umbrella and the tiny bag. Lou is on the check.',
    bye: 'Cheerio',
    items: [
      gear('gcs-burberry-scarf', 'Scarves', 'Check Cashmere Scarf', 'The check, in cashmere. Lou lies on the check. Collectible.', 450, [8, 'Check Cat']),
      gear('gcs-burberry-pin', 'Accessories', 'Knight Pin', 'A little horseman on a pin. Lou salutes him. Collectible.', 90),
      wear('gcs-burberry-bow', 'Accessories', 'Check Bow Tie', 'Wearable • +1 Swag. A bow with plenty of lines.', 130, 'bowtie'),
    ],
  },
  {
    tenant: 'SEPHORA',
    id: 'gcs-sephora',
    title: 'Sephora',
    hint: 'perfume, glitter and a wall of testers',
    sub: `${GCS} • a wall of testers and a lot of very good light`,
    greeting: 'Hi! Feel free to try anything. Lou has tried everything. The wall is sticky now.',
    bye: 'Come back soon',
    items: [
      gear('gcs-sephora-perfume', 'Fragrance', 'Travel-Size Perfume', 'Six flowers in one tiny bottle. Lou smells like all six. Collectible.', 35),
      gear('gcs-sephora-mask', 'Skin', 'Sheet Mask', 'A sheet mask on a cat. A very still cat. Collectible.', 12),
      gear('gcs-sephora-glitter', 'Makeup', 'Glitter Powder', 'He is glitter now. He is glitter everywhere. Collectible.', 28, [4, 'Glitter Cat']),
    ],
  },
  {
    tenant: 'MICHAEL KORS',
    id: 'gcs-michael-kors',
    title: 'Michael Kors',
    hint: 'bags, shades and jet-set style',
    sub: `${GCS} • gold hardware and a bag for a very quick flight`,
    greeting: 'Welcome. Everything here is made for a jet. Lou has never been on one. He has been on a monorail.',
    bye: 'Safe travels',
    items: [
      gear('gcs-kors-tag', 'Accessories', 'Jet Set Keychain', 'A little tag that says JET SET. Lou is neither. Collectible.', 68),
      gear('gcs-kors-bag', 'Bags', 'Crossbody Bag', 'Across a cat, just about. Collectible.', 295, [6, 'Jet Set Cat']),
      wear('gcs-kors-shades', 'Eyewear', 'Gold Aviators', 'Wearable • +1 Swag. Gold, a little large.', 220, 'aviators'),
    ],
  },
  {
    tenant: 'TAG HEUER',
    id: 'gcs-tag-heuer',
    title: 'TAG Heuer',
    hint: 'racing watches and stopwatches',
    sub: `${GCS} • racing watches, a pit-wall mood and a very fast second hand`,
    greeting: 'Welcome. Our watches have been to the track. Lou has been to the food court, which is faster.',
    bye: 'Fast lane',
    items: [
      gear('gcs-tag-carrera', 'Watches', 'Carrera Chronograph', 'Racing heritage, a very fast second hand. Collectible.', 940, [10, 'Pit Cat']),
      gear('gcs-tag-strap', 'Straps', 'Blue Watch Strap', 'Square-faced, racing blue. Lou wraps his tail in it. Collectible.', 150),
      gear('gcs-tag-stopwatch', 'Watches', 'Pit Crew Stopwatch', 'Times the dash to the food court. Collectible.', 260),
    ],
  },
  {
    tenant: 'MASCHERE DI VENEZIA',
    id: 'gcs-maschere',
    title: 'Maschere di Venezia',
    hint: 'carnival masks, hand-painted',
    sub: `${GCS} • carnival masks, painted by hand, on every wall`,
    greeting: 'Benvenuto. Every mask is hand-painted. Lou has chosen the one with the long beak.',
    bye: 'Arrivederci',
    items: [
      gear('gcs-maschere-carnival', 'Masks', 'Carnival Mask', 'Gold and black, an eye on either side. Lou keeps one open. Collectible.', 95, [6, 'Masked Cat']),
      gear('gcs-maschere-doctor', 'Masks', 'Plague Doctor Mask', 'A very long beak. Lou likes the beak. Collectible.', 120),
      gear('gcs-maschere-domino', 'Masks', 'Feathered Domino', 'A small mask with a very large feather. Collectible.', 60),
    ],
  },
  {
    tenant: 'GELATERIA',
    id: 'gcs-gelateria',
    title: 'Gelateria',
    hint: 'gelato, cones and affogato',
    sub: `${GCS} • a freezer case under a painted sky`,
    greeting: 'Ciao! Pistachio, stracciatella or hazelnut? Lou says all three. We have a cone for that.',
    bye: 'Ciao, ciao',
    items: [
      food('gcs-gelateria-pistachio', 'Pistachio Gelato', 'One scoop, cold and green. Sprint +10% for 90 s.', 7, 1, 1.1, 90, '🍨', 'FRESH'),
      food('gcs-gelateria-cone', 'Stracciatella Cone', 'Cream with chocolate shards. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🍦'),
      drink('gcs-gelateria-affogato', 'Affogato', 'Espresso poured over gelato. Sprint +15% for 60 s.', 8, 0, { speed: 1.15, secs: 60, icon: '☕' }),
    ],
  },
  {
    tenant: 'GRAND LUX CAFE',
    id: 'gcs-grand-lux-cafe',
    title: 'Grand Lux Cafe',
    hint: 'big plates and bigger cakes',
    sub: `${GCS} • a long menu, a long counter and slices as big as a hat`,
    greeting: 'Welcome to Grand Lux. Portions are large. Lou is large. We are a good match.',
    bye: 'Take a slice home',
    items: [
      food('gcs-glc-chicken', 'Chicken Madeira', 'A cutlet under mushrooms and cheese. Tips ×1.3 for 3 min.', 22, 1.3, 1, 180, '🍗'),
      food('gcs-glc-cake', 'Red Velvet Cake', 'A slice the size of his head. Tips ×1.25, sprint +5% for 2 min.', 11, 1.25, 1.05, 120, '🍰'),
      drink('gcs-glc-tea', 'Iced Tea', 'In a glass the size of a vase. 🍹 for 60 s.', 5, 60),
    ],
  },
  {
    tenant: 'KATE SPADE',
    id: 'gcs-kate-spade',
    title: 'Kate Spade',
    hint: 'bright bags and polka dots',
    sub: `${GCS} • bright bags, bows and polka dots under a painted sky`,
    greeting: 'Hi! Everything is bright and a little silly. Lou says he is both.',
    bye: 'Have a bright day',
    items: [
      gear('gcs-ks-keyring', 'Accessories', 'Spade Keyring', 'A spade on a ring. Lou has no keys. Collectible.', 60),
      gear('gcs-ks-pouch', 'Accessories', 'Polka Dot Pouch', 'It holds a treat and two bows. Collectible.', 85),
      gear('gcs-ks-umbrella', 'Accessories', 'Bow Umbrella', 'It does not rain indoors. He keeps it open. Collectible.', 110, [4, 'Dry Cat']),
    ],
  },
  {
    tenant: 'TIFFANY & CO.',
    id: 'gcs-tiffany',
    title: 'Tiffany & Co.',
    hint: 'blue boxes and silver hearts',
    sub: `${GCS} • robin’s-egg blue, white ribbon, a heart on a chain`,
    greeting: 'Good afternoon. The box is the colour. Lou has found the box. He is in it.',
    bye: 'Thank you',
    items: [
      gear('gcs-tiff-ribbon', 'Gifts', 'White Satin Ribbon', 'The ribbon on the blue box. A very good toy. Collectible.', 25),
      gear('gcs-tiff-heart', 'Jewellery', 'Silver Heart Tag', 'A small heart on a chain, a very small name. Collectible.', 295, [6, 'Heart Tag Cat']),
      wear('gcs-tiff-collar', 'Jewellery', 'Silver Heart Collar', 'Wearable • +4 Swag. Silver, a little heart, diamonds all round.', 960, 'diamond-collar', 'SIGNATURE'),
    ],
  },
  {
    tenant: 'ROLEX',
    id: 'gcs-rolex',
    title: 'Rolex',
    hint: 'watches under green glass',
    sub: `${GCS} • green and gold, a crown on the wall and a very short list`,
    greeting: 'Welcome. The one you want is not on the shelf. Lou has asked about the other one.',
    bye: 'Time well spent',
    items: [
      gear('gcs-rolex-datejust', 'Watches', 'Datejust Watch', 'The date window is the whole idea. Lou reads it daily. Collectible.', 940, [12, 'Wrist Check']),
      gear('gcs-rolex-card', 'Papers', 'Green Warranty Card', 'It is green. He chews the corner. Collectible.', 5),
      gear('gcs-rolex-pouch', 'Gifts', 'Green Watch Pouch', 'A small green pouch. A cat just fits. Collectible.', 40),
    ],
  },
  {
    tenant: 'CAFFÈ FLORIAN',
    id: 'gcs-caffe-florian',
    title: 'Caffè Florian',
    hint: 'hot chocolate and a view of the square',
    sub: `${GCS} • a café on the square, with a small band that never stops`,
    greeting: 'Buongiorno. The band plays all day. The chocolate is thick. Lou takes his in a saucer.',
    bye: 'Ciao ciao',
    items: [
      food('gcs-florian-chocolate', 'Hot Chocolate', 'Thick enough to stand a spoon in. Tips ×1.2, sprint +5% for 2 min.', 9, 1.2, 1.05, 120, '☕', 'THICK'),
      food('gcs-florian-cornetto', 'Cornetto', 'A croissant with a view of the square. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🥐'),
      drink('gcs-florian-spritz', 'Spritz Veneziano', 'Orange, bubbly, patio-sized. 🍹 for 90 s.', 14, 90),
    ],
  },
  {
    tenant: 'VERSACE',
    id: 'gcs-versace',
    title: 'Versace',
    hint: 'gold, baroque prints and Medusa',
    sub: `${GCS} • gold on gold on gold, and a Medusa watching the door`,
    greeting: 'Welcome. Medusa is on the wall and on the keyring. She is on everything. Lou has stopped looking.',
    bye: 'Ciao, darling',
    items: [
      gear('gcs-versace-keyring', 'Accessories', 'Medusa Keyring', 'A gold Medusa on a ring. She stares first. Collectible.', 180),
      gear('gcs-versace-cushion', 'Home', 'Baroque Cushion', 'Lou naps on it at once. He has been told not to. Collectible.', 260, [6, 'Baroque Cat']),
      wear('gcs-versace-chain', 'Jewellery', 'Medusa Chain', 'Wearable • +2 Swag. A gold Medusa, a lot of gold.', 780, 'gold-chain'),
    ],
  },
  {
    tenant: 'MURANO GLASS',
    id: 'gcs-murano-glass',
    title: 'Murano Glass',
    hint: 'blown glass and paperweights',
    sub: `${GCS} • hand-blown glass, a furnace in the back and a very thin shelf`,
    greeting: 'Benvenuto. Everything is blown by hand. Everything is fragile. Lou has his paws behind his back.',
    bye: 'Handle with care',
    items: [
      gear('gcs-murano-cat', 'Glass', 'Glass Cat', 'A glass cat. Lou is unmoved. He is not like this. Collectible.', 180, [6, 'Glass Cat']),
      gear('gcs-murano-weight', 'Glass', 'Millefiori Paperweight', 'A thousand flowers in a ball. Lou rolls it. Collectible.', 90),
      gear('gcs-murano-gondola', 'Glass', 'Blown Glass Gondola', 'A tiny glass boat. Lou has declined to board. Collectible.', 140),
    ],
  },
  {
    tenant: 'GONDOLA GIFTS',
    id: 'gcs-gondola-gifts',
    title: 'Gondola Gifts',
    hint: 'souvenirs, snow globes and straw hats',
    sub: `${GCS} • snow globes, striped shirts and a shelf of tiny gondolas`,
    greeting: 'Ciao! Everything has a gondola on it. If it does not, it has a gondolier. Lou has a gondolier.',
    bye: 'Grazie, ciao',
    items: [
      wear('gcs-gifts-hat', 'Hats', 'Gondolier Straw Hat', 'Wearable • +2 Swag. A ribbon, a brim and a lot of sun he does not get.', 120, 'fedora'),
      gear('gcs-gifts-globe', 'Souvenirs', 'Gondola Snow Globe', 'It snows in Venice. It does not snow in Vegas. Collectible.', 22),
      gear('gcs-gifts-shirt', 'Souvenirs', 'Striped Gondolier Shirt', 'Blue and white. Lou is a very small gondolier. Collectible.', 28, [4, 'Gondolier Cat']),
    ],
  },
  // ---- the real directory tenants (grandcanalshoppes.com/en/directory, checked 2026-12-05), one door each
  {
    tenant: 'BUDDY V’S RISTORANTE',
    id: 'gcs-buddy-vs',
    title: 'Buddy V’s Ristorante',
    hint: 'Buddy Valastro’s family Italian',
    sub: `${GCS} • Level 2 • 3327 S Las Vegas Blvd • family-recipe Italian`,
    greeting: 'It’s home cooking, just like Buddy cooks for his own family. Lou has been seated by the canal.',
    bye: 'Buon appetito',
    items: [
      food('gcs-bv-meatballs', 'Grandma’s Meatballs', 'The family recipe, in red sauce. Tips ×1.2 for 2 min.', 18, 1.2, 1, 120, '🍝', 'LOU’S PICK'),
      food('gcs-bv-eggplant', 'My Wife’s Eggplant Parm', 'Breaded, baked and buried in cheese. Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🍆'),
      food('gcs-bv-margherita', 'Margherita Pizza', 'Basil, mozzarella, a thin crisp crust. Sprint +15% for 2 min.', 19, 1, 1.15, 120, '🍕'),
      food('gcs-bv-alfredo', 'Fettuccine Alfredo', 'Cream, butter, parmesan, a lot of all three. Tips ×1.25 for 2 min.', 26, 1.25, 1, 120, '🍝'),
      food('gcs-bv-lasagna', 'Nonna’s 7 Layer Lasagna', 'Seven layers. Lou counts them twice. Tips ×1.4 for 3 min.', 35, 1.4, 1, 180, '🍝', 'SIGNATURE'),
      item('gcs-bv-cannoli', 'Dessert', 'Cannoli', 'Crisp shell, sweet ricotta. Sprint +20% for 60 s.', 14, { speed: 1.2, secs: 60, icon: '🍰' }),
    ],
  },
  {
    tenant: 'ROCKHOUSE BAR',
    id: 'gcs-rockhouse',
    title: 'Rockhouse',
    hint: 'sports bar by day, party bar by night',
    sub: `${GCS} • 3377 S Las Vegas Blvd • 80 TVs, three bars and a DJ`,
    greeting: 'Eat. Drink. Rock. The game is on every screen and the bass is on the floor. Lou is at the bar, under a TV.',
    bye: 'Rock on',
    items: [
      food('gcs-rh-burger', 'Classic Burger', 'Plain, hot and big. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🍔'),
      food('gcs-rh-mac', 'Mac Burger', 'A burger with the mac and cheese on top. Tips ×1.25 for 2 min.', 15, 1.25, 1, 120, '🍔', 'LOU’S PICK'),
      food('gcs-rh-wings', '10-Piece Wings', 'Ten wings, sauce on the whiskers. Sprint +15% for 2 min.', 16, 1, 1.15, 120, '🍗'),
      food('gcs-rh-tots', 'Loaded Tater Tots', 'Cheese, bacon and a sour cream hat. Sprint +10% for 90 s.', 10, 1, 1.1, 90, '🥔'),
      food('gcs-rh-nachos', 'Seared Tuna Wonton Nachos', 'Raw tuna on a fried wonton. Lou stares at the tuna. Tips ×1.3 for 3 min.', 23, 1.3, 1, 180, '🍣'),
      drink('gcs-rh-rocktail', 'Rocktail (16 oz)', 'The house cocktail, in a very large cup. 🍹 for 3 min.', 16, 180),
    ],
  },
  {
    tenant: 'ANIMAZING GALLERY',
    id: 'gcs-animazing',
    title: 'Animazing Gallery',
    hint: 'Dr. Seuss, Peanuts and animation art',
    sub: `${GCS} • Retail Level 2 • 3377 S Las Vegas Blvd • original illustration and animation art`,
    greeting: 'Welcome. Museum-quiet in here, please. The gallery hunts for art with the perfect line. Lou has found a very good line on the floor.',
    bye: 'Keep drawing',
    items: [
      gear('gcs-an-sleep', 'Originals', 'Dr. Seuss Original: “The Sleep Book”', 'Ink and watercolour, the real one. Lou yawns at it. Collectible.', 9750, [40, 'Seuss Cat']),
      gear('gcs-an-box', 'Originals', 'Dr. Seuss Original: “Would You Eat Them in a Box?”', 'In a box, with a fox. Lou approves of the box. Collectible.', 9700, [38, 'Seuss Cat']),
      gear('gcs-an-peanuts', 'Peanuts', 'Peanuts 3D Decoupage', 'A Great Pumpkin, in layers. Collectible.', 1295, [18, 'Art Cat']),
      gear('gcs-an-rhiannon', 'Music', 'Stevie Nicks “Rhiannon” Limited Edition', 'Shawl, gold, and a long moon. Collectible.', 725, [14, 'Art Cat']),
      gear('gcs-an-trunk', 'Seuss', 'Framed Seuss: “And a Trunk Just Like This”', 'An elephant, framed. Lou tests the trunk. Collectible.', 525),
      gear('gcs-an-etching', 'Prints', 'Framed Etching', 'One careful line, behind glass. Collectible.', 250),
    ],
  },
  {
    tenant: 'GOL ART',
    id: 'gcs-gol-art',
    title: 'Gol Art',
    hint: 'contemporary and pop fine art',
    sub: `${GCS} • Ste 2065 • 3377 S Las Vegas Blvd • contemporary art with a certificate on every piece`,
    greeting: 'Welcome to Gol Art. Contemporary art, curated with integrity and a collector’s eye. Every piece has a certificate. Lou has asked for one.',
    bye: 'Thank you, collector',
    items: [
      gear('gcs-ga-brainwash', 'Sculpture', 'Mr. Brainwash “Art Is Not a Crime” Resin', 'A resin sculpture, signed edition on the wall. Collectible.', 2688, [24, 'Art Cat']),
      gear('gcs-ga-pino', 'Prints', 'Pino “Elegant Seduction” Giclée', 'Hand-embellished. Lou admires her eyes. Collectible.', 7000, [32, 'Art Cat']),
      gear('gcs-ga-kostabi', 'Originals', 'Kostabi “Electric Emotions” Original', 'Mixed media, a lot of little faces. Collectible.', 6800, [30, 'Art Cat']),
      gear('gcs-ga-britto', 'Sculpture', 'Romero Britto “Deeply in Love” Resin', 'Bright, bold and heart-shaped. Collectible.', 850, [12, 'Pop Cat']),
      gear('gcs-ga-grandprix', 'Woodcuts', 'Govezensky Las Vegas Grand Prix 3D Woodcut', 'Cars, in layers of wood. Lou tries to drive it. Collectible.', 790),
      gear('gcs-ga-brushstrokes', 'Woodcuts', 'Govezensky “Brushstrokes of Speed”', 'A woodcut in motion. Collectible.', 590),
    ],
  },
  {
    tenant: 'LATERRA GEMS',
    id: 'gcs-laterra-gems',
    title: 'Laterra Gems',
    hint: 'crystals, geodes and an aura photo',
    sub: `${GCS} • Ste 2055 • 3377 S Las Vegas Blvd • crystals, gemstones, home decor and jewelry`,
    greeting: 'Welcome in. Bring the earth’s natural energy home. Lou’s aura is orange. He says it is the cat food.',
    bye: 'Stay grounded',
    items: [
      gear('gcs-lg-bonsai', 'Decor', 'Golden Tiger Eye Bonsai Tree', 'A tiny tree of gold-brown stone. Collectible.', 70),
      gear('gcs-lg-aquamarine', 'Jewelry', 'Aquamarine Bracelet', 'Pale blue and cool on the wrist. Collectible.', 100),
      gear('gcs-lg-amethyst', 'Geodes', 'Amethyst Geode Sphere', 'A purple ball with a secret inside. Lou rolls it. Collectible.', 350, [10, 'Crystal Cat']),
      gear('gcs-lg-ganesha', 'Carvings', 'Labradorite Ganesha', 'Grey stone that flashes blue in the light. Collectible.', 140),
      gear('gcs-lg-shungite', 'Spheres', 'Grounding Shungite Sphere', 'Black, smooth and a little heavy. Collectible.', 120),
      gear('gcs-lg-redstring', 'Jewelry', 'Red-String Bracelet', 'A knot for luck. Lou chews the knot. Collectible.', 15),
      gear('gcs-lg-chakra', 'Jewelry', 'Chakra Pendant', 'Seven colours on one chain. Collectible.', 20),
    ],
  },
];

/**
 * Restaurant Row: the Venetian's casino-level restaurants and bars at 3355 S Las Vegas Blvd, which sit off the lobby, not in the
 * Shoppes. grandVenetian.ts gives each its own door on the lobby's Strip wall; the sign atlas takes the names from here.
 */
const ROW_DEFS: Def[] = [
  {
    tenant: 'CHICA',
    id: 'row-chica',
    title: 'CHICA',
    hint: 'Lorena Garcia’s Latin fusion',
    sub: 'The Venetian • Ste 106 • 3355 S Las Vegas Blvd • wood-fire Latin fusion',
    greeting: 'Bold taste defines the menu at CHICA. The wood fire is going and the DJ is warming up. Lou is by the grill.',
    bye: 'Hasta luego',
    items: [
      food('row-chica-guac', 'Guacamole & Salsa', 'Made at the table, a chip at a time. Sprint +10% for 90 s.', 26, 1, 1.1, 90, '🥑'),
      food('row-chica-empanadas', 'Quesa Birria Empanadas', 'Crisp, cheesy and dunked in the broth. Tips ×1.2 for 2 min.', 22, 1.2, 1, 120, '🥟'),
      food('row-chica-arepas', 'Asado Arepas', 'Grilled corn cakes, stuffed. Tips ×1.2 for 2 min.', 22, 1.2, 1, 120, '🫓'),
      food('row-chica-ceviche', 'Peruvian Sea Bass Ceviche', 'Lime, chile and cold fish. Lou stares at the fish. Sprint +15% for 2 min.', 26, 1, 1.15, 120, '🐟', 'LOU’S PICK'),
      food('row-chica-parrillada', 'Wood Fire Parrillada (serves 2–3)', 'A whole grill on a board. Tips ×1.5 for 4 min.', 195, 1.5, 1, 240, '🥩', 'WHALE'),
      drink('row-chica-rita', 'CHICA-Rita', 'The house margarita. 🍹 for 2 min.', 21, 120),
    ],
  },
  {
    tenant: 'JULIET COCKTAIL ROOM',
    id: 'row-juliet',
    title: 'Juliet Cocktail Room',
    hint: 'a piano, a drummer and a very good cocktail',
    sub: 'The Venetian • casino floor • 3355 S Las Vegas Blvd • luxury cocktail lounge (menu prices as printed in 2023)',
    greeting: 'Voted Best Lounge by Las Vegas Weekly. A baby grand and a drummer play every night. Lou is on the piano.',
    bye: 'Goodnight, darling',
    items: [
      tdrink('row-juliet-oak', 'Oak and Orange', 'Bourbon, blood orange, ginger beer. 🍹 for 2 min.', 23, 120, 'LOU’S PICK'),
      drink('row-juliet-flamingo', 'Spicy Flamingo', 'Pink, hot and a little loud. 🍹 for 2 min.', 23, 120),
      drink('row-juliet-cherried', 'Cherried Treasure', 'Dark cherry, deep and sweet. 🍹 for 3 min.', 25, 180),
      tdrink('row-juliet-diamonds', 'Diamonds Are Forever (for two)', 'A shared glass for two. Lou counts one cat as two. 🍹 for 4 min.', 60, 240, 'SIGNATURE'),
      tdrink('row-juliet-godfather', 'Ghost of the Godfather', 'The one at the back of the menu. 🍹 for 5 min.', 250, 300, 'WHALE'),
      drink('row-juliet-beer', 'Draft Beer', 'Cold and plain. 🍹 for 90 s.', 11, 90),
    ],
  },
  {
    tenant: 'NOODLE ASIA',
    id: 'row-noodle-asia',
    title: 'Noodle Asia',
    hint: 'noodles, pho and dumplings, late',
    sub: 'The Venetian • casino level • 3355 S Las Vegas Blvd • casual Chinese and pan-Asian noodles',
    greeting: 'Extravagant flavor meets budget-friendly meals. Open late, noodles hot. Lou is at the counter, slurping.',
    bye: 'Xie xie',
    items: [
      food('row-na-szechwan', 'Szechwan Beef Noodle', 'The signature dish: beef, chile oil, a long noodle. Tips ×1.3 for 3 min.', 24, 1.3, 1, 180, '🍜', 'SIGNATURE'),
      food('row-na-pho', 'Special Combination Pho', 'Rare beef, brisket and tripe in clear broth. Tips ×1.25 for 2 min.', 25, 1.25, 1, 120, '🍜'),
      food('row-na-wonton', 'Hong Kong Won Ton Noodle', 'Shrimp wontons in a light broth. Sprint +15% for 2 min.', 21, 1, 1.15, 120, '🍜'),
      food('row-na-dandan', 'Dan Dan Noodle', 'Sesame, chile and minced pork. Sprint +10% for 90 s.', 19, 1, 1.1, 90, '🍜', 'LOU’S PICK'),
      food('row-na-mala', 'Mala Crispy Beef', 'Crisp beef in numbing pepper. Tips ×1.3 for 3 min.', 29, 1.3, 1, 180, '🥩'),
      food('row-na-xlb', 'Xiao Long Bao (6)', 'Six soup dumplings. Lou burns his tongue. Tips ×1.15 for 90 s.', 16, 1.15, 1, 90, '🥟'),
    ],
  },
];

/** The tenants in sign order: the Grand Canal's blade signs cycle through this list (grandVenetian.ts builds its sign atlas from it). */
export const GCS_TENANTS: string[] = DEFS.map((d) => d.tenant);

/** The shop behind the n-th painted front (the signs cycle through the tenants, so each has several doors). */
export const GCS_SHOPS: GcsShop[] = DEFS.map((d) => ({ id: d.id, label: d.title, hint: d.hint }));

/** Restaurant Row in door order, north to south along the lobby's Strip wall (the sign atlas follows this list). */
export const RESTAURANT_ROW: Array<GcsShop & { tenant: string }> = ROW_DEFS.map((d) => ({ tenant: d.tenant, id: d.id, label: d.title, hint: d.hint }));

for (const d of [...DEFS, ...ROW_DEFS]) CATALOGS[d.id] = { title: d.title, sub: d.sub, greeting: d.greeting, bye: d.bye, items: d.items };
