// The stores of Town Square that open: every two arches of a street front are one store with a door (world/mediterranean.ts draws it), and so is every bay of the
// low fronts. Where a tenant of the map has its sign over them the store is that tenant's, with what it sells in its windows; the others go by their trade.
// Pure (no DOM, no three.js); what each sells is world/mallCatalogs.ts.
import type { StoreDoor, Stores } from '../world/mediterranean.ts';
import { TRADES } from '../world/shopCells.ts';
import type { Trade } from '../world/shopCells.ts';
import { PLACES } from './s2Places.ts';
import type { PlacedSign } from './s2Places.ts';
import { TENANTS } from './s2Tenants.ts';

/** Somebody with a sign on a wall: the map's word for what they are, their name, and where the sign hangs (world metres). */
export interface Resident {
  name: string;
  sort: string;
  sign: PlacedSign;
}
/** A door he can open, in world metres, on the wall. */
export interface Store {
  name: string;
  sort: string;
  x: number;
  z: number;
  nx: number;
  nz: number;
}

/** What the window of each sort shows: the nearest of the eight trades the shop picture has. */
const SHOWS: Readonly<Record<string, Trade>> = {
  clothes: 'clothes', shoes: 'shoes', jewelry: 'jewelry', watches: 'jewelry', optician: 'jewelry', bag: 'shoes', cosmetics: 'beauty', electronics: 'home', mobile_phone: 'home',
  musical_instrument: 'home', cafe: 'coffee', pastry: 'coffee', bakery: 'coffee', ice_cream: 'coffee', restaurant: 'coffee', nightclub: 'coffee', theatre: 'books', bed: 'home', museum: 'clothes',
};
/** The names over the doors of the stores nobody on the map has claimed: the words on their sign boards (s2ShopArt.ts). */
const WORDS: Readonly<Record<Trade, string>> = { clothes: 'Clothing', shoes: 'Shoes', jewelry: 'Jewelry', books: 'Books', toys: 'Toys', coffee: 'Coffee', beauty: 'Beauty', home: 'Home' };

/** What the named places are, in the map's words. */
const PLACE_SORTS: Readonly<Record<string, string>> = {
  amc: 'cinema', element: 'hotel', popstroke: 'miniature_golf', tommy: 'restaurant', raiders: 'museum', brio: 'restaurant', texas: 'restaurant', wholefoods: 'supermarket',
  ulta: 'cosmetics', totalwine: 'alcohol', brokenyolk: 'cafe', verizon: 'mobile_phone', sleepnumber: 'bed',
};
type Who = Pick<Resident, 'name' | 'sort'>;
export const placeSort = (id: string): Who => ({ name: PLACES.find((p) => p.id === id)?.name ?? '', sort: PLACE_SORTS[id] ?? '' });
export const tenantSort = (sign: string): Who => {
  const t = TENANTS.find((q) => `tenant/${q.id}` === sign);
  return { name: t?.name ?? '', sort: t?.kind ?? '' };
};

/** The doors of one tile, while its fronts are being drawn round `origin`. `stores()` when they are, and then `homeless()`: who has a sign on a wall with no door in it. */
export function storeDoors(residents: readonly Resident[], origin: { x: number; z: number }): { doors: Stores; stores(): Store[]; homeless(): Resident[] } {
  const drawn: StoreDoor[] = [];
  const taken = new Map<Resident, StoreDoor>();
  const over = (x: number, z: number, nx: number, nz: number, half: number): Resident | undefined => {
    for (const r of residents) {
      const s = r.sign;
      if (taken.has(r) || s.nx * nx + s.nz * nz < 0.98) continue;
      const dx = s.x - origin.x - x, dz = s.z - origin.z - z;
      if (Math.abs(dx * nx + dz * nz) < 0.6 && Math.abs(dx * nz - dz * nx) <= half + 0.01) return r;
    }
    return undefined;
  };
  // the front asks for the trade of a store first and tells of its door right after, so the last one asked about is whose door it is
  const asked: { r: Resident; x: number; z: number; nx: number; nz: number; half: number }[] = [];
  return {
    doors: {
      trade(x, z, nx, nz, half) {
        const r = over(x, z, nx, nz, half);
        if (!r) return undefined;
        asked.push({ r, x, z, nx, nz, half });
        return TRADES.indexOf(SHOWS[r.sort] ?? 'clothes');
      },
      door(d) {
        drawn.push(d);
        const a = asked.find((q) => !taken.has(q.r) && q.nx * d.nx + q.nz * d.nz > 0.98 && Math.hypot(q.x - d.x, q.z - d.z) <= q.half + 0.01);
        if (a) taken.set(a.r, d);
      },
    },
    stores() {
      // two signs over one store: the second has the next door along the wall, when nobody lives there
      for (const r of residents) {
        if (taken.has(r)) continue;
        const s = r.sign, used = new Set(taken.values());
        const next = drawn.filter((d) => !used.has(d) && s.nx * d.nx + s.nz * d.nz > 0.98).map((d) => {
          const dx = s.x - origin.x - d.x, dz = s.z - origin.z - d.z;
          return { d, off: Math.abs(dx * d.nx + dz * d.nz), along: Math.abs(dx * d.nz - dz * d.nx) };
        }).filter((q) => q.off < 0.6 && q.along < 12).sort((p, q) => p.along - q.along)[0];
        if (next) taken.set(r, next.d);
      }
      const whose = new Map([...taken].map(([r, d]) => [d, r]));
      return drawn.map((d) => {
        const r = whose.get(d), trade = TRADES[d.trade];
        return { name: r?.name ?? WORDS[trade], sort: r?.sort ?? trade, x: d.x + origin.x, z: d.z + origin.z, nx: d.nx, nz: d.nz };
      });
    },
    homeless: () => residents.filter((r) => !taken.has(r)),
  };
}
