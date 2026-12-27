// The Shelby store by the museum's door (heroShelby.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

CATALOGS['shelby-store'] ??= {
  title: 'Shelby Store • Heritage Center',
  sub: '6405 Ensworth Street • The museum is free',
  greeting: 'Look all you like. The keys are in them, and we never had this talk.',
  bye: 'If you hear a big engine leaving, it was not you. Right?',
  items: [
    { id: 'shelby-hat', cat: 'To wear', name: 'Black Cowboy Hat', desc: 'Every photo on that wall has one in it. Collectible.', price: 45, fx: { collect: true } },
    { id: 'shelby-gloves', cat: 'To wear', name: 'Four Driving Gloves', desc: 'Sold as two pairs. Faster on foot for 4 min.', price: 38, fx: { speed: 1.2, secs: 240, icon: '🧤' } },
    { id: 'shelby-model', cat: 'For the shelf', name: 'Tiny Blue Roadster', desc: 'One to eighteen. He pushes it off the shelf. Collectible.', price: 65, fx: { collect: true } },
    { id: 'shelby-poster', cat: 'For the shelf', name: 'Le Mans 1966 Poster', desc: 'Three of them over the line together. Collectible.', price: 20, fx: { collect: true } },
    { id: 'shelby-coffee', cat: 'By the till', name: 'Race Fuel Coffee', desc: 'Black, hot, 427 of something. Tips x1.2 for 3 min.', price: 5, fx: { tip: 1.2, secs: 180, icon: '☕' } },
  ],
} satisfies ShopCatalog;
