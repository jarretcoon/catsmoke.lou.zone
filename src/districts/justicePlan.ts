// The Regional Justice Center on Lewis Avenue and the Marriage License Bureau at its corner on Clark Avenue, in numbers, after the map's outlines and the tower's and
// the lift shaft's own (OpenStreetMap), an aerial photograph and photographs from the street. How they are written down: innPlan.ts; what only they have: justiceExtras.ts.
import type { Inn } from './innPlan.ts';
import type { P } from './motelRowPlan.ts';
import { front } from './motelTownPlan.ts';

/** Its front on 3rd Street, seen from the street: to the right is north. */
export const JE = front([2401.75, -5680.08], [2424.33, -5718.44]);
/** The line of its corner on Lewis Avenue: to the right is west. */
export const JN = front([2439.44, -5744.29], [2410.68, -5756.35]);
/** The glass wall of its hall, thirteen metres back from 3rd Street, and how far its landing stands over the pavement. */
export const HALL = front(JN.at(14, -20), JN.at(14, -4.2));
export const LANDING = { up: 1.36, risers: 8, run: 0.36, u: 20.2, v: 8.6 } as const;
/** The two low wings with round roofs, from Lewis Avenue and from Clark Avenue. */
export const NORTH_WING = front([2402.35, -5767.98], [2373.8, -5783.49]);
export const SOUTH_WING = front([2322.01, -5682.99], [2350.33, -5667.11]);
/** The tower's north end. */
export const TOWER_END = front([2384.01, -5750.41], [2364.83, -5761.1]);
/** The bureau's front on 3rd Street. */
export const BUREAU = front([2392.76, -5650.36], [2398.93, -5661.29]);

const [STONE, PINK, PALE] = [0xa26c5e, 0xc49486, 0xcac8c0];
const ROSE = 'c49486';
/** Two tall panes with a pale post between them, and stone. */
const BAYS = 'P2.4 [G1.9/ffffff P0.5/d8d2c8 G1.9/ffffff P2.4]';
/** The tower: straight on the west, its glass bent outwards on the east, round the lift shaft. */
export const TOWER: readonly P[] = [
  [2333.73, -5704.36], [2354.54, -5693.03], [2362.8, -5704.6], [2368.4, -5714], [2370.4, -5719.07], [2376.92, -5715.46], [2384.63, -5729.28], [2388.4, -5737.2], [2389.4, -5743.2], [2386.8, -5748.6], [2379.6, -5752.87], [2364.83, -5761.1],
];
/** Its walls of glass, by side. */
export const BENT = [1, 2, 3, 6, 7, 8, 9] as const;
export const [EAVES, ROOF, STOREY] = [17.2, 71.8, 3.9];
const skin = { wash: 'rgba(255,196,130,0.30)', door: ['#4a4a4c', '#17171a'], frame: '#d9d4ca', wall: ['#a26c5e', '#3d2822'], base: [1.2, '#8f5c50', '#34211c'] } as const;
const edge = [[-0.4, 0.9, 0.2, STONE], [0.9, 1.12, 0.45, 0xb9b6ae]] as const;

