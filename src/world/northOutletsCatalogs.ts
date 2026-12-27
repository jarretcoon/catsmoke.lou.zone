import { CATALOGS } from '../shopCatalogs';
import type { AbcItem, ShopCatalog } from '../abcShop';
import { OUTLET, food, keep, run, wear } from './southOutletsCatalogs';

/*
 * The shops of the Las Vegas North Premium Outlets (districts/heroNorthOutlets.district.ts): what F opens at each front. The names both malls have sell the
 * same things at both; the rest are here. Same dialog and economy as every other shop.
 */
const MALL = 'Las Vegas North Premium Outlets';
/** What each shop is about: under its title, and the hint at its door. */
export const NORTH_HINTS: Record<string, string> = {};
const NORTH: Record<string, ShopCatalog> = {};
const shop = (key: string, title: string, what: string, greeting: string, bye: string, ...items: AbcItem[]): void => {
  NORTH_HINTS[key] = what;
  NORTH[`north-${key}`] = { title, sub: `${MALL} • ${what}`, greeting, bye, items };
};

for (const key of ['nike', 'adidas', 'skechers', 'famous', 'levis', 'banana', 'guess', 'madden', 'calvin', 'tommy', 'polo', 'eagle', 'truereligion', 'shoepalace', 'vans', 'converse', 'newbalance', 'underarmour', 'gap', 'samsonite', 'coach', 'kors', 'columbia', 'northface', 'puma', 'crocs', 'lids', 'clarks', 'perfumania', 'viva']) {
  const c = OUTLET[`outlet-${key}`];
  const what = c.sub.split(' • ')[1];
  shop(key, c.title, what, c.greeting, c.bye, ...c.items);
}

// around the south court
shop('purple', 'Purple', 'mattresses with a grid', 'Lie down. Everybody lies down.', 'Sleep on it', keep('pur-pillow', 'Bed', 'Grid Pillow', 'Kneaded for an hour before use.', 48, [6, 'Purple Reign'], 'LOU’S PICK'));
shop('whale', 'Vineyard Vines', 'the smiling whale', 'Every day should feel this good.', 'Anchors aweigh', keep('whl-tee', 'Apparel', 'Whale Pocket Tee', 'He thinks it is a very fat fish.', 24, [5, 'Catch of the Day']));
shop('brooks', 'Brooks Brothers Factory', 'suits since 1818', 'A forty short? Shorter?', 'Good day, sir', keep('bro-tie', 'Apparel', 'Striped Silk Tie', 'Worn once, caught twice.', 34, [6, 'Cat in a Tie']));
shop('shake', 'Shake Shack', 'burgers and frozen custard', 'Order for LOU!', 'Your buzzer is buzzing', food('sha-burger', 'ShackBurger', 'Soft bun, sharp cheese, no crumbs left.', 8, 1.35, 180, '🍔', 'LOU’S PICK'), food('sha-custard', 'Vanilla Shake', 'So thick he stood on it.', 7, 1.25, 120, '🥤'), food('sha-fries', 'Crinkle Fries', 'Batted across the table, then eaten.', 4, 1.15, 120, '🍟'));
shop('sunglass', 'Sunglass Hut', 'it is very bright out', 'Those are very you.', 'Stay shady', wear('sun-shade', 'Black Sunglasses', 'Nobody can tell where he is looking.', 58, 'cheap-shades'));
shop('chipotle', 'Chipotle', 'burritos', 'Guac is extra. Is that OK?', 'Next!', food('chi-burrito', 'Chicken Burrito', 'The size of his leg. Of all his legs.', 12, 1.4, 240, '🌯'), food('chi-guac', 'Chips and Guac', 'It was extra. It was OK.', 6, 1.2, 120, '🥑'));
shop('cosmetics', 'The Cosmetics Company Store', 'last year’s colors', 'Let me match your fur.', 'Gorgeous', keep('cos-kohl', 'Beauty', 'Cat-Eye Pencil', 'He came with it built in.', 14, [6, 'Winged']));
shop('inspire', 'Inspire Me', 'signs with sayings', 'Live! Laugh! Lou!', 'Be you', keep('ins-sign', 'Home', 'Wooden Sign: NAP MORE', 'Good advice, badly painted.', 12, [4, 'Nap More']));
shop('whbm', 'White House Black Market', 'black, white, and that is all', 'We only carry two colors.', 'See you in either', keep('whb-scarf', 'Apparel', 'Two-Tone Scarf', 'Shows fur in both halves.', 26));
shop('bunny', 'Psycho Bunny', 'a rabbit with crossbones', 'Yes, the rabbit is supposed to look like that.', 'Hop along', keep('bun-polo', 'Apparel', 'Skull Rabbit Polo', 'Lou would like a word with the rabbit.', 46, [6, 'Bunny Business']));
shop('oliver', 'Oliver Peoples', 'very quiet eyeglasses', 'These are from the seventies. So is the price.', 'Look well', keep('oli-frame', 'Eyewear', 'Tortoiseshell Frames', 'No lenses. All character.', 88, [7, 'Reads Menus']));

