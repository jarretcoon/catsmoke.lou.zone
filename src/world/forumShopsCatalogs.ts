import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Forum Shops' Roman street (grandCaesars.ts, north-b): one per arched front. Each storefront has a gilt name
 * plate (the TENANTS list there) and a door in a solid wall, so each one answers F at its door with its own menu in the shared
 * shop dialog (abcShop.ts). Prices are rounded 2026 Strip prices; effects are cat logic (souvenirs count as collectibles,
 * restaurants buff tips and sprint). Casa Fuente and Bucherer already have menus in caesarsCatalogs.ts and are reused.
 */

/** Item ids are prefixed `frm-` so none can collide with another shop's (the souvenir counts are keyed by id). */
const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id: `frm-${id}`, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen: [number, string], tag?: string) => item(id, cat, name, desc, price, { collect: true, degen }, tag);

const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });

/** One retail front: [id, category, name, description, price, degen points, degen title, tag?] per souvenir. */
type Souvenir = [string, string, string, string, number, number, string, string?];
const shop = (title: string, sub: string, greeting: string, bye: string, goods: Souvenir[]): ShopCatalog =>
  cat(title, sub, greeting, bye, goods.map(([id, c, name, desc, price, pts, tt, tag]) => keep(id, c, name, `${desc} Collectible.`, price, [pts, tt], tag)));

