// What the line outside Zouk sells, at the red porch on the corner of Resorts World (heroResortsBase.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => ({ id, cat, name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { tip, speed, secs, icon } satisfies Fx, ...(tag ? { tag } : {}) });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } satisfies Fx, ...(tag ? { tag } : {}) });
const add = (id: string, title: string, sub: string, greeting: string, bye: string, items: ShopCatalog['items']): void => {
  CATALOGS[id] ??= { title, sub, greeting, bye, items };
};

add('rw-line', 'Zouk Nightclub', 'The line outside • Resorts World', 'Doors at 10:30. Cats at 10:31.', 'Keep the line moving, whiskers', [
  keep('rwl-wristband', 'To wear', 'Line Wristband', 'Gets you to the front of the line you are already in.', 30, 'HOUSE'),
  keep('rwl-stick', 'To wave', 'Red Foam Glow Stick', 'It blinks to the beat. Any beat.', 12),
  eat('rwl-spritz', 'For the wait', 'Red Porch Spritz', 'Exactly the color of the doorway.', 21, 1.35, 1, 200, '🍹'),
  eat('rwl-energy', 'For the wait', 'Sugar-Free Energy Shot', 'For a cat that naps sixteen hours a day.', 9, 1, 1.3, 120, '⚡'),
]);
