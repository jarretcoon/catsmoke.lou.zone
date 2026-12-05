import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the last doors and kiosks of the 12-05 usable list (usable-residual.md) that drew an entrance or a counter
 * and answered nothing: Caesars Forum's registration doors (west lobby and south entrance), the Secret Pizza counter at
 * the Cosmopolitan and the In-N-Out Company Store kiosk at the LINQ Promenade. (The Crystals glass front on the Strip is
 * scenery on purpose, `decor` in stripFronts.ts.) Each opens the shared shop dialog (abcShop.ts) and pays out through the
 * one economy (shopFx.ts). Prices are rounded 2026 Strip prices; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  // ================================================================ Caesars Forum: registration at the west lobby and the south entrance
  'forum-registration': {
    title: 'Caesars Forum',
    sub: 'Conference Center • Registration • Badge pickup, show guides and lanyards',
    greeting: 'Welcome to Caesars Forum. Registration is the desk by the doors. Lou says he is speaking at two o’clock.',
    bye: 'Enjoy the conference',
    items: [
      item('forumreg-badge', 'Registration', 'Attendee Badge & Lanyard', 'Your name in big letters, the cat’s name in slightly bigger ones. Collectible.', 0, { collect: true, degen: [5, 'Badge Cat'] }, 'FREE'),
      item('forumreg-guide', 'Registration', 'Show Guide', 'Session times, hall maps and a coupon for the coffee cart. Lou sits on it. Collectible.', 5, { collect: true, degen: [2, 'Session Hopper'] }),
      item('forumreg-tote', 'Merch', 'Conference Tote', 'Already full of flyers and one free pen. Collectible.', 12, { collect: true, degen: [3, 'Swag Haul'] }),
      item('forumreg-water', 'Essentials', 'Bottle of Water', 'From the cooler by the registration line. Sprint +10% for 90 s.', 5, { speed: 1.1, secs: 90, icon: '💧' }),
    ],
  },

  // ================================================================ Cosmopolitan: Secret Pizza (the menu on the wall: four slices)
  'secret-pizza': {
    title: 'Secret Pizza',
    sub: 'Cosmopolitan, the hallway behind the slot row • Slices by the counter',
    greeting: 'You did not see a door. Cheese, pepperoni, white or special?',
    bye: 'Never heard of us',
    items: [
      food('secretpizza-cheese', 'Cheese Slice', 'A big, floppy New York slice on a paper plate. Sprint +10% for 90 s.', 6, 1, 1.1, 90, '🍕'),
      food('secretpizza-pepperoni', 'Pepperoni Slice', 'Curled pepperoni cups full of orange oil. Tips ×1.2 for 2 min.', 7, 1.2, 1, 120, '🍕', 'LOU’S PICK'),
      food('secretpizza-white', 'White Slice', 'Ricotta, garlic and mozzarella, no sauce. Tips ×1.15 for 2 min.', 7, 1.15, 1, 120, '🍕'),
      food('secretpizza-special', 'Special Slice', 'Whatever the guy behind the counter feels like today. Tips ×1.3 for 2 min.', 7, 1.3, 1, 120, '🍕', 'MYSTERY'),
      item('secretpizza-soda', 'Drinks', 'Can of Soda', 'Cold, from the fridge by the oven. Sprint +10% for 90 s.', 3, { speed: 1.1, secs: 90, icon: '🥤' }),
    ],
  },

  // ================================================================ LINQ Promenade: the In-N-Out Company Store kiosk (the same merch as the Dean Martin store)
  'in-n-out-linq': {
    ...CATALOGS['in-n-out-store'],
    sub: 'Shirts • Hats • Mugs • Keychains • The Company Store kiosk on the LINQ Promenade',
    greeting: 'Welcome in! The burgers are right behind you, the merch is right here.',
  },
});