const FORUM_CATALOGS: Record<string, ShopCatalog> = {
  'forum-louis-vuitton': shop('Louis Vuitton', 'Monogram trunks and travel goods • The Forum Shops', 'Bonjour. The trunks in the window are older than the casino. Lou has been asked not to sit on them.', 'Au revoir', [
    ['lv-tote', 'Bags', 'Neverfull Tote (Monogram)', 'Canvas and leather, large enough to carry Lou. He has checked.', 2030, 26, 'Monogram Cat', 'ICON'],
    ['lv-duffle', 'Luggage', 'Keepall Travel Duffle', 'The weekend bag of a person with a private plane.', 2650, 28, 'Jet Set Cat'],
    ['lv-wallet', 'Small Leather', 'Zippy Wallet', 'It holds every chip Lou has not won.', 1250, 18, 'Wallet Watcher'],
  ]),
  'forum-gucci': shop('Gucci', 'Italian leather, loafers and the double G • The Forum Shops', 'Buonasera. Everything on the shelves is green, red or gold, and so is the carpet.', 'Ciao', [
    ['gu-loafer', 'Shoes', 'Horsebit Loafer', 'Black leather with a gold bit. Lou wears one on each ear.', 890, 22, 'Loafer Lover', 'ICON'],
    ['gu-marmont', 'Bags', 'GG Marmont Shoulder Bag', 'Quilted, with the gold GG. It rattles with loose change from the fountain.', 2600, 28, 'Double G'],
    ['gu-belt', 'Accessories', 'GG Belt', 'Wide enough to go round Lou twice.', 520, 14, 'Belt Cat'],
  ]),
  'forum-fendi': shop('Fendi', 'Roman fur, baguettes and the double F • The Forum Shops', 'Benvenuto. Please admire the Baguette from where you stand.', 'Arrivederci', [
    ['fe-baguette', 'Bags', 'Baguette Bag', 'Small, sequined, tucked under the arm like bread. Lou tries to eat it.', 3500, 28, 'Baguette Cat', 'ICON'],
    ['fe-peekaboo', 'Bags', 'Peekaboo Handbag', 'Opens like a book of secrets. Lou hides in it for a minute.', 3950, 30, 'Peekaboo'],
    ['fe-scarf', 'Accessories', 'FF Logo Silk Scarf', 'Lou wears it as a cape for a short, proud walk.', 450, 12, 'Cape Cat'],
  ]),
  'forum-versace': shop('Versace', 'Medusa, Greek key and gold on everything • The Forum Shops', 'Welcome to Versace. The lights are gold and so is the rest of the room.', 'Ciao, bella', [
    ['ve-belt', 'Accessories', 'Medusa Biggie Belt', 'A gold Medusa head the size of a saucer.', 595, 16, 'Medusa Cat', 'ICON'],
    ['ve-shirt', 'Clothing', 'Barocco Silk Shirt', 'Gold chains printed on silk. Subtle only to the blind.', 1150, 20, 'Baroque Cat'],
    ['ve-sneaker', 'Shoes', 'Greca Sneakers', 'A Greek key border, a very white sole.', 795, 16, 'Sneakerhead'],
  ]),
  'forum-christian-audigier': shop('Christian Audigier', 'Ed Hardy graphics, rhinestones and everything loud • The Forum Shops', 'Yo! Everything here has a skull, a tiger or a rhinestone. Usually all three.', 'Stay loud', [
    ['ca-skull', 'Clothing', 'Rhinestone Skull Tee', 'A skull, a rose and four thousand crystals. Lou shines under the lights.', 145, 12, 'Skull Cat', 'LOU’S PICK'],
    ['ca-trucker', 'Hats', 'Tiger Trucker Hat', 'Mesh back, foil tiger on the front. Too big for Lou, which he allows.', 75, 8, 'Trucker Cat'],
    ['ca-belt', 'Accessories', 'Crystal Studded Belt', 'Heavy, flashy, a loud buckle.', 120, 10, 'Studded'],
  ]),
  'forum-apple': shop('Apple', 'iPhone, iPad, Watch and AirPods • The Forum Shops', 'Welcome to the Apple Store. The tables are maple and the staff are in blue.', 'Have a great day', [
    ['ap-iphone', 'Phones', 'iPhone Pro', 'The camera is the size of a coaster. Lou takes forty photos of a pigeon.', 1099, 24, 'Early Adopter', 'ICON'],
    ['ap-airpods', 'Audio', 'AirPods Pro', 'Lou’s ears do not fit. He wears one as a hat.', 249, 12, 'Noise Cancelled'],
    ['ap-watch', 'Wearables', 'Apple Watch Series', 'It counts steps. Lou’s count is mostly zero, then a burst.', 399, 14, 'Step Counter'],
  ]),
  'forum-donald-j-pliner': shop('Donald J Pliner', 'Italian shoes, boots and handbags • The Forum Shops', 'Welcome to Pliner. The shoes are Italian, the leather is soft and the seats are soft too.', 'Walk well', [
    ['pl-boot', 'Shoes', 'Suede Ankle Boot', 'A cushion on the sole and a buckle on the side. Lou kneads it.', 495, 16, 'Boot Cat', 'LOU’S PICK'],
    ['pl-sandal', 'Shoes', 'Metallic Leather Sandal', 'A gold strap and a good heel.', 365, 12, 'Gold Strap'],
    ['pl-bag', 'Bags', 'Soft Leather Hobo', 'Slouchy, roomy, and it smells of leather. Lou approves.', 495, 14, 'Hobo Cat'],
  ]),
  'forum-7-for-all-mankind': shop('7 For All Mankind', 'Premium denim • The Forum Shops', 'Hi! Jeans are by size on the left wall, by mood on the right.', 'Thanks!', [
    ['sev-jeans', 'Denim', 'Slim Straight Jeans', 'A dark wash, a back pocket with stitched wings. Lou wears one leg as a scarf.', 228, 12, 'Denim Cat', 'ICON'],
    ['sev-jacket', 'Denim', 'Trucker Denim Jacket', 'A little worn, a little pricey.', 248, 12, 'Trucker Cat'],
    ['sev-tee', 'Clothing', 'Seven Logo Tee', 'Cotton, a small 7 on the chest.', 98, 8, 'Seven'],
  ]),
  'forum-cheesecake-factory': cat('The Cheesecake Factory', 'Thirty-odd cheesecakes and a menu like a novel • The Forum Shops', 'Welcome! Your table is ready, and so is the menu: all thirty pages of it.', 'Save room for cake', [
    food('ch-avocado', 'Avocado Egg Rolls', 'Crisp, cool, dipped in tamarind-cashew sauce. Tips ×1.25 for 2 min.', 16, 1.25, 1, 120, '🥑'),
    food('ch-madeira', 'Chicken Madeira', 'Mushrooms, mozzarella and a gold sauce. Tips ×1.35 for 3 min.', 28, 1.35, 1, 180, '🍗', 'LOU’S PICK'),
    item('ch-cake', 'Dessert', 'Original Cheesecake', 'A tall slice with a whipped-cream crown. Sprint +25% for 90 s.', 11, { speed: 1.25, secs: 90, icon: '🍰' }, 'SIGNATURE'),
    drink('ch-lemonade', 'Fresh Strawberry Lemonade', 'Pink and cold, with real fruit. 🍹 for 90 s.', 8, 90),
  ]),
  'forum-mephisto': shop('Mephisto', 'French walking shoes • The Forum Shops', 'Bonjour. These shoes take you ten miles and ask nothing back.', 'À bientôt', [
    ['me-allrounder', 'Shoes', 'Allrounder Walking Shoe', 'Air-bag heel, soft leather. The kind of shoe Lou would wear on his Strip walk.', 320, 14, 'Walker', 'LOU’S PICK'],
    ['me-sandal', 'Shoes', 'Comfort Sandal', 'A cork bed and a gentle strap.', 280, 12, 'Comfort Cat'],
    ['me-care', 'Care', 'Leather Care Kit', 'Cream, brush and a cloth. Lou licks the cream.', 22, 6, 'Shine Cat'],
  ]),
  'forum-la-martina': shop('La Martina', 'Polo and Argentine leather • The Forum Shops', 'Bienvenido. The ponies on the wall are stuffed. Lou is told not to stalk them.', 'Hasta luego', [
    ['lm-polo', 'Clothing', 'Polo Shirt', 'A pique knit with a small stitched rider. Lou wears it on his tail.', 145, 12, 'Polo Cat', 'ICON'],
    ['lm-bag', 'Bags', 'Argentina Leather Duffle', 'Saddle leather in a weekend bag. It smells like a stable.', 395, 16, 'Gaucho'],
    ['lm-key', 'Accessories', 'Polo Mallet Keychain', 'A small mallet. Lou bats a bottle cap with it.', 65, 8, 'Mallet Cat'],
  ]),
  'forum-longchamp': shop('Longchamp', 'Le Pliage and French leather • The Forum Shops', 'Bonjour. The Pliage folds flat and unfolds into a bag; Lou likes the folding.', 'Bonne journée', [
    ['lc-pliage', 'Bags', 'Le Pliage Tote', 'Nylon, folding, a leather flap. The one everyone carries.', 145, 12, 'Pliage Cat', 'ICON'],
    ['lc-roseau', 'Bags', 'Roseau Handbag', 'Leather with a bamboo-style clasp.', 1050, 22, 'Roseau'],
    ['lc-pouch', 'Small Leather', 'Le Pliage Pouch', 'A small pouch, a big zip. Lou sleeps in the large one.', 65, 8, 'Pouch Cat'],
  ]),
  'forum-custo-barcelona': shop('Custo Barcelona', 'Barcelona prints and graphic knits • The Forum Shops', 'Hola! Every shirt is a small mural from Barcelona. The tags are in three languages.', 'Adéu', [
    ['cu-tee', 'Clothing', 'Graphic Print T-Shirt', 'Neon shapes on soft cotton. Lou wears it with his usual dignity.', 120, 10, 'Print Cat', 'LOU’S PICK'],
    ['cu-dress', 'Clothing', 'Printed Jersey Dress', 'Bold, fast and flowing.', 260, 14, 'Barcelona'],
    ['cu-scarf', 'Accessories', 'Printed Silk Scarf', 'A square of loud colour.', 150, 10, 'Scarf Cat'],
  ]),
  'forum-carolina-herrera': shop('CH Carolina Herrera', 'Perfume, evening wear and the high-heel bottle • The Forum Shops', 'Buenas tardes. The white shirts are folded like paper, and so is the staff’s smile.', 'Hasta luego', [
    ['ch-goodgirl', 'Perfume', 'Good Girl Eau de Parfum', 'The bottle is a stiletto. Lou sniffs, sneezes and approves.', 135, 14, 'Stiletto Cat', 'ICON'],
    ['ch-blouse', 'Clothing', 'Silk Pussy-Bow Blouse', 'A ribbon at the neck. Lou stares at the bow.', 495, 16, 'Silk Cat'],
    ['ch-clutch', 'Bags', 'Evening Clutch', 'Small, structured, exactly one chip wide.', 395, 14, 'Clutch Cat'],
  ]),
  'forum-chrome-hearts': shop('Chrome Hearts', 'Silver, leather and dagger crosses • The Forum Shops', 'Welcome. Everything is handmade in silver in Hollywood; the door is heavy for a reason.', 'Later', [
    ['hh-cross', 'Jewelry', 'Silver Cross Pendant', 'Heavy sterling with a fleur on each arm. Lou wears it around his neck.', 890, 24, 'Dagger Cat', 'ICON'],
    ['hh-ring', 'Jewelry', 'Dagger Ring', 'A silver blade for a finger. Lou’s claws are jealous.', 650, 20, 'Sharp'],
    ['hh-hat', 'Hats', 'Leather Trucker Cap', 'Black leather and silver crosses.', 325, 14, 'Black Cat'],
  ]),
  'forum-coach': shop('Coach', 'American leather and the Tabby bag • The Forum Shops', 'Welcome to Coach. Yes, there is a bag called the Tabby. Lou has been told.', 'Thanks for stopping by', [
    ['co-tabby', 'Bags', 'Tabby Shoulder Bag', 'A bag named for his kind. Lou is flattered and a little insulted.', 450, 22, 'Tabby Cat', 'LOU’S PICK'],
    ['co-wallet', 'Small Leather', 'Zip Wallet', 'Pebbled leather with a brass pull.', 198, 12, 'Wallet Cat'],
    ['co-charm', 'Accessories', 'Bag Charm', 'A little leather cat to hang on a bag. He eyes it for a while.', 85, 8, 'Charm Cat'],
  ]),
  'forum-brooks-brothers': shop('Brooks Brothers', 'American clothing since 1818 • The Forum Shops', 'Good afternoon. Oxford cloth is by the window and navy blazers fill the back wall.', 'Good day', [
    ['bb-oxford', 'Clothing', 'Button-Down Oxford Shirt', 'White, pressed, and ironed flat. Lou lies on it and wrinkles it.', 98, 10, 'Oxford Cat', 'ICON'],
    ['bb-blazer', 'Clothing', 'Navy Blazer', 'Gold buttons, a quiet fit. Lou wears the sleeve as a tunnel.', 498, 16, 'Blazer Cat'],
    ['bb-tie', 'Accessories', 'Repp Stripe Tie', 'Silk, in club stripes.', 89, 8, 'Tie Cat'],
  ]),
  'forum-sushi-roku': cat('Sushi Roku', 'Japanese kitchen and sushi bar • The Forum Shops', 'Irasshaimase! The bar seats nine. Lou sits where the fish is.', 'Arigato', [
    food('sr-crispy', 'Spicy Tuna Crispy Rice', 'Crunchy rice, tuna, jalapeño. Tips ×1.3 for 3 min.', 19, 1.3, 1, 180, '🍣', 'LOU’S PICK'),
    food('sr-shrimp', 'Rock Shrimp Tempura', 'Light batter, creamy spice. Tips ×1.25 for 2 min.', 22, 1.25, 1, 120, '🍤'),
    food('sr-omakase', 'Chef’s Nigiri Plate', 'Eight pieces from the case. Sprint +20% for 2 min.', 48, 1, 1.2, 120, '🍱', 'WHALE'),
    drink('sr-sake', 'Cold Sake', 'A small glass of Junmai. 🍹 for 2 min.', 16, 120),
  ]),
  'forum-kate-spade': shop('Kate Spade New York', 'Bright bags, polka dots and cats • The Forum Shops', 'Hi! The walls are pink, the bags are bright, and yes, we do have cats on things.', 'Bye for now', [
    ['ks-bag', 'Bags', 'Spade Flower Crossbody', 'A pop of colour. Lou sits in the open one.', 398, 18, 'Spade Cat', 'ICON'],
    ['ks-wallet', 'Small Leather', 'Cat-Face Wallet', 'Pink, with whiskers and a little bow. Lou checks the mirror.', 128, 12, 'Whisker Wallet', 'LOU’S PICK'],
    ['ks-umbrella', 'Accessories', 'Polka Dot Umbrella', 'Lou stands under it and does not get wet.', 68, 8, 'Dot Cat'],
  ]),
  'forum-true-food-kitchen': cat('True Food Kitchen', 'Seasonal bowls and green drinks • The Forum Shops', 'Welcome! Everything here is fresh, grown, or at least very green.', 'Eat well', [
    food('tf-bowl', 'Ancient Grains Bowl', 'Quinoa, avocado, roasted vegetables. Tips ×1.2 for 2 min.', 19, 1.2, 1, 120, '🥗', 'LOU’S PICK'),
    food('tf-squash', 'Spaghetti Squash Casserole', 'Baked, cheesy and strange. Tips ×1.25 for 2 min.', 18, 1.25, 1, 120, '🍝'),
    food('tf-burger', 'Turkey Burger', 'Lean, on a whole-grain bun. Sprint +15% for 90 s.', 20, 1, 1.15, 90, '🍔'),
    drink('tf-kale', 'Kale Aid', 'A green juice that tastes of lawn. Lou likes it. 🍹 for 90 s.', 9, 90),
  ]),
  'forum-spago': cat('Spago', 'Wolfgang Puck’s original Strip table • The Forum Shops', 'Welcome to Spago. The pizza oven is the loudest thing in the room.', 'Thank you, come again', [
    food('sp-salmon', 'Smoked Salmon Pizza', 'The original: dill cream, red onion, caviar. Tips ×1.35 for 3 min.', 28, 1.35, 1, 180, '🍕', 'SIGNATURE'),
    food('sp-tuna', 'Spicy Tuna Cones', 'Sesame cones, minced tuna, chive. Tips ×1.3 for 2 min.', 24, 1.3, 1, 120, '🍣'),
    food('sp-schnitzel', 'Wiener Schnitzel', 'Veal, breaded and fried, with cucumber salad. Sprint +20% for 2 min.', 52, 1, 1.2, 120, '🥩', 'LOU’S PICK'),
    drink('sp-bellini', 'Peach Bellini', 'Sparkling and pale. 🍹 for 2 min.', 18, 120),
  ]),
  'forum-dior': shop('Dior', 'Paris couture, the Lady Dior and J’adore • The Forum Shops', 'Bonjour. The bags are on podiums and the sales staff glide.', 'Au revoir', [
    ['di-lady', 'Bags', 'Lady Dior Bag', 'Cannage quilting, gold letters hanging from the handle. Lou counts the letters.', 6400, 34, 'Lady Dior Cat', 'ICON'],
    ['di-tote', 'Bags', 'Book Tote', 'A canvas giant embroidered all over. It has room for a cat and a book.', 3500, 28, 'Book Cat'],
    ['di-jadore', 'Perfume', 'J’adore Eau de Parfum', 'A golden amphora of flowers. Lou sneezes politely.', 185, 14, 'Amphora'],
  ]),
  'forum-armani-exchange': shop('A|X Armani Exchange', 'Logo tees, jeans and jackets • The Forum Shops', 'Welcome! The music is loud and the shirts say Armani on them somewhere.', 'Thanks!', [
    ['ax-tee', 'Clothing', 'Eagle Logo Tee', 'A black tee with a big eagle. Lou finds it big on him.', 55, 8, 'Eagle Cat', 'LOU’S PICK'],
    ['ax-jeans', 'Denim', 'Slim Fit Jeans', 'A dark wash with a leather patch.', 120, 10, 'Denim Cat'],
    ['ax-bomber', 'Clothing', 'Nylon Bomber Jacket', 'A zip, ribbed cuffs, a silver logo.', 230, 12, 'Bomber Cat'],
  ]),
  'forum-bvlgari': shop('Bvlgari', 'Roman jewelry, serpents and watches • The Forum Shops', 'Benvenuti. The cases are lit like small stages; please admire without touching.', 'Arrivederci', [
    ['bv-serpenti', 'Jewelry', 'Serpenti Forever Bracelet', 'A gold snake that coils around the wrist. Lou watches it carefully.', 4900, 32, 'Serpenti Cat', 'ICON'],
    ['bv-bzero', 'Jewelry', 'B.zero1 Ring', 'Four bands of gold, built like a Colosseum.', 1500, 22, 'Colosseum Ring'],
    ['bv-bag', 'Bags', 'Serpenti Forever Bag', 'Gold clasp with an enamel snake head. Lou does not trust it.', 2950, 26, 'Snake Bag'],
  ]),
  'forum-swarovski': shop('Swarovski', 'Crystal jewelry and figurines • The Forum Shops', 'Welcome! The whole store sparkles; the swans are in the window.', 'Sparkle on', [
    ['sw-cat', 'Figurines', 'Crystal Cat Figurine', 'A small crystal cat in a sitting pose. Lou walks around it, twice, and does not trust it.', 180, 18, 'Crystal Cat', 'LOU’S PICK'],
    ['sw-tennis', 'Jewelry', 'Tennis Bracelet', 'A line of clear stones. A little too good to be real, which is the point.', 265, 14, 'Tennis'],
    ['sw-swan', 'Figurines', 'Crystal Swan', 'The classic. Lou taps it with one paw and winces.', 150, 12, 'Swan Cat'],
  ]),
};

