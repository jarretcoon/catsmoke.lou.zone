import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from './builder';
import { fixtureSpot } from './walkinFixtures';

/*
 * Mon Ami Gabi: the patio the Paris balloon marquee names ("MON AMI GABI • ON THE STRIP"). The patio, its awning, its bistro
 * tables and its neon are drawn in eastSide.ts; this gives it the counter that makes the sign true: a shop spot with a menu,
 * so the LED page that names it is something Lou can walk up to (the usable check pairs the page with this spot).
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz }, tag);

const MON_AMI_GABI: ShopCatalog = {
  title: 'Mon Ami Gabi',
  sub: 'French bistro • the patio facing the Bellagio fountains • Paris Las Vegas',
  greeting: 'Bonsoir! The patio tables face the fountains, and the heat lamps are on. Lou has already chosen the one by the rail.',
  bye: 'Au revoir',
  items: [
    food('mag-frites', 'Steak Frites', 'Hanger steak, a pile of shoestring fries, Béarnaise on the side. Tips ×1.35 for 3 min.', 48, 1.35, 1, 180, '🥩', 'LOU’S PICK'),
    food('mag-onion', 'French Onion Soup', 'A lid of melted Gruyère. Lou burns his tongue every time. Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🥣'),
    food('mag-mussels', 'Moules Marinière', 'Mussels in white wine and garlic, with bread for the broth. Sprint +10% for 90 s.', 29, 1, 1.1, 90, '🦪'),
    item('mag-creme', 'Dessert', 'Crème Brûlée', 'Crack the top like ice on a puddle. Tips ×1.15 for 90 s.', 14, { tip: 1.15, secs: 90, icon: '🍮' }),
    drink('mag-kir', 'Kir Royale', 'Cassis and bubbles, with a view of the fountains. 🍹 for 2 min.', 20, 120),
  ],
};

Object.assign(CATALOGS, { 'mon-ami-gabi': MON_AMI_GABI });

/** The patio's counter spot, at its entrance on the Strip side (x, z in world metres). */
export function monAmiGabiSpot(b: WorldBuilder, x: number, z: number): void {
  fixtureSpot(b, { catalog: 'mon-ami-gabi', label: 'Mon Ami Gabi (patio)', hint: 'steak frites, onion soup, a Kir Royale facing the fountains', x, z, radius: 3.8 });
}
