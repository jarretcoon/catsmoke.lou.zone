import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* The shelf in the waiting room of the Paradise Pet Hospital (districts/petHospitalRoom.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });

Object.assign(CATALOGS, {
  'pet-hospital-shelf': {
    title: 'Pet Shop Shelf',
    sub: 'Paradise Pet Hospital • ask us about flea season',
    greeting: 'The only shop in town that was made for him.',
    bye: 'Get well soon',
    items: [
      food('phs-treats', 'Crunchy Cat Treats', 'He can hear this bag from Henderson. Tips ×1.3 for 3 min.', 6, 1.3, 1, 180, '🐟', 'LOU’S PICK'),
      food('phs-nip', 'Organic Catnip', 'For medical use. Sprint +30% for 90 s.', 12, 1, 1.3, 90, '🌿'),
      food('phs-paste', 'Hairball Paste', 'Malt flavor. Do not ask how it works. Sprint +10% for 3 min.', 9, 1, 1.1, 180, '🧴'),
      food('phs-broth', 'Bone Broth in a Pouch', 'Warmed in the back by somebody kind. Tips ×1.2 for 4 min.', 5, 1.2, 1, 240, '🥣'),
      keep('phs-mouse', 'Squeaky Mouse', 'It does not run, which is the best thing about it.', 7),
      keep('phs-tag', 'Engraved Name Tag', 'LOU. On the back: IF FOUND, HE IS NOT LOST.', 15, [20, 'Known by Name']),
      keep('phs-frame', 'Before and After Photos', 'Both pictures are the same face.', 10),
    ],
  },
});
