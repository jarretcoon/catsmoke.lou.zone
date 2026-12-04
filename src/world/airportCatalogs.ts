import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Terminal 1's counters (airport.ts): the three check-in rows (Southwest, Spirit and Allegiant, the carriers on the
 * CHECK-IN · BAG DROP board) and the security checkpoint. They open in the shared shop dialog like every other
 * counter on the Strip, so they pay out through the same economy. Prices are the game's, not the airlines' fare rules.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Counter', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'ap-checkin-wn': {
    title: 'Southwest • Check-in & bag drop',
    sub: 'Row A • Terminal 1 • Harry Reid International',
    greeting: 'Welcome to Southwest. Any bags to check? Is that a cat? It is a cat.',
    bye: 'Have a great flight',
    items: [
      item('wn-pass', 'Souvenirs', 'Boarding Pass (A-list keepsake)', 'A printed pass with Lou’s name misspelled. Collectible.', 0, { collect: true, degen: [5, 'Frequent Flyer'] }),
      food('wn-early', 'EarlyBird Check-In', 'First in line, first to the good seat. A little faster for 4 min.', 25, 1.0, 1.1, 240, '🎟️'),
      food('wn-bag', 'Checked Bag', 'Lighter pockets, lighter step. A little faster for 3 min.', 35, 1.0, 1.08, 180, '🧳'),
      food('wn-pet', 'Pet in Cabin', 'Lou rides in a carrier and every tourist coos. Tips ×1.25 for 3 min.', 95, 1.25, 1, 180, '🐈', 'PET FRIENDLY'),
      food('wn-peanuts', 'Bag of Peanuts', 'The flight snack, bought early. Tips ×1.1 for 90 s.', 3, 1.1, 1, 90, '🥜'),
    ],
  },
  'ap-checkin-nk': {
    title: 'Spirit • Check-in & bag drop',
    sub: 'Row B • Terminal 1 • Harry Reid International',
    greeting: 'Spirit Airlines. The fare was the cheap part. Let me read you the rest.',
    bye: 'Thanks for flying Spirit',
    items: [
      item('nk-pass', 'Souvenirs', 'Printed Boarding Pass', 'Printed at the counter, which costs extra. Collectible.', 10, { collect: true, degen: [5, 'Frequent Flyer'] }),
      food('nk-carryon', 'Carry-On Bag', 'It fits in the sizer, barely. A little faster for 3 min.', 65, 1.0, 1.1, 180, '🎒'),
      food('nk-seat', 'Seat Selection', 'A window, so Lou can watch the Strip shrink. Tips ×1.2 for 3 min.', 30, 1.2, 1, 180, '💺'),
      food('nk-water', 'Cup of Water', 'Yes, they charge for it. Tips ×1.05 for 60 s.', 4, 1.05, 1, 60, '🥤', 'WATER'),
      food('nk-pet', 'Pet in Cabin', 'A carrier under the seat in front. Tips ×1.25 for 3 min.', 110, 1.25, 1, 180, '🐈'),
    ],
  },
  'ap-checkin-g4': {
    title: 'Allegiant • Check-in & bag drop',
    sub: 'Row C • Terminal 1 • Harry Reid International',
    greeting: 'Allegiant. Nonstop from Las Vegas to the small cities you have not been to yet.',
    bye: 'Safe travels',
    items: [
      item('g4-pass', 'Souvenirs', 'Boarding Pass (small-city edition)', 'A pass to somewhere with one stoplight. Collectible.', 0, { collect: true, degen: [5, 'Frequent Flyer'] }),
      food('g4-bundle', 'Bags & Seat Bundle', 'Everything in one price. A little faster for 4 min.', 80, 1.0, 1.1, 240, '🎫'),
      food('g4-legroom', 'Extra-Legroom Seat', 'Room to stretch out a tail. Tips ×1.2 for 3 min.', 40, 1.2, 1, 180, '💺'),
      food('g4-pet', 'Pet in Cabin', 'In the carrier, please, and quiet. Tips ×1.25 for 3 min.', 100, 1.25, 1, 180, '🐈'),
      food('g4-cookies', 'Fruit & Cookie Pack', 'Snacks for the gate. Tips ×1.1 for 90 s.', 6, 1.1, 1, 90, '🍪'),
    ],
  },
  'ap-tsa': {
    title: 'TSA Security Checkpoint',
    sub: 'Terminal 1 • Harry Reid International • shoes, belts and collars in the bin',
    greeting: 'Take out your laptop, take off your collar. Sir, that is a cat. Step through, please.',
    bye: 'Move along',
    items: [
      food('tsa-precheck', 'TSA PreCheck (the fast lane)', 'Shoes stay on, the line is short. A little faster for 5 min.', 78, 1.0, 1.12, 300, '🛂', 'FAST LANE'),
      item('tsa-bin', 'Souvenirs', 'Grey Security Bin', 'Lou rode through the X-ray in it. Collectible.', 8, { collect: true, degen: [4, 'Cleared for Takeoff'] }),
      food('tsa-bag', 'Clear Quart Bag', 'Liquids in 3.4 oz or less. Tips ×1.1 for 2 min.', 2, 1.1, 1, 120, '🧴'),
      food('tsa-water', 'Empty Water Bottle', 'You can bring it through empty. Fill it past security. A little faster for 90 s.', 4, 1.0, 1.05, 90, '💧'),
    ],
  },
});
