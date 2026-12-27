// What the desk of 5 Star Helicopter Tours has for a cat (heroFiveStar.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

CATALOGS['five-star-desk'] ??= {
  title: '5 Star Helicopter Tours',
  sub: 'Haven Street • Check in 30 minutes before you fly',
  greeting: 'We have to ask everybody’s weight. It is not personal.',
  bye: 'Heads down till you are past the blades.',
  items: [
    { id: 'fs-headset', cat: 'To wear out', name: 'Headset, Slightly Large', desc: 'Built for two human ears. Collectible.', price: 45, fx: { collect: true } },
    { id: 'fs-photo', cat: 'To wear out', name: 'Photo by the Helicopter', desc: 'He blinked in all four. Collectible.', price: 25, fx: { collect: true } },
    { id: 'fs-ginger', cat: 'Before the flight', name: 'Ginger Ale', desc: 'For the stomach. A little faster for 2 min.', price: 5, fx: { speed: 1.12, secs: 120, icon: '🥤' } },
    { id: 'fs-champagne', cat: 'After the flight', name: 'Landing Champagne', desc: 'Plastic flute, real bubbles. 🍹 for 90 s.', price: 18, fx: { buzz: 90 } },
  ],
};