// Skechers' and Welcome to Las Vegas's block
shop('welcomegift', 'Welcome to Las Vegas Gifts', 'everything with the sign on it', 'Four T-shirts, twenty dollars!', 'What happens here!', keep('wel-globe', 'Gifts', 'Snow Globe of the Strip', 'It has never snowed like that.', 9, [5, 'Snowed In'], 'LOU’S PICK'), keep('wel-tee', 'Gifts', 'Four T-Shirts for $20', 'One for each leg.', 20, [4, 'Matching Set']));
shop('kay', 'Kay Jewelers Outlet', 'every kiss', 'Looking for somebody special?', 'She’ll love it', keep('kay-tag', 'Jewelry', 'Diamond Name Tag', 'LOU, in very small diamonds.', 240, [15, 'Iced Out'], 'BLING'));
shop('perfume4u', 'Perfumes 4U', 'smells, by the shelf', 'You wear something already? Tuna?', 'Smell you later', keep('p4u-tester', 'Fragrance', 'Bag of Testers', 'One of them is lamp oil.', 10, [3, 'Top Notes']));
shop('lovisa', 'Lovisa', 'earrings by the hundred', 'Piercing’s free with two pairs.', 'Sparkle!', keep('lov-hoop', 'Jewelry', 'Tiny Gold Hoop', 'Left ear. Pirate rules.', 11, [6, 'Pirate Cat']));
shop('heydude', 'HEYDUDE', 'shoes that weigh nothing', 'Hey, dude.', 'Later, dude', run('hey-loaf', 'Shoes', 'Featherweight Loafers', 'He forgot he had them on. So did they.', 32, 1.14, 240, '👞'));
shop('hurley', 'Hurley', 'surf shorts, 270 miles from surf', 'Waves are flat today. And every day.', 'Hang ten', keep('hur-short', 'Apparel', 'Board Shorts', 'Worn to the lazy river.', 24, [4, 'Surf’s Down']));
shop('boxlunch', 'BoxLunch', 'cartoons on everything', 'Every ten dollars feeds somebody.', 'Thank you for the meals', keep('box-mug', 'Gifts', 'A Mug With a Cat on It', 'Not him. He checked.', 15, [5, 'Good Deed']));
shop('hoka', 'HOKA', 'very tall soles', 'They look like that on purpose.', 'Fly', run('hok-cloud', 'Shoes', 'Marshmallow Runners', 'Two inches of foam under every paw.', 96, 1.28, 180, '👟', 'FASTEST HERE'));
shop('asics', 'ASICS', 'runners’ runners', 'What is your weekly mileage?', 'Good stride', run('asi-gel', 'Shoes', 'Gel Trainers', 'The stripes cross. He does not get it.', 54, 1.2, 240, '👟'));
shop('zales', 'Zales Outlet', 'the diamond store', 'It’s a real diamond. It’s just shy.', 'Forever', keep('zal-ring', 'Jewelry', 'Promise Ring', 'Promised to himself.', 110, [9, 'Self Partnered']));
shop('rebag', 'Rebag', 'bags that had a life before', 'This one belonged to somebody who won big.', 'Until resale', keep('reb-bag', 'Bags', 'Pre-Loved Handbag', 'Still smells of somebody’s dog.', 190, [10, 'Second Paw']));
shop('claires', 'Claire’s', 'glitter', 'OMG, hi!', 'Byeee', wear('cla-heart', 'Heart Sunglasses', 'Pink. He owns it.', 9, 'cheap-shades'), keep('cla-bow', 'Jewelry', 'Glitter Bow', 'It lasted a block.', 5, [4, 'Bow Tied']));
shop('brics', 'Bric’s Milano', 'Italian suitcases', 'Feel the leather trim.', 'Buon viaggio', keep('bri-case', 'Luggage', 'Olive Weekender', 'He got in. It suits him.', 130, [7, 'Weekender']));
shop('ramyun', 'Ramyun Cafe', 'instant noodles, done properly', 'Pick a pack, push the button.', 'Slurp loud', food('ram-bowl', 'Spicy Ramyun', 'He cried. It was the broth.', 9, 1.4, 180, '🍜'), food('ram-egg', 'With an Egg', 'The best part, and he knows it.', 2, 1.1, 120, '🥚'));
shop('maje', 'maje', 'Paris, on sale', 'Bonjour. It is final sale.', 'À bientôt', keep('maj-jacket', 'Apparel', 'Tweed Jacket', 'Tweed is just a wall of thread.', 98, [8, 'Très Chat']));
shop('starbucks', 'Starbucks', 'coffee before the shoes', 'Name for the cup?', 'LOW? Order for LOW?', run('sbx-cold', 'Drinks', 'Cold Brew', 'The cup says LOW. Everything is fast now.', 5, 1.3, 120, '☕', 'HURRY'), food('sbx-pop', 'Cake Pop', 'One bite. Stick kept.', 4, 1.1, 60, '🍭'));
shop('johnston', 'Johnston & Murphy', 'shoes for meetings', 'What time is the meeting?', 'Good meeting', run('joh-oxford', 'Shoes', 'Brown Oxfords', 'He clicks when he walks now.', 74, 1.1, 300, '👞'));
shop('zwilling', 'ZWILLING', 'knives and pans', 'Careful, that is sharp. …So are you.', 'Mind the edge', keep('zwi-pan', 'Kitchen', 'Little Frying Pan', 'One shrimp at a time.', 38, [4, 'Shrimp Chef']));
shop('reyn', 'Reyn Spooner', 'the original aloha shirt', 'Aloha! Wrinkles are fine.', 'Mahalo', keep('rey-aloha', 'Apparel', 'Aloha Shirt', 'Two hundred hibiscus, one cat.', 44, [7, 'Aloha Lou'], 'LOU’S PICK'));
shop('oakley', 'Oakley Vault', 'shades that wrap round', 'Try the mirrored ones.', 'Keep it sideways', wear('oak-wrap', 'Mirrored Wraps', 'He can see himself in himself.', 64, 'cheap-shades'));
shop('ax', 'A|X Armani Exchange', 'black T-shirts', 'It is black, but it is this season’s black.', 'Ciao', keep('axx-tee', 'Apparel', 'Black Logo Tee', 'Every hair shows. Every one.', 30, [5, 'Club Ready']));
shop('lululemon', 'lululemon', 'pants that stretch', 'What’s your practice?', 'Namaste', run('lul-legging', 'Training', 'Very Stretchy Leggings', 'He was already this stretchy.', 58, 1.22, 180, '🧘'), keep('lul-mat', 'Training', 'Yoga Mat', 'Clawed in an L-shape. Perfect.', 42, [6, 'Downward Cat'], 'LOU’S PICK'));
shop('chicos', 'Chico’s Outlet', 'jackets with big buttons', 'That is slimming on you.', 'Come back, hon', keep('chi-bangle', 'Jewelry', 'Six Loud Bangles', 'No bird was caught that day.', 18));
shop('kipling', 'Kipling', 'bags with a monkey on them', 'Every bag has a monkey!', 'Bye-bye', keep('kip-monkey', 'Bags', 'The Monkey, No Bag', 'He only wanted the monkey.', 9, [6, 'Monkey Business'], 'LOU’S PICK'));

