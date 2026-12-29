import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import './convFrontCatalogs';
import './deanMartinCatalogs';
import './fashionMallCatalogs';
import './frontageCatalogs';
import './northBCatalogs';
import './northBlockCatalogs';
import './showcaseStores';
import './tiVillageCatalogs';

/*
 * Menus for the small real shops along the true-size Boulevard (realShops.ts) that no other row has: the corner stores, the burger and taco places
 * downtown of the Strat, the Peppermill, Whataburger. Same dialog and economy as every other shop.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });

const MORE: Record<string, ShopCatalog> = {
  'paris-rewards': cat('Caesars Rewards', 'Paris Las Vegas, under the tower\'s leg • cards and gifts', 'Bonjour! Card, please.', 'Bonne chance!', [
    keep('prw-card', 'Players Card, Name of Lou', 'His own name in raised letters, on a curly cord.', 5, [10, 'Card Carrying Cat']),
    drink('prw-champagne', 'Welcome Champagne', 'One small glass, poured very slowly. 🍹 for 2 min.', 15, 120),
    food('prw-macarons', 'Box of Macarons', 'Six colors. Lou eats the pink one first. Tips ×1.3 for 2 min.', 14, 1.3, 1, 120, '🍪', 'LOU’S PICK'),
    keep('prw-tower', 'Tiny Eiffel Tower', 'Four inches tall and heavier than it looks.', 18),
  ]),
  'street-level-up': cat('Level Up', 'MGM Grand, on the Boulevard • arcade games, pool and a bar', 'Tokens or drinks?', 'Game over', [
    food('stu-tokens', 'Cup of Tokens', 'Lou bats them off the machine one by one. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🕹️', 'LOU’S PICK'),
    food('stu-sliders', 'Two Sliders', 'Eaten between levels. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🍔'),
    drink('stu-neon', 'Something Blue', 'It glows. Do not ask. 🍹 for 2 min.', 16, 120),
    keep('stu-duck', 'Claw Machine Duck', 'Forty tries. Worth it.', 20, [10, 'High Score']),
  ]),
  'street-cabo': cat('Cabo Wabo Cantina', 'Miracle Mile Shops • the terrace over the Boulevard', 'Waborita?', 'Lights out', [
    drink('stc-waborita', 'Waborita', 'Blue, salted, in a glass the size of his head. 🍹 for 3 min.', 18, 180),
    food('stc-nachos', 'Terrace Nachos', 'Shared with the pigeons. Tips ×1.25 for 2 min.', 21, 1.25, 1, 120, '🧀', 'LOU’S PICK'),
    food('stc-taco', 'Fish Taco', 'He left the taco. Tips ×1.2 for 2 min.', 16, 1.2, 1, 120, '🌮'),
  ]),
  'street-sephora': cat('Sephora', 'Miracle Mile Shops • beauty', 'Looking for anything today?', 'Your samples are in the bag', [
    keep('sts-gloss', 'Whisker Gloss', 'It is lip gloss. He read the label.', 24, [6, 'Glossy']),
    keep('sts-bag', 'Striped Bag', 'Black and white and empty.', 12, [4, 'Samples Only']),
    keep('sts-scent', 'Tiny Perfume', 'Notes of tuna. No: vanilla.', 32),
  ]),
  'street-ramsay': cat('Gordon Ramsay Burger', 'Planet Hollywood • behind the wall of fire', 'Order up!', 'Yes, chef', [
    food('str-hell', 'Hell’s Kitchen Burger', 'Jalapeño and asadero. He sneezed. Tips ×1.4 for 3 min.', 24, 1.4, 1, 180, '🍔', 'LOU’S PICK'),
    food('str-fries', 'Truffle Fries', 'In a paper cone. Tips ×1.2 for 2 min.', 15, 1.2, 1, 120, '🍟'),
    food('str-shake', 'Pudding Shake', 'Half shake, half pudding. 25% faster for 2 min.', 14, 1.1, 1.25, 120, '🥤'),
  ]),
  'street-rainforest': cat('Rainforest Cafe', 'Harmon Corner • upstairs, it thunders every half hour', 'Welcome to the jungle', 'Mind the gorilla', [
    food('stf-volcano', 'Volcano', 'A cake with a sparkler in it. VOLCANO! Tips ×1.4 for 3 min.', 22, 1.4, 1, 180, '🌋', 'LOU’S PICK'),
    food('stf-chicken', 'Crispy Coconut Shrimp', 'The frog on the wall watched. Tips ×1.25 for 2 min.', 24, 1.25, 1, 120, '🍤'),
    keep('stf-frog', 'Plush Tree Frog', 'It squeaks. So does he.', 18, [6, 'Jungle Cat']),
  ]),
  'street-sugar': cat('Sugar Factory', 'Harmon Corner • American brasserie', 'Something with dry ice?', 'Stay sweet', [
    drink('stg-goblet', 'Smoking Goblet', 'Sixty ounces. It foams. 🍹 for 4 min.', 42, 240),
    food('stg-burger', 'Rainbow Sliders', 'Every colour, same burger. Tips ×1.3 for 3 min.', 25, 1.3, 1, 180, '🌈', 'LOU’S PICK'),
    keep('stg-duck', 'Rubber Duck', 'It came with the goblet. He kept it.', 8, [4, 'Quack']),
  ]),
  'street-bubba': cat('Bubba Gump Shrimp Co.', 'Harmon Corner • upstairs on the terrace', 'Run, Forrest, or stop, Forrest?', 'Life is like that', [
    food('stb-bucket', 'Bucket of Boat Trash', 'Shrimp, fish and fries in a pail. Tips ×1.4 for 3 min.', 27, 1.4, 1, 180, '🍤', 'LOU’S PICK'),
    food('stb-peel', 'Peel and Eat Shrimp', 'He does not peel. Tips ×1.25 for 2 min.', 19, 1.25, 1, 120, '🦐'),
    keep('stb-plate', 'STOP Sign', 'Flip it and a waiter comes.', 14),
  ]),
  'street-cathedral': cat('Guardian Angel Cathedral', '302 Cathedral Way • Paul R. Williams, 1963', 'Peace be with you, little one', 'Go in peace', [
    keep('sta-candle', 'Candle', 'He lit one for the pigeons.', 2, [4, 'Soft Spot']),
    keep('sta-chip', 'A Chip in the Plate', 'They really do take casino chips here.', 5, [6, 'Chip Monk']),
    food('sta-water', 'Paper Cup of Water', 'From the cooler in the hall. 20% faster for 2 min.', 0, 1, 1.2, 120, '💧'),
  ]),
  'street-corner': cat('Corner store', 'Las Vegas Blvd • open all night', 'Hey. No pets. Oh, it’s Lou. Come in.', 'Watch the road', [
    item('stc-water', 'Food', 'Gallon of Water', 'Cheaper than one bottle on the Strip. Sprint +15% for 2 min.', 3, { speed: 1.15, secs: 120, icon: '💧' }, 'SMART'),
    food('stc-jerky', 'Beef Jerky', 'Lou takes the big piece and leaves. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🥩'),
    food('stc-energy', 'Energy Drink', 'Twenty-four ounces of bad idea. Sprint +30% for 60 s.', 4, 1, 1.3, 60, '⚡'),
    drink('stc-tall', 'Tallboy in a Bag', 'The bag makes it a secret. 🍹 for 90 s.', 4, 90),
  ]),
  'street-seven': cat('7-Eleven', 'Las Vegas Blvd • open all night', 'Big cup or bigger cup?', 'Have a good one', [
    item('sts-slush', 'Food', 'Frozen Cherry Cup', 'Brain freeze, cat edition. Sprint +20% for 90 s.', 3, { speed: 1.2, secs: 90, icon: '🧊' }, 'LOU’S PICK'),
    food('sts-dog', 'Roller Hot Dog', 'It has been going round since noon. Tips ×1.2 for 2 min.', 3, 1.2, 1, 120, '🌭'),
    food('sts-coffee', 'Large Coffee', 'Forty milks on the side. Sprint +15% for 2 min.', 3, 1, 1.15, 120, '☕'),
    drink('sts-tall', 'Tallboy', 'Cold, from the back of the case. 🍹 for 90 s.', 4, 90),
  ]),
  'street-harley': cat('Las Vegas Harley-Davidson', 'By the Welcome sign • tees, pins and leather', 'Afternoon. Mind the paint.', 'Ride safe', [
    keep('sth-tee', 'Las Vegas Dealer Tee', 'Everyone who rides in goes home with one.', 45, [10, 'Easy Rider']),
    keep('sth-pin', 'Vest Pin', 'Lou has no vest. Yet.', 9),
    keep('sth-chip', 'Dealer Poker Chip', 'Riders collect one from every store they pass. This is the big one.', 6),
    item('sth-cap', 'Wear', 'Orange and Black Cap', 'Wearable • +1 Swag. It smells of new leather.', 34, { wear: 'trucker-hat' }),
    item('sth-shades', 'Wear', 'Road Shades', 'Wearable • +1 Swag', 25, { wear: 'cheap-shades' }),
  ]),
  'street-bakery': cat('JF Bakery', 'Las Vegas Blvd, across from Mandalay Bay', 'Good morning! Everything is still warm.', 'See you tomorrow', [
    food('stb-bun', 'Warm Bun', 'Gone before the door closes. Tips ×1.15 for 90 s.', 3, 1.15, 1, 90, '🥐'),
    food('stb-tart', 'Egg Tart', 'Lou licks the middle out. Tips ×1.25 for 2 min.', 4, 1.25, 1, 120, '🥧', 'LOU’S PICK'),
    food('stb-coffee', 'Coffee', 'Sprint +15% for 90 s.', 3, 1, 1.15, 90, '☕'),
  ]),
  'street-subway': cat('Subway', 'Las Vegas Blvd, across from Mandalay Bay', 'What bread?', 'Enjoy', [
    food('stw-tuna', 'Footlong Tuna', 'Was there ever another choice. Tips ×1.3 for 3 min.', 11, 1.3, 1, 180, '🥪', 'LOU’S PICK'),
    food('stw-six', 'Six-Inch Turkey', 'Hold everything but the turkey. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🦃'),
    food('stw-cookie', 'Three Cookies', 'Sprint +15% for 90 s.', 3, 1, 1.15, 90, '🍪'),
  ]),
  'street-henry': cat('The Henry', 'The Cosmopolitan • breakfast to late night', 'Just the one? Right this way.', 'Good night', [
    food('sty-ribs', 'Short-Rib Grilled Cheese', 'Three napkins, minimum. Tips ×1.4 for 3 min.', 26, 1.4, 1, 180, '🧀', 'LOU’S PICK'),
    food('sty-eggs', 'Eggs at Midnight', 'Breakfast is a state of mind. Tips ×1.25 for 2 min.', 22, 1.25, 1, 120, '🍳'),
    drink('sty-old', 'Old Fashioned', 'One big cube to bat around. 🍹 for 2 min.', 19, 120),
  ]),
  'street-whataburger': cat('Whataburger', '3752 S Las Vegas Blvd • 24 hours • order at the counter', 'Welcome to Whataburger. What kind of Whataburger?', 'Come back hungry', [
    food('stx-burger', 'The Big Orange Burger', 'Five inches across, about one cat wide. Tips ×1.35 for 3 min.', 11, 1.35, 1, 180, '🍔', 'LOU’S PICK'),
    food('stx-biscuit', 'Honey Butter Chicken Biscuit', 'From eleven at night to eleven in the morning. Tips ×1.3 for 2 min.', 6, 1.3, 1, 120, '🍗'),
    food('stx-rings', 'Onion Rings', 'Lou wears one for a while. Sprint +15% for 90 s.', 5, 1, 1.15, 90, '🧅'),
    item('stx-tent', 'Food', 'Table Tent Number', 'The orange plastic number. You were not supposed to take it. Collectible.', 0, { collect: true, degen: [5, 'Number 47'] }, 'FREE'),
  ]),
  'street-peppermill': cat('Peppermill', '2985 S Las Vegas Blvd • the lounge with the fire pit • since 1972', 'Booth or fireside, hon?', 'Night, hon', [
    food('stp-fruit', 'Fresh Fruit Plate', 'A pineapple with a view. Tips ×1.3 for 3 min.', 24, 1.3, 1, 180, '🍍'),
    food('stp-omelet', 'Ten-Egg Omelet', 'Nobody has ever needed this. Tips ×1.4 for 3 min.', 23, 1.4, 1, 180, '🍳', 'LOU’S PICK'),
    drink('stp-scorpion', 'The Scorpion', 'Sixty-four ounces, six straws. 🍹 for 4 min.', 32, 240),
  ]),
  'street-carls': cat('Carl’s Jr.', '2001 S Las Vegas Blvd', 'Hi there, what can I get started?', 'Have a nice night', [
    food('stj-star', 'Famous Star', 'With cheese. Tips ×1.25 for 2 min.', 8, 1.25, 1, 120, '🍔'),
    food('stj-zucchini', 'Fried Zucchini', 'Technically a vegetable. Sprint +15% for 90 s.', 5, 1, 1.15, 90, '🥒'),
  ]),
  'street-ihop': cat('IHOP', '1809 S Las Vegas Blvd', 'Coffee’s on the table. Menu’s behind the syrup.', 'Bye now', [
    food('sti-stack', 'Tall Stack', 'Five high. Lou sleeps on the sixth. Tips ×1.3 for 3 min.', 12, 1.3, 1, 180, '🥞', 'LOU’S PICK'),
    food('sti-coffee', 'Bottomless Coffee', 'They keep pouring. Sprint +20% for 90 s.', 4, 1, 1.2, 90, '☕'),
    food('sti-eggs', 'Two Eggs, Any Style', 'His style is under the table. Tips ×1.25 for 2 min.', 9, 1.25, 1, 120, '🍳'),
    keep('sti-syrup', 'Little Jug of Syrup', 'Blueberry. It came along by itself.', 5),
  ]),
  'street-jewelry': cat('Native American Jewelry', 'Las Vegas Blvd • silver and turquoise', 'Take your time.', 'Thank you', [
    keep('stn-ring', 'Turquoise Ring', 'Too big for a paw, right for a tail.', 60, [8, 'Good Taste']),
    keep('stn-bear', 'Little Stone Bear', 'Carved by hand. It fits in a pocket.', 35),
    keep('stn-beads', 'String of Beads', 'Blue, white, blue. He only pulled one off.', 28),
    keep('stn-clip', 'Silver Money Clip', 'For the tips. There are days it holds nothing.', 45),
  ]),
  'street-luvit': cat('Luv-It Frozen Custard', '505 E Oakey Blvd • cash only, since 1973', 'Two flavors today, plus vanilla and chocolate.', 'Eat it fast', [
    food('stl-western', 'Western Sundae', 'Hot fudge, caramel, pecans. Tips ×1.35 for 3 min.', 8, 1.35, 1, 180, '🍨', 'LOU’S PICK'),
    food('stl-cone', 'Vanilla Cone', 'Dense enough to hold up the sun. Tips ×1.2 for 2 min.', 4, 1.2, 1, 120, '🍦'),
  ]),
  'street-bajamar': cat('Bajamar', '1615 S Las Vegas Blvd • seafood and tacos', 'Fish or shrimp?', 'Gracias', [
    food('stm-fish', 'Baja Fish Taco', 'Lou orders for the table. The table is Lou. Tips ×1.3 for 2 min.', 5, 1.3, 1, 120, '🌮', 'LOU’S PICK'),
    food('stm-tostada', 'Ceviche Tostada', 'Sprint +20% for 90 s.', 7, 1, 1.2, 90, '🦐'),
    food('stm-crab', 'Crab Taco', 'He asked for the crab without the taco. Tips ×1.35 for 2 min.', 7, 1.35, 1, 120, '🦀'),
    drink('stm-mango', 'Mango Agua Fresca', 'Cold, orange, gone. 🍹 for 60 s.', 4, 60),
  ]),
  'street-tortas': cat('Carnitas y Tortas Ahogadas Guadalajara', '1601 S Las Vegas Blvd', '¿Picosa o no?', 'Provecho', [
    food('stt-torta', 'Torta Ahogada', 'A sandwich that went swimming. Tips ×1.35 for 3 min.', 12, 1.35, 1, 180, '🥖', 'LOU’S PICK'),
    food('stt-carnitas', 'Carnitas by the Half Pound', 'Tips ×1.25 for 2 min.', 11, 1.25, 1, 120, '🍖'),
  ]),
  'street-arepas': cat('Viva Las Arepas', '1616 S Las Vegas Blvd • Venezuelan', '¡Epa! What do you want inside?', 'Chao', [
    food('stv-pabellon', 'Pabellón Arepa', 'Beef, beans, plantain, cheese, regret nothing. Tips ×1.35 for 3 min.', 11, 1.35, 1, 180, '🫓', 'LOU’S PICK'),
    food('stv-tequenos', 'Tequeños', 'Cheese in a blanket. Sprint +15% for 90 s.', 8, 1, 1.15, 90, '🧀'),
  ]),
};
Object.assign(CATALOGS, MORE);
