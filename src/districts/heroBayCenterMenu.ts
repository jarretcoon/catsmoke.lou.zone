// What Lou can buy at the Mandalay Bay Convention Center (heroBayCenter.district.ts): the registration desk behind the doors on the court.
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const keep = (id: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat: 'Registration', name, desc: `${desc} Collectible.`, price, fx: { collect: true } as Fx, ...(tag ? { tag } : {}) });
const eat = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string) => ({ id, cat: 'Expo Hall', name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { food: { tipMult: tip, speedMult: speed, secs, icon } } as Fx });

CATALOGS['bay-center'] ??= {
  title: 'Mandalay Bay Convention Center',
  sub: 'Registration • 2 million square feet',
  greeting: 'Exhibitor, attendee or cat?',
  bye: 'Bayside is down the escalator. No, the other one.',
  items: [
    keep('bc-badge', 'Exhibitor Badge', 'It says BOOTH 4117 and nobody has seen booth 4117.', 60, 'ON SITE PRICE'),
    keep('bc-lanyard', 'Lanyard, Third of the Day', 'Sponsored by a company that makes lanyards.', 5),
    keep('bc-map', 'Hall Map', 'You are here. That is all it knows.', 3),
    keep('bc-solar', 'Panel From the Roof', 'One of 26,000. They will not miss it.', 140),
    eat('bc-pretzel', 'Expo Pretzel', 'Fourteen dollars, and worth four.', 14, 1.25, 1, 150, '🥨'),
    eat('bc-energy', 'Free Sample, Paid', 'An energy drink not yet approved for cats.', 7, 1, 1.35, 100, '🥤'),
  ],
};
