import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus for the doors that used to look like entrances and open nothing (the 12-05 usable list): the Sahara's Strip
 * entrance, the Convention Center West Hall's five door bays, the Travelodge front desk, and the two north-block
 * shops, McDonald's and CVS. A door with no room behind it opens a small shop menu at its threshold, like the
 * Fashion Show fronts do. Prices are rounded 2026 Strip prices; the effects are cat logic.
 */

Object.assign(CATALOGS, {
  // ================================================================ the Sahara's Strip entrance
  'sahara-lobby': {
    title: 'SAHARA Las Vegas',
    sub: 'The Strip entrance • Lobby shop • Souvenirs and the essentials',
    greeting: 'Welcome to SAHARA. The casino floor is closed to cats. The lobby shop is not.',
    bye: 'Enjoy your stay',
    items: [
      item('sl-tee', 'Souvenirs', 'SAHARA Logo Tee', 'Cream on navy, the gold letters on the chest. Lou naps on it. Collectible.', 32, { collect: true, degen: [4, 'Desert Cat'] }),
      item('sl-cards', 'Souvenirs', 'Lobby Deck of Cards', 'A fresh deck with the SAHARA mark on the back. Collectible.', 12, { collect: true, degen: [3, 'Dealer’s Choice'] }),
      item('sl-magnet', 'Souvenirs', 'Fridge Magnet', 'A tiny gold SAHARA on a tiny magnet. Collectible.', 9, { collect: true, degen: [2, 'Magnet Cat'] }),
      item('sl-water', 'Essentials', 'Bottle of Water', 'Cold, from the lobby cooler. Sprint +10% for 90 s.', 5, { speed: 1.1, secs: 90, icon: '💧' }),
      drink('sl-coffee', 'Lobby Coffee', 'Hot, strong, and poured by someone who has seen it all. Sprint +10% for 2 min.', 4, 0, { speed: 1.1, secs: 120, icon: '☕' }),
    ],
  },

  // ================================================================ Convention Center West Hall: registration
  'lvcc-registration': {
    title: 'Las Vegas Convention Center',
    sub: 'West Hall • Registration • Badge pickup, show guides and lanyards',
    greeting: 'Welcome to the West Hall. Badge pickup is on the left. Lou says he is an exhibitor.',
    bye: 'Enjoy the show',
    items: [
      item('lv-badge', 'Registration', 'Show Badge & Lanyard', 'Your name in big letters, the cat’s name in slightly bigger ones. Collectible.', 0, { collect: true, degen: [5, 'Badge Cat'] }, 'FREE'),
      item('lv-guide', 'Registration', 'Show Guide', 'Two hundred pages of booth numbers. Lou sits on it. Collectible.', 5, { collect: true, degen: [2, 'Booth Hunter'] }),
      item('lv-map', 'Registration', 'Floor Map', 'It has one arrow that says YOU ARE HERE. Collectible.', 0, { collect: true, degen: [2, 'Lost in the Hall'] }, 'FREE'),
      item('lv-tote', 'Merch', 'Canvas Tote', 'Already full of flyers. Collectible.', 12, { collect: true, degen: [3, 'Swag Haul'] }),
      item('lv-water', 'Essentials', 'Bottle of Water', 'From the cooler by the registration line. Sprint +10% for 90 s.', 5, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },

  // ================================================================ Travelodge, 2830 Las Vegas Blvd S
  'travelodge-desk': {
    title: 'Travelodge by Wyndham',
    sub: '2830 Las Vegas Blvd S • Front desk • Ice, coffee and a key card',
    greeting: 'Welcome to the Travelodge. Check-in is at three. The ice machine is always on.',
    bye: 'Thanks for staying with us',
    items: [
      item('tl-key', 'Front Desk', 'Key Card', 'It opens a room you will never see. Collectible.', 0, { collect: true, degen: [4, 'Checked In'] }, 'FREE'),
      item('tl-ice', 'Front Desk', 'Bucket of Ice', 'Lou sits in it. Collectible.', 5, { collect: true, degen: [3, 'On the Rocks'] }),
      item('tl-dnd', 'Front Desk', 'Do Not Disturb Sign', 'A red hanger. Lou hangs it on himself. Collectible.', 3, { collect: true, degen: [3, 'Do Not Disturb'] }),
      item('tl-late', 'Front Desk', 'Late Checkout', 'Eleven o’clock became two. Lou sleeps through the knocking.', 25, { degen: [8, 'Slept In'] }),
      drink('tl-coffee', 'Lobby Coffee', 'A paper cup of hot, brown water. Sprint +10% for 2 min.', 2, 0, { speed: 1.1, secs: 120, icon: '☕' }),
    ],
  },

  // ================================================================ the north block: McDonald's and CVS
  'cc-mcdonalds': {
    title: 'McDonald’s',
    sub: 'Las Vegas Blvd S, next to Circus Circus • Open 24 hours • Drive-thru round the back',
    greeting: 'Welcome to McDonald’s. The drive-thru is for cars. Lou orders at the counter.',
    bye: 'Thanks, see you',
    items: [
      food('ccm-fries', 'Large Fries', 'Hot, salty and gone in 30 seconds. Sprint +15% for 90 s.', 5, 1, 1.15, 90, '🍟', 'LOU’S PICK'),
      food('ccm-nuggets', '10-Piece McNuggets', 'Sweet-and-sour sauce on the whiskers. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍗'),
      food('ccm-bigmac', 'Big Mac', 'Two patties, special sauce, a sesame seed on Lou’s nose. Tips ×1.3 for 3 min.', 8, 1.3, 1, 180, '🍔'),
      item('ccm-mcflurry', 'Dessert', 'McFlurry', 'Soft-serve with a candy mess. Sprint +20% for 60 s.', 5, { speed: 1.2, secs: 60, icon: '🍦' }),
      drink('ccm-coffee', 'Hot Coffee', 'Open 24 hours, so it has been on since yesterday. Sprint +10% for 2 min.', 2, 0, { speed: 1.1, secs: 120, icon: '☕' }),
    ],
  },
  'cvs-sky': {
    title: 'CVS Pharmacy',
    sub: 'Sky Las Vegas, Las Vegas Blvd S • Snacks • Sunscreen • Phone chargers',
    greeting: 'Welcome to CVS. Your receipt will be four feet long.',
    bye: 'Have a great day',
    items: [
      item('cvs2-smokes', 'Smokes', 'Cigarettes?', 'CVS quit tobacco in 2014. The clerk points across the Strip to ABC Stores. Lou is outraged.', 0, { degen: [5, 'Asked CVS for Cigs'] }, 'NOPE'),
      item('cvs2-water', 'Snacks & Drinks', 'Gallon of Water', 'It’s 108°F. Lou drinks it from the jug. Sprint +10% for 2 min.', 4, { speed: 1.1, secs: 120, icon: '💧' }),
      item('cvs2-chips', 'Snacks & Drinks', 'Party-Size Chips', 'Tips ×1.1 for 2 min.', 6, { tip: 1.1, secs: 120, icon: '🥔' }),
      item('cvs2-sunscreen', 'Essentials', 'SPF 50 Sunscreen', 'Lou is a tabby, not a lizard, and still burns his nose. Collectible.', 11, { collect: true, degen: [3, 'Sun Safe'] }),
      item('cvs2-charger', 'Essentials', 'Phone Charger (6 ft)', 'For the phone Lou still doesn’t own. Peak degen.', 25, { degen: [12, 'Bought a Charger, Has No Phone'] }),
      item('cvs2-receipt', 'Essentials', 'ExtraCare Receipt', 'Four feet of coupons. Lou unspools it down the aisle. Collectible.', 1, { collect: true, degen: [6, 'Coupon Cat'] }),
    ],
  },
});