/**
 * The 27 fronts of the Forum Shops street, by the name on the gilt plate (TENANTS in grandCaesars.ts): the F spot's label, its
 * menu and what it sells in a few words. Casa Fuente and Bucherer reuse the menus Caesars' Strip windows already have.
 */
export const FORUM_FRONTS: Record<string, { label: string; catalog: string; hint: string }> = {
  'LOUIS VUITTON': { label: 'Louis Vuitton', catalog: 'forum-louis-vuitton', hint: 'monogram bags and trunks (👜)' },
  GUCCI: { label: 'Gucci', catalog: 'forum-gucci', hint: 'loafers, bags and belts (👞)' },
  FENDI: { label: 'Fendi', catalog: 'forum-fendi', hint: 'the Baguette and the double F (👜)' },
  VERSACE: { label: 'Versace', catalog: 'forum-versace', hint: 'Medusa and gold prints (✨)' },
  'CHRISTIAN AUDIGIER': { label: 'Christian Audigier', catalog: 'forum-christian-audigier', hint: 'loud rhinestone tees (💀)' },
  APPLE: { label: 'Apple', catalog: 'forum-apple', hint: 'iPhone, AirPods and Watch (📱)' },
  'DONALD J PLINER': { label: 'Donald J Pliner', catalog: 'forum-donald-j-pliner', hint: 'Italian shoes and boots (👢)' },
  '7 FOR ALL MANKIND': { label: '7 For All Mankind', catalog: 'forum-7-for-all-mankind', hint: 'premium denim (👖)' },
  'THE CHEESECAKE FACTORY': { label: 'The Cheesecake Factory', catalog: 'forum-cheesecake-factory', hint: 'a thirty-page menu and cheesecake (🍰)' },
  MEPHISTO: { label: 'Mephisto', catalog: 'forum-mephisto', hint: 'French walking shoes (👟)' },
  'LA MARTINA': { label: 'La Martina', catalog: 'forum-la-martina', hint: 'polo shirts and leather (🏇)' },
  'CASA FUENTE': { label: 'Casa Fuente', catalog: 'casa-fuente', hint: 'cigars and a humidor lounge (🚬)' },
  LONGCHAMP: { label: 'Longchamp', catalog: 'forum-longchamp', hint: 'Le Pliage and French leather (👜)' },
  'CUSTO BARCELONA': { label: 'Custo Barcelona', catalog: 'forum-custo-barcelona', hint: 'Barcelona prints (🎨)' },
  'CH CAROLINA HERRERA': { label: 'CH Carolina Herrera', catalog: 'forum-carolina-herrera', hint: 'perfume and silk blouses (🌹)' },
  'CHROME HEARTS': { label: 'Chrome Hearts', catalog: 'forum-chrome-hearts', hint: 'silver crosses and leather (🗡️)' },
  COACH: { label: 'Coach', catalog: 'forum-coach', hint: 'the Tabby bag (👜)' },
  'BROOKS BROTHERS': { label: 'Brooks Brothers', catalog: 'forum-brooks-brothers', hint: 'oxfords and navy blazers (👔)' },
  'SUSHI ROKU': { label: 'Sushi Roku', catalog: 'forum-sushi-roku', hint: 'sushi bar and crispy rice (🍣)' },
  'KATE SPADE': { label: 'Kate Spade New York', catalog: 'forum-kate-spade', hint: 'bright bags and a cat wallet (🎀)' },
  'TRUE FOOD KITCHEN': { label: 'True Food Kitchen', catalog: 'forum-true-food-kitchen', hint: 'grain bowls and green juice (🥗)' },
  BUCHERER: { label: 'Bucherer 1888', catalog: 'bucherer', hint: 'Swiss watches (⌚)' },
  SPAGO: { label: 'Spago', catalog: 'forum-spago', hint: 'smoked salmon pizza (🍕)' },
  DIOR: { label: 'Dior', catalog: 'forum-dior', hint: 'the Lady Dior and J’adore (👜)' },
  'ARMANI EXCHANGE': { label: 'A|X Armani Exchange', catalog: 'forum-armani-exchange', hint: 'logo tees and jeans (👕)' },
  BVLGARI: { label: 'Bvlgari', catalog: 'forum-bvlgari', hint: 'Serpenti jewelry (💍)' },
  SWAROVSKI: { label: 'Swarovski', catalog: 'forum-swarovski', hint: 'crystal figurines and jewelry (💎)' },
};

Object.assign(CATALOGS, FORUM_CATALOGS);
