import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The coffee bar at the West Hall (districts/heroWestHall.district.ts) and the Westgate's gift shop and the walk-up window of its sportsbook
 * (districts/heroWestgate.district.ts). Same dialog and economy as every other shop; prices are rounded, and the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'lvcc-coffee': {
    title: 'West Hall Coffee Bar',
    sub: 'Convention Center Drive • no badge needed',
    greeting: 'Which show are you here for?',
    bye: 'Have a good show!',
    items: [
      food('lvc-cream', 'Side of Cream', 'In a paper cup, lid off, on the floor please. Tips ×1.35 for 3 min.', 2, 1.35, 1, 180, '🥛', 'LOU’S PICK'),
      food('lvc-latte', 'Latte', 'Someone drew a cat in the foam. Sprint +20% for 3 min.', 6, 1, 1.2, 180, '☕'),
      food('lvc-brew', 'Cold Brew', 'What exhibitors run on by day three. Sprint +25% for 2 min.', 7, 1, 1.25, 120, '🧊'),
      food('lvc-melt', 'Tuna Melt', 'He leaves the bread. Tips ×1.25 for 3 min.', 12, 1.25, 1, 180, '🥪'),
      food('lvc-roll', 'Cinnamon Roll', 'The size of his head. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🥐'),
      food('lvc-water', 'Bottled Water', 'Two miles of aisles in there. Sprint +10% for 2 min.', 5, 1, 1.1, 120, '💧'),
    ],
  },
  'westgate-gifts': {
    title: 'Westgate Gift Shop',
    sub: 'By the front doors • open late',
    greeting: 'Are you staying with us, sweetheart?',
    bye: 'Thank you, thank you very much',
    items: [
      keep('wgg-jumpsuit', 'Jumpsuit for a Cat', 'White, with a collar that stands up by itself. A certain singer played 636 nights upstairs.', 48, [15, 'The King']),
      keep('wgg-glasses', 'Gold Sunglasses', 'With sideburns attached.', 14),
      keep('wgg-card', 'Postcard of the Tower', 'Thirty floors, three wings, one arrow drawn on it: we are here.', 2),
      food('wgg-sandwich', 'Peanut Butter and Banana', 'Fried. Lou licks the outside. Tips ×1.3 for 3 min.', 9, 1.3, 1, 180, '🥪', 'LOU’S PICK'),
      food('wgg-water', 'Bottled Water', 'Paradise Road is longer than it looks. Sprint +10% for 2 min.', 4, 1, 1.1, 120, '💧'),
    ],
  },
  'westgate-book': {
    title: 'SuperBook Walk-Up Window',
    sub: 'Beer and hot dogs through the hatch • betting is inside',
    greeting: 'Bets are inside, past the bronze gentleman. Mustard is here.',
    bye: 'Good luck out there',
    items: [
      food('wgb-dog', 'Game Day Hot Dog', 'He takes the dog and leaves you the bun. Tips ×1.3 for 3 min.', 8, 1.3, 1, 180, '🌭', 'LOU’S PICK'),
      food('wgb-nachos', 'Halftime Nachos', 'Cheese from a pump. Tips ×1.2 for 2 min.', 10, 1.2, 1, 120, '🧀'),
      drink('wgb-beer', 'Tall Draft Beer', 'In a cup with the logo. 🍹 for 2 min.', 9, 120),
      drink('wgb-bucket', 'Bucket for Four Quarters', 'One for each quarter. 🍹 for 3 min.', 28, 180),
    ],
  },
});