// the front on the parkway
shop('jd', 'JD Sports', 'shoes on a glowing wall', 'Drop’s at ten.', 'Stay laced', run('jds-air', 'Shoes', 'Bubble-Sole Runners', 'He tried very hard not to pop them.', 105, 1.26, 180, '👟'));
shop('uspa', 'U.S. Polo Assn.', 'the other horse', 'No, the other polo.', 'Giddyup', keep('usp-shirt', 'Apparel', 'Two-Horse Polo', 'One horse more for thirty dollars less.', 16, [4, 'Two Horse Town']));
shop('oshkosh', 'OshKosh B’gosh', 'very small overalls', 'Overalls! Overalls for everybody!', 'B’gosh', keep('osh-overall', 'Kids', 'Hickory-Stripe Overalls', 'Stripes across stripes. He looks like a train.', 22, [8, 'Engineer Lou'], 'LOU’S PICK'));
shop('retro', 'Retro City Games', 'cartridges, tested', 'Did you blow on it?', 'Save often', keep('ret-cart', 'Games', 'A Cartridge, No Label', 'It is a cat game. They are all cat games.', 20, [8, 'Player One']), keep('ret-pad', 'Games', 'Controller With a Long Cord', 'He is only here for the cord.', 15));
shop('dkny', 'DKNY', 'New York, marked down', 'It’s giving subway.', 'Mind the gap', keep('dkn-hat', 'Apparel', 'Black Beanie', 'Ears out, or ears in?', 19));
shop('bringback', 'Bring It Back', 'shirts older than the cashier', 'That one saw the Hacienda come down.', 'Keep it vintage', keep('bri-tee', 'Vintage', 'Faded 1993 Casino Tee', 'From a casino that is a parking lot now.', 35, [9, 'Old Vegas']));

