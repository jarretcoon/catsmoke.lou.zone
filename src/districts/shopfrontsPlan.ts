// The shops, bars and restaurants whose doors open straight onto the Boulevard in other people's walls (heroShopfronts.district.ts builds them). A wall is
// given by its two ends as a person in the street sees it, left end first; the shops stand along it in order, evenly spaced. World metres.
// Pure data, read by checks/unit/shopfronts.test.mjs.
import type { Goods } from './placeKit.ts';
import { MORE_STREETS } from './shopfrontsMore.ts';

export interface Front {
  /** The label of the F spot, and the menu it opens. */
  readonly label: string;
  readonly catalog: string;
  readonly hint: string;
  /** What the sign says, its small second line, its lettering. */
  readonly sign: string;
  readonly sub?: string;
  readonly font?: 'sans' | 'heavy' | 'slab' | 'script' | 'serif' | 'narrow';
  /** Metres across, and the height of the glass. */
  readonly w: number;
  readonly tall?: number;
  /** The front's own colour, the letters', the sign board's. */
  readonly wall: string;
  readonly ink: string;
  readonly board: string;
  readonly awning?: readonly [string, string];
  readonly goods: Goods;
  readonly paint?: readonly string[];
  readonly room?: string;
}

export interface Wall {
  readonly left: readonly [x: number, z: number];
  readonly right: readonly [x: number, z: number];
  readonly fronts: readonly Front[];
}

export interface Street {
  readonly id: string;
  readonly zone: string;
  readonly origin: { readonly x: number; readonly z: number };
  readonly site: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  readonly walls: readonly Wall[];
}

const BOTTLES = ['#2f6a3a', '#8a4a1a', '#c8a23a', '#d8e4e8', '#7a1f2a'];
const JEWELS = ['#e8d8a8', '#c8f0ff', '#f0c8d8', '#ffffff', '#d8b84a'];