export const JUSTICE: readonly Inn[] = [
  {
    key: 'justice-center',
    ids: ['way/226508857'],
    name: 'Regional Justice Center',
    zone: 'Downtown Las Vegas',
    at: { x: 2385, z: -5722 },
    paint: { wall: '#ffffff', glass: [66, 108, 118], frame: '#cfd8d8' },
    pier: STONE,
    slab: 0xa87466,
    rail: 0x8c5a4c,
    deep: 1.1,
    skins: [skin],
    blocks: [
      {
        ring: [[2354.54, -5693.03], [2356.49, -5681.56], [2365.34, -5677.07], [2361.28, -5669.62], [2372.37, -5663.69], [2380.35, -5678.49], [2395.97, -5670.36], [2401.75, -5680.08], [2424.33, -5718.44], [2429.12, -5715.83], [2432.39, -5721.78], [2426.53, -5724.96],
          [2427.87, -5727.42], HALL.at(0, 0), HALL.at(HALL.l, 0), JN.at(32.1, -4.2), [2406.72, -5749.26], [2395.45, -5755.39], [2384.01, -5750.41], [2375.91, -5734.09], [2368.21, -5720.28]],
        foot: 4.6, floor: 4.2, top: EAVES, low: '.w.w...w.w....l.w.xxx', roof: 0xc6b394, caps: edge,
        walls: ['P1', BAYS, 'P1', BAYS, 'P1', 'P1', 'P1', BAYS, 'P1', 'P1.9 W3 P1.9', 'P1', 'P1', 'P1', 'P1', 'P1.5 [G2.4/ffffff P0.4/d8d2c8] P1.5', 'P1', 'P2 [W3 P2]', 'P1', 'P1', 'P1', 'P1'],
      },
      { ring: [[2384.01, -5750.41], [2395.45, -5755.39], [2402.35, -5767.98], [2373.8, -5783.49], [2368.41, -5773.66], [2370.97, -5772.27], [2364.83, -5761.1]], foot: 4.6, floor: 4.2, top: 13, low: '.wwww.w', roof: 0xb9b6ae, caps: [], clean: true,
        walls: ['P1', BAYS, BAYS, BAYS, 'P2 [W3 P2]', 'P1', BAYS] },
      { ring: [[2333.73, -5704.36], [2322.01, -5682.99], [2350.33, -5667.11], [2356.49, -5681.56], [2354.54, -5693.03]], foot: 4.6, floor: 4.2, top: 13, low: 'wwww.', roof: 0xb9b6ae, caps: [], clean: true, walls: [BAYS, BAYS, 'P2 [W3 P2]', 'P1', 'P1'] },
      { ring: TOWER, foot: 4.6, floor: 4.2, top: EAVES, low: 'xxxxxxxxxxxw', roof: 0xb9b6ae, caps: [], clean: true, walls: ['P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', BAYS] },
      { ring: TOWER, from: EAVES, foot: EAVES, floor: STOREY, top: ROOF, roof: 0xb9b6ae, caps: [[-0.5, 1, 0.2, 0xd5d8d6]],
        walls: [`P4/${ROSE} W3/${ROSE} P9/${ROSE} W3/${ROSE} P4/${ROSE}`, 'G4/ffffff G4/ffffff', 'G4/ffffff G4/ffffff', 'G4/ffffff', `P1/${ROSE}`, 'P1', 'G4/ffffff G4/ffffff', 'G4/ffffff', 'G4/ffffff', 'G4/ffffff G4/ffffff', `P9/${ROSE} W2.6/${ROSE} P5/${ROSE}`, `P4/${ROSE} [W3/dfe4e2 W3/dfe4e2 P1/${ROSE}]`] },
      // the lift shaft: a red pier with a strip of blue glass, small balconies, a fin of pale concrete
      { ring: JE.box(12, 25.6, -39.3, -22.8), from: EAVES, foot: EAVES, floor: STOREY, top: EAVES + STOREY * 15, roof: 0xb9a89c, clean: true, caps: [[-0.3, 1.2, 0.05, PINK]],
        walls: [`P1.4/${ROSE} G2.4/ffffff P9.8/${ROSE}`, `P1/${ROSE}`, `P1/${ROSE}`, `P2.5/${ROSE} W3/${ROSE} P3/${ROSE} W3/${ROSE} P5/${ROSE}`] },
      { ring: JE.box(25.6, 28.6, -39.3, -27), from: EAVES, foot: EAVES, floor: STOREY, top: EAVES + STOREY * 14, roof: 0xb9a89c, clean: true, caps: [], walls: [`B3/${ROSE}`, 'P1', 'P1', 'P1'] },
      { ring: JE.box(28.6, 37, -39.8, -25.9), from: EAVES, foot: EAVES, floor: 4.07, top: EAVES + 4.07 * 14, roof: 0xb9b6ae, clean: true, caps: [[-0.1, 0.9, 0.02, PALE]], walls: 'P1/cac8c0' },
    ],
    // the white edge of every floor round the bent glass, and the stone between the third floor's windows and the fourth's
    bands: [
      ...BENT.flatMap((side) => Array.from({ length: 14 }, (_, i) => [4, side, EAVES + i * STOREY - 0.1, EAVES + i * STOREY + 1.15, 0.16, 0xdfe5e4] as const)),
      ...([[0, 1], [0, 3], [0, 7], [3, 11]] as const).map(([n, side]) => [n, side, 12.3, 14, 0.36, STONE] as const),
    ],
    door: HALL.way(9.6, 0.1),
    up: LANDING.up,
    wide: 6,
    menu: 'justice',
    hint: 'coffee, copies and a sticker for visitors',
    palms: [...[-3, 4, 11, 18, 25, 32].flatMap((u, i) => [[...JN.at(u, 6.4), 9.2 + (i % 3) * 0.7] as const, [...JN.at(u + 3.4, 10), 9.8 - (i % 2) * 0.8] as const]), ...[2, 12, 22, 32].map((u, i) => [...JE.at(u, 7), 9.4 + (i % 2) * 0.8] as const)],
    shrubs: [[...JE.at(6, 2), 0.7], [...JE.at(16, 2), 0.8], [...JE.at(27, 2), 0.7], [...JE.at(38, 2), 0.8]],
    folk: [[...JE.at(14, 4.6), JE.yaw + 0.7], [...JN.at(0.6, 5), JN.yaw - 0.9], [...JN.at(20, 5.4), JN.yaw + 1.2]],
    size: 48,
  },
  {
    key: 'marriage-bureau',
    ids: ['way/1379421121'],
    name: 'Marriage License Bureau',
    zone: 'Downtown Las Vegas',
    at: { x: 2389, z: -5667 },
    paint: { wall: '#ffffff', glass: [54, 84, 96], frame: '#cfd8d8' },
    pier: STONE,
    skins: [skin],
    blocks: [{
      ring: [[2401.75, -5680.08], [2395.97, -5670.36], [2380.35, -5678.49], [2371.99, -5662.98], [2381.21, -5658.99], [2380.12, -5656.67], [2392.76, -5650.36], [2398.93, -5661.29], [2395.5, -5663.35], [2400.35, -5672.82], [2404.09, -5671.3], [2407.06, -5677.08]],
      foot: 4.6, floor: 4.2, top: EAVES, low: '...w.l.w.w..', roof: 0xc6b394, caps: edge, walls: ['P1', 'P1', 'P1', 'P2 [W3 P2]', 'P1', 'P1', 'P1', 'P1', 'P2 [W3 P2]', 'P1', 'P1.7 W3 P1.7', 'P1'],
    }],
    letters: [{ on: [0, 5, 7.1, 4.75], text: 'MARRIAGE LICENSE BUREAU', w: 9.6, h: 0.62, c: 0xf6efe2, out: 0.36 }],
    door: [2386.44, -5653.51, front([2380.12, -5656.67], [2392.76, -5650.36]).yaw],
    wide: 4,
    menu: 'marriage',
    hint: 'open till midnight, every day',
    shrubs: [[...BUREAU.at(3, 2.2), 0.7], [...BUREAU.at(9, 2.2), 0.8]],
    folk: [[2391.4, -5647.4, 0.4], [2392.3, -5647.8, 3.3]],
    size: 12,
  },
];
