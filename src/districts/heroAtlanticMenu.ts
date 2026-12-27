// What the desk of Atlantic Aviation has for a cat (heroAtlantic.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

CATALOGS['atlantic-desk'] ??= {
  title: 'Atlantic Aviation • Front desk',
  sub: '275 East Tropicana Avenue • Private terminal',
  greeting: 'Your crew is in the snooze room. So is somebody’s cat. Oh.',
  bye: 'Your car can meet you at the wing.',
  items: [
    { id: 'atl-popcorn', cat: 'Lounge', name: 'Fresh Popcorn', desc: 'From the machine. Tips x1.15 for 2 min.', price: 0, fx: { tip: 1.15, secs: 120, icon: '🍿' } },
    { id: 'atl-coffee', cat: 'Lounge', name: 'Pilot Coffee', desc: 'It has kept people up since 1997. Faster for 3 min.', price: 4, fx: { speed: 1.2, secs: 180, icon: '☕' } },
    { id: 'atl-snooze', cat: 'Crew only', name: 'Hour in the Snooze Room', desc: 'Dark, quiet, a very soft chair. Two stars fewer.', price: 60, fx: { heat: 2 } },
    { id: 'atl-chock', cat: 'Crew only', name: 'Yellow Wheel Chock', desc: 'The jet will be fine. Collectible.', price: 20, fx: { collect: true } },
  ],
};