export const STREETS: readonly Street[] = [
  {
    id: 'hero-shopfronts-palazzo',
    zone: 'The Palazzo Shops',
    origin: { x: 170, z: -810 },
    site: { x0: 108, x1: 208, z0: -936, z1: -690 },
    walls: [
      {
        left: [203.3, -930],
        right: [184.5, -898],
        fronts: [
          { label: "Grimaldi's Pizzeria", catalog: 'grimaldis', hint: 'coal-fired pies, a cannoli', sign: "GRIMALDI'S", sub: 'COAL BRICK-OVEN PIZZERIA', font: 'serif', w: 6.4, wall: '#5a1a14', ink: '#fff4e0', board: '#7a1a16', awning: ['#a8201c', '#f4efe6'], goods: 'tables', paint: ['#c8201c', '#f4efe6'], room: '#ffcf8a' },
          { label: 'Carnevino Italian Steakhouse', catalog: 'carnevino', hint: 'a 60-day dry-aged ribeye', sign: 'CARNEVINO', sub: 'ITALIAN STEAKHOUSE', font: 'serif', w: 6.6, wall: '#2a1a12', ink: '#e8c87a', board: '#1c120c', goods: 'tables', paint: ['#5a1a14', '#3a2418'], room: '#ffb868' },
          { label: 'Morels French Steakhouse & Bistro', catalog: 'morels', hint: 'steak frites, French onion soup', sign: 'MORELS', sub: 'FRENCH STEAKHOUSE & BISTRO', font: 'serif', w: 6.4, wall: '#1f3a2c', ink: '#f2e6c0', board: '#16301f', awning: ['#1f4a30', '#e8dcc0'], goods: 'tables', paint: ['#1f4a30', '#7a3a1c'], room: '#ffe0a0' },
          { label: 'WAKUDA', catalog: 'wakuda', hint: 'the tuna pizza, wagyu skewers', sign: 'WAKUDA', w: 5.4, wall: '#141416', ink: '#ffffff', board: '#0c0c0e', goods: 'tables', paint: ['#c8382a', '#1c1c20'], room: '#ff9a68' },
          { label: 'Stuart Weitzman', catalog: 'stuart-weitzman', hint: 'Italian shoes and boots', sign: 'STUART WEITZMAN', w: 5, wall: '#e6e0d6', ink: '#1a1a1a', board: '#f4f0e8', goods: 'shoes', room: '#fff4e0' },
          { label: 'Jimmy Choo', catalog: 'jimmy-choo', hint: 'glitter heels, tiny bags', sign: 'JIMMY CHOO', w: 5, wall: '#f0e6e0', ink: '#1a1a1a', board: '#faf4f0', goods: 'shoes', paint: ['#d8a8c0', '#c8b8a0', '#e8d8f0', '#1a1a1a'], room: '#ffeef4' },
        ],
      },
      {
        left: [154.9, -695],
        right: [155.7, -717.7],
        fronts: [
          { label: 'Tumi (Venetian)', catalog: 'tumi', hint: 'luggage a cat can sleep in', sign: 'TUMI', font: 'heavy', w: 5, wall: '#1c1c22', ink: '#ffffff', board: '#101014', goods: 'shelves', paint: ['#1a1a1e', '#3a3a42', '#7a2a2a'], room: '#e8ecff' },
          { label: 'Venetzia Fine Jewelry', catalog: 'venetzia', hint: 'shell cameos, gold chains', sign: 'VENETZIA', sub: 'FINE JEWELRY', font: 'serif', w: 5, wall: '#2a1a30', ink: '#f0d890', board: '#1c1022', goods: 'shelves', paint: JEWELS, room: '#fff0c8' },
          { label: 'Città delle Luci (Murano glass)', catalog: 'citta-luci', hint: 'glass gondolas, Carnevale masks', sign: 'Città delle Luci', sub: 'MURANO GLASS', font: 'script', w: 5.6, wall: '#1a2a4a', ink: '#ffe0a0', board: '#101c36', goods: 'shelves', paint: ['#2a8ad8', '#d83a5a', '#f0b83a', '#3ab88a', '#a85ad8'], room: '#fff4d8' },
          { label: 'Zio Gelato', catalog: 'zio-gelato', hint: 'pistachio gelato (sprint)', sign: 'ZIO GELATO', font: 'heavy', w: 5, wall: '#1c8a6a', ink: '#ffffff', board: '#13694f', awning: ['#1c8a6a', '#ffffff'], goods: 'counter', paint: ['#f4efe6', '#b8d88a', '#f0b8c8', '#8a5a3a'], room: '#fff8e8' },
        ],
      },
      {
        left: [113, -742],
        right: [113, -725],
        fronts: [
          { label: 'Black Tap Craft Burgers & Beer', catalog: 'black-tap', hint: 'a Crazy Shake with a whole cake on top', sign: 'BLACK TAP', sub: 'CRAFT BURGERS & BEER', font: 'heavy', w: 6, wall: '#121212', ink: '#ffd23a', board: '#0a0a0a', awning: ['#141414', '#141414'], goods: 'counter', paint: ['#1c1c1c', '#ffd23a', '#d8382a'], room: '#ffd890' },
          { label: 'The Coffee Bean & Tea Leaf', catalog: 'coffee-bean', hint: 'Ice Blended®, cold brew', sign: 'The Coffee Bean', sub: '& TEA LEAF', font: 'serif', w: 5, wall: '#3a2214', ink: '#ffffff', board: '#5a2a7a', goods: 'counter', paint: ['#5a3a22', '#d8c8a8'], room: '#ffe0b0' },
          { label: 'Spirits & Spice', catalog: 'spirits-spice', hint: 'cocktails to go', sign: 'SPIRITS & SPICE', font: 'slab', w: 5, wall: '#4a1f0e', ink: '#ffd890', board: '#341408', goods: 'shelves', paint: BOTTLES, room: '#ffd08a' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-linq',
    zone: 'LINQ Hotel Restaurants',
    origin: { x: 18, z: -440 },
    site: { x0: 0, x1: 34, z0: -500, z1: -390 },
    walls: [
      {
        left: [25.5, -475.4],
        right: [27.35, -462.5],
        fronts: [
          { label: 'Ruth’s Chris Steak House', catalog: 'ruths-chris', hint: 'a steak on a 500° plate', sign: 'RUTH’S CHRIS', sub: 'STEAK HOUSE', font: 'serif', w: 7, wall: '#4a1218', ink: '#e8c87a', board: '#380c12', awning: ['#5a141c', '#5a141c'], goods: 'tables', paint: ['#4a1218', '#8a5a2a'], room: '#ffc880' },
          { label: 'Oyster Bar (Harrah’s)', catalog: 'oyster-bar', hint: 'the pan roast', sign: 'OYSTER BAR', font: 'slab', w: 5, wall: '#14506a', ink: '#ffffff', board: '#0e3c52', awning: ['#1a6a8a', '#ffffff'], goods: 'counter', paint: ['#d8e8ee', '#14506a', '#c8382a'], room: '#d8f0ff' },
        ],
      },
      {
        left: [13.05, -413.6],
        right: [12.7, -395],
        fronts: [
          { label: 'Hash House A Go Go', catalog: 'hash-house', hint: 'chicken and waffles on a stick', sign: 'HASH HOUSE', sub: 'A GO GO  •  TWISTED FARM FOOD', font: 'heavy', w: 6.8, wall: '#2a2a30', ink: '#ffffff', board: '#c8261f', goods: 'tables', paint: ['#c8261f', '#e8b83a'], room: '#ffd890' },
          { label: "Guy Fieri's Vegas Kitchen & Bar", catalog: 'guy-fieri', hint: 'trash-can nachos, a big margarita', sign: "GUY FIERI'S", sub: 'VEGAS KITCHEN & BAR', font: 'slab', w: 6.6, wall: '#2a1410', ink: '#ffb03a', board: '#1c0c08', awning: ['#a8281c', '#1c1c1c'], goods: 'tables', paint: ['#c8401c', '#1c1c1c', '#e8b03a'], room: '#ffb060' },
          { label: 'The LINQ Wine & Spirits', catalog: 'linq-wine-spirits', hint: 'seltzer, frozen margs, a pocket bourbon', sign: 'WINE & SPIRITS', font: 'sans', w: 4.4, wall: '#241a3a', ink: '#ffffff', board: '#6a3ad8', goods: 'shelves', paint: BOTTLES, room: '#e8d8ff' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-flamingo',
    zone: 'Flamingo Food Row',
    origin: { x: 4, z: -170 },
    site: { x0: -6, x1: 16, z0: -226, z1: -120 },
    walls: [
      {
        left: [6.3, -221],
        right: [5.9, -202],
        fronts: [
          { label: 'Havana 1957', catalog: 'havana-1957', hint: 'a mojito and a Cubano', sign: 'HAVANA 1957', sub: 'CUBAN KITCHEN & MOJITO BAR', font: 'slab', w: 6.6, wall: '#1f8f88', ink: '#fff4d8', board: '#14655f', awning: ['#1f8f88', '#f4efe6'], goods: 'tables', paint: ['#d8542a', '#f0c03a', '#1f8f88'], room: '#ffd890' },
          { label: 'Pan Asian Express', catalog: 'pan-asian-express', hint: 'orange chicken in a box', sign: 'PAN ASIAN', sub: 'EXPRESS', font: 'heavy', w: 5.4, wall: '#6a1010', ink: '#ffd23a', board: '#8a1414', goods: 'counter', paint: ['#c8201c', '#f2c230', '#2a2a2a'], room: '#ffe0a0' },
          { label: 'Bonanno’s New York Pizzeria', catalog: 'bonannos-pizzeria', hint: 'a foot-long slice', sign: 'BONANNO’S', sub: 'NEW YORK PIZZERIA', font: 'slab', w: 6, wall: '#8a3226', ink: '#ffffff', board: '#1f6a34', awning: ['#c8201c', '#ffffff'], goods: 'counter', paint: ['#f4efe6', '#d8382a', '#e8b83a'], room: '#ffe8c0' },
        ],
      },
      {
        left: [6, -189],
        right: [5.8, -174],
        fronts: [
          { label: 'Cortadito Coffee House', catalog: 'cortadito', hint: 'a Cuban coffee in forty seconds', sign: 'Cortadito', sub: 'COFFEE HOUSE', font: 'script', w: 4.4, wall: '#7a4026', ink: '#fff0d8', board: '#4a2414', awning: ['#7a4026', '#f4e4c8'], goods: 'counter', paint: ['#5a3018', '#f0d8a8', '#d88a3a'], room: '#ffe0b0' },
          { label: 'La Subs & Salads', catalog: 'la-subs-salads', hint: 'a footlong Italian', sign: 'LA SUBS', sub: '& SALADS', font: 'heavy', w: 4.4, wall: '#2f6a2a', ink: '#f2d04a', board: '#1f4c1c', goods: 'counter', paint: ['#4a8a3a', '#f2d04a', '#c8382a'], room: '#f4ffd8' },
          { label: 'Flamingo Wine & Spirits', catalog: 'flamingo-wine-spirits', hint: 'a frozen daiquiri to go', sign: 'WINE & SPIRITS', sub: 'FROZEN DAIQUIRIS', font: 'sans', w: 5, wall: '#3a1230', ink: '#ffffff', board: '#e0308a', goods: 'shelves', paint: BOTTLES, room: '#ffd0e8' },
        ],
      },
      {
        left: [2.3, -155],
        right: [1.9, -145],
        fronts: [{ label: 'X Burlesque Box Office', catalog: 'x-burlesque', hint: 'two tickets and a free drink', sign: 'X BURLESQUE', sub: 'BOX OFFICE  •  18+', font: 'heavy', w: 5.6, wall: '#1c0614', ink: '#ff5ab8', board: '#14040f', goods: 'counter', paint: ['#3a0a24', '#ff2f9a'], room: '#ff8ac8' }],
      },
      {
        left: [2.1, -133],
        right: [2, -124],
        fronts: [{ label: 'Coltan Electronics', catalog: 'coltan-electronics', hint: 'a charger, a case, some earbuds', sign: 'COLTAN', sub: 'ELECTRONICS', font: 'heavy', w: 5.4, wall: '#101820', ink: '#5ad0ff', board: '#0a1016', goods: 'shelves', paint: ['#ffffff', '#2a8ad8', '#1c1c20', '#d8382a'], room: '#d8ecff' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-caesars',
    zone: 'Caesars Palace Row',
    origin: { x: -36, z: -145 },
    site: { x0: -48, x1: -26, z0: -222, z1: -66 },
    walls: [
      {
        left: [-43.1, -164.6],
        right: [-42.75, -215.8],
        fronts: [
          { label: 'Caesars Palace Race & Sports Book', catalog: 'caesars-sportsbook', hint: 'a parlay ticket', sign: 'RACE & SPORTS BOOK', sub: 'CAESARS PALACE', font: 'serif', w: 9, tall: 3.6, wall: '#0a1a3a', ink: '#f0d078', board: '#081430', goods: 'counter', paint: ['#1a3a7a', '#2a8a4a', '#c8382a', '#e8c23a'], room: '#a8c8ff' },
          { label: 'Cleopatra’s Barge', catalog: 'cleopatras-barge', hint: 'a Queen of the Nile', sign: 'CLEOPATRA’S BARGE', sub: 'THE FLOATING LOUNGE', font: 'serif', w: 8.4, tall: 3.6, wall: '#0c3a46', ink: '#f0c858', board: '#082a34', goods: 'tables', paint: ['#d9a93e', '#0c5a6a'], room: '#8ae0e8' },
          { label: 'Cafe Americano & Terraza', catalog: 'cafe-americano', hint: 'an espresso and a gelato', sign: 'CAFE AMERICANO', sub: 'TERRAZA', font: 'serif', w: 8, tall: 3.6, wall: '#d8ccb0', ink: '#5a2a1a', board: '#f2ead8', awning: ['#8a3a24', '#f2ead8'], goods: 'tables', paint: ['#8a3a24', '#e8dcc0'], room: '#ffe8c0' },
          { label: 'Brioche by Guy Savoy', catalog: 'brioche-guy-savoy', hint: 'a warm croissant', sign: 'Brioche', sub: 'BY GUY SAVOY', font: 'serif', w: 6.4, tall: 3.6, wall: '#2a1c12', ink: '#f4dca8', board: '#1c120a', goods: 'counter', paint: ['#c88a3a', '#f0d8a0', '#8a5a2a'], room: '#ffe0a8' },
          { label: 'Baccarat Crystal', catalog: 'baccarat', hint: 'a crystal flute', sign: 'Baccarat', sub: 'CRYSTAL', font: 'serif', w: 6.2, tall: 3.6, wall: '#5a0f18', ink: '#ffffff', board: '#8a121e', goods: 'shelves', paint: JEWELS, room: '#fff4f0' },
          { label: 'Mojito Hut (Caesars Palace)', catalog: 'mojito-hut', hint: 'mojitos on the forecourt (🍹)', sign: 'MOJITO HUT', font: 'heavy', w: 6.2, tall: 3.6, wall: '#2a6a3a', ink: '#ffffff', board: '#1c4c28', awning: ['#3a9a4a', '#f4efe6'], goods: 'counter', paint: ['#c8a878', '#6ac86a', '#f0f4c0'], room: '#e8ffd0' },
        ],
      },
      {
        left: [-43, -71],
        right: [-41.8, -112.6],
        fronts: [
          { label: "Gordon Ramsay Hell's Kitchen", catalog: 'hells-kitchen', hint: 'beef Wellington, sticky toffee pudding', sign: "HELL'S KITCHEN", sub: 'GORDON RAMSAY', font: 'heavy', w: 17, tall: 4, wall: '#17120f', ink: '#ff6a1c', board: '#0e0a08', goods: 'tables', paint: ['#c8281c', '#2a4a9a', '#1c1c1c'], room: '#ff9a4a' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-paris',
    zone: 'Paris Restaurants',
    origin: { x: 10, z: 312 },
    site: { x0: -4, x1: 24, z0: 288, z1: 334 },
    walls: [
      {
        left: [13.1, 293],
        right: [13.2, 302],
        fronts: [{ label: 'Mon Ami Gabi (patio)', catalog: 'mon-ami-gabi', hint: 'steak frites, onion soup, a Kir Royale facing the fountains', sign: 'Mon Ami Gabi', sub: 'STEAK FRITES', font: 'serif', w: 8.4, tall: 3.1, wall: '#1f3a2a', ink: '#f0d890', board: '#16301f', awning: ['#1f5a36', '#f4efe6'], goods: 'tables', paint: ['#1f4a30', '#e8dcc0'], room: '#ffe0a0' }],
      },
      {
        left: [9, 303],
        right: [9.1, 329],
        fronts: [
          { label: 'Hexx Kitchen + Bar (Paris)', catalog: 'hexx', hint: 'bean-to-bar chocolate, Eiffel views', sign: 'HEXX', sub: 'KITCHEN + BAR', font: 'heavy', w: 8.2, tall: 3.1, wall: '#2a2420', ink: '#e8c888', board: '#1a1512', goods: 'tables', paint: ['#4a2a18', '#d8b878'], room: '#ffd898' },
          { label: "Alexxa's (Paris)", catalog: 'alexxas', hint: 'patio cocktails', sign: "ALEXXA'S", sub: 'BAR & KITCHEN', font: 'serif', w: 8, tall: 3.1, wall: '#4a2c3a', ink: '#ffe8d0', board: '#2e1a24', awning: ['#a85a78', '#f8e8e0'], goods: 'tables', paint: ['#c87a94', '#e8dcc0'], room: '#ffd8d0' },
          { label: 'Beer Park (rooftop, Paris)', catalog: 'beer-park', hint: 'wings, brisket sliders, 100+ beers on the roof', sign: 'BEER PARK', sub: 'ROOFTOP  •  100+ BEERS', font: 'slab', w: 8, tall: 3.1, wall: '#7a1a1c', ink: '#ffffff', board: '#a81c20', goods: 'counter', paint: ['#a81c20', '#f0c040', '#e8e4d8'], room: '#ffe0a0' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-planet',
    zone: 'Miracle Mile Restaurants',
    origin: { x: 17, z: 502 },
    site: { x0: 2, x1: 32, z0: 456, z1: 548 },
    walls: [
      {
        left: [22.8, 461],
        right: [26.1, 469],
        fronts: [
          { label: 'Cocolini', catalog: 'cocolini', hint: 'gelato and an espresso', sign: 'Cocolini', sub: 'GELATO • CAFFÈ', font: 'script', w: 4.1, wall: '#3b1f14', ink: '#f4d6a0', board: '#2a140c', goods: 'counter', paint: ['#f0d8c0', '#b8d88a', '#f0a8b8', '#6a3a20'], room: '#fff0d8' },
          { label: "Pizza d'Italia", catalog: 'pizza-ditalia', hint: 'a slice as big as Lou', sign: "PIZZA D'ITALIA", font: 'heavy', w: 4.1, wall: '#c4201c', ink: '#ffffff', board: '#128a3a', goods: 'counter', paint: ['#f4efe6', '#d8382a', '#e8b83a'], room: '#ffe8c0' },
        ],
      },
      {
        left: [18.6, 491],
        right: [20.2, 499],
        fronts: [{ label: 'PBR Rock Bar & Grill', catalog: 'pbr-rockbar', hint: 'giant beers, wings', sign: 'PBR', sub: 'ROCK BAR & GRILL', font: 'heavy', w: 7.6, tall: 3.4, wall: '#14142a', ink: '#ffffff', board: '#b8181f', goods: 'tables', paint: ['#b8181f', '#1a3a8a'], room: '#ffc070' }],
      },
      {
        left: [11.9, 521.7],
        right: [15.5, 534],
        fronts: [{ label: "P.F. Chang's (Planet Hollywood)", catalog: 'pfchangs', hint: 'lettuce wraps, dynamite shrimp', sign: "P.F. CHANG'S", font: 'serif', w: 8.4, tall: 3.4, wall: '#2a1a12', ink: '#f0c878', board: '#1a0f0a', awning: ['#8a1c14', '#8a1c14'], goods: 'tables', paint: ['#a8281c', '#3a2418'], room: '#ffc888' }],
      },
      {
        left: [15.4, 536.2],
        right: [13.5, 545],
        fronts: [
          { label: 'Agora Mediterranean', catalog: 'agora', hint: 'a gyro and a plate of hummus', sign: 'AGORA', sub: 'MEDITERRANEAN', font: 'serif', w: 4.3, wall: '#e8e0d0', ink: '#ffffff', board: '#1a4a8a', awning: ['#1a4a8a', '#ffffff'], goods: 'counter', paint: ['#1a4a8a', '#e8d8a8', '#6a8a3a'], room: '#fff4d8' },
          { label: 'Buffalo Wild Wings', catalog: 'buffalo-wild-wings', hint: 'wings and thirty screens', sign: 'BUFFALO WILD WINGS', font: 'heavy', w: 4.3, wall: '#1a1a1c', ink: '#ffc600', board: '#111111', goods: 'counter', paint: ['#ffc600', '#1c1c1c', '#c8501c'], room: '#ffd870' },
        ],
      },
    ],
  },
  ...MORE_STREETS,
];

export interface Placed {
  readonly front: Front;
  /** The middle of the front at the foot of the wall, the way along it (to the right as seen from the street) and the way out of it. */
  readonly at: readonly [number, number];
  readonly along: readonly [number, number];
  readonly out: readonly [number, number];
}

/** Every shop of a wall with its place on it. */
export function placed(w: Wall): Placed[] {
  const [dx, dz] = [w.right[0] - w.left[0], w.right[1] - w.left[1]];
  const len = Math.hypot(dx, dz);
  const along: [number, number] = [dx / len, dz / len];
  const gap = (len - w.fronts.reduce((s, f) => s + f.w, 0)) / (w.fronts.length + 1);
  let s = gap;
  return w.fronts.map((front) => {
    const mid = s + front.w / 2;
    s += front.w + gap;
    return { front, at: [w.left[0] + along[0] * mid, w.left[1] + along[1] * mid], along, out: [-along[1], along[0]] };
  });
}
