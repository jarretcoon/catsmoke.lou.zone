// The Cosmopolitan's podium in numbers, in world metres: the outline (OpenStreetMap, © contributors, ODbL), and heights read off photographs taken in 2026
// against the footbridge and the people on it. The two towers over it are heroCityCenter's. No imports, so checks/unit/herocosmo.test.mjs reads it.

type Pt = readonly [number, number];

export const ORIGIN = { x: -200, z: 555 } as const;
export const SITE = { x0: -394, x1: -64, z0: 490, z1: 613 } as const;

/** Building outlines the district draws itself (listed in heroIds.ts). */
export const COSMO_OSM_IDS: readonly string[] = ['way/1212809711', 'way/472669744'];

/** The podium: the map's outline without the Jockey Club, which stands in its north-west corner. */
export const PODIUM: readonly Pt[] = [[-154.5, 500.7], [-101.6, 500.9], [-64.9, 501.7], [-65.7, 612.3], [-124.5, 608], [-231.4, 605.7], [-392.9, 603.2], [-393.5, 541], [-154.5, 541]];
/** The Boulevard front and the glazed part of the Harmon Avenue side, seen from outside from left to right. */
export const STRIP: readonly [Pt, Pt] = [[-65.7, 612.3], [-64.9, 501.7]];
export const HARMON: readonly [Pt, Pt] = [[-124.5, 608], [-65.7, 612.3]];
export const NORTH: readonly [Pt, Pt] = [[-64.9, 501.7], [-100, 500.95]];

/** Shops below, glass and light fins above, the ribbon of screens, the pool deck. */
export const SHOP_H = 6.2;
export const FIN_TOP = 15.6;
export const RIBBON_TOP = 19.6;
export const DECK = 20;
/** How far the glass leans back under the ribbon. */
export const LEAN = 2.2;

/** The screens wrap both corners: how far along the Boulevard front from its south end each one reaches, in metres. */
export const RIBBON_SOUTH = 40;
export const RIBBON_NORTH = 31;

/** The ground floor from the south end (metres along STRIP): what stands behind each stretch. */
export const GROUND: readonly { readonly at: number; readonly to: number; readonly is: 'starbucks' | 'screen' | 'casino' | 'wall' | 'henry' }[] = [
  { at: 0.4, to: 11.6, is: 'starbucks' },
  { at: 12.4, to: 21.6, is: 'screen' },
  { at: 22.4, to: 35.4, is: 'casino' },
  { at: 35.4, to: 85.2, is: 'wall' }, // the way in to the casino, and the shopfronts of shopfrontsMore.ts
  { at: 85.8, to: 93.6, is: 'screen' },
  { at: 94.4, to: 107.2, is: 'henry' },
];

/** The Boulevard Pool on the deck, as mapped. */
export const POOL: readonly Pt[] = [[-67, 538.2], [-67.5, 548.5], [-73.9, 551.6], [-70.7, 566.1], [-76.4, 566], [-76.9, 563.7], [-80.3, 560.6], [-78.8, 558.4], [-79.2, 547.9]];
/** The tall double-faced screen over the south-east corner. */
export const PYLON = { x: -71.6, z: 603.5, w: 8.6, y0: 21.6, y1: 38.4, thick: 1.3 } as const;

/** The white Marquee building on the deck, seen from Harmon Avenue: east is right. World x and height. */
export const MARQUEE: readonly Pt[] = [[-207, DECK], [-210.5, 27], [-210, 34], [-206, 40], [-199, 44.4], [-189, 47], [-178, 47.6], [-168, 46.2], [-159, 43.2], [-151, 39.2], [-145, 36], [-139, 35.4], [-127.5, 35.9], [-121.5, 31.2], [-124.8, DECK]];
export const MARQUEE_Z = [557, 605] as const;
/** The plain block behind it. */
export const BACK = { x0: -231, x1: -206, z0: 551, z1: 604.6, h: 34 } as const;

/** What stops you: x0, x1, z0, z1. The Harmon side runs askew, so its last metres go in steps. */
export const SOLIDS: readonly (readonly [number, number, number, number])[] = [
  [-154.5, -65.3, 501.2, 608],
  [-76, -65.8, 608, 611.6],
  [-88, -76, 608, 610.8],
  [-104, -88, 608, 609.6],
  [-231.4, -154.6, 541, 605.8],
  [-393.2, -231.4, 541, 603.6],
];
