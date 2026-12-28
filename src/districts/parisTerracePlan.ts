// The terraces before Paris, in world metres (heroParisTerrace.district.ts draws them, checks/unit/parisfront.test.mjs walks them). The buildings are the
// map's way/1424222077 (Alexxa's), way/1424222078 (Hexx) and way/1424222079 (Beer Park), © OpenStreetMap contributors, ODbL.

export const SITE = { x0: 2, x1: 112, z0: 206, z1: 388 } as const;

/** The patios, from the pavement to the glass. The kerb runs at about x -3 (at x 1 north of z 240): the walk between is left free. */
export const PATIO = {
  gabi: { x0: 5, x1: 14.6, z0: 210.4, z1: 247 },
  alexxas: { x0: 4, x1: 9.1, z0: 294, z1: 330.6 },
} as const;

/** Alexxa's house with Beer Park on its roof: its corners, how high the deck lies, and where along its front (metres from z0) the lift tower stands. */
export const ROOF = { x0: 9.1, x1: 21.4, z0: 293, z1: 331, y: 6.55, lift: [21.3, 26.3] } as const;

/** The stair up to the deck, rising to the east along the Opera's front, and how far its landing runs. */
export const STAIR = { x0: 9.6, x1: 19.5, z0: 331, z1: 333.2, steps: 22, landing: 21.4 } as const;

interface Spot { readonly x: number; readonly y: number; readonly z: number; readonly label: string; readonly catalog: string; readonly hint: string }
/** Where F opens a menu. */
export const SPOTS: Readonly<Record<'gabi' | 'alexxas' | 'hexx' | 'beer' | 'bar' | 'deck', Spot>> = {
  gabi: { x: 5.2, y: 0, z: 230, label: 'Mon Ami Gabi (patio)', catalog: 'mon-ami-gabi', hint: 'steak frites, onion soup, a Kir Royale facing the fountains' },
  alexxas: { x: 4.4, y: 0, z: 302, label: "Alexxa's (Paris)", catalog: 'alexxas', hint: 'patio cocktails' },
  hexx: { x: 7.4, y: 0, z: 312.4, label: 'Hexx Kitchen + Bar (Paris)', catalog: 'hexx', hint: 'bean-to-bar chocolate, Eiffel views' },
  beer: { x: 6.8, y: 0, z: 316.8, label: 'Beer Park (rooftop, Paris)', catalog: 'beer-park', hint: 'wings, brisket sliders, 100+ beers on the roof' },
  bar: { x: 4.4, y: 0, z: 325.4, label: "Alexxa's cocktail bar", catalog: 'alexxas', hint: 'handcrafted cocktails on the patio' },
  deck: { x: 18.3, y: 6.55, z: 307.8, label: 'Beer Park bar', catalog: 'beer-park', hint: 'cold ones with a view of the fountains' },
};
