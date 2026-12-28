import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import { sideCatalog } from './sideShopCatalogs.ts';
import type { SideKind } from './nameSigns.ts';

/*
 * What the stores of Town Square sell (districts/s2Stores.ts finds their doors). One menu per sort of store, under the store's own name, in the dialog
 * every other shop uses. A sort the side streets have already (coffee, pizza, sweets, bottles, a front desk) keeps its menu from sideShopCatalogs.ts.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id: `ts-${id}`, cat, name, desc, price, fx, tag });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => item(id, cat, name, `${desc} Collectible.`, price, { collect: true }, tag);
const run = (id: string, cat: string, name: string, desc: string, price: number, pct: number, secs: number, icon: string, tag?: string) =>
  item(id, cat, name, `${desc} Sprint +${pct}% for ${secs / 60} min.`, price, { tip: 1, speed: 1 + pct / 100, secs, icon }, tag);
const charm = (id: string, cat: string, name: string, desc: string, price: number, tip: number, secs: number, icon: string, tag?: string) =>
  item(id, cat, name, `${desc} Tips ×${tip} for ${secs / 60} min.`, price, { tip, speed: 1, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, `${desc} 🍹 for ${buzz / 60} min.`, price, { buzz });
const wear = (id: string, name: string, desc: string, price: number, key: string) => item(id, 'To Wear', name, `Wearable • +1 Swag. ${desc}`, price, { wear: key });

interface Menu {
  hint: string;
  sub: string;
  greeting: string;
  bye: string;
  items: AbcItem[];
}

const MENUS = {
  clothes: { hint: 'shirts, hats, a fitting room', sub: 'New arrivals on the front table', greeting: 'Hi! Are we shopping for you today?', bye: 'It looked great on you', items: [
    wear('cap', 'Trucker Hat', 'One size fits most. Lou is most.', 18, 'trucker-hat'),
    wear('scarf', 'Red Bandana', 'Tied at the back, very outlaw.', 14, 'bandana'),
    charm('blazer', 'Rental', 'Blazer, Until Close', 'They want it back by nine. People take him seriously in it.', 25, 1.3, 240, '🧥'),
    keep('tee', 'Shirts', 'Plain White Tee', 'White for about a minute.', 16),
    keep('hanger', 'Free, Nearly', 'A Good Wooden Hanger', 'He did not want the coat. He wanted the hanger.', 2, 'LOU’S PICK'),
  ] },
  kids: { hint: 'small sizes, at last', sub: 'Newborn to size twelve', greeting: 'Oh my goodness, whose little one is this?', bye: 'Bye-bye, buddy', items: [
    keep('onesie', 'Newborn', 'Tiger Onesie', 'Stripes on stripes. Four snaps, one tail hole.', 15, 'FITS'),
    keep('mittens', 'Newborn', 'Two Pairs of Mittens', 'Now he cannot open anything.', 7),
    run('light-up', 'Shoes', 'Light-Up Sneakers', 'They flash. He chases them.', 28, 15, 180, '👟'),
    charm('bow', 'Accessories', 'A Big Bow', 'He allowed it. Everybody melted.', 6, 1.25, 180, '🎀'),
  ] },
  shoes: { hint: 'two pairs of everything', sub: 'Sneakers, boots, sandals', greeting: 'What size? …All four?', bye: 'Happy trails', items: [
    run('runners', 'Sneakers', 'Running Shoes, Two Pairs', 'They squeak on tile.', 60, 20, 180, '👟', 'BEST SELLER'),
    run('slides', 'Sandals', 'Pool Slides', 'He walks right out of them.', 18, 10, 180, '🩴'),
    keep('boots', 'Boots', 'One Cowboy Boot', 'He sleeps in it.', 45),
    keep('box', 'Merch', 'The Box They Came In', 'He fits. He sits.', 1, 'LOU’S PICK'),
  ] },
  jewelry: { hint: 'small things that shine', sub: 'Please ask to open the case', greeting: 'Would you like to try it on? Gently.', bye: 'Wear it well', items: [
    keep('crystal', 'Crystal', 'Crystal Mouse', 'Two inches tall. It has not moved. He is patient.', 55, 'LOU’S PICK'),
    keep('studs', 'Rings & Things', 'One Earring', 'He lost the other on the way to the door.', 22),
    keep('charm', 'Rings & Things', 'Dice Charm', 'Seven, whichever way it lands.', 18),
    charm('polish', 'Service', 'Collar Polish', 'Two minutes under a soft cloth. He gleams.', 9, 1.2, 180, '✨'),
  ] },
  watches: { hint: 'watches, wallets, straps', sub: 'We fit the strap while you wait', greeting: 'Which wrist?', bye: 'Right on time', items: [
    keep('field', 'Watches', 'Field Watch', 'It goes round his leg twice. It says dinner.', 65),
    keep('wallet', 'Leather', 'Leather Wallet', 'He has never needed one before tonight.', 30),
    run('timer', 'Service', 'A New Battery', 'It was ten past four for two years. Now he is late.', 8, 15, 120, '⌚'),
    keep('tin', 'Merch', 'The Tin It Came In', 'It rattles.', 3),
  ] },
  optician: { hint: 'shades for a very bright town', sub: 'Polarized, mirrored, enormous', greeting: 'The mirror is right there. Take your time.', bye: 'Stay cool', items: [
    wear('shades', 'Neon Shades', 'It is bright out there.', 12, 'cheap-shades'),
    charm('mirrored', 'On Loan', 'Mirrored Shades, On Trial', 'Nobody can tell where he is looking. At the shrimp.', 20, 1.3, 180, '🕶️'),
    keep('case', 'Accessories', 'Hard Case', 'It snaps shut. It snaps shut again.', 8),
    keep('cloth', 'Accessories', 'A Little Gray Cloth', 'The best blanket in the store.', 3),
  ] },
  bag: { hint: 'bags, cases, somewhere to sit', sub: 'Totes, cases, phone covers', greeting: 'You are… in the bag. Okay.', bye: 'Take care of that bag', items: [
    keep('tote', 'Bags', 'Canvas Tote', 'He got in before it was paid for.', 24, 'LOU’S PICK'),
    keep('duffel', 'Bags', 'Weekend Duffel', 'Sleeps one.', 48),
    keep('sleeve', 'Accessories', 'Phone Case, Turquoise', 'He has no pockets and one phone.', 14),
    run('strap', 'Accessories', 'Shoulder Strap', 'Somebody carries him to the corner. He is rested.', 9, 12, 120, '👜'),
  ] },
  books: { hint: 'new, used, warm window', sub: 'Fiction to the left, naps to the right', greeting: 'The chair by the window is free.', bye: 'Happy reading', items: [
    keep('mystery', 'Books', 'Paperback Mystery', 'The butler had an alibi. The parrot did not.', 9),
    keep('atlas', 'Books', 'Atlas of Nevada', 'Mostly one color.', 22),
    keep('cats', 'Books', 'A History of Cats', 'He corrected it in pen.', 18, 'SIGNED'),
    charm('reading', 'Nook', 'Story Hour', 'He sat in the middle and purred through chapter two.', 4, 1.25, 180, '📖'),
  ] },
  toys: { hint: 'things that roll, squeak or wind up', sub: 'Please play with everything', greeting: 'Go on, press it.', bye: 'Come play again', items: [
    keep('windup', 'Wind-Up', 'Wind-Up Mouse', 'Eleven seconds of the best day of his life.', 6, 'LOU’S PICK'),
    keep('blocks', 'Building', 'Bucket of Bricks', 'Built one tower, knocked over nine.', 25),
    run('yarn', 'Classics', 'A Ball of Yarn', 'He knows. He does not care.', 4, 18, 120, '🧶'),
    keep('plush', 'Plush', 'Plush Flamingo', 'It lost.', 14),
  ] },
  beauty: { hint: 'creams, colors, too many mirrors', sub: 'Testers are open', greeting: 'Can I do your whiskers?', bye: 'Gorgeous', items: [
    charm('makeover', 'Service', 'Five-Minute Makeover', 'Nothing with eyeliner. He was firm about that.', 20, 1.35, 240, '💄', 'WALK-INS'),
    charm('scent', 'Fragrance', 'Three Sprays of Something', 'Bergamot, cedar, tuna.', 12, 1.2, 180, '🌸'),
    keep('brush', 'Tools', 'Very Soft Brush', 'It is for cheeks. All of him is cheeks.', 16),
    keep('balm', 'Care', 'Toe Bean Balm', 'The sidewalk is a hundred and forty degrees in July.', 8),
  ] },
  home: { hint: 'lamps, bowls, one good pillow', sub: 'Everything for the house he does not have', greeting: 'That chair is on display. …Fine.', bye: 'Enjoy the pillow', items: [
    keep('pillow', 'Soft Things', 'Velvet Pillow', 'Tested for forty minutes.', 28, 'LOU’S PICK'),
    keep('vase', 'Hard Things', 'Vase, Slightly Chipped', 'It was near an edge.', 12),
    keep('candle', 'Candles', 'Candle, Desert Rain', 'It has rained here before. It smelled like this.', 14),
    run('cushion', 'Soft Things', 'A Sit on the Sofa', 'Free. He made it ten minutes and feels new.', 1, 12, 180, '🛋️'),
  ] },
  electronics: { hint: 'phones, tablets, warm chargers', sub: 'Long tables, bright lights', greeting: 'Are you being helped? Are you… typing?', bye: 'Your data is backed up', items: [
    keep('cable', 'Accessories', 'A Six-Foot Cable', 'Already chewed.', 19),
    keep('buds', 'Accessories', 'Tiny Earphones', 'They do not fit. He bats them under the table.', 49),
    run('demo', 'Workshops', 'Laser Pointer Workshop', 'Every seat was taken. By him.', 5, 25, 120, '🔴', 'TODAY AT 3'),
    keep('tablet', 'Tablets', 'Refurbished Tablet', 'One app: fish swim past.', 129),
  ] },
  phone: { hint: 'a phone plan with no fine print', sub: 'Unlimited, up to a point', greeting: 'Is the account in your name?', bye: 'Five bars, buddy', items: [
    keep('prepaid', 'Phones', 'Prepaid Flip Phone', 'One number in it: Mom.', 25),
    keep('charger', 'Accessories', 'Car Charger', 'For the car he does not own either.', 12),
    run('signal', 'Plans', 'One Day of Fast Data', 'He runs like he streams.', 6, 15, 180, '📶'),
  ] },
  music: { hint: 'guitars, drums, everyone playing the same song', sub: 'Please do not play that riff', greeting: 'Plug in, man. Paws on the strings.', bye: 'Rock on', items: [
    keep('ukulele', 'Strings', 'Ukulele', 'Cat-sized. Nobody asked for it.', 45, 'HIS SIZE'),
    keep('cowbell', 'Drums', 'Cowbell', 'There is always room for more.', 18),
    charm('busk', 'Lessons', 'Ten-Minute Lesson', 'Two chords. That is most songs.', 15, 1.35, 240, '🎸'),
    keep('pick', 'Accessories', 'A Guitar Pick', 'He lost it before the door.', 1),
  ] },
  sushi: { hint: 'sushi, and he has opinions', sub: 'Sushi, robata, sake', greeting: 'Irasshaimase! The counter is open.', bye: 'Arigato, Lou-san', items: [
    charm('omakase', 'Sushi', 'Counter Seat, Chef’s Choice', 'He chose the chef’s sleeve.', 38, 1.45, 300, '🍣', 'LOU’S PICK'),
    charm('tuna', 'Sushi', 'Tuna Nigiri', 'Two pieces. He asked for the rest of the fish.', 11, 1.3, 180, '🍣'),
    run('miso', 'Hot', 'Miso Soup', 'Warm, salty, gone.', 5, 12, 120, '🍜'),
    drink('sake', 'Hot Sake', 'In a very small cup, for once the right size.', 9, 120),
  ] },
  wok: { hint: 'lettuce wraps under a stone horse', sub: 'Wok, dim sum, tea', greeting: 'Table for one? Right this way.', bye: 'Your fortune is in the cookie', items: [
    charm('wraps', 'Starters', 'Chicken Lettuce Wraps', 'He eats the inside. The lettuce is a hat.', 14, 1.3, 180, '🥬', 'THE ONE'),
    charm('shrimp', 'Mains', 'Crispy Honey Shrimp', 'Tail on. His and theirs.', 21, 1.4, 240, '🍤'),
    run('oolong', 'Tea', 'Pot of Oolong', 'It steams. He watches it steam.', 6, 12, 180, '🫖'),
    keep('fortune', 'Cookies', 'A Fortune', 'YOU WILL NAP SOON.', 1),
  ] },
  grill: { hint: 'a big menu and a cold draft', sub: 'Kitchen open late', greeting: 'Booth or bar?', bye: 'See you next time', items: [
    charm('burger', 'Mains', 'House Burger', 'Medium. He sends back the pickle.', 18, 1.3, 180, '🍔'),
    charm('fish', 'Mains', 'Grilled Fish, No Sides', 'He was very clear about the sides.', 24, 1.45, 300, '🐟', 'LOU’S PICK'),
    drink('draft', 'Half a Yard of Beer', 'The glass is taller than he is.', 12, 180),
    run('fries', 'Sides', 'Basket of Fries', 'For the table. There is no table.', 8, 12, 120, '🍟'),
  ] },
  steak: { hint: 'meat on swords, all evening', sub: 'Turn the card to green', greeting: 'Welcome! Green side up when you are ready.', bye: 'Obrigado!', items: [
    charm('rodizio', 'Dinner', 'The Whole Parade', 'Fifteen men with swords of beef. He never turned the card.', 58, 1.6, 300, '🥩', 'ALL YOU CAN'),
    charm('picanha', 'Dinner', 'One Slice of Picanha', 'Off the sword, onto the plate, off the plate.', 16, 1.35, 180, '🍖'),
    run('bread', 'Sides', 'Warm Cheese Bread', 'Round, so it rolls.', 7, 12, 120, '🧀'),
    drink('caip', 'Caipirinha', 'Lime, sugar, trouble.', 13, 180),
  ] },
  italian: { hint: 'pasta, bread, a white tablecloth', sub: 'Lunch, dinner, a patio', greeting: 'Buonasera. The patio, perhaps?', bye: 'Ciao, bello', items: [
    charm('vongole', 'Pasta', 'Spaghetti with Clams', 'Clams first. Then one noodle, for a long time.', 22, 1.4, 240, '🍝'),
    charm('bistecca', 'Mains', 'Bistecca', 'He ate the B, the I and most of the S.', 34, 1.5, 300, '🥩'),
    run('espresso', 'Coffee', 'Espresso', 'One sip. Every hair is awake.', 4, 25, 60, '☕'),
    drink('chianti', 'Glass of Chianti', 'He knocked it over. They brought another.', 11, 120),
  ] },
  comedy: { hint: 'two drinks and a tight ten', sub: 'Tonight: whoever shows up', greeting: 'Two-drink minimum. Front row, you say?', bye: 'Tip your waitress', items: [
    charm('ticket', 'Tonight', 'Front Row Ticket', 'The comic did ten minutes on him. He did not blink.', 25, 1.5, 300, '🎤', 'TONIGHT'),
    charm('openmic', 'Tonight', 'Three Minutes at the Mic', 'He knocked the water off the stool. Standing ovation.', 5, 1.4, 180, '🎭'),
    drink('well', 'A Drink You Have to Buy', 'It is mostly ice.', 11, 120),
  ] },
  cinema: { hint: 'popcorn and eighteen screens', sub: 'Recliners in every theater', greeting: 'One? The seats go all the way back.', bye: 'Enjoy the show', items: [
    charm('matinee', 'Tickets', 'Matinee', 'A film about a dog. He left early and told everybody how it ends.', 9, 1.25, 240, '🎬'),
    run('popcorn', 'Concessions', 'Bucket of Popcorn', 'He sat in it.', 10, 15, 180, '🍿', 'FREE REFILL'),
    run('icee', 'Concessions', 'Frozen Cherry Drink', 'Cold head, fast feet.', 6, 20, 60, '🧊'),
    keep('stub', 'Merch', 'Ticket Stub', 'Screen 18, seat G9, one cat.', 1),
  ] },
  market: { hint: 'the fish counter, by the pound', sub: 'Produce, prepared foods, a very good fish counter', greeting: 'Samples are by the cheese.', bye: 'Did you bring a bag?', items: [
    charm('salmon', 'Fish Counter', 'Half a Pound of Salmon', 'Wild caught. So was he.', 14, 1.5, 300, '🐟', 'LOU’S PICK'),
    charm('hotbar', 'Prepared', 'Hot Bar, By the Pound', 'All of it was chicken.', 11, 1.25, 180, '🍗'),
    run('juice', 'Juice Bar', 'Green Juice', 'He licked it once and ran.', 9, 25, 90, '🥤'),
    charm('samples', 'Free, Nearly', 'Six Cheese Samples', 'They saw him go round again.', 1, 1.1, 120, '🧀'),
  ] },
  bargains: { hint: 'racks, bins, treasure', sub: 'New finds every day', greeting: 'It is all mixed up. That is the fun.', bye: 'What a find', items: [
    keep('lamp', 'Home', 'A Lamp Shaped Like a Goose', 'It was forty. It is nine.', 9, 'COMPARE AT 40'),
    keep('sheets', 'Home', 'One Fitted Sheet', 'Nobody has ever folded it.', 12),
    wear('visor', 'Sun Shades, No Tag', 'From the bin at the end.', 5, 'cheap-shades'),
    keep('boxed', 'Merch', 'Something in a Box', 'He bought it for the box.', 4, 'LOU’S PICK'),
  ] },
  bed: { hint: 'lie down, see what your number is', sub: 'Every bed is a test bed', greeting: 'Just lie down whenever you are ready.', bye: 'Sleep well', items: [
    run('nap', 'Test Rest', 'Fifteen-Minute Test Rest', 'His number is one hundred. He is entirely mattress.', 2, 25, 240, '💤', 'LOU’S PICK'),
    keep('topper', 'Bedding', 'Cat-Sized Mattress', 'A sample. He took it.', 35),
    keep('mask', 'Bedding', 'Sleep Mask', 'So the sun cannot see him.', 10),
  ] },
  raiders: { hint: 'the stadium, before there was a stadium', sub: 'Silver and black', greeting: 'Welcome to the nation.', bye: 'Just win, buddy', items: [
    keep('model', 'Merch', 'Tiny Stadium', 'He sat on it. Roof still works.', 30),
    keep('foam', 'Merch', 'Foam Finger', 'He fits inside.', 12, 'LOU’S PICK'),
    charm('paint', 'Game Day', 'Black Under the Eyes', 'Two stripes, one more than usual on each side.', 5, 1.3, 240, '🏈'),
    wear('rag', 'Black Bandana', 'Meaner already.', 14, 'bandana'),
  ] },
  putt: { hint: 'eighteen holes, a drink at each', sub: 'Two courses, ice cream at the turn', greeting: 'Putter? We have a junior one.', bye: 'Nice round', items: [
    charm('round', 'Golf', 'A Round of Eighteen', 'He carried the ball to every hole in his mouth. Eighteen.', 28, 1.4, 300, '⛳', 'TODAY'),
    keep('ball', 'Pro Shop', 'A Golf Ball', 'It rolls. That is all he needs from it.', 3, 'LOU’S PICK'),
    drink('transfusion', 'Transfusion', 'Vodka, ginger ale, grape juice. Par for the course.', 13, 180),
  ] },
  fries: { hint: 'fries, and a powder for each', sub: 'Cheese, barbecue, sour cream, all three', greeting: 'Which flavor? He is pointing at all of them.', bye: 'Shake it well', items: [
    run('jumbo', 'Fries', 'Jumbo Fries, Cheese', 'He wore the cup home.', 7, 15, 180, '🍟', 'BEST SELLER'),
    charm('loopy', 'Fries', 'One Very Long Curly Fry', 'Eleven inches. People took pictures.', 5, 1.25, 180, '🌀'),
    keep('mascot', 'Merch', 'Small Plush Potato', 'It has a face. He has questions.', 12),
    run('soda', 'Drinks', 'Orange Soda', 'His nose is orange now.', 3, 12, 120, '🥤'),
  ] },
  games: { hint: 'four in a row, bean bags, hoops', sub: 'Free to play, a dollar for the bean bags', greeting: 'Red or black? You go first.', bye: 'Good game', items: [
    charm('four', 'Play', 'Four in a Row', 'He dropped one chip, then sat on the board. A draw.', 2, 1.3, 240, '🔴', 'LOU’S PICK'),
    charm('cornhole', 'Play', 'Bean Bags, Best of Three', 'He never let go of the bag.', 1, 1.2, 180, '🎯'),
    run('hoop', 'Play', 'Hoop Lessons', 'Through it, not in it.', 1, 20, 120, '⭕'),
    keep('beanbag', 'Keep', 'One Bean Bag', 'Nobody saw.', 4),
  ] },
  desk: { hint: 'residents upstairs, a jar of mints down here', sub: 'Parcels, mints and gossip', greeting: 'Which floor? You do not have a floor.', bye: 'Mind the revolving door', items: [
    run('mints', 'On the Desk', 'A Whole Jar of Mints', 'He is minty now. It will not last.', 2, 15, 150, '🍬', 'LOU’S PICK'),
    charm('parcel', 'On the Desk', 'Somebody’s Parcel', 'It was a cat bed. He signed for it.', 9, 1.3, 240, '📦'),
    charm('gossip', 'On the Desk', 'Gossip About the Penthouse', 'He now knows about the penthouse.', 5, 1.2, 180, '👂'),
    keep('keyfob', 'On the Desk', 'A Key Fob for the Pool', 'It opens nothing he can reach.', 7),
  ] },
  front: { hint: 'a key card and a bowl of mints', sub: 'Check-in is at four', greeting: 'Welcome! One cat, one night?', bye: 'Elevators are on your left', items: [
    run('fmints', 'At the Desk', 'The Whole Bowl of Mints', 'He is minty now. It will not last.', 2, 15, 150, '🍬', 'LOU’S PICK'),
    charm('upgrade', 'At the Desk', 'A Free Upgrade', 'He winked. It worked.', 20, 1.35, 240, '🛎️'),
    charm('latecheckout', 'At the Desk', 'Late Checkout', 'He was never going to leave at eleven.', 12, 1.25, 240, '😴'),
    keep('keycard', 'At the Desk', 'A Key Card', 'It opens a room somebody else is in.', 5),
    keep('hotelrobe', 'At the Desk', 'A Hotel Robe', 'Four sizes too big. He kept it.', 35),
  ] },
  badges: { hint: 'a lanyard, a tote bag, free coffee', sub: 'Registration A to L, and cats', greeting: 'Name and company? …Just “Lou”.', bye: 'Lunch is in Hall B', items: [
    run('convurn', 'Registration', 'Coffee from the Urn', 'It has been there since six.', 1, 25, 150, '☕', 'LOU’S PICK'),
    charm('convbadge', 'Registration', 'A Speaker’s Badge', 'He is on at three. He does not know the topic.', 15, 1.35, 240, '🎤'),
    keep('convlanyard', 'Registration', 'A Lanyard', 'He bats at the end of it.', 3),
    keep('convtote', 'Registration', 'A Tote Bag of Tote Bags', 'He sat in it at once.', 6),
  ] },
  washroom: { hint: 'a sink, a mirror, cool tile', sub: 'Please wash your paws', greeting: 'All four, please.', bye: 'Much better', items: [
    run('tap', 'Free, Nearly', 'A Drink from the Tap', 'The bowl is right there. He wants the tap.', 1, 12, 120, '🚰', 'LOU’S PICK'),
    charm('dryer', 'Free, Nearly', 'Under the Hand Dryer', 'He came out twice the size.', 1, 1.25, 180, '💨'),
    keep('towel', 'Free, Nearly', 'All the Paper Towels', 'There were a hundred and forty.', 1),
  ] },
} satisfies Record<string, Menu>;

type MallKind = keyof typeof MENUS;

/** Which menu a sort of store has: the map's word for it, or the trade its window shows. `side:` is one the side streets have already. */
const MENU_OF: Readonly<Record<string, MallKind | `side:${SideKind}` | 'bar'>> = {
  clothes: 'clothes', shoes: 'shoes', jewelry: 'jewelry', books: 'books', toys: 'toys', coffee: 'side:coffee', beauty: 'beauty', home: 'home',
  watches: 'watches', optician: 'optician', bag: 'bag', cosmetics: 'beauty', electronics: 'electronics', mobile_phone: 'phone', musical_instrument: 'music',
  cafe: 'side:coffee', pastry: 'side:sweets', bakery: 'side:sweets', ice_cream: 'side:sweets', restaurant: 'grill', nightclub: 'bar', theatre: 'comedy', cinema: 'cinema',
  supermarket: 'market', alcohol: 'side:liquor', department_store: 'bargains', bed: 'bed', museum: 'raiders', miniature_golf: 'putt', hotel: 'side:motel',
  fries: 'fries', games: 'games', toilets: 'washroom', lobby: 'desk', front: 'front', badges: 'badges',
};
/** The places whose name says more than the map's word does. */
const BY_NAME: readonly (readonly [RegExp, MallKind | `side:${SideKind}` | 'bar'])[] = [
  [/kabuki/i, 'sushi'], [/chang/i, 'wok'], [/brazil/i, 'steak'], [/^brio/i, 'italian'], [/pizza/i, 'side:pizza'], [/double helix/i, 'bar'], [/yolk/i, 'side:diner'], [/gymboree|justice|kids/i, 'kids'],
];

export interface MallStore {
  kind: 'store' | 'bar';
  hint: string;
  catalog?: string;
}

/** What opens at the door of `name`; the menu is made the first time somebody builds its street. Null for a sort of place that sells nothing. */
export function mallStore(sort: string, name: string): MallStore | null {
  const menu = BY_NAME.find(([re]) => re.test(name))?.[1] ?? MENU_OF[sort];
  if (!menu) return null;
  if (menu === 'bar') return { kind: 'bar', hint: 'a stool and a cold drink' };
  if (menu.startsWith('side:')) {
    const { id, hint } = sideCatalog(menu.slice(5) as SideKind, name);
    return { kind: 'store', hint, catalog: id };
  }
  const id = `mall-${menu}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const { hint, ...rest } = MENUS[menu as MallKind];
  (CATALOGS as Record<string, ShopCatalog>)[id] ??= { title: name, ...rest };
  return { kind: 'store', hint, catalog: id };
}

export const MALL_MENUS: Readonly<Record<string, Menu>> = MENUS;
