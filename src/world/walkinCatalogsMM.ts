import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The menu for M&M'S World (MGM Grand side of the Showcase Mall): the shared shop dialog with cups from the Wall of
 * Chocolate, timed treats, a wearable, a collectible and degen points.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const treat = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Candy', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'mgm-mms-world': {
    title: "M&M'S World",
    sub: 'Four floors of chocolate • Las Vegas Strip',
    greeting: "Welcome! Grab a cup and go down the Wall of Chocolate. Any colour you like.",
    bye: 'Sweet dreams',
    items: [
      treat('mm-cup', 'Wall of Chocolate Cup', 'Every colour on the wall, one scoop each. A sugar rush: Lou sprints for 2 min.', 14, 1, 1.12, 120, '🍬', 'RUSH'),
      treat('mm-peanut', 'Peanut Yellow Pouch', 'A bag of yellow ones, because they are the good ones. Tips up for 2 min.', 7, 1.15, 1, 120, '🥜'),
      treat('mm-melts', 'Ethel M Chocolate Truffles', 'Four truffles from the second floor. Tips up and a little faster for 3 min.', 18, 1.2, 1.05, 180, '🍫', 'TREAT'),
      item('mm-tee', 'Apparel', "Las Vegas M&M'S Tee", 'Wearable • +1 Swag. Red M on the chest, Strip lights on the back.', 26, { wear: 'bandana' }),
      item('mm-hat', 'Apparel', "Yellow Peanut Cap", 'Wearable • +1 Swag. Brim bent exactly the way the peanut does it.', 20, { wear: 'trucker-hat' }),
      item('mm-plush', 'Souvenirs', "Ms. Green Plush", 'Collectible. White boots, serious eyelashes.', 22, { collect: true, degen: [8, 'Candy Hoarder'] }),
      item('mm-mug', 'Souvenirs', "Vegas Strip Mug", 'Collectible. Six colours, one handle.', 16, { collect: true }),
    ],
  },
});
