import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The two nightclub doors that had a podium, bouncers and a queue but did not answer: LIV at the Fontainebleau
 * and Marquee at the Cosmopolitan. Same shape as the Zouk door (rw-zouk): the shared shop dialog with a
 * keepsake wristband, a door shot and a wearable.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);

Object.assign(CATALOGS, {
  'fb-liv': {
    title: 'LIV Nightclub',
    sub: 'The red velvet rope • Fontainebleau',
    greeting: 'Name? ...And the cat? Wait here with the rope.',
    bye: 'Not tonight',
    items: [
      item('lv-wristband', 'Keepsakes', 'LIV Wristband', 'You were on the list, in a way. Collectible.', 35, { collect: true, degen: [8, 'Velvet Rope Regular'] }),
      drink('lv-shot', 'Rope Line Shot', 'One quick one, standing under the disco ball. 🍹 for 60 s.', 18, 60),
      item('lv-chain', 'Wearables', 'Bottle Service Chain', 'Wearable • +1 Swag. Heavy, gold-coloured and worn with a straight face.', 28, { wear: 'gold-chain' }),
    ],
  },
  'cosmo-marquee': {
    title: 'Marquee Nightclub',
    sub: 'The black door and the line • Cosmopolitan',
    greeting: 'List? ...Cat? Step back, the line is moving.',
    bye: 'Not tonight',
    items: [
      item('mq-wristband', 'Keepsakes', 'Marquee Wristband', 'The line was long and you were in it. Collectible.', 32, { collect: true, degen: [8, 'Velvet Rope Regular'] }),
      drink('mq-shot', 'Door Shot', 'One quick one while the line moves. 🍹 for 60 s.', 20, 60),
      item('mq-shades', 'Wearables', 'Bottle Service Shades', 'Wearable • +1 Swag. Worn at night, as intended.', 24, { wear: 'cheap-shades' }),
    ],
  },
});
