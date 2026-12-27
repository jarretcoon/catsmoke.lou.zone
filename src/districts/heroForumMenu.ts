// What Lou can buy at Caesars Forum (heroForum.district.ts): the registration desks behind the two rows of doors, and the coffee cart on the plaza.
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => ({ id, cat, name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { food: { tipMult: tip, speedMult: speed, secs, icon } } as Fx, ...(tag ? { tag } : {}) });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } as Fx, ...(tag ? { tag } : {}) });
const add = (id: string, title: string, sub: string, greeting: string, bye: string, items: ShopCatalog['items']): void => {
  CATALOGS[id] ??= { title, sub, greeting, bye, items };
};

add('forum-desk', 'Caesars Forum', 'Registration • 3911 Koval Ln', 'Name? Company? Species?', 'Badges must be visible at all times.', [
  keep('fd-badge', 'Registration', 'All-Access Badge', 'It says LOU, and under it SENIOR VICE PRESIDENT.', 45, 'ON SITE PRICE'),
  keep('fd-tote', 'Registration', 'Tote Bag of Pens', 'Eleven pens, one stress ball, no reason.', 15),
  keep('fd-keynote', 'Registration', 'Keynote Seat, Row 200', 'The largest ballroom without a pillar in the world, and he is at the back of it.', 90),
  eat('fd-lunch', 'Lunch', 'Boxed Lunch', 'Turkey, an apple, a cookie. He ate the turkey.', 24, 1.3, 1, 180, '🥪'),
  eat('fd-coffee', 'Lunch', 'Urn Coffee', 'Has been on since the opening remarks.', 6, 1, 1.25, 120, '☕'),
]);
add('forum-cart', 'Plaza Coffee Cart', 'The Forum Plaza', 'You have nine minutes until the next session.', 'Good luck with the breakout room.', [
  eat('fc-latte', 'Coffee', 'Oat Milk Latte', 'With a cat in the foam. A poor likeness.', 8, 1, 1.3, 150, '☕', 'HOUSE'),
  eat('fc-cold', 'Coffee', 'Cold Brew, Large', 'He can hear colors.', 9, 1, 1.4, 90, '🧊'),
  eat('fc-danish', 'Bakery', 'Conference Danish', 'It has seen three conferences.', 6, 1.25, 1, 150, '🥐'),
  keep('fc-sleeve', 'To keep', 'Signed Cup Sleeve', 'It says LEW.', 4),
]);
