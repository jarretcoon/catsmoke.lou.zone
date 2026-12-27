// The numbers of the Dotty's at 2839 West Sahara Avenue (heroDottysWest.district.ts): the outline is the map's (way/943068964), the look that of its sisters
// with the red edge, the yellow band and the white brick. World metres.
import { SAHARA } from '../realMap/dottysFacts.ts';
import type { Plan } from './dottysKit.ts';

export const PLAN: Plan = {
  key: 'dottys west',
  name: 'Dotty’s',
  origin: { x: -786, z: -3214 },
  tavern: SAHARA,
  house: [[-780.21, -3227.8], [-780.41, -3215.4], [-779.89, -3215.39], [-780.14, -3200.01], [-782.3, -3200.05], [-782.36, -3196.86], [-795.89, -3197.07], [-795.39, -3228.03]],
  body: [[-780.21, -3227.8], [-780.41, -3215.4], [-779.89, -3215.39], [-780.14, -3200.01], [-782.3, -3200.05], [-782.36, -3197.2], [-794.5, -3197.2], [-794.5, -3228]],
  top: 5.7,
  front: [[-780.14, -3200.01], [-779.89, -3215.39], [-780.41, -3215.4], [-780.21, -3227.8]],
  walk: { out: 2.5, z0: -3226.4, z1: -3201.4, under: 3.1, top: 3.85 },
  piers: [[-777.8, -3226], [-777.8, -3221], [-777.8, -3216], [-777.8, -3212.2], [-777.8, -3207.6], [-777.8, -3201.8]],
  crown: { z0: -3216, z1: -3203.8, top: 7.4 },
  sign: { x: -775, z: -3244.4, read: [0, 1], top: 4.6 },
  beds: [[-775, -3244.4, 5.4, 1.5], [-788, -3230.4, 7, 1.3]],
  people: [[-778.9, -3206, 2.2], [-778.6, -3205, -1.2]],
  colors: { wall: ['#cbbfa8', 'rgba(110,96,74,0.3)', '#403a30'], edge: 0xb8281e, band: 0xe8c23a, post: 'white' },
  neon: ['OPEN', '', 'PLAY VIDEO POKER', '', 'OPEN', '', 'COLD BEER', ''],
};
export const SITE = { x0: -800, x1: -762, z0: -3248, z1: -3194 } as const;
