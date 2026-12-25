import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * What the doors and carts on Fremont Street sell (districts/fremont.district.ts). The old map's Downtown was scenery past its edge and had no
 * shops, and the Strip's menus give Strip addresses, so these are the mall's own. Same dialog and economy as every other shop.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed: 1, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });

const FREMONT: Record<string, ShopCatalog> = {
  'fse-aloha': cat('California Aloha Counter', '12 Ogden Avenue • the California', 'Oxtail soup at midnight. Nobody asks why.', 'Mahalo', [
    food('fse-oxtail', 'Oxtail Soup', 'Ginger, green onion and a very long nap after.', 13, 8, 90, '🍲', 'Island classic'),
    food('fse-musubi', 'Spam Musubi', 'Wrapped tight. Fits in a paw.', 4, 2, 40, '🍙'),
    drink('fse-pog', 'Passion Orange Guava', 'Three fruits, one can.', 4, 6),
  ]),
  'fse-shrimp': cat('Golden Gate Deli', '1 Fremont Street • since 1906', 'Cold glass, pink tails. Sit still.', 'Mind the tail', [
    food('fse-shrimp-cocktail', 'Shrimp Cocktail', 'In the tall glass, red sauce and lemon.', 8, 3, 40, '🦐', 'House classic'),
    food('fse-shrimp-big', 'Big Shrimp Cocktail', 'Twice the tails. He counted.', 14, 5, 60, '🦐'),
    drink('fse-gate-soda', 'Old Fashioned Soda', 'In a bottle, the way 1906 liked it.', 4, 6),
  ]),
  'fse-bingo': cat('Plaza Bingo', '1 Main Street • the bingo room', 'Eyes down. The next game is about to be called.', 'Good luck', [
    keep('fse-dauber', 'Purple Dauber', 'For marking numbers. Or paws.', 5, [3, 'Eyes Down']),
    keep('fse-card', 'Bingo Card Pack', 'Six cards, none of them winners yet.', 10),
    food('fse-nachos', 'Bingo Hall Nachos', 'Cheese first, numbers second.', 9, 3, 45, '🧀'),
  ]),
  'fse-souvenirs': cat('Fremont Souvenirs', 'Fremont Street • under the canopy', 'Howdy, partner. Paws off the snow globes.', 'Come back now', [
    keep('fse-hat', 'Tiny Cowboy Hat', 'Like the big fellow outside wears. It fits.', 14, [6, 'Howdy Pardner']),
    keep('fse-globe', 'Neon Snow Globe', 'It snows on a casino. It never does.', 18),
    keep('fse-dice', 'Pair of Lucky Dice', 'Lou has already knocked one off the counter.', 8, [3, 'Loaded Dice']),
    keep('fse-magnet', 'Canopy Magnet', 'The whole street, two inches long.', 6),
  ]),
  'fse-gift': cat('Casino Gift Counter', 'Fremont Street • just inside the doors', 'Players only past me. Gifts are right here.', 'Good luck out there', [
    keep('fse-chip', 'Commemorative Chip', 'Heavy, shiny, worth exactly one memory.', 25, [8, 'Old Vegas']),
    keep('fse-deck', 'Cancelled Deck', 'Fifty two cards with a hole in each.', 5),
    drink('fse-beer', 'Frosty Mug', 'Downtown prices. 🍹 for 90 s.', 4, 90),
    food('fse-cocktail', 'Shrimp Cocktail', 'The old Downtown classic in a glass. Lou fishes them out. Tips ×1.3 for 2 min.', 6, 1.3, 120, '🦐', 'LOU’S PICK'),
  ]),
  'fse-frozen': cat('Frozen Drinks', 'Fremont Street • walk with it', 'What color?', 'Brain freeze is free', [
    drink('fse-slush', 'Yard of Slush', 'Taller than Lou. 🍹 for 3 min.', 16, 180),
    drink('fse-football', 'Football Full of It', 'Round, green and hard to explain. 🍹 for 4 min.', 22, 240),
    food('fse-virgin', 'Virgin Slush', 'All the color, none of the fun. Tips ×1.1 for 1 min.', 7, 1.1, 60, '🧊'),
  ]),
  'fse-grill': cat('Fremont Grill', 'Fremont Street • open late', 'What can I get you, little man?', 'Watch the zip line', [
    food('fse-dog', 'Footlong Hot Dog', 'He took the dog and left the bun. Tips ×1.25 for 2 min.', 7, 1.25, 120, '🌭'),
    food('fse-fried', 'Deep-Fried Something', 'Nobody will say what. Tips ×1.3 for 2 min.', 9, 1.3, 120, '🍤'),
    food('fse-burger', 'Two-A.M. Burger', 'Correct at any hour. Tips ×1.4 for 3 min.', 12, 1.4, 180, '🍔'),
  ]),
};

Object.assign(CATALOGS, FREMONT);
