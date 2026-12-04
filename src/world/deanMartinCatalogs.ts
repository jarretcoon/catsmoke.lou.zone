import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Tropicana / Dean Martin corridor (deanMartin.ts): the Chevron ExtraMile, Jack in the Box and
 * McDonald's on W Tropicana, and the lobby markets of the hotels along Dean Martin and Russell Rd. Same shop
 * dialog and economy as midStripCatalogs.ts (🍹 buzz, timed food buffs, smokes, collectibles). Prices are
 * rounded 2026 prices; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const gear = (id: string, cat: string, name: string, desc: string, price: number, collect = true, degen?: [number, string]) => item(id, cat, name, desc, price, { collect, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  // ================================================================ W Tropicana: fuel and fast food
  'chevron-extramile': {
    title: 'Chevron ExtraMile',
    sub: '3201 W Tropicana • fuel, the roller grill and cold drinks • open 24 hrs',
    greeting: 'Welcome to the ExtraMile. Pump outside, pay inside. Lou only does the inside.',
    bye: 'Drive safe',
    items: [
      food('cx-hotdog', 'Roller-Grill Hot Dog', 'Four dollars of confidence, toppings bar included. Tips ×1.2 for 2 min.', 4, 1.2, 1, 120, '🌭', 'ROLLER GRILL'),
      food('cx-burrito', 'Breakfast Burrito', 'Egg, sausage and cheese in foil. Sprint +10% for 2 min.', 5, 1, 1.1, 120, '🌯'),
      food('cx-energy', 'Energy Drink', 'A tall can. Sprint +25% for 60 s.', 5, 1, 1.25, 60, '⚡'),
      food('cx-jerky', 'Beef Jerky', 'A bag you do not finish. Tips ×1.1 for 3 min.', 8, 1.1, 1, 180, '🥩'),
      drink('cx-tallboy', 'Tallboy', 'Cold, from the cooler by the door. 🍹 for 60 s.', 5, 60),
      item('cx-smokes', 'Smokes', 'Pack of Smokes', '+20 smokes. They ID anyone who looks under 40. Lou looks 4.', 13, { smokes: 20 }),
      gear('cx-keychain', 'Souvenirs', 'Chevron Keychain', 'The red and blue chevron on a ring. Collectible.', 6),
    ],
  },
  'jack-in-the-box-trop': {
    title: 'Jack in the Box',
    sub: '3235 W Tropicana • open 24 hours • tacos, curly fries, Jumbo Jack',
    greeting: 'Welcome to Jack’s. Lou has no car, so the counter, not the drive-thru lane.',
    bye: 'See you at 3 a.m.',
    items: [
      food('jb-jumbo', 'Jumbo Jack', 'A quarter-pound patty, lettuce, tomato, the works. Tips ×1.3 for 3 min.', 7, 1.3, 1, 180, '🍔', 'SIGNATURE'),
      food('jb-tacos', 'Two Tacos', 'Crispy, a little mysterious, very good at 2 a.m. Sprint +10% for 2 min.', 3, 1, 1.1, 120, '🌮'),
      food('jb-curly', 'Curly Fries', 'Seasoned and spiral. Sprint +10% for 90 s.', 4, 1, 1.1, 90, '🍟'),
      food('jb-shake', 'Oreo Cookie Shake', 'Thick, cold, a spoon that stands up. Tips ×1.2 for 2 min.', 6, 1.2, 1, 120, '🥤'),
      gear('jb-ball', 'Souvenirs', 'Jack Antenna Ball', 'The round head with the pointy hat. Lou has no antenna. Collectible.', 4),
    ],
  },
  'mcdonalds-trop': {
    title: 'McDonald’s',
    sub: '3457 W Tropicana • across Polaris Ave • open 24 hrs',
    greeting: 'Welcome to McDonald’s. Lou will have a number one, and the toy.',
    bye: 'I’m lovin’ it',
    items: [
      food('mc-bigmac', 'Big Mac', 'Two patties, special sauce, a sesame bun in three pieces. Tips ×1.3 for 3 min.', 7, 1.3, 1, 180, '🍔', 'SIGNATURE'),
      food('mc-nuggets', '10 McNuggets', 'Sweet-and-sour on the side. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍗'),
      food('mc-fries', 'Large Fries', 'Salty and gone in a minute. Sprint +10% for 90 s.', 4, 1, 1.1, 90, '🍟'),
      food('mc-flurry', 'McFlurry', 'The ice-cream machine is, for once, working. Sprint +12% for 90 s.', 5, 1, 1.12, 90, '🍦'),
      gear('mc-toy', 'Souvenirs', 'Happy Meal Toy', 'A small plastic thing in a small paper bag. Collectible.', 3),
    ],
  },

  // ================================================================ Hotel lobby markets (Dean Martin Dr and Russell Rd)
  'hampton-lobby': {
    title: 'Hampton Inn Tropicana',
    sub: '4975 Dean Martin • the lobby market • warm cookies at check-in',
    greeting: 'Welcome to the Hampton. Lou is not a guest, but the cookie is for anyone who asks nicely.',
    bye: 'Enjoy your stay',
    items: [
      food('hi-cookie', 'Warm Cookie', 'The Hampton check-in cookie, still soft. Sprint +15% for 90 s.', 2, 1, 1.15, 90, '🍪', 'SIGNATURE'),
      food('hi-waffle', 'Make-Your-Own Waffle', 'The little waffle iron by the juice machine. Tips ×1.2 for 2 min.', 5, 1.2, 1, 120, '🧇'),
      drink('hi-coffee', 'Lobby Coffee', 'A paper cup, a lot of cream. 🍹 for 45 s.', 3, 45),
      food('hi-snack', 'Snack Basket Pick', 'Chips and a granola bar from the market shelf. Tips ×1.1 for 2 min.', 4, 1.1, 1, 120, '🥜'),
      gear('hi-magnet', 'Souvenirs', 'Hampton Magnet', 'A little blue H for the fridge Lou does not have. Collectible.', 5),
    ],
  },
  'home2-lobby': {
    title: 'Home2 Suites',
    sub: '4940 Dean Martin • the Pantry and the lobby kitchen',
    greeting: 'Welcome to Home2. The pantry is open all night; the kitchen is for guests, and for Lou.',
    bye: 'Make yourself at home',
    items: [
      food('h2-oatmeal', 'Hot Oatmeal Cup', 'Brown sugar and raisins, from the lobby kitchen. Sprint +10% for 2 min.', 3, 1, 1.1, 120, '🥣'),
      food('h2-fruit', 'Fresh Fruit Cup', 'Melon and grapes. Tips ×1.1 for 3 min.', 4, 1.1, 1, 180, '🍇'),
      food('h2-ramen', 'Pantry Ramen Bowl', 'Shelf-stable and hot in two minutes. Tips ×1.2 for 2 min.', 4, 1.2, 1, 120, '🍜'),
      drink('h2-coffee', 'Lobby Coffee', 'Hot and bottomless. 🍹 for 45 s.', 3, 45),
      gear('h2-mug', 'Souvenirs', 'Home2 Mug', 'Lime green and not microwave safe. Collectible.', 8),
    ],
  },
  'towneplace-lobby': {
    title: 'TownePlace Suites',
    sub: '4920 Dean Martin • the Market and the lobby coffee bar',
    greeting: 'Welcome to TownePlace. The Market is open any hour. The coffee is open all of them.',
    bye: 'Good to see you',
    items: [
      food('tp-meal', 'Market Frozen Meal', 'Mac and cheese, hot in four minutes. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍝'),
      food('tp-yogurt', 'Yogurt and Granola', 'A cold cup and a spoon. Sprint +10% for 90 s.', 4, 1, 1.1, 90, '🥛'),
      drink('tp-coffee', 'Lobby Coffee', 'Dark roast. 🍹 for 45 s.', 3, 45),
      food('tp-chips', 'Bag of Chips', 'From the Market rack. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥔'),
      gear('tp-pen', 'Souvenirs', 'TownePlace Pen', 'Green barrel, hotel-grade ink. Collectible.', 2),
    ],
  },
  'motel6-office': {
    title: 'Motel 6 • I-15 Stadium',
    sub: '5085 Dean Martin • the front desk • vending down the hall',
    greeting: 'Hi. The front desk is open all night, and we will leave the light on.',
    bye: 'We’ll leave the light on',
    items: [
      food('m6-soda', 'Vending Soda', 'A can that drops with a thud. Sprint +10% for 90 s.', 2, 1, 1.1, 90, '🥤'),
      food('m6-chips', 'Vending Chips', 'A bag from slot B4, a little crushed. Tips ×1.1 for 2 min.', 2, 1.1, 1, 120, '🥔'),
      food('m6-coffee', 'Front Desk Coffee', 'The pot by the desk, since this morning. Tips ×1.1 for 2 min.', 2, 1.1, 1, 120, '☕'),
      gear('m6-keychain', 'Souvenirs', '“Leave the Light On” Keychain', 'A tiny lightbulb on a ring. Collectible.', 4),
    ],
  },
  'hotel-galaxy-desk': {
    title: 'Hotel Galaxy',
    sub: '5201 Dean Martin • the front desk • 128 rooms',
    greeting: 'Welcome to the Galaxy. Coffee, snacks and a map to the stadium are at the desk.',
    bye: 'Safe travels',
    items: [
      drink('hg-coffee', 'Desk Coffee', 'A paper cup of dark roast. 🍹 for 45 s.', 3, 45),
      food('hg-pastry', 'Morning Pastry', 'A danish under a plastic dome. Sprint +10% for 90 s.', 3, 1, 1.1, 90, '🥐'),
      food('hg-snack', 'Snack Pack', 'Chips, nuts and a candy bar. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🥜'),
      gear('hg-map', 'Souvenirs', 'Stadium-Area Map', 'The Raiders game, a pen circle and a coffee stain. Collectible.', 2),
    ],
  },
  'staybridge-lobby': {
    title: 'Staybridge Suites',
    sub: '5735 Dean Martin • the Sundowner and the lobby pantry',
    greeting: 'Welcome to Staybridge. The Sundowner starts at five, but Lou is early.',
    bye: 'Have a good evening',
    items: [
      food('sb-social', 'Sundowner Plate', 'Whatever the evening social is serving: tonight, tacos. Tips ×1.3 for 3 min.', 6, 1.3, 1, 180, '🌮', 'EVENING SOCIAL'),
      food('sb-fruit', 'Fresh Fruit Bowl', 'Apples and bananas by the desk. Sprint +10% for 90 s.', 2, 1, 1.1, 90, '🍎'),
      drink('sb-wine', 'Sundowner Wine', 'A small pour in a plastic cup. 🍹 for 60 s.', 6, 60),
      gear('sb-mug', 'Souvenirs', 'Staybridge Mug', 'Navy and gold, for a stay that never ends. Collectible.', 8),
    ],
  },
  'fairfield-lobby': {
    title: 'Fairfield Inn & Suites',
    sub: '5775 Dean Martin • free hot breakfast, 6 to 10 • the Stadium Area',
    greeting: 'Welcome to Fairfield. The breakfast is free to guests; Lou pays the cat price.',
    bye: 'Have a great day',
    items: [
      food('ff-eggs', 'Scrambled Eggs and Sausage', 'The hot bar, a heaping plate. Tips ×1.3 for 3 min.', 6, 1.3, 1, 180, '🍳', 'HOT BREAKFAST'),
      food('ff-waffle', 'Waffle with Syrup', 'The little iron, one big waffle. Tips ×1.2 for 2 min.', 4, 1.2, 1, 120, '🧇'),
      drink('ff-coffee', 'Breakfast Coffee', 'Hot, free refills, paper cup. 🍹 for 45 s.', 2, 45),
      gear('ff-keycard', 'Souvenirs', 'Fairfield Key Card', 'A blank card with a sun on it. Collectible.', 2),
    ],
  },
  'hie-lobby': {
    title: 'Holiday Inn Express & Suites',
    sub: '5760 Polaris Ave • the Express Start breakfast • the Stadium District',
    greeting: 'Welcome to Holiday Inn Express. The breakfast is for guests, and the cinnamon rolls are for anyone who looks hungry.',
    bye: 'Enjoy your stay',
    items: [
      food('hx-roll', 'Cinnamon Roll', 'The warm roll from the breakfast bar, still gooey. Sprint +10% for 2 min.', 3, 1, 1.1, 120, '🥐', 'SIGNATURE'),
      food('hx-eggs', 'Express Start Breakfast', 'Eggs, sausage and a little waffle on one tray. Tips ×1.3 for 3 min.', 6, 1.3, 1, 180, '🍳'),
      drink('hx-coffee', 'Lobby Coffee', 'Hot, from the urn by the lobby windows. 🍹 for 45 s.', 2, 45),
      food('hx-apple', 'Smart Snack', 'A pretzel bag and an apple from the market shelf. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🍎'),
      gear('hx-lanyard', 'Souvenirs', 'Express Key Lanyard', 'Green, with a key that opens nothing. Collectible.', 3),
    ],
  },
  'courtyard-bistro': {
    title: 'Courtyard Las Vegas Stadium Area',
    sub: '5845 Dean Martin • The Bistro • coffee, breakfast and a bar',
    greeting: 'Welcome to The Bistro. Coffee in the morning, a beer for the game, and Lou’s corner by the window.',
    bye: 'Enjoy the game',
    items: [
      food('cy-sandwich', 'Bistro Breakfast Sandwich', 'Egg, cheese and sausage on a toasted roll. Tips ×1.3 for 3 min.', 7, 1.3, 1, 180, '🥪', 'THE BISTRO'),
      food('cy-burger', 'Bistro Burger', 'Served with fries, a little late. Tips ×1.3 for 3 min.', 13, 1.3, 1, 180, '🍔'),
      drink('cy-latte', 'Latte', 'A real barista, a foam leaf. 🍹 for 45 s.', 5, 45),
      drink('cy-beer', 'Draft Beer', 'Pre-game, on the Bistro bar. 🍹 for 90 s.', 8, 90),
      gear('cy-mug', 'Souvenirs', 'Courtyard Mug', 'Teal with the bistro logo. Collectible.', 8),
    ],
  },
  'residence-inn-lobby': {
    title: 'Residence Inn Las Vegas South',
    sub: '5875 Dean Martin • hot breakfast, the Mix and the Gatehouse market',
    greeting: 'Welcome to Residence Inn. The Mix has a hot breakfast; the Gatehouse has everything else.',
    bye: 'Welcome home',
    items: [
      food('ri-breakfast', 'Hot Breakfast Plate', 'Eggs, potatoes and bacon from the Mix. Tips ×1.3 for 3 min.', 7, 1.3, 1, 180, '🍳', 'THE MIX'),
      food('ri-oatmeal', 'Oatmeal with Fruit', 'Brown sugar on top. Sprint +10% for 2 min.', 4, 1, 1.1, 120, '🥣'),
      food('ri-gatehouse', 'Gatehouse Snack', 'Chips, a granola bar and a cookie. Tips ×1.1 for 2 min.', 5, 1.1, 1, 120, '🍪'),
      drink('ri-coffee', 'Lobby Coffee', 'A big cup for a long stay. 🍹 for 45 s.', 3, 45),
      gear('ri-pen', 'Souvenirs', 'Residence Inn Pen', 'Red barrel, a sunburst. Collectible.', 2),
    ],
  },
});