// the block behind the food court
shop('pacsun', 'PacSun', 'jeans that are already tired', 'Vibe’s right?', 'Peace', keep('pac-hood', 'Apparel', 'Sun-Bleached Hoodie', 'New. It looks nine.', 27, [4, 'Golden Hour']));
shop('anntaylor', 'Ann Taylor Factory', 'dressed for the office', 'Interview?', 'You’ve got this', keep('ann-blazer', 'Apparel', 'Navy Blazer', 'He got the job. He did not go.', 49, [6, 'Hired']));
shop('vercini', 'Vercini', 'suits with a shine', 'Prom, wedding, or lounge act?', 'Knock them dead', keep('ver-suit', 'Apparel', 'Sharkskin Suit, Kids’ 2', 'He could open for anybody.', 120, [12, 'Lounge Act'], 'LOU’S PICK'));
shop('racing', 'Racing Miami Las Vegas', 'team caps and pit jackets', 'You here for the Grand Prix?', 'Box, box', keep('rac-jacket', 'Racing', 'Pit Crew Jacket', 'Eleven sponsors. None of them his.', 60, [7, 'Pit Cat']));
shop('vince', 'Vince', 'cashmere in beige', 'It’s oat. The other one is flax.', 'Softly', keep('vin-throw', 'Home', 'Cashmere Throw', 'Kneaded flat in a week.', 140, [8, 'Soft Launch']));
shop('victorias', 'Victoria’s Secret Outlet', 'it is not a secret', 'The bras are over there. The catnip is not.', 'Bye, angel', keep('vic-wing', 'Accessories', 'Paper Angel Wings', 'Two feet of lift, briefly.', 25, [9, 'Fallen Angel']));
shop('luxbeauty', 'Luxury Beauty Store', 'small jars', 'That is for under the eyes.', 'Glow', keep('lux-cream', 'Beauty', 'Caviar Cream', 'He ate it. It was not that kind of caviar.', 70, [6, 'Tastes Expensive']));
shop('occitane', 'L’Occitane', 'lavender and hand cream', 'Give me your hand. …Paw.', 'À la prochaine', keep('occ-cream', 'Beauty', 'Shea Paw Cream', 'Softest beans on the Strip.', 12, [4, 'Soft Beans']));
shop('marc', 'Marc Jacobs', 'THE TOTE BAG', 'It says what it is.', 'THE GOODBYE', keep('mar-tote', 'Bags', 'THE CAT BAG', 'A tote that says what is in it.', 85, [8, 'THE CAT']));
shop('ferragamo', 'Ferragamo', 'the little metal bow', 'Italian. Feel.', 'Arrivederci', run('fer-loafer', 'Shoes', 'Bow Loafers', 'Quiet, quick, expensive.', 160, 1.18, 300, '👞'));
shop('zumiez', 'Zumiez', 'stickers, decks, hoodies', 'Free sticker with anything!', 'Skate safe', keep('zum-sticker', 'Skate', 'Ten Stickers', 'All ten are on the casino door now.', 6, [5, 'Vandal']));
shop('edge', 'EDGE', 'sneakers under blue light', 'Raffle’s Saturday.', 'Stay on it', run('edg-high', 'Shoes', 'Glow-Sole Highs', 'He leaves little green prints.', 78, 1.2, 180, '👟'));
shop('skims', 'SKIMS', 'nine kinds of beige', 'Which nude is he? …Tabby.', 'Snatched', keep('ski-suit', 'Underwear', 'Body Suit', 'Very smooth. He walked sideways.', 48, [6, 'Held In']));
shop('docs', 'Dr. Martens', 'boots with yellow stitches', 'Two weeks to break them in.', 'Stomp', run('doc-boot', 'Shoes', 'Eight-Eye Boots', 'Forty eyes if you count four boots and his.', 92, 1.1, 360, '🥾'));
shop('colehaan', 'Cole Haan', 'sneakers under dress shoes', 'Business on top, running below.', 'Onward', run('col-zero', 'Shoes', 'Dress Sneakers', 'For leaving meetings quickly.', 68, 1.18, 240, '👞'));
shop('on', 'On', 'holes in the soles', 'You run on clouds. Literally, that’s the name.', 'Run on', run('onn-cloud', 'Shoes', 'Swiss Cloud Runners', 'A pebble got in. It lives there.', 99, 1.27, 180, '👟'));
shop('vuori', 'Vuori', 'soft joggers', 'Feel this. No, feel it.', 'Easy', keep('vuo-jogger', 'Apparel', 'Sunday Joggers', 'Not one jog was had.', 58, [5, 'Rest Day']));
shop('wok', 'Kung Pao Wok', 'two items and noodles', 'Sample? Sample? Sample?', 'Next please', food('wok-plate', 'Two-Item Plate', 'Kung pao and kung pao.', 11, 1.35, 180, '🥡'), food('wok-sample', 'Free Sample', 'One toothpick, four visits.', 0, 1.1, 60, '🍢', 'FREE'));
shop('subway', 'Subway', 'by the foot', 'Toasted?', 'Eat fresh', food('sub-tuna', 'Footlong Tuna', 'Hold the bread. Hold the veggies. Hold everything but the tuna.', 9, 1.4, 240, '🥪', 'LOU’S PICK'));
shop('villa', 'Villa Fresh Italian Kitchen', 'slices the size of a cat', 'Grandma or pepperoni?', 'Mangia', food('vil-slice', 'Stromboli', 'A pizza that got shy.', 8, 1.3, 180, '🍕'));
shop('greenleaf', 'Green Leaf’s & Bananas', 'salads and smoothies', 'Something green? …No?', 'Feel good', run('gre-smooth', 'Drinks', 'Banana Smoothie', 'The healthiest thing he did all year.', 7, 1.18, 120, '🍌'));
shop('philly', 'South Philly Cheesesteaks', 'wit or witout', 'Wit?', 'Yo', food('phi-steak', 'Cheesesteak, Wit', 'Dripped on three shops.', 11, 1.4, 180, '🥖'));

