import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The Arts Factory on Charleston (districts/artsDistrict.district.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });

Object.assign(CATALOGS, {
  'arts-factory': {
    title: 'The Arts Factory',
    sub: 'Prints • Postcards • Coffee • Please do not scratch the paintings',
    greeting: 'The painter looks at Lou, then at the empty canvas, then at Lou again. Do not move, they say.',
    bye: 'Back to Charleston',
    items: [
      item('arts-portrait', 'Pictures', 'Portrait of a Cat, Smoking', 'Oil on canvas. It took nine minutes and it is the best thing in the building. Collectible.', 60, { collect: true, degen: [20, 'Sat for a Portrait'] }, 'LOU’S PICK'),
      item('arts-postcard', 'Pictures', 'Greetings Postcard', 'The wall on Main Street, small enough to mail. Collectible.', 3, { collect: true }),
      item('arts-print', 'Pictures', 'Showgirl Print, Signed', 'Signed by the artist, or by somebody with a pen. Collectible.', 25, { collect: true }),
      item('arts-brush', 'Pictures', 'Very Small Paintbrush', 'The forty-five foot one was not for sale. Collectible.', 6, { collect: true }),
      item('arts-coffee', 'Café', 'Gallery Coffee', 'Served in a jar. Runs ×1.25 for 4 min.', 6, { speed: 1.25, secs: 240, icon: '☕' }),
      item('arts-wine', 'Café', 'Opening Night Wine', 'Free on First Friday. It is not First Friday. Tips ×1.3 for 4 min, and a buzz.', 9, { tip: 1.3, secs: 240, buzz: 12, icon: '🍷' }),
      item('arts-smokes', 'Café', 'Artist’s Cigarettes', '+12 smokes, already half thought about.', 9, { smokes: 12 }),
    ],
  },
});
