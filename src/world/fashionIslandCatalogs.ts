import { CATALOGS } from '../shopCatalogs';
import { item } from './northFrontCatalogs';

/*
 * Menus for the ten shops of the Fashion Show mall's shop island (fashionMallIsland.ts): Drybar, Hammer Made, Hollister, Lip Lab By Bite, Shiekh,
 * Soma Intimates, Steve Madden, The Goldsmith, True Religion and Tuscany Jewelers. All ten are on the official directory (fslv.com): Hammer Made is
 * listed as men's clothing; Lip Lab mixes custom lip color (the lip gloss experience is advertised at $10); The Goldsmith makes custom gold and diamond
 * jewelry and grills; Tuscany sells Italian 10K and 14K gold, diamond engagement rings, sterling silver and men's jewelry. Prices are rounded; things
 * Lou can buy are collectibles with a degen badge, a few are wearable, socks give a short sprint.
 */

const gear = (id: string, cat: string, name: string, desc: string, price: number, degen: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, degen }, price === 0 ? 'FREE' : tag);
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const sprint = (id: string, cat: string, name: string, desc: string, price: number, icon: string) => item(id, cat, name, desc, price, { speed: 1.1, secs: 90, icon });

Object.assign(CATALOGS, {
  'fm4-drybar': {
    title: 'Drybar',
    sub: 'Fashion Show • Blowouts, no cuts, no color • Yellow dryers and a lot of mirrors',
    greeting: 'Hi! Straight Up or Mai Tai? The menu is all blowouts and it is a long menu. Lou’s fur would take a while.',
    bye: 'Stay bouncy',
    items: [
      gear('db-blowout', 'Services', 'Straight Up Blowout', 'Smooth, sleek, a little glossy. Forty-five minutes in a yellow chair. Collectible.', 55, [3, 'Blowout Cat'], 'SIGNATURE'),
      gear('db-spray', 'Products', 'Dry Shampoo', 'A can that smells like a spa. Collectible.', 26, [2, 'Dry Cat']),
      gear('db-brush', 'Products', 'Round Brush', 'A big round brush with a yellow handle. Lou eyes it. Collectible.', 28, [2, 'Brush Cat']),
      gear('db-mimosa', 'Services', 'Complimentary Mimosa', 'Free while you wait, no tip needed for the juice. Collectible.', 0, [2, 'Bubbly Cat']),
    ],
  },
  'fm4-hammermade': {
    title: 'Hammer Made',
    sub: 'Fashion Show • Men’s clothing • Dress shirts, ties and tailoring',
    greeting: 'Good afternoon. The shirts are cut slim. The jackets are not made for a cat, but Lou can try.',
    bye: 'Look sharp',
    items: [
      gear('hm2-shirt', 'Apparel', 'Dress Shirt', 'Crisp, slim, a color called Ocean. Collectible.', 95, [4, 'Sharp Cat']),
      gear('hm2-blazer', 'Apparel', 'Wool Blazer', 'Half-lined, sharp shoulders. The sleeves are very long. Collectible.', 240, [5, 'Blazer Cat']),
      wear('hm2-bowtie', 'Accessories', 'Silk Bow Tie', 'Already tied. Lou wears it.', 45, 'bowtie'),
      gear('hm2-square', 'Accessories', 'Pocket Square', 'A folded square for a pocket Lou does not have. Collectible.', 20, [2, 'Square Cat']),
    ],
  },
  'fm4-hollister': {
    title: 'Hollister',
    sub: 'Fashion Show • Southern California surf style • Graphic tees, ripped jeans and a seagull',
    greeting: 'Hey! The vibe is beach. The lighting is not. Everything with a seagull is on the left.',
    bye: 'Catch you on the next wave',
    items: [
      gear('ho-tee', 'Apparel', 'Seagull Graphic Tee', 'A faded tee with a small seagull. Collectible.', 30, [3, 'Surf Cat']),
      gear('ho-jeans', 'Apparel', 'Ripped Jeans', 'Pre-torn, so Lou does not have to. Collectible.', 60, [3, 'Ripped Cat']),
      gear('ho-hoodie', 'Apparel', 'Beach Hoodie', 'Soft inside, sandy outside. Collectible.', 55, [4, 'Sand Cat']),
      gear('ho-cologne', 'Fragrance', 'Wave Body Spray', 'Smells like a different coast. Collectible.', 30, [2, 'Wave Cat']),
    ],
  },
  'fm4-liplab': {
    title: 'Lip Lab By Bite',
    sub: 'Fashion Show • Custom lip color, mixed while you watch • Lipstick, gloss, balm or cheek stick',
    greeting: 'Welcome to the lab! Pick a color, pick a finish, pick a scent. We mix it and you leave with your own shade.',
    bye: 'Pout on',
    items: [
      gear('ll-gloss', 'Experience', 'Custom Lip Gloss', 'The lab’s entry experience, advertised at ten dollars. Mixed to your color. Collectible.', 10, [2, 'Gloss Cat'], 'THE $10 ONE'),
      gear('ll-lipstick', 'Experience', 'Custom Lipstick', 'Pick the shade, pick the finish, name the tube. Collectible.', 20, [3, 'Lipstick Cat']),
      gear('ll-cheek', 'Experience', 'Custom Cheek Stick', 'A stick of color for the cheeks. Collectible.', 20, [3, 'Blush Cat']),
      gear('ll-balm', 'Experience', 'Custom Lip Balm', 'A clear balm in a flavor Lou chose. Tuna was not an option. Collectible.', 12, [2, 'Balm Cat']),
    ],
  },
  'fm4-shiekh': {
    title: 'Shiekh',
    sub: 'Fashion Show • Sneakers, streetwear and a wall of boxes',
    greeting: 'What’s up! Sneakers are on the wall. Size runs are in the back. Everything is on rotation.',
    bye: 'Stay fresh',
    items: [
      gear('sk-runners', 'Footwear', 'Retro Runners', 'A chunky pair in white and gray, laced up tight. Collectible.', 120, [4, 'Sneaker Cat']),
      gear('sk-slides', 'Footwear', 'Pool Slides', 'Slides with a thick strap. Lou loves the sound. Collectible.', 35, [2, 'Slide Cat']),
      wear('sk-shades', 'Accessories', 'Wraparound Shades', 'Dark, shiny, and a little too small for the nose. Lou wears them.', 15, 'cheap-shades'),
      sprint('sk-socks', 'Footwear', 'Crew Socks 3-Pack', 'White, high, a little fast. Sprint +10% for 90 s.', 15, '🧦'),
    ],
  },
  'fm4-soma': {
    title: 'Soma Intimates',
    sub: 'Fashion Show • Pajamas, robes and loungewear • Cool Nights for the desert',
    greeting: 'Hello! Pajamas are on the left. Robes are on the right. Lou has been looking at the robes.',
    bye: 'Sleep well',
    items: [
      gear('so-pajamas', 'Sleepwear', 'Cool Nights Pajama Set', 'Cooling fabric, a button-down top. Perfect for a hot hotel. Collectible.', 65, [4, 'Sleepy Cat'], 'COOL NIGHTS'),
      gear('so-robe', 'Sleepwear', 'Plush Robe', 'Soft, long, a sash. The sleeves are a tunnel. Collectible.', 70, [4, 'Robe Cat']),
      gear('so-slippers', 'Sleepwear', 'Cozy Slippers', 'Fuzzy, four of them would help. Collectible.', 25, [2, 'Slipper Cat']),
      gear('so-mask', 'Sleepwear', 'Silk Sleep Mask', 'Blocks the Strip. Almost. Collectible.', 18, [2, 'Dark Room Cat']),
    ],
  },
  'fm4-stevemadden': {
    title: 'Steve Madden',
    sub: 'Fashion Show • Platform sneakers, boots, heels and little bags',
    greeting: 'Hi! Everything is a little taller than it looks. The platforms are the point.',
    bye: 'Walk loud',
    items: [
      gear('sm-platform', 'Footwear', 'Chunky Platform Sneakers', 'White, thick, a lot of sole. Collectible.', 100, [4, 'Platform Cat']),
      gear('sm-boots', 'Footwear', 'Lug-Sole Boots', 'Black, laced, built for stairs. Collectible.', 140, [5, 'Boot Cat']),
      gear('sm-bag', 'Accessories', 'Mini Crossbody Bag', 'A small bag with a gold chain. Fits a snack. Collectible.', 70, [3, 'Mini Bag Cat']),
      gear('sm-slides', 'Footwear', 'Fur Slides', 'Soft, loud and bright. Lou approves. Collectible.', 60, [3, 'Fluffy Cat']),
    ],
  },
  'fm4-goldsmith': {
    title: 'The Goldsmith',
    sub: 'Fashion Show • Custom gold and diamond jewelry • Grills made while you wait • Watches',
    greeting: 'Welcome to the showroom. Custom grills, chains, pendants. Tell us the idea, we do the iced part.',
    bye: 'Shine on',
    items: [
      gear('gs-grill', 'Custom', 'Custom Gold Grill', 'A gold grill cast to your bite. Lou does not need teeth for this. Collectible.', 400, [6, 'Grill Cat'], 'MADE TO ORDER'),
      wear('gs-cuban', 'Chains', 'Gold Cuban Chain', 'A heavy gold link, hand-polished. Lou wears it.', 600, 'gold-chain'),
      wear('gs-collar', 'Chains', 'Iced-Out Pendant Collar', 'A diamond collar to wear on a night out. Lou wears it.', 1800, 'diamond-collar', 'ICED'),
      gear('gs-ring', 'Jewelry', 'Pinky Ring', 'A flat gold square with one small diamond. Collectible.', 350, [4, 'Pinky Cat']),
    ],
  },
  'fm4-truereligion': {
    title: 'True Religion',
    sub: 'Fashion Show • Premium denim, the horseshoe and heavy stitching',
    greeting: 'Hey. Denim is on the left. The stitching is the point. It is loud on purpose.',
    bye: 'Wear it loud',
    items: [
      gear('tr-jeans', 'Denim', 'Ricky Straight Jeans', 'Heavy stitching, a horseshoe on the pocket. Collectible.', 170, [5, 'Horseshoe Cat'], 'THE HORSESHOE'),
      gear('tr-tee', 'Apparel', 'Horseshoe Logo Tee', 'Black cotton, a big silver horseshoe. Collectible.', 70, [3, 'Logo Cat']),
      gear('tr-hoodie', 'Apparel', 'Big T Hoodie', 'Thick fleece with a stitched T on the back. Collectible.', 120, [4, 'Big T Cat']),
      wear('tr-cap', 'Accessories', 'Trucker Hat', 'A mesh-back hat with a small horseshoe. Lou wears it.', 50, 'trucker-hat'),
    ],
  },
  'fm4-tuscany': {
    title: 'Tuscany Jewelers',
    sub: 'Fashion Show • Italian 10K and 14K gold • Diamond engagement rings • Sterling silver • Men’s jewelry',
    greeting: 'Welcome! The gold is Italian. The prices are on the tags. The cat may not touch the glass.',
    bye: 'Congratulations, whoever it is',
    items: [
      wear('tj-chain', 'Gold', 'Italian 14K Gold Chain', 'A solid, bright chain made in Italy. Lou wears it.', 450, 'gold-chain', 'ITALIAN GOLD'),
      gear('tj-ring', 'Diamonds', 'Diamond Engagement Ring', 'A round stone on a gold band. Lou does not say who it is for. Collectible.', 2400, [7, 'Ring Cat']),
      gear('tj-silver', 'Silver', 'Sterling Silver Bracelet', 'A little links bracelet. The clasp is the hard part. Collectible.', 85, [3, 'Silver Cat']),
      gear('tj-cuban', 'Men’s', 'Cuban Link Bracelet', 'A thick gold bracelet, a heavy clasp. Collectible.', 320, [4, 'Cuban Cat']),
    ],
  },
});