// the row behind, with the kiosk
shop('disney', 'Disney Store Outlet', 'mouse things', 'There is a mouse in here? Where?', 'See ya real soon', keep('dis-ears', 'Toys', 'Mouse Ears', 'On a cat. People stopped and stared.', 28, [12, 'Know Your Enemy'], 'LOU’S PICK'));
shop('footlocker', 'Foot Locker', 'shirts like a referee', 'What size, champ?', 'Game on', run('foo-jordan', 'Shoes', 'Red High Tops', 'He dunked a sock.', 115, 1.27, 180, '👟'));
shop('aero', 'Aéropostale', 'hoodies, two for thirty', 'Everything’s sixty off!', 'Later', keep('aer-tee', 'Apparel', 'Number 87 Tee', 'Nobody knows why 87.', 10));
shop('funplus', '101 Fun Plus', 'toys, gadgets, blinking things', 'Push it. It does something.', 'Batteries not included', keep('fun-laser', 'Toys', 'Laser Pointer', 'He knows it is not real. He KNOWS.', 7, [10, 'The Red Dot'], 'LOU’S PICK'), keep('fun-robot', 'Toys', 'Walking Robot Dog', 'It barked once.', 19));
shop('seven', '7 For All Mankind', 'jeans for humans', 'For all mankind. And cats, sure.', 'Seven days a week', keep('sev-jean', 'Denim', 'Bootcut Jeans', 'One leg would do.', 62, [5, 'And One Cat']));
shop('nautica', 'Nautica', 'boats on shirts', 'Sail’s on. Get it?', 'Smooth sailing', keep('nau-wind', 'Apparel', 'Yellow Windbreaker', 'Ready for a storm at the Bellagio.', 33, [5, 'First Mate']));

