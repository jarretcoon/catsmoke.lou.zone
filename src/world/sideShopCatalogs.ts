import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import type { SideKind } from './nameSigns.ts';

/*
 * What the named shops off the Boulevard sell (nameSigns.ts finds them, streetNames.ts gives each a door). One menu per sort of place, under the shop's
 * own name. Same dialog and economy as every other shop.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id: `sd-${id}`, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true });
const smokes = (id: string, name: string, desc: string, price: number, n: number) => item(id, 'Smokes', name, desc, price, { smokes: n });

interface Menu {
  hint: string;
  sub: string;
  greeting: string;
  bye: string;
  items: AbcItem[];
}

const cola = food('cola', 'Fountain Cola', 'More ice than cola. Sprint +10% for 60 s.', 3, 1, 1.1, 60, '🥤');
const pack = smokes('pack', 'Pack of Smokes', '+20 smokes. They ID anyone who looks under 40. Lou looks 4.', 12, 20);

export const SIDE_MENUS: Readonly<Record<SideKind, Menu>> = {
  diner: { hint: 'breakfast at any hour', sub: 'A booth, a bottomless cup, a menu with pictures', greeting: 'Sit anywhere, hon.', bye: 'Drive safe, hon', items: [
    food('pancakes', 'Stack of Pancakes', 'Three high, butter on top. Tips ×1.25 for 3 min.', 11, 1.25, 1, 180, '🥞', 'ALL DAY'),
    food('skillet', 'Steak & Eggs Skillet', 'Lou eats the steak. Lou looks at the eggs. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🍳'),
    food('patty-melt', 'Patty Melt', 'Rye, onions, far too much cheese. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🥪'),
    food('diner-pie', 'Slice of Cherry Pie', 'From the glass case. Sprint +10% for 2 min.', 6, 1, 1.1, 120, '🥧'),
    food('diner-coffee', 'Bottomless Coffee', 'It really is. Sprint +20% for 60 s.', 4, 1, 1.2, 60, '☕'),
  ] },
  burger: { hint: 'burgers, fries, a shake', sub: 'Order at the counter • open late', greeting: 'Hi, can I take your order?', bye: 'Have a good one', items: [
    food('cheeseburger', 'Cheeseburger', 'Hot, flat, perfect. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🍔', 'BEST SELLER'),
    food('double', 'Double with Everything', 'Two hands. Lou uses four. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🍔'),
    food('fries', 'Large Fries', 'Gone before the car. Sprint +10% for 90 s.', 4, 1, 1.1, 90, '🍟'),
    food('shake', 'Vanilla Shake', 'So thick the straw stands up. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🥤'),
    cola,
  ] },
  taco: { hint: 'tacos and a cold horchata', sub: 'Al pastor off the spit • salsa bar', greeting: '¡Pásele! What can I get you?', bye: 'Gracias, gato', items: [
    food('al-pastor', 'Al Pastor Tacos', 'Three, with the pineapple. Tips ×1.25 for 3 min.', 9, 1.25, 1, 180, '🌮', 'OFF THE SPIT'),
    food('asada-fries', 'Carne Asada Fries', 'A whole tray. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🍟'),
    food('burrito', 'Bean & Cheese Burrito', 'As long as Lou. Sprint +10% for 2 min.', 7, 1, 1.1, 120, '🌯'),
    food('horchata', 'Horchata', 'Cinnamon and ice. Sprint +10% for 60 s.', 4, 1, 1.1, 60, '🥛'),
  ] },
  chicken: { hint: 'fried chicken and sauce', sub: 'Pressure-fried • sauces at the counter', greeting: 'Welcome in. Spicy or not?', bye: 'Come back soon', items: [
    food('sandwich', 'Chicken Sandwich', 'One pickle. It is the pickle. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍗', 'THE ONE'),
    food('nuggets', 'Twelve Nuggets', 'Lou counts eleven. Tips ×1.2 for 2 min.', 8, 1.2, 1, 120, '🍗'),
    food('chicken-waffles', 'Chicken & Waffles', 'Syrup on both. Tips ×1.3 for 3 min.', 16, 1.3, 1, 180, '🧇'),
    cola,
  ] },
  sub: { hint: 'a sandwich as long as he is', sub: 'Bread baked in the back', greeting: 'What bread today?', bye: 'Enjoy', items: [
    food('tuna', 'Tuna Sub', 'Obviously. Tips ×1.3 for 3 min.', 10, 1.3, 1, 180, '🥪', "LOU'S ORDER"),
    food('italian', 'Italian Sub', 'Four meats and a lot of oregano. Tips ×1.2 for 2 min.', 11, 1.2, 1, 120, '🥪'),
    food('turkey', 'Turkey & Stuffing Roll', 'Thanksgiving in a bun. Sprint +10% for 2 min.', 11, 1, 1.1, 120, '🥪'),
    food('cookie', 'Warm Cookie', 'Two for one if you stare. Sprint +10% for 60 s.', 2, 1, 1.1, 60, '🍪'),
    cola,
  ] },
  pizza: { hint: 'a slice, folded', sub: 'By the slice or the whole pie', greeting: 'Slice or a pie?', bye: 'Careful, hot', items: [
    food('slice', 'Cheese Slice', 'Bigger than the plate. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🍕'),
    food('pepperoni', 'Pepperoni Slice', 'The little cups with the grease in them. Tips ×1.25 for 3 min.', 6, 1.25, 1, 180, '🍕', 'HOT NOW'),
    food('garlic-knots', 'Garlic Knots', 'Six. People keep their distance after. Sprint +10% for 2 min.', 6, 1, 1.1, 120, '🥨'),
    cola,
  ] },
  noodle: { hint: 'noodles, curry, dumplings', sub: 'Steam on the windows • spicy means spicy', greeting: 'One? Sit, sit.', bye: 'Thank you, come again', items: [
    food('noodle-bowl', 'Big Bowl of Noodles', 'Broth since this morning. Tips ×1.3 for 3 min.', 14, 1.3, 1, 180, '🍜', 'HOUSE BOWL'),
    food('dumplings', 'Shrimp Dumplings', 'Six, and none for the table. Tips ×1.25 for 3 min.', 9, 1.25, 1, 180, '🥟'),
    food('fried-rice', 'Fried Rice', 'With the fish, please. Tips ×1.15 for 2 min.', 11, 1.15, 1, 120, '🍚'),
    food('thai-tea', 'Iced Thai Tea', 'Orange, sweet, gone. Sprint +15% for 60 s.', 5, 1, 1.15, 60, '🧋'),
  ] },
  coffee: { hint: 'coffee, and a place to sit', sub: 'Espresso, cold brew, pastries', greeting: 'Hey! What can we get started?', bye: 'Have a great day', items: [
    food('latte', 'Latte', 'There is a cat in the foam. Sprint +20% for 90 s.', 6, 1, 1.2, 90, '☕'),
    food('cold-brew', 'Cold Brew', 'A whole evening in a cup. Sprint +25% for 60 s.', 6, 1, 1.25, 60, '🧊', 'STRONG'),
    food('pup-cup', 'Cup of Whipped Cream', 'It says for dogs. Nobody checks. Tips ×1.2 for 2 min.', 1, 1.2, 1, 120, '🥛'),
    food('croissant', 'Butter Croissant', 'Flakes everywhere. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🥐'),
  ] },
  corner: { hint: 'smokes, snacks, cold drinks', sub: 'Open 24 hours • cold drinks in the back', greeting: 'Evening.', bye: 'Night', items: [
    pack,
    smokes('lights', 'Pack of Lights', '+20 smokes that pretend not to be.', 12, 20),
    food('roller-dog', 'Roller Dog', 'It has been turning since noon. Tips ×1.15 for 2 min.', 3, 1.15, 1, 120, '🌭'),
    food('slush', 'Giant Slush', 'Blue is a flavor. Sprint +15% for 60 s.', 3, 1, 1.15, 60, '🥤'),
    food('jerky', 'Beef Jerky', 'The big bag. Tips ×1.1 for 3 min.', 8, 1.1, 1, 180, '🥩'),
    drink('tallboy', 'Tallboy', 'Cold, from the back of the cooler. 🍹 for 60 s.', 4, 60),
    keep('lighter', 'Las Vegas Lighter', 'The sign on one side, a flamingo on the other.', 4),
  ] },
  liquor: { hint: 'bottles, tallboys, smokes', sub: 'Beer, wine, spirits • ice in the back', greeting: 'ID? …Fine.', bye: 'Take it easy', items: [
    drink('beer', 'Cold Six-Pack', 'He carries one at a time. 🍹 for 2 min.', 11, 120),
    drink('mini', 'Airplane Bottle', 'Cat-sized, at last. 🍹 for 45 s.', 3, 45),
    drink('wine', 'Screw-Top Red', 'Notes of parking lot. 🍹 for 2 min.', 9, 120),
    pack,
    food('ice', 'Bag of Ice', 'To sit on, in July. Sprint +15% for 60 s.', 4, 1, 1.15, 60, '🧊'),
  ] },
  smoke: { hint: 'smokes, cigars, catnip', sub: 'Everything he likes, on one wall', greeting: 'A regular. I can tell.', bye: 'Stay lit', items: [
    pack,
    smokes('carton', 'Carton', '+200 smokes. A good week.', 105, 200),
    smokes('cigar', 'Hand-Rolled Cigar', '+8 smokes, slowly.', 9, 8),
    food('catnip', 'Catnip Pre-Roll', 'Legal for him in every state. Sprint +20% for 90 s.', 10, 1, 1.2, 90, '🌿', 'TOP SHELF'),
    keep('ashtray', 'Glass Ashtray', 'Off a casino that was knocked down.', 14),
  ] },
  gifts: { hint: 'magnets, mugs, a shot glass', sub: 'Three for ten dollars, everything', greeting: 'Everything on that wall is three for ten.', bye: 'Tell your friends', items: [
    keep('magnet', 'Las Vegas Sign Magnet', 'It holds up one takeout menu.', 4),
    keep('shotglass', 'Neon Shot Glass', 'With his name on it. Well, "LOU".', 7),
    keep('dice', 'Used Casino Dice', 'With the hole drilled through, so nobody gets ideas.', 6),
    keep('snowglobe', 'Las Vegas Snow Globe', 'It has snowed here about four times.', 12),
    keep('bobble', 'Bobblehead Showgirl', 'She says yes to everything.', 15),
  ] },
  sweets: { hint: 'something with sugar on it', sub: 'Baked this morning', greeting: 'Everything is fresh. Mostly.', bye: 'Sweet dreams', items: [
    food('donut', 'Glazed Donut', 'Still warm. Sprint +10% for 2 min.', 3, 1, 1.1, 120, '🍩'),
    food('cupcake', 'Cupcake', 'He licks the top and leaves the rest. Tips ×1.15 for 2 min.', 5, 1.15, 1, 120, '🧁'),
    food('candy', 'Bag of Candy', 'By the scoop. Sprint +15% for 90 s.', 6, 1, 1.15, 90, '🍬'),
    food('ice-cream', 'Two Scoops', 'Fish is not a flavor. He asked. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍨'),
  ] },
  thrift: { hint: 'old things with a story', sub: 'Buy, sell, no refunds', greeting: 'If you break it, it was already broken.', bye: 'All sales final', items: [
    keep('ring', 'Somebody’s Wedding Ring', 'Engraved. They will not be back for it.', 45),
    keep('chip', 'Stardust Casino Chip', 'Worth five dollars until 2006.', 18),
    keep('ashtray-dunes', 'Dunes Hotel Ashtray', 'He has a use for it.', 16),
    keep('record', 'Lounge Record', 'Live at the Sands. There is a scratch in the best part.', 9),
    keep('jacket-pin', 'Rhinestone Pin', 'A small cat, by accident.', 8),
  ] },
  motel: { hint: 'the front desk: coffee, ice, a key', sub: 'The front desk is open all night • ice down the hall', greeting: 'One night or two? …Is he with you?', bye: 'Checkout is at eleven', items: [
    food('desk-coffee', 'Front Desk Coffee', 'The pot by the bell, since this morning. Sprint +15% for 60 s.', 2, 1, 1.15, 60, '☕'),
    food('vending', 'Vending Machine Chips', 'Slot B4. They get stuck. Lou gets them unstuck. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥔'),
    food('waffle', 'Lobby Waffle', 'He pours, he flips, it beeps. Tips ×1.2 for 3 min.', 5, 1.2, 1, 180, '🧇', 'TILL TEN'),
    pack,
    keep('room-key', 'Room Key on a Plastic Diamond', 'Room 9. Drop in any mailbox.', 6),
    keep('disturb', 'Do Not Disturb Sign', 'For the one napping on the car.', 5),
  ] },
  chapel: { hint: 'get married, or just get the hat', sub: 'Walk-ins welcome • Elvis on request', greeting: 'Congratulations! And who is the lucky… cat?', bye: 'Many happy years', items: [
    item('vows', 'Ceremony', 'Vows by Elvis', 'Two songs and a blessing. Everybody cries, then tips. Tips ×1.4 for 4 min.', 60, { tip: 1.4, speed: 1, secs: 240, icon: '💒' }, 'THE KING'),
    food('cake', 'Slice of Wedding Cake', 'From the last couple. They left in a hurry. Sprint +15% for 90 s.', 7, 1, 1.15, 90, '🍰'),
    drink('toast', 'Plastic Flute of Bubbly', 'To love. 🍹 for 90 s.', 9, 90),
    keep('certificate', 'Marriage Certificate', 'Lou, and a pack of smokes. Not legal in any state.', 20),
    keep('bouquet', 'Silk Bouquet', 'Thrown four hundred times.', 14),
    keep('topper', 'Cake Topper', 'Two little people and a chewed edge.', 9),
  ] },
};

/** The menu id of a shop called `name`; the menu is made the first time somebody builds its street. */
export function sideCatalog(kind: SideKind, name: string): { id: string; hint: string } {
  const id = `side-${kind}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const { hint, ...menu } = SIDE_MENUS[kind];
  (CATALOGS as Record<string, ShopCatalog>)[id] ??= { title: name, ...menu };
  return { id, hint };
}
