// The numbers of the Dotty's at 4801 South Eastern Avenue (heroDottysEast.district.ts): the outline is the map's (way/1001527858), the look that of its
// sisters in orange stucco with red brick. World metres.
import { EASTERN } from '../realMap/dottysFacts.ts';
import type { Plan } from './dottysKit.ts';

export const PLAN: Plan = {
  key: 'dottys east',
  name: 'Dotty’s',
  origin: { x: 4794, z: 1440 },
  tavern: EASTERN,
  house: [[4802.04, 1428.94], [4802.17, 1450.06], [4784.63, 1450.57], [4784.47, 1429.11]],
  top: 5.6,
  front: [[4802.17, 1450.06], [4802.04, 1428.94]],
  walk: { out: 2.1, z0: 1430, z1: 1449, under: 3.1, top: 3.8 },
  piers: [[4803.8, 1430.4], [4803.8, 1434.4], [4803.8, 1438.6], [4803.8, 1443.6], [4803.8, 1448.6]],
  crown: { z0: 1434.6, z1: 1446.4, top: 7.3 },
  sign: { x: 4815.4, z: 1424.6, read: [-1, 0], top: 4.6 },
  beds: [[4814.6, 1424.4, 2.6, 2.2]],
  people: [[4803.2, 1445.4, 1.4], [4802.9, 1446.4, -2.6]],
  colors: { wall: ['#e0b478', 'rgba(130,90,44,0.28)', '#4a3822'], edge: 0x2f6a4a, band: 0xc8623a, post: 'red' },
  neon: ['PLAY VIDEO POKER', '', 'OPEN', '', 'COLD BEER', ''],
};
export const SITE = { x0: 4776, x1: 4820, z0: 1420, z1: 1456 } as const;