// the west side
shop('polokids', 'Polo Ralph Lauren Children', 'the small horse, smaller', 'Two T or three T?', 'So cute', keep('pok-sweater', 'Kids', 'Cable-Knit Sweater, 2T', 'It fits like it was made for him.', 32, [7, 'Prep School']));
shop('fabletics', 'Fabletics', 'leggings by subscription', 'It’s twenty-four if you join.', 'See you next month', run('fab-set', 'Training', 'Matching Set', 'He is a VIP member now. Of something.', 24, 1.18, 180, '💪'));
shop('aldo', 'ALDO', 'heels and handbags', 'Buckle or no buckle?', 'Strut', keep('ald-heel', 'Shoes', 'One Silver Heel', 'He carried it home like a fish.', 21, [6, 'Cinder-Lou']));
shop('yurman', 'David Yurman', 'twisted silver', 'The cable is the signature.', 'A pleasure', keep('yur-cable', 'Jewelry', 'Cable Bracelet', 'It is a collar. It is a very nice collar.', 210, [11, 'Collar Up']));
shop('weitzman', 'Stuart Weitzman', 'boots past the knee', 'These come up to here. On you, further.', 'Stand tall', keep('wei-boot', 'Shoes', 'Over-the-Knee Boot', 'He slept in it. One was enough.', 120, [8, 'Puss in Boot'], 'LOU’S PICK'));
shop('etro', 'ETRO', 'paisley', 'It is meant to be a lot.', 'Ciao ciao', keep('etr-robe', 'Apparel', 'Paisley Robe', 'He receives visitors now.', 150, [10, 'Man of the House']));
shop('robertgraham', 'Robert Graham', 'shirts with loud cuffs', 'Turn the cuff. See? A surprise.', 'Be bold', keep('rob-shirt', 'Apparel', 'Shirt With Another Shirt in the Cuffs', 'Two patterns more than anybody needs.', 72, [6, 'Loud Cuffs']));
shop('ugg', 'UGG', 'sheepskin', 'It’s warm in there, isn’t it?', 'Stay cozy', keep('ugg-boot', 'Shoes', 'One Fluffy Boot', 'A bed. It was always a bed.', 60, [9, 'Bed in a Boot'], 'LOU’S PICK'));
shop('sandro', 'SANDRO', 'more Paris, on sale', 'Final sale, again.', 'Adieu', keep('san-knit', 'Apparel', 'Striped Breton Knit', 'Now he only needs a baguette.', 64, [6, 'Le Chat']));
shop('stjohn', 'St. John', 'knits with gold buttons', 'It travels beautifully.', 'Do come again', keep('stj-button', 'Accessories', 'Gold Button', 'It rolls. It rolls so well.', 18, [4, 'Cute as a Button']));
shop('gymboree', 'Gymboree', 'matching everything', 'It comes with the socks!', 'Bye-bye', keep('gym-set', 'Kids', 'Lion Pajamas', 'Finally, the right size of cat.', 20, [6, 'King of Beds']));
shop('lucchese', 'Lucchese Bootmaker', 'cowboy boots from Texas', 'Ostrich, goat or gator?', 'Ride easy', run('luc-boot', 'Shoes', 'Black Goat Boots', 'Two pairs. One horse, borrowed.', 180, 1.16, 420, '🤠', 'LOU’S PICK'), keep('luc-spur', 'Boots', 'Silver Spurs', 'He can no longer sneak.', 40, [8, 'Jingle Jangle']));
shop('popilush', 'Popilush', 'dresses with a secret', 'There’s shapewear built in.', 'Hold it in', keep('pop-dress', 'Apparel', 'Lounge Dress', 'He lounged.', 44));
shop('karl', 'Karl Lagerfeld Paris', 'the man had a cat', 'She was very famous. She had two maids.', 'Meow, darling', keep('kar-cat', 'Merch', 'Choupette Keychain', 'A white cat with her own money. Goals.', 36, [12, 'Old Money'], 'LOU’S PICK'));
shop('perry', 'Perry Ellis', 'linen pants', 'Relaxed fit.', 'Relax', keep('per-linen', 'Apparel', 'Linen Drawstring Pants', 'He pulled the string. That was the end of that.', 28));
shop('swarovski', 'Swarovski', 'a very breakable shop', 'Please don’t… oh no.', 'Mind the shelf!', keep('swa-swan', 'Crystal', 'Crystal Swan', 'It was on the edge. He bought what he knocked over.', 95, [10, 'You Break It']));
shop('tumi', 'TUMI', 'black suitcases', 'It has eleven pockets.', 'Bon voyage', keep('tum-pack', 'Luggage', 'Eleven-Pocket Backpack', 'Eleven lighters, one per pocket.', 145, [7, 'Pocket Full']));
shop('hour', 'Hour Passion', 'watches', 'It is five somewhere. Here, exactly.', 'In good time', keep('hou-watch', 'Accessories', 'Swiss Watch', 'Dinner is at five. He was always right about that.', 175, [8, 'Dinner O’Clock']));
shop('bahama', 'Tommy Bahama Outlet', 'silk shirts and rum weather', 'It’s always the weekend.', 'Relax!', keep('bah-shirt', 'Apparel', 'Silk Palm Shirt', 'Palm trees on it. He tried to climb them.', 55, [6, 'Island Time']));
shop('journeys', 'Journeys', 'shoes with attitude', 'Need a sock with that?', 'Peace out', run('jou-check', 'Shoes', 'Chunky Skate Shoes', 'Bigger than his head.', 44, 1.15, 180, '👟'));
shop('abercrombie', 'Abercrombie & Fitch', 'you can smell it from here', 'Hey! What’s up?', 'Have a good one', keep('abe-moose', 'Apparel', 'Moose Hoodie', 'Smells of 2004.', 36, [5, 'So Loud in Here']));
shop('fragrance', 'The Fragrance Shop', 'spray first, ask later', 'Close your eyes.', 'Lovely', keep('fra-oud', 'Fragrance', 'Oud', 'Smells like a rich couch.', 40, [4, 'Rich Couch']));
shop('annes', 'Auntie Anne’s', 'pretzels, all day', 'Hot ones just came up!', 'Twist and shout', food('ann-pretzel', 'Cinnamon Sugar Pretzel', 'A knot he did not try to untie.', 6, 1.25, 150, '🥨', 'LOU’S PICK'), food('ann-lemon', 'Lemonade', 'His whole face closed.', 4, 1.1, 90, '🍋'));
shop('kalifano', 'Kalifano', 'crystals and minerals', 'This one is good for your aura.', 'Vibrate high', keep('kal-geode', 'Crystals', 'Amethyst Geode', 'A purple cave the size of a cat.', 160, [11, 'Good Aura'], 'LOU’S PICK'));
shop('kate', 'kate spade new york', 'bags shaped like things', 'This one is a taxi. It’s a purse!', 'Live colorfully', keep('kat-cat', 'Bags', 'A Purse Shaped Like a Cat', 'He is not sure how to feel.', 118, [10, 'Clutch'], 'LOU’S PICK'));
shop('diesel', 'DIESEL', 'jeans with a D belt', 'For successful living.', 'Ciao, bello', keep('die-belt', 'Denim', 'Big D Buckle', 'The D is for Dinner.', 50, [6, 'Big D']));
shop('express', 'EXPRESS Factory', 'going-out shirts', 'Going out tonight?', 'Have fun', keep('exp-shirt', 'Apparel', 'Going-Out Shirt', 'Shiny. Regretted by morning.', 26, [5, 'Going Out']));
shop('jcrew', 'J.Crew Factory', 'gingham', 'Everything is sixty off, plus fifteen.', 'Cheers', keep('jcr-roll', 'Apparel', 'Roll-Neck Sweater', 'The neck rolls. So did he.', 34));

