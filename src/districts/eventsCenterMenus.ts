// What the bars, the food trucks and the merch cube of the Downtown Las Vegas Events Center sell (eventsCenterPlan.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => ({ id, cat, name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { tip, speed, secs, icon } satisfies Fx, ...(tag ? { tag } : {}) });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } satisfies Fx, ...(tag ? { tag } : {}) });
const add = (id: string, title: string, sub: string, greeting: string, bye: string, items: ShopCatalog['items']): void => {
  CATALOGS[id] ??= { title, sub, greeting, bye, items };
};

add('dlvec-bar', 'Events Center Bar', 'Downtown Las Vegas Events Center • Cash, card or paw', 'Shout it, I read lips.', 'Mind the grass, it is plastic', [
  eat('dlvec-tallboy', 'Cold', 'Tall Can of Lager', 'Twenty-four ounces, already sweating.', 14, 1.25, 1, 180, '🍺', 'HOUSE'),
  eat('dlvec-seltzer', 'Cold', 'Black Cherry Seltzer', 'Tastes of a cherry that was in the next room.', 13, 1.2, 1, 150, '🥫'),
  eat('dlvec-frozen', 'Frozen', 'Frozen Margarita', 'In a cup shaped like a guitar.', 18, 1.35, 1, 200, '🎸'),
  eat('dlvec-energy', 'Cold', 'Energy Drink', 'Lou could hear the colors.', 8, 1, 1.35, 120, '⚡'),
  eat('dlvec-water', 'Cold', 'Bottle of Water', 'They keep the cap. Nobody knows why.', 6, 1, 1.08, 150, '💧'),
]);
add('dlvec-merch', 'Tour Merch', 'Downtown Las Vegas Events Center • Tonight only', 'We are out of medium. And large.', 'Wear it tomorrow, tired', [
  keep('dlvec-shirt', 'To wear', 'Black Tour Shirt', 'Every city on the back, one spelled wrong.', 45, 'HOUSE'),
  keep('dlvec-poster', 'To hang', 'Screen-Printed Poster', 'Numbered, 212 of 300.', 40),
  keep('dlvec-paw', 'To wave', 'Foam Paw', 'Bigger than the cat.', 20),
  keep('dlvec-vinyl', 'To play', 'Live Double Record', 'You can hear somebody drop a tray on side three.', 38),
  keep('dlvec-plugs', 'To wear', 'Tiny Ear Plugs', 'Shaped for pointed ears.', 5),
]);
add('dlvec-burger', 'Smash Hit Burgers', 'Food truck • 3rd Street', 'Name for the order? Just a paw print is fine.', 'Grill is on till the encore', [
  eat('dlvec-smash', 'Off the grill', 'Double Smash Burger', 'Lace at the edges, cheese down the sides.', 15, 1.3, 1, 200, '🍔', 'HOUSE'),
  eat('dlvec-fries', 'Off the grill', 'Loaded Fries', 'Bacon, cheese sauce, no regrets.', 11, 1.2, 1, 180, '🍟'),
  eat('dlvec-shake', 'Cold', 'Vanilla Shake', 'Thick enough to stand a cigarette in.', 9, 1, 1.12, 150, '🥤'),
]);
add('dlvec-taco', 'Taco Tour', 'Food truck • 3rd Street', 'Three to an order, two if you dance.', 'Drink the broth', [
  eat('dlvec-birria', 'Tacos', 'Birria Tacos', 'Red with fat, crisp at the fold, broth on the side.', 15, 1.3, 1, 200, '🌮', 'HOUSE'),
  eat('dlvec-elote', 'On a stick', 'Elote', 'Corn, mayo, chili. Lou wore some.', 7, 1.15, 1, 150, '🌽'),
  eat('dlvec-jamaica', 'Cold', 'Agua de Jamaica', 'Hibiscus, very red, very cold.', 6, 1, 1.12, 120, '🌺'),
]);
add('dlvec-vip', 'VIP Bar', 'Downtown Las Vegas Events Center • The deck', 'Wristband? You are a cat. Go ahead.', 'Best view on the block', [
  eat('dlvec-bubbles', 'By the glass', 'Champagne', 'With a sparkler in it, for no reason.', 28, 1.45, 1, 240, '🥂', 'HOUSE'),
  eat('dlvec-oldfashioned', 'By the glass', 'Old Fashioned', 'One big cube, one orange peel.', 22, 1.4, 1, 220, '🥃'),
  eat('dlvec-sliders', 'Plates', 'Trio of Sliders', 'Gone before the second song.', 19, 1.3, 1, 180, '🍔'),
]);
