// What the shops of Downtown Container Park sell (containerParkPlan.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => ({ id, cat, name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { tip, speed, secs, icon } satisfies Fx, ...(tag ? { tag } : {}) });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } satisfies Fx, ...(tag ? { tag } : {}) });
const add = (id: string, title: string, sub: string, greeting: string, bye: string, items: ShopCatalog['items']): void => {
  CATALOGS[id] ??= { title, sub, greeting, bye, items };
};

add('cp-tacos', 'Pinches Tacos', 'Container Park • Tortillas by hand', 'How many? Nobody has one.', 'Salsa is on the counter', [
  eat('cp-taco-pastor', 'Tacos', 'Taco al Pastor', 'Off the spit, pineapple on top.', 5, 1.2, 1, 150, '🌮', 'HOUSE'),
  eat('cp-taco-asada', 'Tacos', 'Taco de Asada', 'Charred at the edges.', 5, 1.15, 1, 150, '🌮'),
  eat('cp-taco-pescado', 'Tacos', 'Fish Taco', 'Ordered twice. Lou approves of the menu.', 6, 1.25, 1, 150, '🐟'),
  eat('cp-horchata', 'Drinks', 'Horchata', 'Cinnamon and ice.', 4, 1, 1.12, 120, '🥤'),
]);
add('cp-bucket', 'Bucket List', 'Container Park • Hot chicken', 'Mild, hot, or are you sure?', 'Napkins are free', [
  eat('cp-tenders', 'Chicken', 'Bucket of Tenders', 'Six in a tin pail, pickles underneath.', 14, 1.25, 1, 180, '🍗', 'HOUSE'),
  eat('cp-hot', 'Chicken', 'The Extra Hot One', 'Lou ran twice round the playground.', 12, 1, 1.3, 90, '🔥'),
  eat('cp-lemonade', 'Drinks', 'Pink Lemonade', 'In a jar, with a handle.', 5, 1, 1.1, 120, '🍋'),
]);
add('cp-waffelato', 'Waffelato', 'Container Park • Gelato and waffles', 'Smell that? It is the iron.', 'Eat fast, it is Vegas', [
  eat('cp-waffle', 'Sweet', 'Waffle with Two Scoops', 'Hazelnut and salted milk.', 11, 1.2, 1, 180, '🧇', 'HOUSE'),
  eat('cp-gelato', 'Sweet', 'Cup of Gelato', 'Pistachio, the grey kind, the good kind.', 7, 1.15, 1, 120, '🍨'),
  eat('cp-affogato', 'Sweet', 'Affogato', 'Ice cream, then espresso over it.', 8, 1, 1.2, 120, '☕'),
]);
add('cp-buns', 'Blooming Buns', 'Container Park • Bakery', 'They came out a minute ago.', 'Mind the glaze', [
  eat('cp-rose-bun', 'Buns', 'Rose Cinnamon Bun', 'Rolled like a flower.', 7, 1.2, 1, 150, '🌹', 'HOUSE'),
  eat('cp-ube-bun', 'Buns', 'Ube Bun', 'Purple all the way through.', 7, 1.15, 1, 150, '🧁'),
]);
add('cp-boba', 'No. 1 Boba Tea', 'Container Park • Shaken to order', 'Ice? Sugar? How much of each?', 'Stab the lid hard', [
  eat('cp-boba-brown', 'Tea', 'Brown Sugar Milk Tea', 'Stripes down the cup.', 7, 1.15, 1, 150, '🧋', 'HOUSE'),
  eat('cp-boba-taro', 'Tea', 'Taro Milk Tea', 'Pearls Lou can bat about.', 7, 1, 1.12, 150, '🧋'),
  eat('cp-boba-mango', 'Tea', 'Mango Green Tea', 'Cold enough to hurt.', 6, 1, 1.15, 120, '🥭'),
]);
add('cp-bbq', 'Big Smoke BBQ', 'Container Park • Low and slow', 'Brisket is ready. It has been since four.', 'Take the wet wipes', [
  eat('cp-brisket', 'By the plate', 'Brisket Plate', 'Bark like a tree, white bread, pickles.', 19, 1.3, 1, 200, '🥩', 'HOUSE'),
  eat('cp-ribs', 'By the plate', 'Half Rack', 'Lou took the bones home.', 17, 1.25, 1, 180, '🍖'),
  eat('cp-corn', 'Sides', 'Street Corn', 'Chili, lime, cotija.', 6, 1.1, 1, 120, '🌽'),
]);
add('cp-bin', 'Bin 702', 'Container Park • Wine and small plates', 'Red, white or orange?', 'Come back for the cheese', [
  eat('cp-red', 'By the glass', 'Glass of Red', 'Spanish, and proud of it.', 13, 1.3, 1, 180, '🍷', 'HOUSE'),
  eat('cp-orange', 'By the glass', 'Orange Wine', 'It is not made from oranges. Everybody asks.', 15, 1.35, 1, 180, '🥂'),
  eat('cp-cheese', 'Plates', 'Cheese Board', 'Three cheeses, honey, one very interested cat.', 18, 1.25, 1, 240, '🧀'),
]);
add('cp-oak', 'Oak & Ivy', 'Container Park • American craft cocktails', 'Barrel-aged, or do you want it today?', 'Watch the step', [
  eat('cp-apple', 'Whiskey', 'Apple Pie Old Fashioned', 'With a real slice of pie on the glass.', 17, 1.4, 1, 200, '🥧', 'HOUSE'),
  eat('cp-aged', 'Whiskey', 'Barrel-Aged Manhattan', 'Six weeks in the little barrel behind the bar.', 18, 1.4, 1, 200, '🥃'),
  eat('cp-mule', 'Whiskey', 'Kentucky Mule', 'Copper cup. They count them.', 14, 1.3, 1, 180, '🫚'),
]);
add('cp-vintaged', 'Vintaged', 'Container Park • Old clothes, new prices', 'Everything here has been to a better party.', 'Wash it cold', [
  keep('cp-tour-tee', 'Racks', '1989 Tour Shirt', 'Thin as paper, cities down the back.', 48, 'ONE ONLY'),
  keep('cp-bomber', 'Racks', 'Satin Bomber Jacket', 'A tiger on it. Lou would like a word.', 95),
  keep('cp-pin', 'Case', 'Stardust Key Fob', 'Room 1412. The room is gone.', 30),
]);
add('cp-cinloco', 'Cinloco', 'Container Park • Jewelry made here', 'Try it on. It bends.', 'Do not sleep in the rings', [
  keep('cp-ring', 'Silver', 'Hammered Silver Ring', 'Fits a tail.', 45, 'HOUSE'),
  keep('cp-mantis-pin', 'Silver', 'Little Mantis Pin', 'It does not breathe fire. We asked.', 28),
  keep('cp-turquoise', 'Silver', 'Turquoise Collar Charm', 'Nevada stone.', 60),
]);
add('cp-boutique', 'KRP Boutique', 'Container Park • Local makers', 'New things came in this morning.', 'It looked good on you', [
  keep('cp-shades', 'Rails', 'Round Sunglasses', 'Amber. Very tiny. Very cool.', 22),
  keep('cp-scarf', 'Rails', 'Desert Print Scarf', 'Joshua trees, badly drawn, beautifully.', 26),
]);
add('cp-sage', 'Mama Sage', 'Container Park • Candles, sage, crystals', 'You carry a lot of smoke with you, little one.', 'Go lightly', [
  keep('cp-sage-bundle', 'Shelf', 'Bundle of Sage', 'Lou tried to smoke it.', 12, 'HOUSE'),
  keep('cp-crystal', 'Shelf', 'Amethyst', 'Said to help with cravings. Said.', 18),
  keep('cp-candle', 'Shelf', 'Neon Boneyard Candle', 'Smells of dust, sugar and warm glass.', 24),
]);
add('cp-cowgirl', 'The Retro Cowgirl', 'Container Park • Boots and big hats', 'Well, howdy, whiskers.', 'Ride careful', [
  keep('cp-pink-hat', 'Hats', 'Pink Felt Cowboy Hat', 'With a tiara sewn to it.', 55, 'HOUSE'),
  keep('cp-boots', 'Boots', 'White Fringe Boots', 'Four would be extra.', 120),
  keep('cp-bolo', 'Hats', 'Rhinestone Bolo Tie', 'For weddings and warrants.', 32),
]);
add('cp-kappa', 'Kappa Toys', 'Container Park • Toys for everybody', 'You break it, you play with it.', 'Have a fun day', [
  keep('cp-slinky', 'Toys', 'Metal Slinky', 'It went down all four steps. Lou went after it.', 9),
  keep('cp-slime', 'Toys', 'Tub of Neon Slime', 'It is in the fur now.', 8, 'HOUSE'),
  keep('cp-rubber-cat', 'Toys', 'Rubber Cat', 'It squeaks. Lou finds this rude.', 7),
  keep('cp-kite', 'Toys', 'Mantis Kite', 'Ten feet of green tail.', 24),
]);
add('cp-beauty', 'Beauty Lounge', 'Container Park, upstairs • Brows, nails, whiskers', 'Sit. No, on the chair.', 'Do not lick it for an hour', [
  keep('cp-claws', 'Chair', 'Claw Polish, Neon Pink', 'All eighteen of them.', 25, 'HOUSE'),
  keep('cp-brush', 'Chair', 'Good Boy Brush', 'Boar bristle. He pretends to hate it.', 18),
]);
add('cp-gallery', 'The Loft Gallery', 'Container Park, upstairs • Local art', 'The small ones are easier to steal. I mean carry.', 'Hang it straight', [
  keep('cp-print', 'Walls', 'Mantis at Midnight', 'Screen print, one of fifty.', 40, 'HOUSE'),
  keep('cp-painting', 'Walls', 'Portrait of a Smoking Cat', 'The likeness is uncanny.', 150),
]);
add('cp-dome', 'The Dome', 'Container Park • Films all the way round', 'Lie back. No smoking, the ceiling remembers.', 'Mind your step, it is bright out', [
  eat('cp-dome-stars', 'Tonight', 'Desert Stars', 'Twenty minutes of sky, lying down.', 12, 1.35, 1, 240, '🌌', 'HOUSE'),
  eat('cp-dome-reef', 'Tonight', 'Down on the Reef', 'Lou swatted at the ceiling throughout.', 12, 1.3, 1, 240, '🐠'),
]);