// round the north court
shop('saks', 'Saks OFF 5TH', 'last season’s Fifth Avenue', 'Designer’s on the left. Everything’s on the left.', 'Thank you for shopping', keep('sak-gown', 'Apparel', 'Sequin Gown, Marked Down Six Times', 'He shed on it. It is worth more now.', 130, [12, 'Marked Down'], 'LOU’S PICK'), wear('sak-shade', 'Oversized Shades', 'No photographs, please.', 45, 'cheap-shades'));
shop('paige', 'PAIGE', 'soft jeans', 'They’re like pajamas.', 'Bye!', keep('pai-jean', 'Denim', 'Very Soft Jeans', 'Slept in, on principle.', 66));
shop('clarins', 'CLARINS', 'creams', 'You have lovely skin. Under all that.', 'Au revoir', keep('cla-oil', 'Beauty', 'Double Serum', 'His nose has never been so moist.', 38, [4, 'Dewy']));
shop('cheesecake', 'The Cheesecake Factory', 'a menu like a phone book', 'It’s a forty minute wait. …For you, twenty.', 'Don’t forget the leftovers', food('che-original', 'Original Cheesecake', 'A pound of it. No witnesses.', 10, 1.5, 300, '🍰', 'LOU’S PICK'), food('che-bread', 'The Brown Bread', 'Free. He came for the bread.', 0, 1.15, 120, '🍞', 'FREE'), food('che-page', 'Item 212', 'Nobody has read past page nine. He pointed.', 19, 1.45, 240, '🍽️'));
shop('dolce', 'Dolce & Gabbana', 'lace, gold, leopard', 'Is that real leopard? Oh! It’s you.', 'Bellissimo', keep('dol-leopard', 'Apparel', 'Leopard Print Shirt', 'Spots over stripes. Lawless.', 230, [15, 'Big Cat Energy'], 'LOU’S PICK'));
shop('canali', 'Canali', 'Italian tailoring', 'We can take it in. A great deal.', 'Con piacere', keep('can-suit', 'Apparel', 'Made-to-Measure Vest', 'Measured asleep.', 180, [9, 'Bespoke']));
shop('choo', 'JIMMY CHOO', 'heels with crystals', 'Gesundheit.', 'Walk like that', keep('cho-heel', 'Shoes', 'Crystal Pumps', 'Sold as a pair. He wore them as earrings.', 260, [13, 'Bless You']));
shop('allsaints', 'AllSaints', 'black leather', 'It gets better when you ruin it.', 'Stay moody', keep('als-biker', 'Apparel', 'Tiny Biker Jacket', 'Zips everywhere. He is unbearable now.', 170, [14, 'Bad Cat'], 'LOU’S PICK'));
shop('galmar', 'Galmar', 'gold chains', 'How heavy do you want it?', 'Shine', keep('gal-chain', 'Jewelry', 'Cuban Link', 'It walks him.', 220, [13, 'Heavy Neck']));
shop('longchamp', 'Longchamp', 'the bag that folds', 'It folds! Watch!', 'Merci', keep('lon-pliage', 'Bags', 'Folding Tote', 'He folds up too. They understood each other.', 78, [6, 'Folds Flat']));
shop('aritzia', 'Aritzia', 'the big puffer', 'There’s a cafe upstairs. There isn’t? There should be.', 'So good on you', keep('ari-puff', 'Apparel', 'Super Puff', 'He vanished in it for a day.', 150, [9, 'Lost in the Puff']));
shop('varvatos', 'John Varvatos', 'rock and roll boots', 'This one’s been on tour.', 'Encore', keep('var-boot', 'Shoes', 'Worn-In Zip Boots', 'Never seen a stage. Seen several floors.', 130, [8, 'On Tour']));
shop('zadig', 'Zadig & Voltaire', 'skulls on cashmere', 'It is supposed to have holes.', 'Très rock', keep('zad-skull', 'Apparel', 'Skull Sweater', 'It had one hole. It has five.', 90, [7, 'Holy Cashmere']));
shop('theory', 'Theory', 'gray, in theory', 'It’s very clean.', 'In practice, goodbye', keep('the-coat', 'Apparel', 'Charcoal Coat', 'Lint roller sold separately.', 125));
shop('armani', 'Emporio Armani', 'the eagle', 'You have the walk already.', 'Ciao', keep('arm-suit', 'Apparel', 'Midnight Blue Jacket', 'He was let into two clubs in it.', 210, [11, 'On the List']));
shop('tory', 'Tory Burch', 'the round logo', 'That is a T. And another T.', 'Take care', keep('tor-flat', 'Shoes', 'Logo Sandals', 'He bats at the medallion.', 72, [6, 'Double T']));
shop('carolina', 'CH Carolina Herrera', 'red and white', 'The red one. Always the red one.', 'Adiós', keep('car-bag', 'Bags', 'Red Leather Bag', 'It photographs well with him in it.', 160, [8, 'Lady in Red']));
shop('citizen', 'Citizen', 'watches that run on light', 'Never needs a battery.', 'On time', keep('cit-solar', 'Accessories', 'Solar Watch', 'Runs on sun, like he does.', 98, [6, 'Solar Powered']));
shop('fontaine', 'Anne Fontaine', 'white shirts', 'It is a white shirt.', 'It was a white shirt', keep('fon-shirt', 'Apparel', 'A White Shirt', 'White until the parking lot.', 80));
shop('lacoste', 'Lacoste Outlet', 'the crocodile', 'He will not bite.', 'See you later', keep('lac-polo', 'Apparel', 'Crocodile Polo', 'They stared at each other all afternoon.', 48, [7, 'Later, Gator']));
shop('plein', 'Philipp Plein', 'rhinestone skulls', 'Is it too much? It’s too much. Good.', 'Louder', keep('ple-tee', 'Apparel', 'Rhinestone Skull Tee', 'Seen from the freeway.', 190, [12, 'Too Much']));
shop('zimmermann', 'Zimmermann', 'ruffles', 'It moves when you move.', 'Float', keep('zim-ruffle', 'Apparel', 'Ruffled Scarf', 'Attacked at once.', 85));
shop('versace', 'Versace', 'gold on gold', 'Medusa likes you.', 'Grazie', keep('ver-robe', 'Home', 'Gold Baroque Robe', 'He has not taken it off.', 250, [16, 'Baroque and Broke'], 'LOU’S PICK'));
shop('kenzo', 'KENZO', 'the tiger sweater', 'We have a tiger. Is he family?', 'Roar', keep('ken-tiger', 'Apparel', 'Tiger Sweatshirt', 'A cousin on his father’s side.', 88, [11, 'Tiger Style'], 'FAMILY'));
shop('vilebrequin', 'Vilebrequin', 'swim trunks with turtles', 'Saint-Tropez, 1971.', 'Bonne plage', keep('vil-trunk', 'Swim', 'Turtle Trunks', 'He is not getting in the water.', 76, [6, 'Poolside']));
shop('banter', 'Banter by Piercing Pagoda', 'chains by the inch', 'Name plate? Three letters? Cheap!', 'Bling bling', keep('ban-plate', 'Jewelry', 'LOU Nameplate Chain', 'So he does not forget.', 45, [8, 'Named'], 'LOU’S PICK'));
shop('pandora', 'PANDORA', 'charms', 'We have a cat charm. We have nine.', 'Collect them all', keep('pan-cat', 'Jewelry', 'Cat Charm', 'A small silver him.', 35, [6, 'Charmed']));
shop('pink', 'PINK', 'sweatpants with a word on them', 'It says it on the back.', 'XO', keep('pin-sweat', 'Apparel', 'Pink Sweatpants', 'The word had to go round the tail.', 28, [6, 'Pretty in PINK']));
shop('creuset', 'Le Creuset Outlet', 'very heavy pots', 'Seconds are half off. Nobody can find what’s wrong with them.', 'Lift with the knees', keep('cre-pot', 'Kitchen', 'Orange Dutch Oven', 'He fits, with the lid off.', 160, [8, 'One-Pot Cat'], 'LOU’S PICK'));
shop('boss', 'BOSS', 'suits, in capitals', 'Yes, boss.', 'Right away, boss', keep('bos-tie', 'Apparel', 'Black Bow Tie', 'He was the boss before.', 40, [8, 'Like a Boss']));
shop('bylt', 'BYLT', 'T-shirts cut long', 'It’s the drop-cut.', 'BYLT different', keep('byl-tee', 'Apparel', 'Drop-Cut Tee', 'It drops to his ankles.', 25));
shop('burberry', 'Burberry', 'the plaid', 'The check is on the inside. Discreet.', 'Good afternoon', keep('bur-scarf', 'Apparel', 'Plaid Cashmere Scarf', 'In one hundred degrees. For the look.', 240, [14, 'Old Boy'], 'LOU’S PICK'));
shop('directory', 'Mall directory', '175 shops, one map', 'YOU ARE HERE. So is Lou.', 'Happy hunting', keep('dir-nmap', 'Free', 'North Mall Map', 'He folded this one worse.', 0, [1, 'You Are Here Too'], 'FREE'));

Object.assign(CATALOGS, NORTH);
