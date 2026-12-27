// What the bars under the Fremont Street garage sell (heroFremontGarage.district.ts).
import { CATALOGS } from '../shopCatalogs.ts';
import type { ShopCatalog } from '../abcShop.ts';

type Fx = NonNullable<ShopCatalog['items'][number]['fx']>;
const eat = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => ({ id, cat, name, desc: `${desc} ${tip > 1 ? `Tips ×${tip}` : `Speed ×${speed}`} for ${secs} s.`, price, fx: { food: { tipMult: tip, speedMult: speed, secs, icon } } as Fx, ...(tag ? { tag } : {}) });
const keep = (id: string, cat: string, name: string, desc: string, price: number, tag?: string) => ({ id, cat, name, desc: `${desc} Collectible.`, price, fx: { collect: true } as Fx, ...(tag ? { tag } : {}) });
const add = (id: string, title: string, sub: string, greeting: string, bye: string, items: ShopCatalog['items']): void => {
  CATALOGS[id] ??= { title, sub, greeting, bye, items };
};

add('fsg-tavern', 'Hennessey’s Tavern', 'Fremont Street • under the big glass', 'Pint? The one upstairs is taken.', 'Mind the glass.', [
  eat('fh-pint', 'The bar', 'A Proper Pint', 'Eighty feet shorter than the one outside.', 9, 1.25, 1, 180, '🍺', 'HOUSE'),
  eat('fh-irish', 'The bar', 'Irish Coffee', 'Breakfast, in the sense that it is morning somewhere.', 11, 1, 1.35, 150, '☕'),
  eat('fh-pie', 'The kitchen', 'Shepherd’s Pie', 'No shepherds. He checked.', 16, 1.45, 1, 210, '🥧'),
  keep('fh-mat', 'To keep', 'Beer Mat With a Number on It', 'It is the number of the bar.', 3),
]);
add('fsg-mickie', 'Mickie Finnz', 'Fish house • Fremont Street', 'Sit anywhere that is not wet.', 'Rinse your tail.', [
  eat('fm-taco', 'Fish', 'Two Fish Tacos', 'He ate the fish and left the taco.', 14, 1.45, 1, 210, '🌮', 'HIS IDEA'),
  eat('fm-bucket', 'The bar', 'Bucket of Beer', 'He sat in it when it was empty.', 28, 1.5, 1, 240, '🪣'),
  eat('fm-oyster', 'Fish', 'Oyster Shooter', 'Gone before the lime.', 7, 1, 1.3, 120, '🦪'),
  keep('fm-shirt', 'To keep', 'Hawaiian Shirt, One Size', 'The size is not his.', 32),
]);
add('fsg-brass', 'Brass Lounge', 'Cocktails • Fremont Street', 'Shh. It is dark for a reason.', 'You were never here.', [
  eat('fb-old', 'The bar', 'Old Fashioned', 'So is he.', 13, 1.35, 1, 180, '🥃', 'HOUSE'),
  eat('fb-negroni', 'The bar', 'Negroni', 'Bitter. They get along.', 13, 1, 1.35, 150, '🍹'),
  keep('fb-match', 'To keep', 'Brass Lounge Matchbook', 'Twenty matches. He has plans for all of them.', 2),
]);
