import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus and shelves for the Fashion Show mall's walk-in floor (fashionShowMall.ts): the south-wall tenants, the cart kiosks and the
 * food court counters. Prices are rounded 2026 mall prices; the effects are cat logic (collectibles pay out degen points).
 */

Object.assign(CATALOGS, {
  'fm-sephora': {
    title: 'Sephora',
    sub: 'Fashion Show • Beauty • Perfume • Testers on every shelf',
    greeting: 'Welcome in! Testers are for trying, Lou, not for licking.',
    bye: 'See you soon',
    items: [
      item('sp-lip', 'Beauty', 'Rose Lip Gloss', 'Sticky, shiny, smells like a candy store. Collectible.', 24, { collect: true, degen: [4, 'Glossy Lou'] }),
      item('sp-perfume', 'Fragrance', 'Mini Perfume Set', 'Five tiny bottles and a very confused cat. Collectible.', 48, { collect: true, degen: [6, 'Fragrant Lou'] }, 'GIFT SET'),
      item('sp-mask', 'Beauty', 'Overnight Face Mask', 'Lou naps in it anyway. Collectible.', 32, { collect: true, degen: [4, 'Beauty Sleep'] }),
    ],
  },
  'fm-apple': {
    title: 'Apple',
    sub: 'Fashion Show • Genius Bar • Tables of devices nobody is allowed to lick',
    greeting: 'Hi! The cat can look at the cases, not the iPads.',
    bye: 'Have a great day',
    items: [
      item('ap-case', 'Accessories', 'Silicone Phone Case', 'Soft-touch, midnight blue. Collectible.', 49, { collect: true, degen: [5, 'Case Closed'] }),
      item('ap-cable', 'Accessories', 'Charging Cable', 'A white cable, the right length for chewing. Collectible.', 19, { collect: true, degen: [3, 'Fully Charged'] }),
      item('ap-earbuds', 'Audio', 'Wireless Earbuds', 'Lou hears the can opener from one room away. Collectible.', 129, { collect: true, degen: [8, 'Pod Cat'] }, 'ICON'),
    ],
  },
  'fm-nike': {
    title: 'Nike',
    sub: 'Fashion Show • Running shoes, jerseys and a wall of colorways',
    greeting: 'Just try them on. Four paws, four sizes.',
    bye: 'Run safe',
    items: [
      item('nk-sneak', 'Shoes', 'Cushioned Runners', 'A bright pair, one for every paw. Collectible.', 130, { collect: true, degen: [8, 'Sneaker Cat'] }),
      item('nk-socks', 'Apparel', 'Crew Sock 3-Pack', 'Lou only wears the left one. Collectible.', 18, { collect: true, degen: [3, 'Sock Cat'] }),
      item('nk-bottle', 'Merch', 'Swoosh Water Bottle', 'Insulated and slightly too big. Sprint +10% for 90 s.', 28, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },
  'fm-sunglass': {
    title: 'Sunglass Hut',
    sub: 'Fashion Show • Mall kiosk • Shades for every kind of sunburn',
    greeting: 'Try the aviators. Everyone looks like a movie star in the mirror.',
    bye: 'Stay shady',
    items: [
      item('sg-avi', 'Eyewear', 'Aviator Shades', 'Gold frame, green lens. Collectible.', 165, { collect: true, degen: [8, 'Top Gun Cat'] }, 'ICON'),
      item('sg-wayfarer', 'Eyewear', 'Black Wayfarers', 'The ones every tourist buys at the airport. Collectible.', 145, { collect: true, degen: [6, 'Shady Lou'] }),
      item('sg-cloth', 'Merch', 'Lens Cloth', 'Free with any pair. Collectible.', 0, { collect: true, degen: [2, 'Clean Sweep'] }, 'FREE'),
    ],
  },
  'fm-panda': {
    title: 'Panda Express',
    sub: 'Fashion Show food court • Orange chicken, chow mein, a fortune cookie',
    greeting: 'Hi! One entrée or two? The orange chicken is hot.',
    bye: 'Enjoy',
    items: [
      food('pe-orange', 'Orange Chicken Bowl', 'Sticky, sweet, a little tangy. Tips ×1.3 for 2 min.', 12, 1.3, 1, 120, '🍊', 'LOU’S PICK'),
      food('pe-chowmein', 'Chow Mein Plate', 'Noodles and cabbage with a side of rice. Sprint +15% for 2 min.', 11, 1, 1.15, 120, '🍜'),
      item('pe-cookie', 'Snacks', 'Fortune Cookie', 'It says: you will find a cigarette soon. Collectible.', 0, { collect: true, degen: [2, 'Fortune Cat'] }, 'FREE'),
    ],
  },
  'fm-sbarro': {
    title: 'Sbarro',
    sub: 'Fashion Show food court • New York–style slices, always warm',
    greeting: 'What can I get you? A slice is the size of your head.',
    bye: 'Buon appetito',
    items: [
      food('sb2-pepperoni', 'Pepperoni Slice', 'A big triangle with orange grease on the tip. Tips ×1.25 for 2 min.', 7, 1.25, 1, 120, '🍕', 'HOUSE'),
      food('sb2-stromboli', 'Stromboli', 'Folded, baked, filled to the edge. Tips ×1.3 for 2 min.', 11, 1.3, 1, 120, '🥟'),
      drink('sb2-soda', 'Fountain Soda', 'A big cup, the free refills are on the honor system. Sprint +10% for 90 s.', 3, 0, { speed: 1.1, secs: 90, icon: '🥤' }),
    ],
  },
  'fm-cinnabon': {
    title: 'Cinnabon',
    sub: 'Fashion Show food court • Warm cinnamon rolls, the smell reaches the Strip',
    greeting: 'Hi, sweet cat! The rolls just came out.',
    bye: 'Take two napkins',
    items: [
      food('cn-classic', 'Classic Roll', 'A fist of warm dough and frosting. Sprint +20% for 2 min.', 7, 1, 1.2, 120, '🥐', 'HOUSE'),
      food('cn-bites', 'BonBites', 'A bag of little cinnamon bites. Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🍥'),
      drink('cn-coffee', 'Hot Coffee', 'Large, black, and a little weak. Sprint +10% for 2 min.', 3, 0, { speed: 1.1, secs: 120, icon: '☕' }),
    ],
  },
  'fm-aunties': {
    title: 'Auntie Anne’s',
    sub: 'Fashion Show food court • Hand-rolled pretzels, salted and buttery',
    greeting: 'Hi! Salt, cinnamon or both?',
    bye: 'Bye now',
    items: [
      food('aa-pretzel', 'Original Pretzel', 'Warm, buttered, salted. Tips ×1.2 for 2 min.', 5, 1.2, 1, 120, '🥨', 'HOUSE'),
      food('aa-nuggets', 'Pretzel Nuggets', 'A bucket of bite-size ones. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🧂'),
      drink('aa-lemonade', 'Frozen Lemonade', 'An ice-cold brain freeze. Sprint +10% for 90 s.', 5, 0, { speed: 1.1, secs: 90, icon: '🍋' }),
    ],
  },
  'fm-charleys': {
    title: 'Charley’s Philly Steaks',
    sub: 'Fashion Show food court • Cheesesteaks off the grill, fresh-cut fries, lemonade',
    greeting: 'Hey, cat! Everything on it? The grill is hot.',
    bye: 'Go get a napkin',
    items: [
      food('ch-steak', 'Cheesesteak', 'Chopped beef, onions and melted cheese on a long roll. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🥖', 'HOUSE'),
      food('ch-chicken', 'Chicken Philly', 'Grilled chicken, peppers, white American. Sprint +15% for 2 min.', 12, 1, 1.15, 120, '🍗'),
      food('ch-fries', 'Fresh-Cut Fries', 'Skin-on, salty, a bucket of them. Tips ×1.2 for 90 s.', 6, 1.2, 1, 90, '🍟'),
      drink('ch-lemonade', 'Fresh Lemonade', 'Pressed to order, very sour. Sprint +10% for 90 s.', 5, 0, { speed: 1.1, secs: 90, icon: '🍋' }),
    ],
  },
  'fm-jamba': {
    title: 'Jamba',
    sub: 'Fashion Show food court • Smoothies, juices and boosts, blended loud',
    greeting: 'Hi! One large? We can add a boost for free (it is not free).',
    bye: 'Stay blended',
    items: [
      drink('jb-strawberry', 'Strawberry Whirl', 'Strawberries, banana, a lot of ice. Sprint +15% for 2 min.', 8, 0, { speed: 1.15, secs: 120, icon: '🍓' }, 'LOU’S PICK'),
      drink('jb-mango', 'Mango-a-go-go', 'Thick, orange and cold enough to hurt. Sprint +10% for 2 min.', 8, 0, { speed: 1.1, secs: 120, icon: '🥭' }),
      drink('jb-greens', 'Greens ’n Ginger', 'Tastes like a lawn. Lou says it works. Sprint +20% for 90 s.', 9, 0, { speed: 1.2, secs: 90, icon: '🥬' }),
      food('jb-oatmeal', 'Apple Cinnamon Oatmeal', 'A warm cup that tastes like breakfast. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🥣'),
    ],
  },
  'fm-lululemon': {
    title: 'lululemon',
    sub: 'Fashion Show • Yoga pants, belt bags and a stretchy everything',
    greeting: 'Welcome in! Feel free to stretch. The cat is already stretching.',
    bye: 'Namaste',
    items: [
      item('ll-leggings', 'Apparel', 'Align Leggings', 'Buttery soft, not made for tails. Collectible.', 98, { collect: true, degen: [6, 'Downward Cat'] }),
      item('ll-belt', 'Accessories', 'Everywhere Belt Bag', 'Holds one cigarette and a lighter. Collectible.', 38, { collect: true, degen: [4, 'Hands-Free Lou'] }),
      item('ll-bottle', 'Merch', 'Insulated Water Bottle', 'Keeps ice for a day. Sprint +10% for 90 s.', 48, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },
  'fm-uniqlo': {
    title: 'UNIQLO',
    sub: 'Fashion Show • Heattech, fleece, tees and a wall of folded color',
    greeting: 'Welcome! Everything is folded, please do not nap on the stacks.',
    bye: 'Thank you',
    items: [
      item('uq-tee', 'Apparel', 'Supima Crew Tee', 'A white tee, soft, a bargain. Collectible.', 20, { collect: true, degen: [3, 'Basic Cat'] }),
      item('uq-fleece', 'Apparel', 'Fleece Pullover', 'Warm enough for a casino air conditioner. Collectible.', 40, { collect: true, degen: [5, 'Fuzzy Lou'] }),
      item('uq-heat', 'Apparel', 'Heattech Socks', 'Four-pack, mismatched on purpose. Sprint +10% for 90 s.', 12, { speed: 1.1, secs: 90, icon: '🧦' }),
    ],
  },
  'fm-aritzia': {
    title: 'Aritzia',
    sub: 'Fashion Show • Cozy sweats, blazers and a very calm soundtrack',
    greeting: 'Hi there! Let me know if you want a room. Lou may have the big one.',
    bye: 'See you soon',
    items: [
      item('ar-sweat', 'Apparel', 'Cozy Fleece Sweatpants', 'Wide-leg, extremely soft. Collectible.', 98, { collect: true, degen: [6, 'Couch Cat'] }),
      item('ar-blazer', 'Apparel', 'Oversized Blazer', 'Looks like a boss, fits like a cave. Collectible.', 178, { collect: true, degen: [8, 'Boardroom Lou'] }, 'ICON'),
      item('ar-tote', 'Accessories', 'Canvas Tote', 'Holds a can of tuna and some regrets. Collectible.', 38, { collect: true, degen: [4, 'Tote Cat'] }),
    ],
  },
  'fm-zara': {
    title: 'Zara',
    sub: 'Fashion Show • Fast fashion, loud music, a long fitting line',
    greeting: 'Hello. New arrivals are on the left. The fitting rooms are full.',
    bye: 'Thank you',
    items: [
      item('zr-jacket', 'Apparel', 'Faux Leather Jacket', 'Black, boxy, a little too cool. Collectible.', 90, { collect: true, degen: [6, 'Biker Cat'] }),
      item('zr-scarf', 'Accessories', 'Silk Scarf', 'Printed like a casino carpet. Collectible.', 30, { collect: true, degen: [4, 'Scarf Face'] }),
      item('zr-perfume', 'Fragrance', 'Mini Eau de Parfum', 'Smells like an expensive hallway. Collectible.', 25, { collect: true, degen: [3, 'Perfume Cat'] }),
    ],
  },
  'fm-hm': {
    title: 'H&M',
    sub: 'Fashion Show • Basics, bargains and a clearance rack nobody finishes',
    greeting: 'Hi! The sale rack is at the back. Everything is sale.',
    bye: 'Thanks for shopping',
    items: [
      item('hm-hoodie', 'Apparel', 'Cotton Hoodie', 'Gray, oversized, just right for a nap. Collectible.', 30, { collect: true, degen: [4, 'Hoodie Cat'] }),
      item('hm-cap', 'Accessories', 'Dad Cap', 'Fits behind the ears. Collectible.', 13, { collect: true, degen: [3, 'Capped Lou'] }),
      item('hm-socks', 'Apparel', '7-Pack Socks', 'Seven chances to lose one. Sprint +10% for 90 s.', 10, { speed: 1.1, secs: 90, icon: '🧦' }),
    ],
  },
  'fm-kors': {
    title: 'Michael Kors',
    sub: 'Fashion Show • Handbags, watches and a great deal of gold-tone logo',
    greeting: 'Welcome in! Everything with the logo on it is on the left. Everything.',
    bye: 'Thank you, darling',
    items: [
      item('mk-tote', 'Handbags', 'Jet Set Travel Tote', 'Saffiano leather, a gold zipper pull and room for one cat. Collectible.', 298, { collect: true, degen: [7, 'Jet Set Lou'] }),
      item('mk-watch', 'Watches', 'Gold-Tone Chronograph', 'Heavy, shiny and loud, a whole lot of watch for one paw. Collectible.', 275, { collect: true, degen: [8, 'Gold Paw'] }, 'ICON'),
      item('mk-wallet', 'Accessories', 'Logo Zip Wallet', 'Brown monogram, holds a lighter and a lot of receipts. Collectible.', 128, { collect: true, degen: [5, 'Monogram Cat'] }),
      item('mk-shades', 'Eyewear', 'Oversized Sunglasses', 'Big enough to hide behind at noon on a Strip sidewalk. Sprint +10% for 90 s.', 165, { speed: 1.1, secs: 90, icon: '🕶' }),
    ],
  },
  'fm-coach': {
    title: 'Coach',
    sub: 'Fashion Show • Leather bags, wallets and a wall of little charms',
    greeting: 'Hello! The Tabby is by the window. Yes, we know.',
    bye: 'Take care',
    items: [
      item('cch-tabby', 'Handbags', 'Tabby Shoulder Bag', 'Named for a tabby, carried like a prize. Collectible.', 395, { collect: true, degen: [9, 'Tabby on a Tabby'] }, 'LOU’S PICK'),
      item('cch-case', 'Accessories', 'Signature Card Case', 'Fits a license, a casino card and no cigarettes. Collectible.', 85, { collect: true, degen: [4, 'Card-Carrying Cat'] }),
      item('cch-charm', 'Accessories', 'Leather Bag Charm', 'A small leather cat face for a zipper pull. Collectible.', 65, { collect: true, degen: [4, 'Charmed Lou'] }),
      item('cch-gloves', 'Apparel', 'Leather Gloves', 'Soft lining, no claw holes. Yet. Tips ×1.1 for 2 min.', 128, { tip: 1.1, secs: 120, icon: '🧤' }),
    ],
  },
  'fm-kate-spade': {
    title: 'Kate Spade',
    sub: 'Fashion Show • Pink, polka dots and a tiny gold spade on everything',
    greeting: 'Hi there! Everything is pink. You will get used to it.',
    bye: 'Have a bright day',
    items: [
      item('ksp-tote', 'Handbags', 'Spade Charm Tote', 'Pink, polka-dot, big enough for a snack and a plan. Collectible.', 198, { collect: true, degen: [6, 'Spade Cat'] }),
      item('ksp-purse', 'Accessories', 'Cat Face Coin Purse', 'A tiny cat with a zipper for a mouth. Collectible.', 45, { collect: true, degen: [4, 'Purrse'] }),
      item('ksp-umbrella', 'Accessories', 'Polka-Dot Umbrella', 'For the one rainy day of the year. Collectible.', 78, { collect: true, degen: [4, 'Dot Cat'] }),
      item('ksp-studs', 'Jewelry', 'Spade Stud Earrings', 'Little gold spades, one for each ear. Collectible.', 58, { collect: true, degen: [3, 'Ace of Spades'] }),
      item('ksp-flats', 'Shoes', 'Ballet Flats', 'Soft soles, quiet steps. Sprint +10% for 90 s.', 98, { speed: 1.1, secs: 90, icon: '🩰' }),
    ],
  },
  'fm-swarovski': {
    title: 'Swarovski',
    sub: 'Fashion Show • Crystal figurines, jewelry and a ceiling full of sparkle',
    greeting: 'Welcome! Please look with your eyes. The swans are very breakable.',
    bye: 'Sparkle on',
    items: [
      item('swk-swan', 'Figurines', 'Crystal Swan Figurine', 'The classic: a clear crystal swan one swat from the floor. Collectible.', 199, { collect: true, degen: [8, 'Crystal Clear'] }, 'ICON'),
      item('swk-cat', 'Figurines', 'Crystal Cat Figurine', 'A little crystal cat that looks nothing like Lou. He disagrees. Collectible.', 149, { collect: true, degen: [6, 'Crystal Kitty'] }),
      item('swk-bracelet', 'Jewelry', 'Tennis Bracelet', 'A row of clear stones, cold on the wrist. Collectible.', 279, { collect: true, degen: [8, 'Ice Cold Paw'] }),
      item('swk-clip', 'Jewelry', 'Sparkle Hair Clip', 'Throws tiny lights across the ceiling for the cat to chase. Collectible.', 59, { collect: true, degen: [3, 'Chasing Sparkle'] }),
      item('swk-cloth', 'Care', 'Polishing Cloth', 'Free with anything crystal. Collectible.', 0, { collect: true, degen: [2, 'Spotless'] }, 'FREE'),
    ],
  },
  'fm-phone': {
    title: 'Phone Cases',
    sub: 'Fashion Show • Mall kiosk • Cases, cables and a screen protector guy',
    greeting: 'Hey! Need a case? We do screens, too. Sit still, Lou.',
    bye: 'Stay protected',
    items: [
      item('pc-case', 'Accessories', 'Cat-Ear Phone Case', 'Two little ears on the corner. Collectible.', 25, { collect: true, degen: [4, 'Case of the Cat'] }),
      item('pc-screen', 'Accessories', 'Screen Protector', 'Installed while you wait, with a lot of bubbles. Collectible.', 15, { collect: true, degen: [3, 'Bubble Free'] }),
      item('pc-cable', 'Accessories', 'Braided Charging Cable', 'Rainbow, six feet, chewable. Collectible.', 12, { collect: true, degen: [3, 'Fully Charged'] }),
    ],
  },
  'fm-gifts': {
    title: 'Mall Gifts',
    sub: 'Fashion Show • Mall kiosk • Magnets, mugs and a snow globe of the Strip',
    greeting: 'Welcome! Everything says Las Vegas on it. Everything.',
    bye: 'Enjoy Vegas',
    items: [
      item('mg-magnet', 'Souvenirs', 'Strip Fridge Magnet', 'A tiny sign that says WELCOME. Collectible.', 8, { collect: true, degen: [2, 'Magnet Cat'] }),
      item('mg-mug', 'Souvenirs', 'Dice Coffee Mug', 'Two dice on a mug. Collectible.', 16, { collect: true, degen: [3, 'Lucky Mug'] }),
      item('mg-globe', 'Souvenirs', 'Strip Snow Globe', 'It snows on the Bellagio. Collectible.', 24, { collect: true, degen: [5, 'Snow Globe Lou'] }, 'ICON'),
    ],
  },
  'fm-watch': {
    title: 'Watch Repair',
    sub: 'Fashion Show • Mall kiosk • Batteries, bands and one very patient man',
    greeting: 'Battery? Band? Give me five minutes and a magnifier.',
    bye: 'Tick tock',
    items: [
      item('wr-battery', 'Repairs', 'Watch Battery Swap', 'Five minutes and a little tool. Collectible.', 15, { collect: true, degen: [3, 'Right on Time'] }),
      item('wr-band', 'Accessories', 'Leather Watch Band', 'Brown, stitched, replaces the one Lou chewed. Collectible.', 35, { collect: true, degen: [4, 'Band Cat'] }),
      item('wr-watch', 'Accessories', 'Quartz Dress Watch', 'Gold-tone, a bargain. Collectible.', 65, { collect: true, degen: [6, 'Golden Hour'] }, 'ICON'),
    ],
  },
});
