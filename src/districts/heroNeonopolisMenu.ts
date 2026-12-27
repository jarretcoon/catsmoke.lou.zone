// What Lou can buy at Neonopolis (heroNeonopolis.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => ({ id, cat, name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { food: { tipMult: tip, speedMult: speed, secs, icon } } as Fx, ...(tag ? { tag } : {}) });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } as Fx, ...(tag ? { tag } : {}) });
const add = (id: string, title: string, sub: string, greeting: string, bye: string, items: ShopCatalog['items']): void => {
  CATALOGS[id] ??= { title, sub, greeting, bye, items };
};

add('neo-dennys', 'Denny’s', 'Neonopolis • open all night, chapel in the back', 'Booth, counter or altar?', 'Come back when you are hungry. Or in love.', [
  eat('nd-slam', 'Breakfast', 'Grand Slam', 'Two of everything, twice.', 15, 1.4, 1, 210, '🥞', 'HOUSE'),
  eat('nd-skillet', 'Breakfast', 'Fremont Skillet', 'It is still talking when it lands.', 17, 1.45, 1, 180, '🍳'),
  eat('nd-coffee', 'Drinks', 'Bottomless Coffee', 'He found the bottom.', 4, 1, 1.35, 120, '☕'),
  keep('nd-wedding', 'The chapel', 'Married at Denny’s', 'A real certificate, a T-shirt and two Slams. The other half did not turn up.', 199, 'BEST SELLER'),
]);
add('neo-heart', 'Heart Attack Grill', 'Closed since May 2026 • souvenirs only', 'The doctor is out. For good.', 'Go and see a real one.', [
  keep('nh-gown', 'The last box', 'Hospital Gown', 'Open at the back, like all the good ones.', 25, 'LAST ONES'),
  keep('nh-band', 'The last box', 'Patient Wristband', 'NAME: LOU. WEIGHT: 11 LB. EATS FREE: NO.', 6),
  keep('nh-scale', 'The last box', 'A Turn on the Big Scale', 'The sign says 350. He is 339 short.', 1),
]);
add('neo-eatery', 'International Eatery', 'Sweets • strombolis • teriyaki', 'Pick a flag.', 'Safe travels.', [
  eat('ne-strom', 'Italy', 'Stromboli', 'A pizza that is keeping a secret.', 11, 1.35, 1, 180, '🥖'),
  eat('ne-teri', 'Japan', 'Teriyaki Bowl', 'Mostly chicken by the time he sat down.', 13, 1.35, 1, 180, '🍱'),
  eat('ne-sweet', 'Sweets', 'Banana Split', 'Three scoops, one cat, no banana.', 9, 1, 1.35, 120, '🍨'),
]);
add('neo-meow', 'Cat’s Meow', 'Karaoke • Neonopolis', 'Finally. We named the place for you.', 'The stage misses you already.', [
  eat('nm-shot', 'The bar', 'Liquid Courage', 'He was already brave.', 9, 1.2, 1.2, 120, '🥃'),
  eat('nm-pitcher', 'The bar', 'Pitcher for the Table', 'The table is one cat.', 24, 1.5, 1, 240, '🍺', 'HOUSE'),
  keep('nm-song', 'The stage', 'One Song, Full Lights', 'He held one note for four minutes. It was the right note.', 10, 'SING IT'),
  keep('nm-shirt', 'To keep', 'Cat’s Meow T-shirt', 'It is about him. He has decided.', 22),
]);
add('neo-toys', 'The Toy Shack', 'Vintage toys and little cars', 'Please do not bat them off the shelf.', 'You break it, you know the rest.', [
  keep('nt-redline', 'Behind the glass', 'Redline Race Car, 1968', 'Two inches long and worth more than the last car he stole.', 120, 'RARE'),
  keep('nt-mouse', 'On the shelf', 'Wind-Up Tin Mouse', 'Appraised for eleven seconds, then caught.', 18),
  keep('nt-taxi', 'On the shelf', 'Little Yellow Cab', 'The only cab in town with no meter.', 9),
]);
add('neo-axes', 'Axehole', 'Axe throwing • Neonopolis', 'Closed shoes. You have no shoes. All right.', 'Count your toes. Beans. Whatever.', [
  keep('na-hour', 'The lanes', 'One Hour in a Lane', 'Missed the target, hit the scoreboard, won.', 35),
  keep('na-patch', 'To keep', 'Bullseye Patch', 'Awarded for stopping.', 8),
  eat('na-beer', 'The bar', 'Lane Beer', 'Two at most, says the wall of axes.', 8, 1.25, 1, 150, '🍺'),
]);
add('neo-nerd', 'The Nerd', 'Bar, comics and bowling • upstairs', 'Password? Just kidding. Nobody ever guesses it.', 'Live long and tip well.', [
  eat('nn-potion', 'The bar', 'Mana Potion', 'Blue, glowing, plus ten to swagger.', 14, 1, 1.45, 150, '🧪', 'HOUSE'),
  eat('nn-nachos', 'The bar', 'Critical Hit Nachos', 'He rolled a natural twenty on the cheese.', 13, 1.4, 1, 180, '🧀'),
  keep('nn-frame', 'The lanes', 'A Frame of Bowling', 'Knocked over all ten by walking past them.', 12),
  keep('nn-comic', 'To keep', 'Issue No. 1, Slightly Chewed', 'Mint condition when he got it.', 40),
]);
