import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * What is sold at downtown's landmarks: the café in the court of the Lou Ruvo Center (districts/heroRuvo.district.ts), the box office and the lobby bar's
 * window at the Smith Center (heroSmith.district.ts), the coffee cart before City Hall (heroCityHall.district.ts) and the lunch window at the County
 * Government Center (heroCounty.district.ts), and the table of samples before the World Market Center (heroMarket.district.ts). Same dialog and economy as every other shop; prices are rounded, and the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'ruvo-cafe': {
    title: 'Mem’ry Park Café',
    sub: 'In the court of the Lou Ruvo Center • open to everybody',
    greeting: 'Hello, dear. Same as last time?',
    bye: 'Take the garden way, it is prettier',
    items: [
      food('ruv-cream', 'Saucer of Cream', 'They remembered. Tips ×1.35 for 3 min.', 2, 1.35, 1, 180, '🥛', 'LOU’S PICK'),
      food('ruv-coffee', 'Fresh Coffee', 'For whoever has been waiting. Sprint +20% for 3 min.', 4, 1, 1.2, 180, '☕'),
      food('ruv-lemon', 'Lemonade', 'As yellow as the posts. Sprint +15% for 2 min.', 4, 1, 1.15, 120, '🍋'),
      food('ruv-tuna', 'Tuna on Wheat', 'He takes the middle out. Tips ×1.25 for 3 min.', 9, 1.25, 1, 180, '🥪'),
      food('ruv-berries', 'Bowl of Blueberries', 'Good for the memory. He pushes them off the table one by one. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🫐'),
    ],
  },
  'cityhall-coffee': {
    title: 'Council Coffee',
    sub: 'The cart under the solar trees • City Hall plaza',
    greeting: 'Meeting or parking ticket?',
    bye: 'Good luck at window four',
    items: [
      food('cha-cream', 'Just the Cream', 'Item one on the agenda. Tips ×1.35 for 3 min.', 2, 1.35, 1, 180, '🥛', 'LOU’S PICK'),
      food('cha-brew', 'Cold Brew', 'Strong enough for a zoning meeting. Sprint +25% for 3 min.', 5, 1, 1.25, 180, '☕'),
      food('cha-bagel', 'Bagel with Lox', 'He files the bagel. Tips ×1.3 for 3 min.', 9, 1.3, 1, 180, '🥯'),
      food('cha-donut', 'Budget Donut', 'The hole was cut last year. Sprint +15% for 2 min.', 3, 1, 1.15, 120, '🍩'),
      keep('cha-pin', 'City of Las Vegas Pin', 'Worn by people who vote on things.', 6),
    ],
  },
  'county-lunch': {
    title: 'The Lunch Window',
    sub: 'Behind the stage • Government Center amphitheater',
    greeting: 'Juror, clerk or cat?',
    bye: 'Take a napkin, take a number',
    items: [
      food('cou-cream', 'Juror’s Cream', 'Unanimous. Tips ×1.35 for 3 min.', 2, 1.35, 1, 180, '🥛', 'LOU’S PICK'),
      food('cou-tamale', 'Red Chile Tamale', 'Same color as the building. Tips ×1.4 for 3 min.', 7, 1.4, 1, 180, '🫔'),
      food('cou-fry', 'Fry Bread', 'As wide as he is. Sprint +20% for 3 min.', 6, 1, 1.2, 180, '🫓'),
      food('cou-soda', 'Prickly Pear Soda', 'Pink, and a little sharp. Sprint +15% for 2 min.', 4, 1, 1.15, 120, '🥤'),
      keep('cou-tag', 'Visitor Badge', 'It says VISITOR. It does not say of what.', 5),
    ],
  },
  'market-samples': {
    title: 'Showroom Samples',
    sub: 'Last day of the market • no badge needed',
    greeting: 'Everything on the table goes',
    bye: 'It does not come with delivery',
    items: [
      keep('mkt-sofa', 'Salesman’s Sofa', 'A quarter of the size, so exactly his.', 45),
      keep('mkt-swatch', 'Book of Velvet', 'Eighty colors, all of them good to claws.', 12),
      keep('mkt-lamp', 'Very Small Lamp', 'For reading very small books.', 18),
      food('mkt-mint', 'Showroom Mints', 'From the bowl by the door. Sprint +15% for 2 min.', 1, 1, 1.15, 120, '🍬'),
      food('mkt-cream', 'Buyer’s Lounge Cream', 'It was meant for the coffee. Tips ×1.35 for 3 min.', 2, 1.35, 1, 180, '🥛', 'LOU’S PICK'),
    ],
  },
  'smith-box': {
    title: 'Smith Center Box Office',
    sub: 'Reynolds Hall and Myron’s • tonight is sold out',
    greeting: 'Good evening. Tonight is sold out, but I have a few things from the shop',
    bye: 'Enjoy the bells, they are free',
    items: [
      keep('smi-program', 'Tonight’s Program', 'Sixty pages. He sat on forty of them.', 5),
      keep('smi-poster', 'Opening Night Poster', 'The tower in gold on blue, 2012.', 18),
      keep('smi-bell', 'Little Bronze Bell', 'One of forty-eight, he says now.', 26),
      keep('smi-glasses', 'Opera Glasses', 'For watching pigeons from the balcony.', 34, [4, 'Season ticket pigeon watcher']),
    ],
  },
  'smith-bar': {
    title: 'Intermission Bar',
    sub: 'On the passage beside the lobby • open during every act',
    greeting: 'You have fifteen minutes. What will it be?',
    bye: 'That was the chime. Go, go',
    items: [
      food('smb-cream', 'Cream in a Stemmed Glass', 'He is dressed for it. Tips ×1.35 for 3 min.', 7, 1.35, 1, 180, '🥛', 'LOU’S PICK'),
      drink('smb-bubbles', 'Glass of Bubbles', 'It sneezes back. Buzz +12.', 14, 12),
      drink('smb-old', 'Old Fashioned', 'Like the building. Buzz +18.', 16, 18),
      food('smb-cookie', 'Black and White Cookie', 'Eaten from the black side. Sprint +15% for 2 min.', 5, 1, 1.15, 120, '🍪'),
      food('smb-nuts', 'Warm Almonds', 'Loud ones, for the quiet part. Tips ×1.15 for 2 min.', 6, 1.15, 1, 120, '🥜'),
    ],
  },
});
