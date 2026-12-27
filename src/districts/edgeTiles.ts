// The strip of country just past the border of the true-size map (scripts/edge-of-town.mjs, cityEdge.district.ts): the squares its roads are laid in. Every
// square lies outside the map's own road tiles; the far side of one is where a big street is closed (about 1,000 ft out) or where a freeway goes out of sight
// (about 1,500 ft). Plain data: the script, the districts and the tests all read it.
import type { StripTile } from './stripTiles.ts';

const row = (name: string, x0: number, x1: number, zs: readonly number[]): StripTile[] => zs.slice(1).map((z1, i) => ({ id: `edge-roads-${name}-${i + 1}`, x0, x1, z0: zs[i], z1 }));
const line = (name: string, xs: readonly number[], z0: number, z1: number): StripTile[] => xs.slice(1).map((x1, i) => ({ id: `edge-roads-${name}-${i + 1}`, x0: xs[i], x1, z0, z1 }));
const one = (name: string, x0: number, x1: number, z0: number, z1: number): StripTile => ({ id: `edge-roads-${name}`, x0, x1, z0, z1 });

export const EDGE_TILES: readonly StripTile[] = [
  // west of Valley View Boulevard; the Beltway has a longer one of its own
  ...row('west', -2005, -1700, [-4200, -3400, -2800, -2200, -1420, -500, 600]),
  ...row('southwest', -1955, -1650, [600, 1450, 2300, 3165, 4030, 5060]),
  one('beltway-west', -2130, -1650, 5060, 5700),
  // south of the Beltway: the other half of its interchange with Interstate 15, the Boulevard, and the freeway round the airport's south side
  one('south-1', -1650, -1110, 5700, 6005),
  one('i15-south', -1110, -460, 5700, 6283),
  one('interchange', -690, -460, 4860, 5700), // (Town Square's own tile leaves its freeways out)
  // (the Boulevard itself goes on past the outlets, southPlan.ts: Warm Springs Road is closed before the freeway's bank, the Boulevard past Robindale Road)
  one('south-2', -660, -460, 6283, 7110),
  one('south-3', -460, 440, 7110, 7415),
  ...line('south-rac', [440, 1000, 1700], 6900, 7205),
  one('south-4', 1700, 2005, 6150, 6900),
  one('beltway-east', 1700, 2710, 5700, 6150),
  one('south-5', 2710, 3150, 5700, 6005),
  ...line('southeast', [3150, 4100, 4850], 5700, 6005),
  // east of Eastern Avenue
  ...row('east', 4850, 5155, [-185, 600, 1450, 2300, 3165, 4030, 4900, 5700, 6005]),
  // north of the town by the university, and east of Paradise Road
  ...line('town', [2505, 3150, 4100, 4850], -185, 0),
  ...row('paradise', 2200, 2505, [-3700, -3000, -2200, -1420, -600, 0]),
  // round downtown
  one('maryland', 3050, 3355, -3700, -3395),
  ...row('downtown-east', 3840, 4145, [-7110, -6240]),
  one('us95-east', 3840, 4320, -6240, -5865),
  ...row('downtown-southeast', 3840, 4145, [-5865, -5150, -4200, -3700]),
  ...line('downtown-north', [1000, 1960], -7305, -7000),
  one('i15-north', 1960, 2478, -7345, -7000),
  ...line('downtown-northeast', [2478, 3100, 3840], -7305, -7000),
  one('bonanza', 780, 1000, -7000, -6880),
  one('us95-west', 530, 1000, -6880, -6550),
  ...row('downtown-west', 780, 1000, [-6550, -6000, -5400, -4760]),
  // where the Strip's blocks end north of Oakey Boulevard; the last one holds Interstate 15 on its way downtown
  ...line('north', [-1700, -1200, -300, 500], -4505, -4200),
  one('i15-oakey', 500, 1000, -4760, -4200),
];

export const onEdgeTile = (x: number, z: number): StripTile | undefined => EDGE_TILES.find((t) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1);
