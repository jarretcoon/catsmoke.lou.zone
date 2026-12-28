// What the front desk of the NetJets terminal has for a cat with a hat (heroWestAir.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string) => ({ id, cat, name, desc, price, fx: { tip, speed, secs, icon } satisfies Fx });
const keep = (id: string, cat: string, name: string, desc: string, price: number) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } satisfies Fx });

CATALOGS['west-netjets-desk'] ??= {
  title: 'NetJets • Front desk',
  sub: 'The owners’ terminal • Harry Reid International',
  greeting: 'Welcome. Your tail number? No, the airplane’s.',
  bye: 'Wheels up whenever you are.',
  items: [
    eat('wn-water', 'Lounge', 'Chilled towel and water', 'He sat on the towel. A little faster for 2 min.', 0, 1, 1.08, 120, '💧'),
    eat('wn-shrimp', 'Lounge', 'Shrimp cocktail', 'Catering for flight 1 of 1. Tips x1.3 for 3 min.', 28, 1.3, 1, 180, '🍤'),
    eat('wn-espresso', 'Lounge', 'Double espresso', 'Served on a tray by somebody who knows his name. Faster for 2 min.', 9, 1, 1.3, 120, '☕'),
    keep('wn-share', 'Ownership', 'One Millionth of a Jet', 'It is a rivet. It comes with a certificate.', 75),
    keep('wn-model', 'Ownership', 'Desk Model, 1:72', 'White, with a stand. Already on the floor.', 60),
    keep('wn-slippers', 'Cabin', 'Cabin Slippers, Two Pairs', 'Four feet, so two pairs.', 40),
  ],
};
