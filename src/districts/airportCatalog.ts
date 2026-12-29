// The two front desks on the airport's west side (airportSignature.ts): the private terminal's and the helicopter company's. They open in the shared
// shop dialog like every other counter; the prices are the game's.
import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx']): AbcItem => ({ id, cat, name, desc, price, fx });

Object.assign(CATALOGS, {
  'ap-signature-desk': {
    title: 'Signature Aviation • Front desk',
    sub: 'The private terminal • Harry Reid International',
    greeting: 'Welcome in. Flying private today, or just admiring the carpet? Coffee and cookies are on us.',
    bye: 'Safe travels',
    items: [
      item('sig-cookie', 'Lounge', 'Warm chocolate chip cookie', 'Baked for the crews. Tips ×1.05 for 90 s.', 0, { tip: 1.05, speed: 1, secs: 90, icon: '🍪' }),
      item('sig-coffee', 'Lounge', 'Crew coffee', 'Hot and free. A little faster for 2 min.', 0, { tip: 1, speed: 1.08, secs: 120, icon: '☕' }),
      item('sig-tag', 'Keepsakes', 'Ramp pass keepsake', 'A laminated tag that gets you nowhere past the fence, stylishly.', 15, { collect: true, degen: [6, 'Flies Private'] }),
    ],
  },
  'ap-maverick-desk': {
    title: 'Maverick Helicopters • Front desk',
    sub: 'Las Vegas Boulevard South • Helicopter tours',
    greeting: 'Hey there. Flights are booked solid, but the gift counter is open.',
    bye: 'Look up sometime',
    items: [
      item('mav-cap', 'Gift counter', 'Flight crew cap', 'Black, with a little helicopter on it.', 24, { collect: true, degen: [5, 'Rotor Head'] }),
      item('mav-model', 'Gift counter', 'Model helicopter', 'Silver with the red stripe. Lou knocks it off a table later.', 30, { collect: true, degen: [8, 'Collector'] }),
      item('mav-water', 'Gift counter', 'Cold water', 'It is the desert. A little faster for 2 min.', 4, { tip: 1, speed: 1.06, secs: 120, icon: '💧' }),
    ],
  },
});
