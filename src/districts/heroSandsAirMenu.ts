// What the desk of Sands Aviation has for a cat (heroSandsAir.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

CATALOGS['sands-air-desk'] ??= {
  title: 'Sands Aviation • Front desk',
  sub: '5500 Haven Street • By invitation',
  greeting: 'You are not on the list. You are, however, very soft.',
  bye: 'Please do not nap on the wing.',
  items: [
    { id: 'sands-mint', cat: 'On the counter', name: 'Bowl of Mints', desc: 'All of them. Tips x1.15 for 2 min.', price: 0, fx: { tip: 1.15, secs: 120, icon: '🍬' } },
    { id: 'sands-espresso', cat: 'On the counter', name: 'Crew Espresso', desc: 'Small cup, long flight. Faster for 3 min.', price: 5, fx: { speed: 1.2, secs: 180, icon: '☕' } },
    { id: 'sands-blanket', cat: 'From the big jet', name: 'Cashmere Blanket', desc: 'It already has cat hair on it. Collectible.', price: 85, fx: { collect: true } },
    { id: 'sands-model', cat: 'From the big jet', name: 'Desk Model of the Jumbo', desc: 'One to two hundred. He sits on it. Collectible.', price: 60, fx: { collect: true } },
  ],
} satisfies ShopCatalog;
